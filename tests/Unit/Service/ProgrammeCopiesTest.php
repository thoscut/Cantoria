<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Tests\Unit\Service;

use OCA\Cantoria\Db\ArchiveFile;
use OCA\Cantoria\Db\ArchiveFileMapper;
use OCA\Cantoria\Db\Copy;
use OCA\Cantoria\Db\CopyMapper;
use OCA\Cantoria\Db\EventItem;
use OCA\Cantoria\Service\ProgrammeCopies;
use OCA\Cantoria\Service\RightsPolicy;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Which copy stands for an item without a copy: the first with a score,
 * copies of the kind "Preservation copy" last (review of 29 December 2026, T15).
 */
#[CoversClass(ProgrammeCopies::class)]
final class ProgrammeCopiesTest extends TestCase {
	/**
	 * @param array<int, string> $kinds copy id => kind, in the order of the mapper
	 * @param list<int> $withScore copies that have a MusicXML file
	 */
	private function service(array $kinds, array $withScore): ProgrammeCopies {
		$copies = $this->createStub(CopyMapper::class);
		$copies->method('findByVersion')->willReturn(array_map(function (int $id, string $kind): Copy {
			$copy = new Copy();
			$copy->setId($id);
			$copy->setVersionId(7);
			$copy->setKind($kind);
			return $copy;
		}, array_keys($kinds), array_values($kinds)));
		$files = $this->createStub(ArchiveFileMapper::class);
		$files->method('findByCopy')->willReturnCallback(function (int $copyId) use ($withScore): array {
			if (!in_array($copyId, $withScore, true)) {
				return [];
			}
			$file = new ArchiveFile();
			$file->setRole('musicxml');
			$file->setType('musicxml');
			$file->setName('score.musicxml');
			$file->setFound(true);
			return [$file];
		});
		return new ProgrammeCopies($copies, $files);
	}

	private static function item(): EventItem {
		$item = new EventItem();
		$item->setVersionId(7);
		return $item;
	}

	public function testAPreservationCopyIsTakenOnlyWhenNoOtherCopyHasAScore(): void {
		$preservation = RightsPolicy::PRESERVATION_COPY_KIND;
		self::assertSame(2, $this->service([1 => $preservation, 2 => 'original'], [1, 2])->copyOf(self::item())?->getId());
		self::assertSame(1, $this->service([1 => $preservation, 2 => 'original'], [1])->copyOf(self::item())?->getId(), 'the only one with a score');
		self::assertSame(2, $this->service([1 => $preservation, 2 => 'original'], [])->copyOf(self::item())?->getId(), 'none has a score');
	}
}
