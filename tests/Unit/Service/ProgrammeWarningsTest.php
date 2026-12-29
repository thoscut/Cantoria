<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Tests\Unit\Service;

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
use OCA\Cantoria\Service\AuditLog;
use OCA\Cantoria\Service\EventService;
use OCA\Cantoria\Service\RightsService;
use OCA\Cantoria\Service\Roles;
use OCA\Cantoria\Service\StateService;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IDateTimeZone;
use OCP\IDBConnection;
use OCP\IL10N;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The warnings of a programme (review of 29 December 2026): the copy that
 * is no longer in the shelf or must go back before the date (E4), and no
 * warning about the valid version for a work with a single version (P8).
 */
#[CoversClass(EventService::class)]
final class ProgrammeWarningsTest extends TestCase {
	/**
	 * Copies 31 to 34 of versions 21 to 24; works: 7 has versions 21 and 22
	 * (none valid), 8 has version 23 only, 9 has version 24 only. A version
	 * without a copy in the programme has copy 40 + its number in the shelf,
	 * unless it is one of the empty versions.
	 *
	 * @param array<int, array<string, mixed>> $copyValues copy id => values
	 * @param list<int> $emptyVersions versions without any copy
	 * @return array<int, list<string>> copy id => warnings
	 */
	private function warnings(array $copyValues, string $status = 'draft', array $emptyVersions = []): array {
		$result = [];
		foreach ($this->items($copyValues, $status, $emptyVersions) as $item) {
			$result[(int)$item['copy_id']] = EventService::warningTexts($item['warnings'], fn (string $text, array $parameters): string => vsprintf($text, $parameters));
		}
		return $result;
	}

	/**
	 * The items of detail(), see warnings().
	 *
	 * @param array<int, array<string, mixed>> $copyValues copy id => values
	 * @param list<int> $emptyVersions versions without any copy
	 * @return list<array<string, mixed>>
	 */
	private function items(array $copyValues, string $status = 'draft', array $emptyVersions = []): array {
		$event = Event::fromParams(['id' => 4, 'kind' => Event::CONCERT, 'title' => 'Frühlingskonzert', 'eventDate' => '2027-03-14', 'status' => $status]);
		$events = $this->createStub(EventMapper::class);
		$events->method('find')->willReturn($event);
		$workOf = [21 => 7, 22 => 7, 23 => 8, 24 => 9];
		$items = [];
		$copies = [];
		foreach ($copyValues as $copyId => $values) {
			$items[] = EventItem::fromParams(['id' => $copyId, 'eventId' => 4, 'position' => $copyId, 'copyId' => $copyId,
				'versionId' => $copyId - 10, 'workId' => $workOf[$copyId - 10], 'assignment' => EventItem::CERTAIN]);
			$copies[] = Copy::fromParams($values + ['id' => $copyId, 'versionId' => $copyId - 10, 'shelfmark' => '1-' . $copyId, 'status' => 'active']);
		}
		foreach (array_keys($workOf) as $versionId) {
			if (!isset($copyValues[$versionId + 10]) && !in_array($versionId, $emptyVersions, true)) {
				$copies[] = Copy::fromParams(['id' => $versionId + 20, 'versionId' => $versionId, 'shelfmark' => '1-' . ($versionId + 20), 'status' => 'active']);
			}
		}
		$itemMapper = $this->createStub(EventItemMapper::class);
		$itemMapper->method('findByEvent')->willReturn($items);
		$copyMapper = $this->createStub(CopyMapper::class);
		$copyMapper->method('findAll')->willReturn($copies);
		$versions = [];
		foreach ($workOf as $versionId => $workId) {
			$versions[$versionId] = WorkVersion::fromParams(['id' => $versionId, 'workId' => $workId, 'rightsStatus' => 'public_domain']);
		}
		$versionMapper = $this->createStub(WorkVersionMapper::class);
		$versionMapper->method('findAllById')->willReturn($versions);
		$works = [];
		foreach ([7, 8, 9] as $workId) {
			$works[$workId] = Work::fromParams(['id' => $workId, 'title' => 'Werk ' . $workId]);
		}
		$workMapper = $this->createStub(WorkMapper::class);
		$workMapper->method('findAllById')->willReturn($works);
		$rights = $this->createStub(RightsService::class);
		$rights->method('today')->willReturn('2027-01-10');
		$service = new EventService($this->createStub(IDBConnection::class), $events, $itemMapper, $copyMapper, $versionMapper, $workMapper,
			$this->createStub(LicenseMapper::class), $rights, $this->createStub(StateService::class), $this->createStub(AuditLog::class),
			$this->createStub(Roles::class), $this->createStub(ITimeFactory::class), $this->createStub(IDateTimeZone::class),
			$this->createStub(ContributionMapper::class), $this->createStub(PersonMapper::class));
		return $service->detail(4, 'carla')['items'];
	}

	public function testAWorkWithASingleVersionNeedsNoValidVersion(): void {
		self::assertSame([31 => ['No valid version chosen for this work.'], 33 => []], $this->warnings([31 => [], 33 => []]));
	}

	public function testTheDateIsWrittenAsTheLanguageWritesIt(): void {
		// review of 29 December 2026, round 3, E12, T11
		$l = $this->createStub(IL10N::class);
		$l->method('t')->willReturnCallback(fn (string $text, array $parameters): string => vsprintf($text, $parameters));
		$l->method('l')->willReturnCallback(fn (string $type, \DateTime $date, array $options): string
			=> $type . ' ' . $options['width'] . ' ' . $date->format('j.n.Y'));
		$texts = EventService::warningTexts([['Hired material: due back on %s, before the date of this programme.', ['2027-03-01']],
			['Shelf mark %s', ['2027']]], EventService::warningTranslator($l));
		self::assertSame(['Hired material: due back on date long 1.3.2027, before the date of this programme.', 'Shelf mark 2027'], $texts);
	}

	public function testAnEmptyVersionIsNoChoice(): void {
		// version 22 lost its copies (moved to another version): work 7 has one
		// version to sing from (review of 29 December 2026, round 3, K5)
		self::assertSame([31 => []], $this->warnings([31 => []], 'draft', [22]));
	}

	public function testTheProgrammeWarnsAboutTheCopyButBlocksNothing(): void {
		self::assertSame([
			33 => ['This copy is retired.'],
			34 => ['Hired material: due back on 2027-03-01, before the date of this programme.'],
		], $this->warnings([33 => ['status' => 'retired'], 34 => ['hiredFrom' => 'Verlag', 'returnDate' => '2027-03-01']]));
		self::assertSame([33 => ['Hired material has been returned: hire it again for this programme.'], 34 => ['This copy is lent.']],
			$this->warnings([33 => ['status' => 'retired', 'hiredFrom' => 'Verlag', 'returnDate' => '2026-06-01'], 34 => ['status' => 'lent']]),
			'returned hired material is hired again, not looked for (review of 29 December 2026, round 2, E3)');
		self::assertSame([33 => ['This copy is missing.'], 34 => []],
			$this->warnings([33 => ['status' => 'missing'], 34 => ['hiredFrom' => 'Verlag', 'returnDate' => '2027-03-14']]), 'back on the day itself is in time');
		self::assertSame([33 => [], 34 => []], $this->warnings([33 => ['status' => 'retired'], 34 => ['returnDate' => '2027-03-01']], 'sung'),
			'a programme that was sung is history');
	}

	public function testTheBinderListGetsTheNumberOfCopiesAndTheReturnDate(): void {
		$item = $this->items([34 => ['originalsCount' => 30, 'copiesCount' => 5, 'returnDate' => '2027-04-01']])[0];
		self::assertSame([30, 5, '2027-04-01'], [$item['originals_count'], $item['copies_count'], $item['return_date']],
			'review of 29 December 2026, round 2, E12');
	}
}
