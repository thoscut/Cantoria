<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Tests\Unit\Service;

use OCA\Cantoria\Db\Contribution;
use OCA\Cantoria\Db\ContributionMapper;
use OCA\Cantoria\Db\CopyMapper;
use OCA\Cantoria\Db\Event;
use OCA\Cantoria\Db\EventItem;
use OCA\Cantoria\Db\EventItemMapper;
use OCA\Cantoria\Db\EventMapper;
use OCA\Cantoria\Db\LicenseMapper;
use OCA\Cantoria\Db\Person;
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
 * The song order like the music report of GEMA (milestone 0.11): the event
 * first, composer, lyricist and arranger in columns of their own, work number
 * and rights status.
 */
#[CoversClass(EventService::class)]
final class SongOrderTest extends TestCase {
	public function testTheSongOrderSeparatesTheRolesAndNamesTheEvent(): void {
		$event = new Event();
		$event->setId(1);
		$event->setTitle('Adventskonzert');
		$event->setEventDate('2026-12-06');
		$event->setStartTime('17:00');
		$event->setLocation('St. Marien');
		$events = $this->createStub(EventMapper::class);
		$events->method('find')->willReturn($event);
		$items = [];
		foreach ([[1, 3, false], [2, 4, false], [3, 3, true]] as [$position, $versionId, $struck]) {
			$item = new EventItem();
			$item->setId($position);
			$item->setPosition($position);
			$item->setVersionId($versionId);
			$item->setWorkId(7);
			$item->setStruck($struck);
			$item->setDuration($position === 1 ? 185 : null);
			$items[] = $item;
		}
		$itemMapper = $this->createStub(EventItemMapper::class);
		$itemMapper->method('findByEvent')->willReturn($items);
		$work = new Work();
		$work->setId(7);
		$work->setTitle('Es kommt ein Schiff');
		$work->setComposer('trad.');
		$works = $this->createStub(WorkMapper::class);
		$works->method('findAllById')->willReturn([7 => $work]);
		$versions = [];
		foreach ([3 => 'protected', 4 => 'public_domain'] as $id => $status) {
			$version = new WorkVersion();
			$version->setId($id);
			$version->setWorkId(7);
			$version->setRightsStatus($status);
			$version->setArrangerText($id === 4 ? 'Satz: M. Praetorius; Text: M. Claudius' : null);
			$version->setSocietyWorkNo($id === 3 ? '1234567-001' : null);
			$versions[$id] = $version;
		}
		$versionMapper = $this->createStub(WorkVersionMapper::class);
		$versionMapper->method('findAllById')->willReturn($versions);
		$contributions = [];
		foreach ([['composer', 1], ['lyricist', 2], ['arranger', 3], ['arranger', 4]] as [$role, $personId]) {
			$contribution = new Contribution();
			$contribution->setRole($role);
			$contribution->setPersonId($personId);
			$contributions[] = $contribution;
		}
		$contributionMapper = $this->createStub(ContributionMapper::class);
		$contributionMapper->method('findByVersion')->willReturnCallback(fn (int $id): array => $id === 3 ? $contributions : []);
		$persons = $this->createStub(PersonMapper::class);
		$persons->method('find')->willReturnCallback(function (int $id): Person {
			$person = new Person();
			$person->setName(['', 'Traditionell', 'Daniel Sudermann', 'A. Satz', 'B. Satz'][$id]);
			return $person;
		});
		$rights = $this->createStub(RightsService::class);
		$rights->method('today')->willReturn('2026-10-27');
		$l = $this->createStub(IL10N::class);
		$l->method('t')->willReturnCallback(fn (string $text): string => $text === 'Lyricist' ? 'Text' : $text);
		$service = new EventService($this->createStub(IDBConnection::class), $events, $itemMapper, $this->createStub(CopyMapper::class),
			$versionMapper, $works, $this->createStub(LicenseMapper::class), $rights, $this->createStub(StateService::class),
			$this->createStub(AuditLog::class), $this->createStub(Roles::class), $this->createStub(ITimeFactory::class),
			$this->createStub(IDateTimeZone::class), $contributionMapper, $persons);

		$csv = $service->songOrderCsv(1, 'carla', $l);
		$rows = array_map(fn (string $line): array => str_getcsv($line, ';', '"', ''), explode("\r\n", trim(substr($csv, 3))));
		self::assertSame([['Event', 'Adventskonzert'], ['Date', '2026-12-06'], ['Start', '17:00'], ['Location', 'St. Marien'],
			['Status', 'Draft, programme not fixed yet'], [null]],
			array_slice($rows, 0, 6), 'the data of the event first, and whether it is the plan (E2)');
		// all four states (review of 29 December 2026, round 2, E2)
		foreach (['fixed' => 'Programme fixed, not yet confirmed as sung', 'sung' => 'Confirmed as sung', Event::CANCELLED => 'Cancelled'] as $status => $line) {
			$event->setStatus($status);
			$status5 = str_getcsv(explode("\r\n", substr($service->songOrderCsv(1, 'carla', $l), 3))[4], ';', '"', '');
			self::assertSame(['Status', $line], $status5, $status);
		}
		$event->setStatus('draft');
		self::assertSame(['Position', 'Shelf mark', 'Title', 'Composer', 'Text', 'Arranger', 'Publisher', 'Work number (GEMA)', 'Rights status',
			'Duration', 'Note'], $rows[6], 'headers in the language of the account');
		self::assertSame(['1', '', 'Es kommt ein Schiff', 'Traditionell', 'Daniel Sudermann', 'A. Satz; B. Satz', '', '1234567-001', 'Protected', '3:05', ''],
			$rows[7], 'the roles from the register of persons');
		self::assertSame(['2', '', 'Es kommt ein Schiff', 'trad.', 'M. Claudius', 'Satz: M. Praetorius', '', '', 'Public domain', '', ''], $rows[8],
			'else the text fields, divided by their role phrases (E1)');
		self::assertCount(9, $rows, 'struck pieces are left out');

		self::assertSame('Song order 2026-12-06 Adventskonzert.csv', $service->songOrderFileName(1, $l), 'date and title (E2)');
		$event->setTitle('Konzert: Bach/Händel?');
		self::assertSame('Song order 2026-12-06 Konzert Bach Händel.csv', $service->songOrderFileName(1, $l), 'no characters file systems refuse');
	}

	public function testTheFieldArrangerAndTextIsDividedByItsRolePhrases(): void {
		self::assertSame(['lyricist' => 'Claudius', 'arranger' => 'Satz: Müller'], EventService::textAndArrangement('Satz: Müller; Text: Claudius'));
		self::assertSame(['lyricist' => null, 'arranger' => 'M. Praetorius'], EventService::textAndArrangement('M. Praetorius'), 'without a phrase it stays');
		self::assertSame(['lyricist' => 'K. Wolf', 'arranger' => 'Text und Satz: K. Wolf'], EventService::textAndArrangement('Text und Satz: K. Wolf'),
			'a person with two roles stands in both columns');
		self::assertSame(['lyricist' => null, 'arranger' => 'Deutscher Text: B. Weise'], EventService::textAndArrangement('Deutscher Text: B. Weise'),
			'a translation stays with the arrangement');
		self::assertSame(['lyricist' => null, 'arranger' => null], EventService::textAndArrangement(null));
	}
}
