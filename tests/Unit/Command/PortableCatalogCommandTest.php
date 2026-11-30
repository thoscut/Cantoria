<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Tests\Unit\Command;

use OCA\Cantoria\Command\PortableCatalog;
use OCA\Cantoria\Exception\AccessDeniedException;
use OCA\Cantoria\Service\Modules;
use OCA\Cantoria\Service\PortableCatalogService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Console\Tester\CommandTester;

/**
 * `occ cantoria:portable-catalog`: it writes the file or the package the
 * service makes, only while the module is on, and says why it could not.
 * What goes into the file is tested in PortableCatalogServiceTest.
 */
#[CoversClass(PortableCatalog::class)]
#[UsesClass(Modules::class)]
final class PortableCatalogCommandTest extends TestCase {
	/** @var list<list<mixed>> calls of the service */
	private array $calls = [];
	private string $folder = '';

	#[\Override]
	protected function setUp(): void {
		$this->folder = sys_get_temp_dir() . '/cantoria-portable-' . bin2hex(random_bytes(6));
		mkdir($this->folder);
	}

	#[\Override]
	protected function tearDown(): void {
		array_map(unlink(...), glob($this->folder . '/*') ?: []);
		rmdir($this->folder);
	}

	private function tester(bool $moduleOn = true, bool $refused = false): CommandTester {
		$modules = $this->createStub(Modules::class);
		$modules->method('isEnabled')->willReturn($moduleOn);
		$service = $this->createStub(PortableCatalogService::class);
		$service->method('html')->willReturnCallback(function (string $uid, bool $shelfmarks) use ($refused): array {
			if ($refused) {
				throw new AccessDeniedException('Your role does not allow this.');
			}
			$this->calls[] = ['html', $uid, $shelfmarks];
			return ['name' => 'catalog.html', 'content' => '<!DOCTYPE html>'];
		});
		$service->method('package')->willReturnCallback(function (string $uid, bool $scans, bool $shelfmarks): array {
			$this->calls[] = ['package', $uid, $scans, $shelfmarks];
			$path = $this->folder . '/made.zip';
			file_put_contents($path, 'PK');
			return ['name' => 'catalog.zip', 'path' => $path, 'scores' => 2, 'scans' => 1, 'skipped' => []];
		});
		return new CommandTester(new PortableCatalog($service, $modules));
	}

	public function testWritesTheSingleFile(): void {
		$tester = $this->tester();
		$target = $this->folder . '/catalog.html';
		self::assertSame(0, $tester->execute(['user' => 'anna', 'target' => $target, '--no-shelfmarks' => true]));
		self::assertSame('<!DOCTYPE html>', file_get_contents($target));
		self::assertSame([['html', 'anna', false]], $this->calls);
	}

	public function testWritesAPackageWithScansOnRequest(): void {
		$tester = $this->tester();
		$target = $this->folder . '/catalog.zip';
		self::assertSame(0, $tester->execute(['user' => 'anna', 'target' => $target, '--package' => true, '--scans' => true]));
		self::assertSame('PK', file_get_contents($target));
		self::assertSame([['package', 'anna', true, true]], $this->calls);
		self::assertStringContainsString('2 scores, 1 scans', $tester->getDisplay());
	}

	public function testWritesNothingWhileTheModuleIsOffOrTheAccountMayNot(): void {
		$target = $this->folder . '/catalog.html';
		$off = $this->tester(moduleOn: false);
		self::assertSame(1, $off->execute(['user' => 'anna', 'target' => $target]));
		self::assertStringContainsString('switched off', $off->getDisplay());
		$refused = $this->tester(refused: true);
		self::assertSame(1, $refused->execute(['user' => 'singer', 'target' => $target]));
		self::assertStringContainsString('Your role does not allow this.', $refused->getDisplay());
		self::assertFileDoesNotExist($target);
		self::assertSame([], $this->calls);
	}
}
