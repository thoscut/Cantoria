<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Service;

use OCA\Cantoria\Db\ContributionMapper;
use OCA\Cantoria\Db\Copy;
use OCA\Cantoria\Db\CopyMapper;
use OCA\Cantoria\Db\Event;
use OCA\Cantoria\Db\EventItem;
use OCA\Cantoria\Db\EventItemMapper;
use OCA\Cantoria\Db\EventMapper;
use OCA\Cantoria\Db\LicenseMapper;
use OCA\Cantoria\Db\PersonMapper;
use OCA\Cantoria\Db\Work;
use OCA\Cantoria\Db\WorkMapper;
use OCA\Cantoria\Db\WorkVersion;
use OCA\Cantoria\Db\WorkVersionMapper;
use OCA\Cantoria\Exception\InvalidInputException;
use OCA\Cantoria\Exception\NotFoundException;
use OCP\AppFramework\Db\DoesNotExistException;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IDateTimeZone;
use OCP\IDBConnection;
use OCP\IL10N;

/**
 * Concert programmes and song lists.
 *
 * Conductor and catalog librarian plan; everybody with access reads. A
 * concert goes draft → fixed → sung. Confirming "sung" (with struck pieces
 * and encores) creates the documented performances; the repertoire figures are
 * derived from them. Imported programmes are history and cannot be edited.
 * A planned concert can be cancelled and reopened; nothing is deleted.
 *
 * A concert may have a start and an end time (local time at the venue). The
 * Nextcloud time zone of the account that enters or changes the time is
 * recorded with it, so that calendar entries show the right hour everywhere.
 *
 * For each item the rights situation is checked and shown as warnings; the
 * app warns, people decide.
 *
 * With the module "version_states", confirming "sung" keeps the revision of
 * each version that was sung (its current revision, else the newest), and
 * the programme and the song order name the revision of each item.
 *
 * @psalm-type Warning = string|array{0: string, 1: list<string>}
 * @psalm-type Line = array{item: EventItem, copy: ?Copy, version: ?WorkVersion, work: ?Work, warnings: list<Warning>}
 */
class EventService {
	private const PLANNERS = [Roles::CONDUCTOR, Roles::LIBRARIAN];
	private const EVENT_FIELDS = ['title', 'event_date', 'start_time', 'end_time', 'location', 'period', 'is_public', 'board_agreed', 'notes'];
	private const ITEM_FIELDS = ['duration', 'note', 'encore', 'struck'];

	/** @var array<int, ?string> names of persons read during this request */
	private array $personNames = [];

	public function __construct(
		private IDBConnection $db,
		private EventMapper $events,
		private EventItemMapper $items,
		private CopyMapper $copies,
		private WorkVersionMapper $versions,
		private WorkMapper $works,
		private LicenseMapper $licenses,
		private RightsService $rights,
		private StateService $states,
		private AuditLog $audit,
		private Roles $roles,
		private ITimeFactory $time,
		private IDateTimeZone $timeZone,
		private ContributionMapper $contributions,
		private PersonMapper $persons,
	) {
	}

	/**
	 * @param array<array-key, mixed> $data field => value (request data)
	 */
	public function create(string $kind, array $data, string $uid): Event {
		$this->roles->requireRole($uid, self::PLANNERS);
		if (!in_array($kind, Event::KINDS, true)) {
			throw new InvalidInputException('"%s": value not allowed.', ['Kind']);
		}
		$event = new Event();
		$event->setKind($kind);
		$event->setStatus('draft');
		$event->setImported(false);
		$event->setCreatedBy($uid);
		$event->setCreated($this->time->getTime());
		$event->setModified($this->time->getTime());
		$this->assign($event, $data);
		self::requireTitle($event);
		$this->checkTime($event, true, $uid);
		$event = $this->events->insert($event);
		$this->audit->record($this->audit->newOperation(), $uid, 'event', $event->getId(), 'created', 'title', null, $event->getTitle());
		return $event;
	}

	/**
	 * A new programme from an existing one (round 3, November 2026): a
	 * concert or song list of the kind chosen, as a draft, with the pieces
	 * of the source in their order, duration, note and encore. Struck pieces
	 * (not sung) are left out; what was recorded about the performance (sung,
	 * the revision sung) stays with the source. Any programme can be the
	 * source, also an imported, sung or cancelled one.
	 *
	 * @param array<array-key, mixed> $data fields of the new event (request data)
	 */
	public function duplicate(int $sourceId, string $kind, array $data, string $uid): Event {
		$this->roles->requireRole($uid, self::PLANNERS);
		try {
			$source = $this->events->find($sourceId);
		} catch (DoesNotExistException) {
			throw new NotFoundException('Not found.');
		}
		$this->db->beginTransaction();
		try {
			$event = $this->create($kind, $data, $uid);
			$position = 0;
			foreach ($this->items->findByEvent($sourceId) as $old) {
				if ($old->getStruck() === true) {
					continue;
				}
				$item = new EventItem();
				$item->setEventId($event->getId());
				$item->setPosition(++$position);
				foreach (['copy_id', 'version_id', 'work_id', 'title_text', 'composer_text', 'participation', 'candidates', 'duration', 'note'] as $field) {
					$item->setValue($field, $old->getValue($field));
				}
				$item->setAssignment($old->getAssignment());
				$item->setEncore($old->getEncore() === true);
				$item->setCounts(false);
				$this->items->insert($item);
			}
			$this->audit->record($this->audit->newOperation(), $uid, 'event', $event->getId(), 'copied_from', 'event', null,
				(string)$source->getTitle());
			$this->db->commit();
		} catch (\Throwable $e) {
			$this->db->rollBack();
			throw $e;
		}
		return $event;
	}

	/**
	 * @param array<array-key, mixed> $data field => value (request data)
	 */
	public function update(int $eventId, array $data, string $uid): Event {
		$event = $this->editable($eventId, $uid);
		$before = $event->jsonSerialize();
		$this->assign($event, $data);
		self::requireTitle($event);
		$this->checkTime($event, $before['start_time'] !== $event->getStartTime() || $before['end_time'] !== $event->getEndTime(), $uid);
		$operation = $this->audit->newOperation();
		foreach (self::EVENT_FIELDS as $field) {
			if ($before[$field] !== $event->getValue($field)) {
				$this->audit->record($operation, $uid, 'event', $eventId, 'changed', $field, $before[$field], $event->getValue($field));
			}
		}
		$event->setModified($this->time->getTime());
		return $this->events->update($event);
	}

	/**
	 * Adds a copy to the programme. The version is the copy's version; a
	 * warning shows if the conductor has chosen another valid version.
	 */
	public function addItem(int $eventId, int $copyId, string $uid): EventItem {
		$event = $this->editable($eventId, $uid);
		try {
			$copy = $this->copies->find($copyId);
			$version = $this->versions->find($copy->getVersionId());
		} catch (DoesNotExistException) {
			throw new NotFoundException('Not found.');
		}
		$position = count($this->items->findByEvent($eventId)) + 1;
		$item = new EventItem();
		$item->setEventId($eventId);
		$item->setPosition($position);
		$item->setValue('copy_id', $copy->getId());
		$item->setValue('version_id', $version->getId());
		$item->setValue('work_id', $version->getWorkId());
		$item->setDuration($version->getDuration());
		$item->setAssignment(EventItem::CERTAIN);
		$item->setCounts(false);
		$item = $this->items->insert($item);
		$this->audit->record($this->audit->newOperation(), $uid, 'event', $event->getId(), 'item_added', 'copy_id', null, $copy->getShelfmark());
		return $item;
	}

	/**
	 * @param array<array-key, mixed> $data field => value (request data)
	 */
	public function updateItem(int $itemId, array $data, string $uid): EventItem {
		$item = $this->loadItem($itemId);
		$this->editable($item->getEventId(), $uid);
		foreach (Input::values($data) as $field => $value) {
			if (!in_array($field, self::ITEM_FIELDS, true)) {
				throw new InvalidInputException('Unknown field: %s', [$field]);
			}
			$item->setValue($field, match ($field) {
				'duration' => $value === null || $value === '' ? null : self::int($value, 'Duration (seconds)', 0, 36000),
				'encore', 'struck' => Input::bool($value, $field),
				default => Input::text($value, $field),
			});
		}
		return $this->items->update($item);
	}

	public function removeItem(int $itemId, string $uid): void {
		$item = $this->loadItem($itemId);
		$event = $this->editable($item->getEventId(), $uid);
		$this->items->delete($item);
		$this->renumber($event->getId());
		$this->audit->record($this->audit->newOperation(), $uid, 'event', $event->getId(), 'item_removed', 'copy_id', $item->getCopyId(), null);
	}

	/**
	 * @param list<int> $itemIds new order
	 */
	public function reorder(int $eventId, array $itemIds, string $uid): void {
		$this->editable($eventId, $uid);
		$items = [];
		foreach ($this->items->findByEvent($eventId) as $item) {
			$items[$item->getId()] = $item;
		}
		if (!self::isPermutation($itemIds, array_keys($items))) {
			throw new InvalidInputException('The new order must contain every item exactly once.');
		}
		$this->db->beginTransaction();
		try {
			foreach ($itemIds as $index => $id) {
				$items[$id]->setPosition($index + 1);
				$this->items->update($items[$id]);
			}
			$this->db->commit();
		} catch (\Throwable $e) {
			$this->db->rollBack();
			throw $e;
		}
	}

	/**
	 * Whether $order holds every id of $ids exactly once, nothing more: a
	 * repeated id (e.g. [11, 11, 12] for 11, 12, 13) would leave one item at
	 * its old position and give two items the same one.
	 *
	 * @param list<int> $order
	 * @param list<int> $ids
	 */
	public static function isPermutation(array $order, array $ids): bool {
		return count($order) === count($ids)
			&& count(array_unique($order)) === count($order)
			&& array_diff($order, $ids) === []
			&& array_diff($ids, $order) === [];
	}

	public function setFixed(int $eventId, string $uid): void {
		$event = $this->editable($eventId, $uid);
		$event->setStatus('fixed');
		$event->setModified($this->time->getTime());
		$this->events->update($event);
		$this->audit->record($this->audit->newOperation(), $uid, 'event', $eventId, 'fixed', 'status', 'draft', 'fixed');
	}

	/**
	 * Cancels a planned concert. It stays in the list with its programme;
	 * notifications about its deadlines are withdrawn and calendar entries
	 * can be updated to "cancelled".
	 */
	public function cancel(int $eventId, string $uid): Event {
		$event = $this->editable($eventId, $uid);
		if ($event->getKind() !== Event::CONCERT) {
			throw new InvalidInputException('Only concerts can be cancelled.');
		}
		$previous = $event->getStatus();
		$event->setStatus(Event::CANCELLED);
		$event->setModified($this->time->getTime());
		$event = $this->events->update($event);
		$this->audit->record($this->audit->newOperation(), $uid, 'event', $eventId, 'cancelled', 'status', $previous, Event::CANCELLED);
		return $event;
	}

	/**
	 * Takes back the cancellation: the concert becomes a draft again.
	 */
	public function reopen(int $eventId, string $uid): Event {
		$this->roles->requireRole($uid, self::PLANNERS);
		try {
			$event = $this->events->find($eventId);
		} catch (DoesNotExistException) {
			throw new NotFoundException('Not found.');
		}
		if ($event->getStatus() !== Event::CANCELLED) {
			throw new InvalidInputException('Only a cancelled concert can be reopened.');
		}
		$event->setStatus('draft');
		$event->setModified($this->time->getTime());
		$event = $this->events->update($event);
		$this->audit->record($this->audit->newOperation(), $uid, 'event', $eventId, 'reopened', 'status', Event::CANCELLED, 'draft');
		return $event;
	}

	/**
	 * Confirms the concert as sung. Items listed in $struck were not sung;
	 * every other item counts as a documented performance.
	 *
	 * @param list<int> $struck item ids that were not sung
	 */
	public function confirmSung(int $eventId, array $struck, string $uid): void {
		$event = $this->editable($eventId, $uid);
		if ($event->getKind() !== Event::CONCERT) {
			throw new InvalidInputException('Only concerts can be confirmed as sung.');
		}
		if ($event->getEventDate() === null || $event->getEventDate() > $this->rights->today($uid)) {
			throw new InvalidInputException('A concert can only be confirmed on or after its date.');
		}
		$operation = $this->audit->newOperation();
		$this->db->beginTransaction();
		try {
			foreach ($this->items->findByEvent($eventId) as $item) {
				$wasStruck = in_array($item->getId(), $struck, true);
				$item->setValue('struck', $wasStruck);
				$item->setValue('sung', !$wasStruck);
				$item->setCounts(!$wasStruck && $item->getWorkId() !== null);
				$versionId = $item->getVersionId();
				$item->setStateId($wasStruck || $versionId === null ? null : $this->states->sungState($versionId)?->getId());
				$this->items->update($item);
			}
			$event->setStatus('sung');
			$event->setModified($this->time->getTime());
			$this->events->update($event);
			$this->audit->record($operation, $uid, 'event', $eventId, 'sung', 'status', null, 'sung');
			$this->db->commit();
		} catch (\Throwable $e) {
			$this->db->rollBack();
			throw $e;
		}
	}

	/**
	 * Resolves an ambiguous or unassigned programme line by choosing the
	 * copy (or confirming it is not in the catalog).
	 */
	public function resolveItem(int $itemId, ?int $copyId, string $uid): void {
		$this->roles->requireRole($uid, self::PLANNERS);
		$item = $this->loadItem($itemId);
		if ($copyId === null) {
			$item->setAssignment(EventItem::NOT_IN_CATALOG);
			$item->setValue('copy_id', null);
			$item->setValue('version_id', null);
			$item->setValue('work_id', null);
			$item->setCounts(false);
		} else {
			try {
				$copy = $this->copies->find($copyId);
				$version = $this->versions->find($copy->getVersionId());
			} catch (DoesNotExistException) {
				throw new NotFoundException('Not found.');
			}
			$item->setAssignment(EventItem::CERTAIN);
			$item->setValue('copy_id', $copy->getId());
			$item->setValue('version_id', $version->getId());
			$item->setValue('work_id', $version->getWorkId());
			$event = $this->events->find($item->getEventId());
			$item->setCounts($event->getKind() === Event::CONCERT && $event->getStatus() === 'sung'
				&& $item->getStruck() !== true && PerformanceImportService::countsByRule($item->getParticipation(), $item->getState()));
		}
		$this->items->update($item);
		$this->audit->record($this->audit->newOperation(), $uid, 'event_item', $itemId, 'resolved', 'copy_id', null, $copyId);
	}

	/**
	 * The event with its items, each with context and warnings (English
	 * source strings).
	 *
	 * `revision` of an item: the number of the revision sung, or of the current
	 * revision of its version (module "version_states"), null when there is
	 * none; `revision_valid_since` the day since when it is the current one,
	 * `revision_sung` whether it is the revision kept as sung.
	 *
	 * An internal preservation copy in a programme (milestone 0.18, S N13):
	 * the roles that may not view it get the title of the line, but neither
	 * its shelf mark nor the ids of its copy and version, nor details of its
	 * version; its warnings say only "Not available.". The API for agents
	 * shows the same (ApiV1\ConcertView).
	 *
	 * @return array{event: Event, items: list<array<string, string|int|bool|null|list<string|array{0: string, 1: list<string>}>>>, totalDuration: int, missingDurations: int}
	 */
	public function detail(int $eventId, string $uid): array {
		['event' => $event, 'lines' => $lines] = $this->lines($eventId, $uid);
		$revisions = $this->states->forItems(array_map(fn (array $line): EventItem => $line['item'], $lines));
		$mayViewPreservation = $this->roles->hasAnyRole($uid, RightsPolicy::PRESERVATION_COPY_VIEWERS);
		$items = [];
		$total = 0;
		$missingDurations = 0;
		foreach ($lines as ['item' => $item, 'copy' => $copy, 'version' => $version, 'work' => $work, 'warnings' => $warnings]) {
			$duration = $item->getDuration();
			if ($item->getStruck() !== true) {
				if ($duration === null) {
					$missingDurations++;
				} else {
					$total += $duration;
				}
			}
			$entry = $item->jsonSerialize() + [
				'shelfmark' => $copy?->getShelfmark(),
				'title' => $work?->getTitle() ?? $item->getTitleText(),
				'composer' => $work?->getComposer() ?? $item->getComposerText(),
				'arranger_text' => $version?->getArrangerText(),
				'publisher' => $version?->getPublisher(),
				// for the binder list: how many to lay out, and until when (review of 29 December 2026, round 2, E12)
				'originals_count' => $copy?->getOriginalsCount(),
				'copies_count' => $copy?->getCopiesCount(),
				'return_date' => $copy?->getReturnDate(),
				'warnings' => $warnings,
				'revision' => $revisions[$item->getId()]['number'] ?? null,
				'revision_valid_since' => $revisions[$item->getId()]['valid_since'] ?? null,
				'revision_sung' => $revisions[$item->getId()]['sung'] ?? false,
			];
			if (!$mayViewPreservation && $version !== null && RightsPolicy::isPreservationCopy($version, $copy)) {
				$entry = [
					'copy_id' => null, 'version_id' => null, 'shelfmark' => null, 'arranger_text' => null, 'publisher' => null,
					'originals_count' => null, 'copies_count' => null, 'return_date' => null,
					'warnings' => [ProgrammeShareService::NOT_AVAILABLE], 'revision' => null, 'revision_valid_since' => null, 'revision_sung' => false,
				] + $entry;
			}
			$items[] = $entry;
		}
		return ['event' => $event, 'items' => $items, 'totalDuration' => $total, 'missingDurations' => $missingDurations];
	}

	/**
	 * The items of an event with copy, version, work and rights warnings.
	 *
	 * @return array{event: Event, lines: list<Line>}
	 */
	private function lines(int $eventId, string $uid): array {
		try {
			$event = $this->events->find($eventId);
		} catch (DoesNotExistException) {
			throw new NotFoundException('Not found.');
		}
		$day = $this->rights->today($uid);
		$versions = $this->versions->findAllById();
		$works = $this->works->findAllById();
		$copies = [];
		$copiesPerVersion = [];
		foreach ($this->copies->findAll() as $copy) {
			$copies[$copy->getId()] = $copy;
			$copiesPerVersion[$copy->getVersionId()][] = $copy;
		}
		$perWork = ValidVersionRule::perWork($versions, $copies);
		$licenses = $this->licenses->findAllByVersion();
		$lines = [];
		foreach ($this->items->findByEvent($eventId) as $item) {
			$versionId = $item->getVersionId();
			$workId = $item->getWorkId();
			$copyId = $item->getCopyId();
			$version = $versionId === null ? null : ($versions[$versionId] ?? null);
			$work = $workId === null ? null : ($works[$workId] ?? null);
			$copy = $copyId === null ? null : ($copies[$copyId] ?? null);
			$warnings = [];
			if ($version !== null && $event->getImported() !== true) {
				if (RightsPolicy::isPreservationCopy($version, $copy)) {
					$warnings[] = 'Internal preservation copy: not a singing copy.';
				}
				$versionLicenses = $licenses[$version->getId()] ?? [];
				if ($version->getRightsStatus() === 'protected' && !$this->rights->hasLicense($versionLicenses, 'binder', $day)
					&& ($copy?->getOriginalsCount() === null)) {
					$warnings[] = 'Protected: check that there are enough original copies or a license.';
				}
				if ($version->getRightsStatus() !== 'public_domain' && $version->getRightsStatus() !== 'protected') {
					$warnings[] = 'Rights not clarified.';
				}
				array_push($warnings, ...LicenseCoverage::copies($version, $copiesPerVersion[$version->getId()] ?? [], $versionLicenses, $day));
				$ofWork = $perWork[$version->getWorkId()] ?? null;
				$valid = $ofWork['valid'] ?? null;
				// A work with one version needs no choice (review of 29 December 2026, P8)
				if (ValidVersionRule::needsChoice($ofWork)) {
					$warnings[] = 'No valid version chosen for this work.';
				} elseif ($valid !== null && $valid !== $version->getId()) {
					$warnings[] = 'Another version of this work is marked as valid.';
				}
			}
			if ($copy !== null && $event->getImported() !== true && $event->getStatus() !== 'sung') {
				array_push($warnings, ...self::copyWarnings($copy, $event->getEventDate()));
			}
			$lines[] = ['item' => $item, 'copy' => $copy, 'version' => $version, 'work' => $work, 'warnings' => $warnings];
		}
		return ['event' => $event, 'lines' => $lines];
	}

	/**
	 * The warnings of a programme item as text: an English source string, or
	 * one with its parameters (the date hired material is due back).
	 *
	 * @param mixed $warnings the warnings of an item of detail()
	 * @param callable(string, list<string>): string $translate
	 * @return list<string>
	 */
	public static function warningTexts(mixed $warnings, callable $translate): array {
		$texts = [];
		$list = is_array($warnings) ? $warnings : [];
		/** @var mixed $warning */
		foreach ($list as $warning) {
			if (is_string($warning)) {
				$texts[] = $translate($warning, []);
				continue;
			}
			if (!is_array($warning)) {
				continue;
			}
			$source = $warning[0] ?? null;
			if (!is_string($source) || !is_array($warning[1] ?? null)) {
				continue;
			}
			$parameters = [];
			/** @var mixed $parameter */
			foreach ($warning[1] as $parameter) {
				if (is_scalar($parameter)) {
					$parameters[] = (string)$parameter;
				}
			}
			$texts[] = $translate($source, $parameters);
		}
		return $texts;
	}

	/**
	 * The translation for warningTexts(): a date among the parameters is
	 * written as the language writes it, "1. März 2027" instead of
	 * "2027-03-01" (review of 29 December 2026, round 3, E12, T11).
	 *
	 * @return \Closure(string, list<string>): string
	 */
	public static function warningTranslator(IL10N $l): \Closure {
		return static fn (string $text, array $parameters): string => $l->t($text, array_map(
			static fn (string $value): string => FieldValue::isDate($value)
				? (string)$l->l('date', new \DateTime($value . ' 12:00:00', new \DateTimeZone('UTC')), ['width' => 'long'])
				: $value,
			$parameters));
	}

	/**
	 * What the copy of a planned piece says about the date (review of
	 * 29 December 2026, E4): it is no longer in the shelf, or hired material
	 * is due back before the event, with the date. Returned hired material
	 * (retired) is hired again, not looked for (round 2, E3). Warnings only;
	 * nothing is blocked.
	 *
	 * @return list<Warning>
	 */
	private static function copyWarnings(Copy $copy, ?string $eventDate): array {
		$warnings = [];
		$hired = ($copy->getHiredFrom() ?? '') !== '';
		// one literal per line, so that tools/l10n finds the texts
		switch ($copy->getStatus()) {
			case 'retired':
				if ($hired) {
					$warnings[] = 'Hired material has been returned: hire it again for this programme.';
				} else {
					$warnings[] = 'This copy is retired.';
				}
				return $warnings;
			case 'missing':
				$warnings[] = 'This copy is missing.';
				break;
			case 'lent':
				$warnings[] = 'This copy is lent.';
				break;
		}
		$returnDate = $copy->getReturnDate();
		if ($returnDate !== null && $returnDate !== '' && $eventDate !== null && $eventDate !== '' && $returnDate < $eventDate) {
			$warnings[] = ['Hired material: due back on %s, before the date of this programme.', [$returnDate]];
		}
		return $warnings;
	}

	/**
	 * @return list<array<string, mixed>>
	 */
	public function list(?string $kind): array {
		$counts = $this->items->countPerEvent();
		return array_map(fn (Event $e): array => $e->jsonSerialize() + ['items' => $counts[$e->getId()] ?? 0], $this->events->findByKind($kind));
	}

	/**
	 * Song order for the collecting society, programme booklet and binders,
	 * laid out like the music report of GEMA (milestone 0.11): rows with the
	 * data of the event first, then one row per piece with composer,
	 * lyricist and arranger in columns of their own (from the register of
	 * persons, else from the text fields), the work number at the collecting
	 * society and the rights status (a public domain melody in a protected
	 * setting counts only for the arranger). Headers in the language of the
	 * account.
	 */
	public function songOrderCsv(int $eventId, string $uid, IL10N $l): string {
		['event' => $event, 'lines' => $lines] = $this->lines($eventId, $uid);
		// The revision of each piece (module "version_states"): two more columns
		$withRevisions = $this->states->isActive();
		$revisions = $withRevisions ? $this->states->forItems(array_map(fn (array $line): EventItem => $line['item'], $lines)) : [];
		$statuses = [];
		foreach (Fields::RIGHTS_STATUS as $key => $label) {
			$statuses[$key] = $l->t($label);
		}
		$rows = [
			[$l->t('Event'), (string)$event->getTitle()],
			[$l->t('Date'), (string)$event->getEventDate()],
			[$l->t('Start'), (string)$event->getStartTime()],
			[$l->t('Location'), (string)$event->getLocation()],
			// Whether the list is the plan or what was sung (review of 29 December 2026, E2; round 2, E2)
			[$l->t('Status'), match ($event->getStatus()) {
				'sung' => $l->t('Confirmed as sung'),
				'fixed' => $l->t('Programme fixed, not yet confirmed as sung'),
				Event::CANCELLED => $l->t('Cancelled'),
				default => $l->t('Draft, programme not fixed yet'),
			}],
			[],
		];
		$header = [$l->t('Position'), $l->t('Shelf mark'), $l->t('Title'), $l->t('Composer'), $l->t('Lyricist'), $l->t('Arranger'),
			$l->t('Publisher'), $l->t('Work number (GEMA)'), $l->t('Rights status'), $l->t('Duration'), $l->t('Note')];
		if ($withRevisions) {
			$header = [...$header, $l->t('Revision'), $l->t('Revision valid since')];
		}
		$rows[] = $header;
		$mayViewPreservation = $this->roles->hasAnyRole($uid, RightsPolicy::PRESERVATION_COPY_VIEWERS);
		foreach ($lines as ['item' => $item, 'copy' => $copy, 'version' => $version, 'work' => $work]) {
			if ($item->getStruck() === true) {
				continue;
			}
			// An internal preservation copy shows its title and composer, as in
			// detail(): shelf mark, arranger, publisher, work number and
			// revision stay empty, the rights status says "Not available." (S N17)
			$hidden = !$mayViewPreservation && $version !== null && RightsPolicy::isPreservationCopy($version, $copy);
			$names = $version === null ? [] : $this->namesByRole($version->getId());
			// Without the register of persons the field "Arranger / text" is
			// divided by its role phrases (review of 29 December 2026, E1)
			$fromText = self::textAndArrangement($version?->getArrangerText());
			$lyricist = $names['lyricist'] ?? $fromText['lyricist']
				?? ($version?->getTextOrigin() === ProtectionTerm::TRADITIONAL ? $l->t('traditional') : '');
			$duration = $item->getDuration();
			$status = $version?->getRightsStatus();
			$row = [
				(string)$item->getPosition(), $hidden ? '' : ($copy?->getShelfmark() ?? ''), $work?->getTitle() ?? $item->getTitleText() ?? '',
				$names['composer'] ?? $work?->getComposer() ?? $item->getComposerText() ?? '',
				$lyricist,
				$hidden ? '' : ($names['arranger'] ?? $fromText['arranger'] ?? ''),
				$hidden ? '' : ($version?->getPublisher() ?? ''), $hidden ? '' : ($version?->getSocietyWorkNo() ?? ''),
				$hidden ? $l->t('Not available.') : ($status === null ? '' : ($statuses[$status] ?? $status)),
				$duration === null ? '' : sprintf('%d:%02d', intdiv($duration, 60), $duration % 60),
				$item->getEncore() === true ? $l->t('Encore') : '',
			];
			if ($withRevisions) {
				$revision = $hidden ? null : ($revisions[$item->getId()] ?? null);
				$row[] = $revision === null ? '' : (string)$revision['number'];
				$row[] = $revision['valid_since'] ?? '';
			}
			$rows[] = $row;
		}
		return CatalogCsv::writeForPeople(array_shift($rows), $rows);
	}

	/**
	 * The file name of the song order: "Song order 2027-03-14 Spring
	 * concert.csv" in the language of the account (review of 29 December
	 * 2026, E2).
	 */
	public function songOrderFileName(int $eventId, IL10N $l): string {
		try {
			$event = $this->events->find($eventId);
		} catch (DoesNotExistException) {
			throw new NotFoundException('Not found.');
		}
		$parts = [$l->t('Song order'), (string)$event->getEventDate(), (string)$event->getTitle()];
		$name = implode(' ', array_filter(array_map('trim', $parts), fn (string $part): bool => $part !== ''));
		// No characters that file systems refuse, and not too long
		$name = trim((string)preg_replace('/[\x00-\x1F\x7F\/\\\\:*?"<>|]+/u', ' ', $name));
		return mb_substr((string)preg_replace('/\s+/u', ' ', $name), 0, 120) . '.csv';
	}

	/**
	 * The field "Arranger / text" divided for the song order: the names of
	 * segments with a role phrase for the text ("Text: Claudius") go to the
	 * lyricist, the other segments stay as they are with the arrangement.
	 * null where nothing goes.
	 *
	 * @return array{lyricist: ?string, arranger: ?string}
	 */
	public static function textAndArrangement(?string $field): array {
		$lyricists = [];
		$arrangement = [];
		foreach (ContributorPhrases::segments($field) as $segment) {
			[$phrase, $rest] = ContributorPhrases::split($segment);
			$roles = $phrase === null ? null : ContributorPhrases::rolesOf($phrase);
			if ($roles !== null && in_array('lyricist', $roles, true) && $rest !== '') {
				$lyricists[] = $rest;
				if ($roles === ['lyricist']) {
					continue;
				}
			}
			$arrangement[] = $segment;
		}
		return [
			'lyricist' => $lyricists === [] ? null : implode('; ', $lyricists),
			'arranger' => $arrangement === [] ? null : implode('; ', $arrangement),
		];
	}

	/**
	 * Names of the persons of a version per role, joined with "; ".
	 *
	 * @return array<string, string>
	 */
	private function namesByRole(int $versionId): array {
		$names = [];
		foreach ($this->contributions->findByVersion($versionId) as $contribution) {
			$personId = $contribution->getPersonId();
			// one query per person, not per contribution: the same composer stands in many pieces
			if (!array_key_exists($personId, $this->personNames)) {
				try {
					$this->personNames[$personId] = $this->persons->find($personId)->getName();
				} catch (DoesNotExistException) {
					$this->personNames[$personId] = null;
				}
			}
			if ($this->personNames[$personId] !== null) {
				$names[$contribution->getRole()][] = $this->personNames[$personId];
			}
		}
		return array_map(fn (array $list): string => implode('; ', $list), $names);
	}

	private function editable(int $eventId, string $uid): Event {
		$this->roles->requireRole($uid, self::PLANNERS);
		try {
			$event = $this->events->find($eventId);
		} catch (DoesNotExistException) {
			throw new NotFoundException('Not found.');
		}
		if ($event->getImported() === true || $event->getStatus() === 'sung') {
			throw new InvalidInputException('Performed or imported programmes are history and cannot be changed.');
		}
		if ($event->getStatus() === Event::CANCELLED) {
			throw new InvalidInputException('This concert is cancelled. Reopen it to change it.');
		}
		return $event;
	}

	/**
	 * @param array<array-key, mixed> $data
	 */
	private function assign(Event $event, array $data): void {
		foreach (Input::values($data) as $field => $value) {
			if (!in_array($field, self::EVENT_FIELDS, true)) {
				throw new InvalidInputException('Unknown field: %s', [$field]);
			}
			if ($field === 'is_public' || $field === 'board_agreed') {
				$event->setValue($field, Input::bool($value, $field));
				continue;
			}
			$text = Input::text($value, $field);
			if ($field === 'event_date' && $text !== null && !FieldValue::isDate($text)) {
				throw new InvalidInputException('"%s" needs a valid date (YYYY-MM-DD).', ['Date']);
			}
			if (($field === 'start_time' || $field === 'end_time') && $text !== null && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $text) !== 1) {
				throw new InvalidInputException('"%s" needs a valid time (HH:MM).', [$field === 'start_time' ? 'Start time' : 'End time']);
			}
			if (in_array($field, ['title', 'location', 'period'], true) && $text !== null && mb_strlen($text) > ($field === 'period' ? 32 : 500)) {
				throw new InvalidInputException('"%s" is too long.', [$field]);
			}
			$event->setValue($field, $text);
		}
	}

	/**
	 * A planned programme needs a title (imported ones may lack it).
	 */
	private static function requireTitle(Event $event): void {
		if (trim($event->getTitle() ?? '') === '') {
			throw new InvalidInputException('Please enter a title.');
		}
	}

	/**
	 * Checks start and end time and records the time zone they refer to:
	 * the Nextcloud time zone of the account that entered or changed them.
	 *
	 * @param bool $changed whether the time was entered or changed now
	 */
	private function checkTime(Event $event, bool $changed, string $uid): void {
		$start = $event->getStartTime();
		$end = $event->getEndTime();
		if ($start === null && $end === null) {
			$event->setTimeZone(null);
			return;
		}
		if ($event->getKind() !== Event::CONCERT) {
			throw new InvalidInputException('Only concerts have a time.');
		}
		if ($start === null) {
			throw new InvalidInputException('Please enter the start time, too.');
		}
		if ($end !== null && $end <= $start) {
			throw new InvalidInputException('The end time must be after the start time.');
		}
		if (!FieldValue::isDate((string)$event->getEventDate())) {
			throw new InvalidInputException('A time needs the date of the concert.');
		}
		if ($changed || $event->getTimeZone() === null) {
			$event->setTimeZone($this->timeZone->getTimeZone(false, $uid)->getName());
		}
	}

	private function renumber(int $eventId): void {
		foreach ($this->items->findByEvent($eventId) as $index => $item) {
			if ($item->getPosition() !== $index + 1) {
				$item->setPosition($index + 1);
				$this->items->update($item);
			}
		}
	}

	private function loadItem(int $itemId): EventItem {
		try {
			return $this->items->find($itemId);
		} catch (DoesNotExistException) {
			throw new NotFoundException('Not found.');
		}
	}

	private static function int(mixed $value, string $label, int $min, int $max): int {
		$int = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);
		if ($int === false) {
			throw new InvalidInputException('"%s" must be a whole number.', [$label]);
		}
		return $int;
	}
}
