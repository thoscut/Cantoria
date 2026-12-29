<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Tests\Unit\Service;

use OCA\Cantoria\Db\ArchiveFileMapper;
use OCA\Cantoria\Db\Copy;
use OCA\Cantoria\Db\CopyMapper;
use OCA\Cantoria\Db\Event;
use OCA\Cantoria\Db\EventItemMapper;
use OCA\Cantoria\Db\EventMapper;
use OCA\Cantoria\Db\ExcerptLink;
use OCA\Cantoria\Db\ExcerptLinkMapper;
use OCA\Cantoria\Db\LicenseMapper;
use OCA\Cantoria\Db\ProposalMapper;
use OCA\Cantoria\Db\Work;
use OCA\Cantoria\Db\WorkMapper;
use OCA\Cantoria\Db\WorkVersion;
use OCA\Cantoria\Db\WorkVersionMapper;
use OCA\Cantoria\Service\AuditLog;
use OCA\Cantoria\Service\DueService;
use OCA\Cantoria\Service\LinkService;
use OCA\Cantoria\Service\LinkTokens;
use OCA\Cantoria\Service\Modules;
use OCA\Cantoria\Service\ReleaseListService;
use OCA\Cantoria\Service\RepertoireService;
use OCA\Cantoria\Service\RightsPolicy;
use OCA\Cantoria\Service\RightsService;
use OCA\Cantoria\Service\Roles;
use OCA\Cantoria\Service\ScanService;
use OCA\Cantoria\Service\ScoreService;
use OCA\Cantoria\Service\TaskService;
use OCA\Cantoria\Service\ValidVersionRule;
use OCA\Cantoria\Tests\Unit\Support\FakeCrypto;
use OCA\Cantoria\Tests\Unit\Support\ModuleSwitches;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IUserManager;
use OCP\Security\ISecureRandom;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * The start page "due" (and so the dashboard widget): concerts with a
 * deadline for the roles the notifications go to, hired material to return
 * and the links the account may extend that end soon or ended, each only
 * for the modules that are on.
 */
#[CoversClass(DueService::class)]
#[UsesClass(LinkService::class)]
#[UsesClass(ValidVersionRule::class)]
#[UsesClass(RightsPolicy::class)]
#[UsesClass(LinkTokens::class)]
#[UsesClass(ExcerptLink::class)]
final class DueServiceTest extends TestCase {
	use ModuleSwitches;

	private const TODAY = '2026-10-22';

	/**
	 * @param list<string> $roles
	 * @param list<string> $off modules switched off
	 * @param list<Copy> $copies
	 * @param list<ExcerptLink> $links
	 * @param array<int, WorkVersion> $versions
	 * @param array<int, Work> $works
	 */
	private function service(array $roles, array $off = [], ?TaskService $tasks = null, array $copies = [], array $links = [],
		array $versions = [], array $works = []): DueService {
		$roleService = $this->createStub(Roles::class);
		$roleService->method('rolesOf')->willReturn($roles);
		$roleService->method('hasAnyRole')->willReturnCallback(fn (string $uid, array $allowed): bool => array_intersect($roles, $allowed) !== []);
		$rights = $this->createStub(RightsService::class);
		$rights->method('today')->willReturn(self::TODAY);
		$events = $this->createStub(EventMapper::class);
		$events->method('findByKind')->willReturn([
			self::concert(1, '2026-12-31'),                       // 70 days: 10 weeks
			self::concert(2, '2026-11-20'),                       // 29 days: 6 weeks
			self::concert(3, '2026-10-01'),                       // past, not confirmed
			self::concert(4, '2026-10-01', 'sung'),               // past, confirmed
			self::concert(5, '2026-11-20', Event::CANCELLED),     // cancelled
			self::concert(6, '2026-11-20', 'fixed', true),        // imported history
			self::concert(7, '2027-06-01'),                       // far ahead
		]);
		if ($tasks === null) {
			$tasks = $this->createStub(TaskService::class);
			$tasks->method('forUser')->willReturn([['id' => 4, 'copy_id' => 35, 'status' => 'open']]);
		}
		$proposals = $this->createStub(ProposalMapper::class);
		$proposals->method('countOpen')->willReturn(2);
		$copyMapper = $this->createStub(CopyMapper::class);
		$copyMapper->method('countReturnDue')->willReturnCallback(fn (string $until): int => count(array_filter($copies,
			fn (Copy $copy): bool => $copy->getReturnDate() !== null && $copy->getReturnDate() <= $until && $copy->getStatus() !== 'retired')));
		$copyMapper->method('findAll')->willReturn($copies);
		$versionMapper = $this->createStub(WorkVersionMapper::class);
		$versionMapper->method('findAllById')->willReturn($versions);
		$workMapper = $this->createStub(WorkMapper::class);
		$workMapper->method('findAllById')->willReturn($works);
		return new DueService($roleService, $tasks, $proposals,
			$this->createStub(ReleaseListService::class), $this->createStub(LicenseMapper::class), $versionMapper,
			$workMapper, $rights, $this->createStub(RepertoireService::class), $this->createStub(EventItemMapper::class),
			$events, $this->modulesWithout($off), $copyMapper, $this->linkService($links, $roleService, $rights));
	}

	/**
	 * The real list of links (LinkService::active) over the given links, all
	 * of copy 1 of version 11: the card counts in what the view "Links" shows.
	 *
	 * @param list<ExcerptLink> $links
	 */
	private function linkService(array $links, Roles $roles, RightsService $rights): LinkService {
		$mapper = $this->createStub(ExcerptLinkMapper::class);
		$mapper->method('findByCopy')->willReturn($links);
		$copy = new Copy();
		$copy->setId(1);
		$copy->setVersionId(11);
		$copies = $this->createStub(CopyMapper::class);
		$copies->method('findAll')->willReturn([$copy]);
		$version = new WorkVersion();
		$version->setId(11);
		$versions = $this->createStub(WorkVersionMapper::class);
		$versions->method('findAllById')->willReturn([11 => $version]);
		$random = $this->createStub(ISecureRandom::class);
		$random->method('generate')->willReturn('abcdefghijABCDEFGHIJ0123456789xy');
		return new LinkService($mapper, $copies, $versions, $this->createStub(ArchiveFileMapper::class), $this->createStub(ScoreService::class),
			new RightsPolicy($roles, $rights, $this->createStub(LicenseMapper::class)), $rights, $this->createStub(AuditLog::class), $roles,
			$this->createStub(IUserManager::class), new LinkTokens(new FakeCrypto(), $random), $this->createStub(ITimeFactory::class),
			$this->createStub(Modules::class), $this->createStub(ScanService::class));
	}

	/** An internal link made on 1 October 2026. */
	private static function link(int $id, string $expires, string $creator = 'carla'): ExcerptLink {
		$link = new ExcerptLink();
		$link->setId($id);
		$link->setCopyId(1);
		$link->setCircle(ExcerptLink::CIRCLE_INTERNAL);
		$link->setCreatedBy($creator);
		$link->setExpires($expires);
		$link->setCreated((int)strtotime('2026-10-01 12:00:00'));
		return $link;
	}

	private static function concert(int $id, string $date, string $status = 'draft', bool $imported = false): Event {
		$event = new Event();
		$event->setId($id);
		$event->setKind(Event::CONCERT);
		$event->setTitle('Konzert ' . $id);
		$event->setEventDate($date);
		$event->setStatus($status);
		$event->setImported($imported);
		return $event;
	}

	public function testTheConductorSeesDeadlinesAndConcertsToConfirm(): void {
		$concerts = $this->service([Roles::CONDUCTOR])->forUser('carla')['concerts'];
		self::assertSame([
			['id' => 3, 'title' => 'Konzert 3', 'date' => '2026-10-01', 'stage' => 'confirm', 'label' => 'Confirm what was sung'],
			['id' => 2, 'title' => 'Konzert 2', 'date' => '2026-11-20', 'stage' => '6', 'label' => 'Prepare the concert binders'],
			['id' => 1, 'title' => 'Konzert 1', 'date' => '2026-12-31', 'stage' => '10', 'label' => 'Fix the programme and the valid versions'],
		], $concerts);
	}

	public function testTheLibrarianSeesTheDeadlinesAndConcertsToConfirm(): void {
		$concerts = $this->service([Roles::LIBRARIAN])->forUser('lena')['concerts'];
		self::assertSame([3, 2, 1], array_column($concerts, 'id'), 'review of 29 December 2026, E2');
	}

	public function testNothingOfASwitchedOffModule(): void {
		$all = $this->service([Roles::CONDUCTOR, Roles::LIBRARIAN])->forUser('carla');
		self::assertNotSame([], $all['concerts']);
		self::assertContains('proposals', array_column($all['cards'], 'key'));

		$due = $this->service([Roles::CONDUCTOR, Roles::LIBRARIAN], ['concerts', 'proposals'])->forUser('carla');
		self::assertSame([], $due['concerts']);
		self::assertNotContains('proposals', array_column($due['cards'], 'key'));
		self::assertContains('tasks_open', array_column($due['cards'], 'key'), 'the other cards stay');
	}

	public function testTasksAreNotReadWithoutTheModule(): void {
		$tasks = $this->createMock(TaskService::class);
		$tasks->expects(self::never())->method('forUser');
		$due = $this->service([Roles::CONDUCTOR], ['tasks'], $tasks)->forUser('carla');
		self::assertSame([], $due['tasks']);
		self::assertNotContains('tasks_open', array_column($due['cards'], 'key'));
	}

	/**
	 * The start page counts as the concert page warns: a work with one
	 * version needs no valid version (review of 29 December 2026, round 2, P8).
	 */
	public function testOnlyWorksWithSeveralVersionsNeedAValidVersion(): void {
		$works = [];
		foreach ([1, 2, 3] as $id) {
			$works[$id] = new Work();
			$works[$id]->setId($id);
			$works[$id]->setRepertoireImport('aktuell');
		}
		$versions = [];
		$copies = [];
		// work 1: one version and one left empty (round 3, K5); work 2: two, none valid; work 3: two, one valid
		foreach ([11 => [1, false], 12 => [1, false], 21 => [2, false], 22 => [2, false], 31 => [3, true], 32 => [3, false]] as $id => [$work, $valid]) {
			$versions[$id] = new WorkVersion();
			$versions[$id]->setId($id);
			$versions[$id]->setWorkId($work);
			$versions[$id]->setValidSince($valid ? '2026-01-01' : null);
			if ($id !== 12) {
				$copies[] = Copy::fromParams(['id' => $id, 'versionId' => $id, 'status' => 'active']);
			}
		}
		$cards = $this->service([Roles::CONDUCTOR], copies: $copies, versions: $versions, works: $works)->forUser('carla')['cards'];
		$valid = array_values(array_filter($cards, fn (array $card): bool => $card['key'] === 'valid_missing'));
		self::assertSame(1, $valid[0]['count'] ?? null, 'only work 2');
		self::assertFalse(ValidVersionRule::needsChoice(null));
	}

	public function testOtherRolesSeeNoConcerts(): void {
		self::assertSame([], $this->service([Roles::READER, Roles::OPERATIONS, Roles::CONTRIBUTOR])->forUser('rolf')['concerts']);
	}

	public function testTheLibrarianSeesHiredMaterialToReturn(): void {
		$copy = function (?string $returnDate, string $status = 'active'): Copy {
			$copy = new Copy();
			$copy->setReturnDate($returnDate);
			$copy->setStatus($status);
			return $copy;
		};
		// overdue, within 30 days, later, none, retired (returned)
		$copies = [$copy('2026-10-01'), $copy('2026-11-20'), $copy('2027-02-01'), $copy(null), $copy('2026-10-01', 'retired')];
		$cards = $this->service([Roles::LIBRARIAN], [], null, $copies)->forUser('lena')['cards'];
		self::assertContains(['key' => 'hired_return', 'count' => 2, 'label' => 'Hired material to return'], $cards);
		self::assertNotContains('hired_return', array_column($this->service([Roles::CONDUCTOR], [], null, $copies)->forUser('carla')['cards'], 'key'));
		self::assertNotContains('hired_return', array_column($this->service([Roles::LIBRARIAN])->forUser('lena')['cards'], 'key'));
	}

	public function testLinksTheAccountMayExtendThatEndSoonOrEnded(): void {
		$revoked = self::link(6, '2026-10-25');
		$revoked->setRevoked(1);
		$links = [
			self::link(1, '2026-10-25'),            // ends in 3 days
			self::link(2, '2026-10-29'),            // ends in 7 days
			self::link(3, '2026-10-30'),            // ends in 8 days: not soon
			self::link(4, '2026-09-23'),            // ended 29 days ago
			self::link(5, '2026-09-21'),            // ended 31 days ago: no longer in the view "Links"
			$revoked,                               // revoked: cannot be extended
			self::link(7, '2026-10-25', 'anna'),    // of somebody else
			self::link(8, self::TODAY, 'anna'),     // of somebody else, ends today
		];
		$card = fn (array $roles, array $off = []): array => array_values(array_filter(
			$this->service($roles, $off, null, [], $links)->forUser('carla')['cards'], fn (array $card): bool => $card['key'] === 'links_ending'));

		self::assertSame([['key' => 'links_ending', 'count' => 3, 'label' => 'Links ending or ended']], $card([Roles::CONDUCTOR]),
			'the own links: ending within 7 days, or ended within 30 days');
		self::assertSame(5, $card([Roles::LIBRARIAN])[0]['count'], 'the catalog librarian extends the links of everybody');
		self::assertSame(3, $card([Roles::OPERATIONS])[0]['count']);
		self::assertSame([], $card([Roles::READER]), 'a role that extends no links, even for its own links of earlier');
		self::assertSame([], $card([Roles::CONTRIBUTOR]));
		self::assertSame([], $card([Roles::CONDUCTOR], ['excerpt_links']), 'not without the module of the links');
		self::assertSame([], $card([Roles::CONDUCTOR], ['score_viewer']), 'nor without a module it needs');
	}

	public function testNoCardWithoutLinksToExtend(): void {
		$links = [self::link(1, '2026-10-30'), self::link(2, '2026-10-25', 'anna')];
		self::assertNotContains('links_ending', array_column($this->service([Roles::CONDUCTOR], [], null, [], $links)->forUser('carla')['cards'], 'key'));
	}

	public function testTheListOfLinksIsNotReadWithoutTheRoleOrTheModule(): void {
		$links = $this->createMock(ExcerptLinkMapper::class);
		$links->expects(self::never())->method('findByCopy');
		$none = $this->createStub(Roles::class);
		$rights = $this->createStub(RightsService::class);
		$rights->method('today')->willReturn(self::TODAY);
		$linkService = new LinkService($links, $this->createStub(CopyMapper::class), $this->createStub(WorkVersionMapper::class),
			$this->createStub(ArchiveFileMapper::class), $this->createStub(ScoreService::class),
			new RightsPolicy($none, $rights, $this->createStub(LicenseMapper::class)), $rights, $this->createStub(AuditLog::class), $none,
			$this->createStub(IUserManager::class), new LinkTokens(new FakeCrypto(), $this->createStub(ISecureRandom::class)),
			$this->createStub(ITimeFactory::class), $this->createStub(Modules::class), $this->createStub(ScanService::class));
		foreach ([[[Roles::READER], []], [[Roles::CONDUCTOR], ['excerpt_links']]] as [$of, $off]) {
			$roles = $this->createStub(Roles::class);
			$roles->method('rolesOf')->willReturn($of);
			$due = new DueService($roles, $this->createStub(TaskService::class), $this->createStub(ProposalMapper::class),
				$this->createStub(ReleaseListService::class), $this->createStub(LicenseMapper::class), $this->createStub(WorkVersionMapper::class),
				$this->createStub(WorkMapper::class), $rights, $this->createStub(RepertoireService::class), $this->createStub(EventItemMapper::class),
				$this->createStub(EventMapper::class), $this->modulesWithout($off), $this->createStub(CopyMapper::class), $linkService);
			self::assertSame([], $due->forUser('carla')['cards']);
		}
	}
}
