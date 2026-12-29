<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Tests\Unit\Service;

use OCA\Cantoria\Db\ArchiveFileMapper;
use OCA\Cantoria\Db\ContributionMapper;
use OCA\Cantoria\Db\Copy;
use OCA\Cantoria\Db\CopyMapper;
use OCA\Cantoria\Db\PersonMapper;
use OCA\Cantoria\Db\WorkMapper;
use OCA\Cantoria\Db\WorkVersion;
use OCA\Cantoria\Db\WorkVersionMapper;
use OCA\Cantoria\Exception\InvalidInputException;
use OCA\Cantoria\Exception\NotFoundException;
use OCA\Cantoria\Service\AppSettings;
use OCA\Cantoria\Service\AuditLog;
use OCA\Cantoria\Service\CopyAssistantService;
use OCA\Cantoria\Service\RightsService;
use OCA\Cantoria\Service\Roles;
use OCP\AppFramework\Db\DoesNotExistException;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IAppConfig;
use OCP\IDBConnection;
use OCP\IL10N;
use OCP\IUserManager;
use OCP\L10N\IFactory;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * "Further copy of this version" in "New piece" (review of 29 December 2026,
 * E1/K2): the copy goes to an existing version, without a new, empty work.
 */
#[CoversClass(CopyAssistantService::class)]
final class FurtherCopyTest extends TestCase {
	private const DATA = ['title_source' => 'Cover', 'accession_date' => '2026-12-01', 'origin' => 'Purchase', 'version_id' => 7];

	public function testAFurtherCopyGoesToTheExistingVersion(): void {
		$version = new WorkVersion();
		$version->setId(7);
		$version->setWorkId(3);
		$version->setNotes('Old note');
		$versions = $this->createMock(WorkVersionMapper::class);
		$versions->method('find')->with(7)->willReturn($version);
		$versions->expects(self::never())->method('insert');
		$versions->expects(self::once())->method('update')->willReturnArgument(0);
		$works = $this->createMock(WorkMapper::class);
		$works->expects(self::never())->method('insert');
		$copies = $this->createMock(CopyMapper::class);
		$copies->method('findAll')->willReturn([]);
		$copies->expects(self::once())->method('insert')->willReturnCallback(function (Copy $copy): Copy {
			$copy->setId(11);
			return $copy;
		});

		$result = $this->service($versions, $works, $copies)->create(self::DATA, null, 'librarian');

		self::assertSame(7, $result['versionId']);
		self::assertSame(3, $result['workId']);
		self::assertSame('1-1', $result['shelfmark']);
		self::assertSame("Old note\n1-1: Accession on 2026-12-01 from: Purchase", $version->getNotes());
	}

	public function testAnUnknownVersionIsRefused(): void {
		$versions = $this->createStub(WorkVersionMapper::class);
		$versions->method('find')->willThrowException(new DoesNotExistException(''));
		$this->expectException(NotFoundException::class);
		$this->service($versions, $this->createStub(WorkMapper::class), $this->createStub(CopyMapper::class))
			->create(self::DATA, null, 'librarian');
	}

	public function testAPreservationCopyGetsNoFurtherCopy(): void {
		// The new copy would become a preservation copy too and vanish for the
		// singers, also a bought print (review of 29 December 2026, round 3, E3/T4).
		$version = new WorkVersion();
		$version->setId(7);
		$version->setWorkId(3);
		$version->setPreservationCopy(true);
		$versions = $this->createMock(WorkVersionMapper::class);
		$versions->method('find')->willReturn($version);
		$versions->expects(self::never())->method('update');
		$copies = $this->createMock(CopyMapper::class);
		$copies->expects(self::never())->method('insert');
		$this->expectException(InvalidInputException::class);
		$this->expectExceptionMessage('An internal preservation copy gets no further copies. Enter the new copy as a new piece.');
		$this->service($versions, $this->createStub(WorkMapper::class), $copies)->create(self::DATA, null, 'librarian');
	}

	/**
	 * @return iterable<string, array{0: string, 1: string}>
	 */
	public static function fieldsOfTheVersion(): iterable {
		yield 'rights status' => ['rights_status', 'Rights status'];
		yield 'kind of version' => ['version_kind', 'Kind of version'];
		yield 'arranger' => ['arranger_text', 'Arranger / lyrics'];
		yield 'publisher' => ['publisher', 'Publisher / order no.'];
	}

	#[DataProvider('fieldsOfTheVersion')]
	public function testFieldsOfTheVersionAreRefusedNotDropped(string $field, string $label): void {
		$version = new WorkVersion();
		$version->setId(7);
		$version->setWorkId(3);
		$versions = $this->createMock(WorkVersionMapper::class);
		$versions->method('find')->willReturn($version);
		$versions->expects(self::never())->method('update');
		$value = $field === 'rights_status' ? 'protected' : ($field === 'version_kind' ? 'arrangement' : 'Someone');
		try {
			$this->service($versions, $this->createStub(WorkMapper::class), $this->createStub(CopyMapper::class))
				->create(self::DATA + [$field => $value], null, 'librarian');
			self::fail('refused');
		} catch (InvalidInputException $e) {
			self::assertSame('"%s" belongs to the version and cannot be given for a further copy.', $e->getMessage());
			self::assertSame([$label], $e->getParameters());
		}
	}

	public function testEmptyFieldsOfTheVersionAreFine(): void {
		$version = new WorkVersion();
		$version->setId(7);
		$version->setWorkId(3);
		$versions = $this->createStub(WorkVersionMapper::class);
		$versions->method('find')->willReturn($version);
		$versions->method('update')->willReturnArgument(0);
		$copies = $this->createStub(CopyMapper::class);
		$copies->method('findAll')->willReturn([]);
		$copies->method('insert')->willReturnCallback(function (Copy $copy): Copy {
			$copy->setId(11);
			return $copy;
		});
		$result = $this->service($versions, $this->createStub(WorkMapper::class), $copies)
			->create(self::DATA + ['publisher' => '', 'arranger_text' => null], null, 'librarian');
		self::assertSame(7, $result['versionId']);
	}

	private function service(WorkVersionMapper $versions, WorkMapper $works, CopyMapper $copies): CopyAssistantService {
		$rights = $this->createStub(RightsService::class);
		$rights->method('today')->willReturn('2026-12-29');
		$l = $this->createStub(IL10N::class);
		$l->method('t')->willReturnCallback(fn (string $text, array $params = []): string => vsprintf($text, $params));
		$factory = $this->createStub(IFactory::class);
		$factory->method('get')->willReturn($l);
		return new CopyAssistantService($this->createStub(IDBConnection::class), $works, $versions, $copies,
			$this->createStub(ArchiveFileMapper::class), $this->createStub(ContributionMapper::class), $this->createStub(PersonMapper::class),
			$this->createStub(AppSettings::class), $this->createStub(AuditLog::class), $this->createStub(Roles::class), $rights,
			$this->createStub(IAppConfig::class), $this->createStub(IUserManager::class), $factory, $this->createStub(ITimeFactory::class));
	}
}
