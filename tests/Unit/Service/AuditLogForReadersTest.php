<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Tests\Unit\Service;

use OCA\Cantoria\Db\AuditEntry;
use OCA\Cantoria\Service\AuditLog;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Practice audio files recorded without an account give away neither their
 * place among the other entries (id) nor the moment they come in (entries of
 * the current day are held back). Review of 29 December 2026, round 3, T2.
 */
#[CoversClass(AuditLog::class)]
final class AuditLogForReadersTest extends TestCase {
	/** 22 October 2026, 14:00 UTC */
	private const NOW = 1761141600;
	private const TODAY = self::NOW - self::NOW % 86400;

	private static function entry(int $id, ?string $uid, string $action, int $time): AuditEntry {
		$entry = new AuditEntry();
		$entry->setId($id);
		$entry->setOperation(bin2hex(random_bytes(16)));
		$entry->setUserId($uid);
		$entry->setAction($action);
		$entry->setTime($time);
		return $entry;
	}

	public function testPracticeAudioOfTheCurrentDayIsHeldBack(): void {
		$entries = [
			self::entry(12, 'librarian', 'changed', self::NOW - 60),
			self::entry(11, null, 'practice_audio', self::TODAY),
			self::entry(10, 'librarian', 'changed', self::NOW - 120),
		];
		self::assertSame([12, 10], array_map(static fn (AuditEntry $entry): int => $entry->getId(), AuditLog::forReaders($entries, self::NOW)));
	}

	public function testPracticeAudioOfEarlierDaysIsShownWithoutItsId(): void {
		$entries = [
			self::entry(8, null, 'practice_audio', self::TODAY - 86400),
			self::entry(7, null, 'practice_audio', self::TODAY - 86400),
		];
		$shown = AuditLog::forReaders($entries, self::NOW);
		self::assertCount(2, $shown);
		foreach ($shown as $entry) {
			self::assertLessThan(0, $entry->getId(), 'no id that tells the order');
			self::assertSame($entry->getId(), $entry->jsonSerialize()['id']);
		}
		self::assertNotSame($shown[0]->getId(), $shown[1]->getId(), 'still usable as a key');
	}

	public function testOtherEntriesKeepIdAndDay(): void {
		$entries = [
			self::entry(5, 'conductor', 'practice_audio', self::NOW - 30),
			self::entry(4, null, 'changed', self::TODAY),
		];
		self::assertSame([5, 4], array_map(static fn (AuditEntry $entry): int => $entry->getId(), AuditLog::forReaders($entries, self::NOW)));
	}
}
