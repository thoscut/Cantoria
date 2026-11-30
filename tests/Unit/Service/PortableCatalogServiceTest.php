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
use OCA\Cantoria\Db\Work;
use OCA\Cantoria\Db\WorkMapper;
use OCA\Cantoria\Db\WorkVersion;
use OCA\Cantoria\Db\WorkVersionMapper;
use OCA\Cantoria\Exception\AccessDeniedException;
use OCA\Cantoria\Exception\InvalidInputException;
use OCA\Cantoria\Service\AppSettings;
use OCA\Cantoria\Service\AuditLog;
use OCA\Cantoria\Service\Fields;
use OCA\Cantoria\Service\MusicXmlExcerpt;
use OCA\Cantoria\Service\PageKeys;
use OCA\Cantoria\Service\PortableCatalogService;
use OCA\Cantoria\Service\RightsPolicy;
use OCA\Cantoria\Service\RightsService;
use OCA\Cantoria\Service\Roles;
use OCA\Cantoria\Service\ScanService;
use OCA\Cantoria\Service\ScoreService;
use OCA\Cantoria\Service\SharedLinkService;
use OCA\Cantoria\Service\SongbookService;
use OCA\Cantoria\Service\UserFiles;
use OCA\Cantoria\Tests\Unit\Support\FakeCrypto;
use OCA\Cantoria\Tests\Unit\Support\TempFiles;
use OCP\App\IAppManager;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\Defaults;
use OCP\Files\File;
use OCP\Files\Folder;
use OCP\IL10N;
use OCP\IUserManager;
use OCP\L10N\IFactory;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * The catalog to take along leaves the archive for good: what goes into
 * the file and the package, what never does (preservation copies, copies
 * out of stock, notes, ids), that notes and scans follow the rule of a
 * public link kept on a device, that MusicXML goes in cleaned, that no
 * text of the catalog can break out of the page, and who may make it.
 */
#[CoversClass(PortableCatalogService::class)]
#[UsesClass(PageKeys::class)]
#[UsesClass(RightsPolicy::class)]
#[UsesClass(ScoreService::class)]
#[UsesClass(ScanService::class)]
#[UsesClass(SongbookService::class)]
#[UsesClass(MusicXmlExcerpt::class)]
#[UsesClass(UserFiles::class)]
#[UsesClass(Fields::class)]
final class PortableCatalogServiceTest extends TestCase {
	use TempFiles;

	private const SCORE = '<?xml version="1.0" encoding="UTF-8"?>' . "\n"
		. '<!-- check measure 12 -->'
		. '<score-partwise version="4.0"><identification><encoding><encoder>Kim Example</encoder></encoding></identification>'
		. '<part-list><score-part id="P1"><part-name>Alto</part-name></score-part></part-list>'
		. '<part id="P1"><measure number="1"><note><rest/><duration>4</duration></note></measure></part></score-partwise>';
	private const NOT_RELEASED = 'Not released for publication. The catalog librarian sets the publication status of the version to "Released for publication".';
	private const NO_SCAN_LICENSE = 'Everyone can save the scan of a public link.';

	/** @var list<array<int, mixed>> */
	private array $audited = [];
	private string $appPath = '';

	#[\Override]
	protected function tearDown(): void {
		foreach ($this->tempFiles as $file) {
			@unlink($file);
		}
		if ($this->appPath !== '') {
			self::removeFolder($this->appPath);
		}
	}

	private static function removeFolder(string $folder): void {
		foreach (scandir($folder) ?: [] as $name) {
			if ($name === '.' || $name === '..') {
				continue;
			}
			$path = $folder . '/' . $name;
			is_dir($path) ? self::removeFolder($path) : unlink($path);
		}
		rmdir($folder);
	}

	/**
	 * A folder that looks like the installed app: the built pages, a
	 * translation, the icon and a license text.
	 */
	private function appPath(bool $built = true): string {
		$path = sys_get_temp_dir() . '/cantoria-portable-' . bin2hex(random_bytes(6));
		foreach (['js/portable/app', 'l10n', 'img', 'LICENSES'] as $folder) {
			mkdir($path . '/' . $folder, 0700, true);
		}
		if ($built) {
			file_put_contents($path . '/js/portable/single.js', 'var page="</script><script>alert(1)";');
			file_put_contents($path . '/js/portable/single.css', 'body{color:#000}');
			file_put_contents($path . '/js/portable/single-licenses.txt', "MIT License\n</script>");
			file_put_contents($path . '/js/portable/licenses.txt', 'LGPL and others');
			file_put_contents($path . '/js/portable/sw.js', '/* worker */');
			file_put_contents($path . '/js/portable/app/cantoria-portable.js', 'export{}');
			file_put_contents($path . '/js/portable/app/cantoria-portable.css', 'body{}');
			file_put_contents($path . '/js/portable/app/verovio-abc.js', 'export{}');
		}
		file_put_contents($path . '/l10n/de.json', json_encode(['translations' => ['Title' => 'Titel', 'Tag' => '</script>'], 'pluralForm' => 'x']));
		file_put_contents($path . '/img/app-dark.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
		file_put_contents($path . '/LICENSES/AGPL-3.0-or-later.txt', 'GNU AFFERO');
		$this->appPath = $path;
		return $path;
	}

	/**
	 * Works 1 to 6, each with one version (id + 10) and copies (id + 20, 26 and 27 for work 6):
	 * 1 free, with MusicXML and a scan; 2 not released for publication, with MusicXML;
	 * 3 an internal preservation copy; 4 retired; 5 merged into work 1;
	 * 6 free, its first copy a preservation copy, its second lent, with a scan whose download is not licensed.
	 */
	private function service(string $uid = 'librarian', bool $built = true, string $language = 'de', ?string $score = self::SCORE): PortableCatalogService {
		$works = $this->createStub(WorkMapper::class);
		$works->method('findAllById')->willReturnCallback(function (): array {
			$all = [];
			foreach ([1 => 'Abendlied </script><b>', 2 => 'Geschütztes Stück', 3 => 'Erhaltungskopie', 4 => 'Ausgeschieden', 5 => 'Dublette', 6 => 'Locus iste'] as $id => $title) {
				$work = new Work();
				$work->setId($id);
				$work->setTitle($title);
				$work->setComposer($id === 6 ? 'Anton Bruckner' : 'Komponist ' . $id);
				$work->setNotes('internal note of the work');
				$work->setMergedInto($id === 5 ? 1 : null);
				$all[$id] = $work;
			}
			return $all;
		});
		$versions = $this->createStub(WorkVersionMapper::class);
		$versions->method('findAllById')->willReturnCallback(function (): array {
			$all = [];
			foreach ([1, 2, 3, 4, 5, 6] as $workId) {
				$version = new WorkVersion();
				$version->setId($workId + 10);
				$version->setWorkId($workId);
				$version->setKind($workId === 1 ? 'arrangement' : 'original');
				$version->setArrangerText($workId === 1 ? 'Max Muster' : null);
				$version->setScoring($workId === 6 ? 'SATB' : 'TTBB');
				$version->setLanguage($workId === 6 ? 'Latein' : 'Deutsch');
				$version->setKeySignature($workId === 6 ? 'C-Dur' : null);
				$version->setDuration($workId === 6 ? 185 : null);
				$version->setNotes('internal note of the version');
				$version->setRightsAssessment('internal assessment');
				$version->setPreservationCopy($workId === 3);
				$all[$workId + 10] = $version;
			}
			return $all;
		});
		$copies = $this->createStub(CopyMapper::class);
		$copies->method('findAll')->willReturnCallback(function (): array {
			$all = [];
			foreach ([21 => [11, 'active', null], 22 => [12, 'active', null], 23 => [13, 'active', null], 24 => [14, 'retired', null], 25 => [15, 'active', null],
				26 => [16, 'active', RightsPolicy::PRESERVATION_COPY_KIND], 27 => [16, 'lent', null], 28 => [16, 'missing', null]] as $id => [$versionId, $status, $kind]) {
				$copy = new Copy();
				$copy->setId($id);
				$copy->setVersionId($versionId);
				$copy->setShelfmark('1-' . $id);
				$copy->setStatus($status);
				$copy->setKind($kind);
				$all[] = $copy;
			}
			return $all;
		});
		$archiveFiles = $this->createStub(ArchiveFileMapper::class);
		$archiveFiles->method('findFound')->willReturn([
			self::archiveFile(70, 21, 'musicxml', 'abendlied.musicxml'), self::archiveFile(71, 21, 'score_pdf', 'abendlied.pdf'),
			self::archiveFile(72, 22, 'musicxml', 'geschuetzt.musicxml'), self::archiveFile(73, 23, 'musicxml', 'erhaltung.musicxml'),
			self::archiveFile(74, 26, 'score_pdf', 'locus-erhaltung.pdf'), self::archiveFile(75, 27, 'score_pdf', 'locus.pdf'),
		]);
		$policy = $this->createStub(RightsPolicy::class);
		$policy->method('remembering')->willReturnCallback(fn (callable $work): mixed => $work());
		$policy->method('deviceDenial')->willReturnCallback(fn (string $circle, WorkVersion $version): ?string => $circle !== 'public' ? 'wrong circle'
			: ($version->getId() === 12 ? self::NOT_RELEASED : null));
		$policy->method('publicScanDenial')->willReturnCallback(fn (WorkVersion $version): ?string => $version->getId() === 16 ? self::NO_SCAN_LICENSE : null);
		$policy->method('publicPlayDenial')->willReturn(null);
		$policy->method('printDenial')->willReturn(null);
		$rights = $this->createStub(RightsService::class);
		$rights->method('today')->willReturn('2026-11-30');
		$shared = $this->createStub(SharedLinkService::class);
		$shared->method('attribution')->willReturn(['credits' => [['role' => 'lyricist', 'name' => 'Matthias Claudius']], 'notices' => []]);
		$scores = $this->createStub(ScoreService::class);
		$scores->method('isScore')->willReturnCallback(fn (string $content): bool => str_contains($content, '<score-partwise'));
		$scores->method('scoreText')->willReturnCallback(fn (string $content): array => ['xml' => $content, 'entry' => null]);
		$archive = $this->createStub(Folder::class);
		$archive->method('getFirstNodeById')->willReturnCallback(fn (int $id): ?File => match ($id) {
			170 => $score === null ? null : $this->node($score),
			171, 175 => $this->node("%PDF-1.7\nscan"),
			default => null,
		});
		$settings = $this->createStub(AppSettings::class);
		$settings->method('archiveFolder')->willReturn($archive);
		$audit = $this->createStub(AuditLog::class);
		$audit->method('newOperation')->willReturn('op');
		$audit->method('record')->willReturnCallback(function (mixed ...$arguments): void {
			$this->audited[] = $arguments;
		});
		$roles = $this->createStub(Roles::class);
		$roles->method('isAdmin')->willReturnCallback(fn (string $account): bool => $account === 'admin');
		$roles->method('requireRole')->willReturnCallback(function (string $account, array $allowed): void {
			if (!in_array($account, $allowed, true)) {
				throw new AccessDeniedException('You do not have the role for this action.');
			}
		});
		$apps = $this->createStub(IAppManager::class);
		$apps->method('getAppPath')->willReturn($this->appPath($built));
		$apps->method('getAppVersion')->willReturn('0.18.0');
		$l = $this->createStub(IL10N::class);
		$l->method('t')->willReturnCallback(fn (string $text, array $parameters = []): string => vsprintf($text, $parameters));
		$l->method('n')->willReturnCallback(fn (string $one, string $many, int $count): string => str_replace('%n', (string)$count, $count === 1 ? $one : $many));
		$factory = $this->createStub(IFactory::class);
		$factory->method('getUserLanguage')->willReturn($language);
		$factory->method('get')->willReturn($l);
		$time = $this->createStub(ITimeFactory::class);
		$time->method('getTime')->willReturn(1796000000);
		$defaults = $this->createStub(Defaults::class);
		$defaults->method('getName')->willReturn('Chor "Musterstadt" & Freunde');
		return new PortableCatalogService($works, $versions, $copies, $archiveFiles, $policy, $rights, $shared, $scores, new PageKeys(new FakeCrypto()),
			$settings, $audit, $roles, $apps, $this->tempManager(), $this->createStub(IUserManager::class), $factory, $time, $defaults);
	}

	private static function archiveFile(int $id, int $copyId, string $role, string $name): ArchiveFile {
		$file = new ArchiveFile();
		$file->setId($id);
		$file->setCopyId($copyId);
		$file->setFileId($id + 100);
		$file->setRole($role);
		$file->setName($name);
		$file->setType($role === 'musicxml' ? 'musicxml' : 'pdf');
		$file->setFound(true);
		return $file;
	}

	private function node(string $content): File {
		$node = $this->createStub(File::class);
		$node->method('getSize')->willReturn(strlen($content));
		$node->method('fopen')->willReturnCallback(function () use ($content) {
			$handle = fopen('php://memory', 'r+');
			self::assertNotFalse($handle);
			fwrite($handle, $content);
			rewind($handle);
			return $handle;
		});
		return $node;
	}

	/**
	 * @return array<string, mixed> the catalog inside the file
	 */
	private static function dataOf(string $html): array {
		self::assertSame(1, preg_match('~<script type="application/json" id="cantoria-data">(.*?)</script>~s', $html, $match));
		$data = json_decode($match[1], true);
		self::assertIsArray($data);
		return $data;
	}

	public function testTheFileListsWhatIsInStockAndNothingInternal(): void {
		$file = $this->service()->html('librarian');
		self::assertSame('cantoria-catalog-20261130-005320.html', $file['name']);
		$data = self::dataOf($file['content']);
		self::assertSame(PortableCatalogService::FORMAT, $data['format']);
		self::assertSame('Chor "Musterstadt" & Freunde', $data['name']);
		self::assertSame('0.18.0', $data['version']);
		self::assertSame('2026-11-30T00:53:20Z', $data['made']);
		// not the preservation copy (3), the retired copy (4) or the merged work (5)
		self::assertSame(['Abendlied </script><b>', 'Geschütztes Stück', 'Locus iste'], array_column($data['entries'], 'title'));
		$locus = $data['entries'][2];
		self::assertSame(['key', 'title', 'composer', 'kind', 'arranger', 'scoring', 'language', 'keySignature', 'duration', 'shelfmarks', 'piece'], array_keys($locus));
		self::assertSame(['Anton Bruckner', 'Original', '', 'SATB', 'Latein', 'C-Dur', 185], [$locus['composer'], $locus['kind'], $locus['arranger'],
			$locus['scoring'], $locus['language'], $locus['keySignature'], $locus['duration']]);
		// of its copies only the one in stock that is no preservation copy
		self::assertSame(['1-27'], $locus['shelfmarks']);
		self::assertSame('Max Muster', $data['entries'][0]['arranger']);
		// a file holds the list only
		self::assertSame([null, null, null], array_column($data['entries'], 'piece'));
		// the key tells no id and stays the same
		self::assertMatchesRegularExpression('/^[0-9a-f]{20}$/', $locus['key']);
		self::assertSame((new PageKeys(new FakeCrypto()))->practice(self::version(16)), $locus['key']);
		self::assertStringNotContainsString('internal', $file['content']);
		self::assertSame([['op', 'librarian', 'export', null, 'portable_catalog_made', null, null, 'cantoria-catalog-20261130-005320.html', '3 entries']], $this->audited);
	}

	private static function version(int $id): WorkVersion {
		$version = new WorkVersion();
		$version->setId($id);
		return $version;
	}

	public function testNoTextOfTheCatalogBreaksOutOfThePage(): void {
		$html = $this->service()->html('librarian')['content'];
		// the title "Abendlied </script><b>", the translation "</script>" and the license text stay inside their elements
		self::assertSame(4, substr_count($html, '</script>'), 'the catalog, the translations, the license texts and the script of the page');
		self::assertStringNotContainsString('<b>', $html);
		self::assertStringContainsString('Abendlied \u003C/script\u003E\u003Cb\u003E', $html);
		self::assertStringContainsString('<title>Catalog of the sheet music: Chor &quot;Musterstadt&quot; &amp; Freunde</title>', $html);
		self::assertStringContainsString('<html lang="de" data-locale="de">', $html);
		// the script of the page itself, with nothing in it that ends its element, and only this script runs
		$script = 'var page="<\/script><script>alert(1)";';
		self::assertStringContainsString('<script>' . $script . '</script>', $html);
		self::assertStringContainsString("script-src 'sha256-" . base64_encode(hash('sha256', $script, true)) . "'", $html);
		self::assertStringContainsString("default-src 'none'", $html);
		self::assertStringNotContainsString('http://', $html);
		self::assertStringNotContainsString('https://', $html);
	}

	public function testTheFileCanLeaveOutTheShelfMarks(): void {
		$data = self::dataOf($this->service()->html('librarian', false)['content']);
		self::assertSame([[], [], []], array_column($data['entries'], 'shelfmarks'));
		self::assertSame('3 entries, without shelf marks', $this->audited[0][8]);
	}

	public function testTheTranslationsOfTheAccountGoIntoTheFile(): void {
		$german = $this->service(language: 'de_DE')->html('librarian')['content'];
		self::assertStringContainsString('<html lang="de-DE" data-locale="de-DE">', $german);
		// de_DE has no file in this installation: the file of "de" is used
		self::assertStringContainsString('"Title":"Titel"', $german);
		$english = $this->service(language: 'en')->html('librarian')['content'];
		self::assertStringContainsString('<script type="application/json" id="cantoria-l10n">{"translations":[]}</script>', $english);
		// a language that is no name of a file never reaches the path
		self::assertStringContainsString('<html lang="en"', $this->service(language: '../../etc')->html('librarian')['content']);
	}

	/**
	 * @return array<string, string> the files of a package
	 */
	private function unpack(string $path): array {
		$zip = new \ZipArchive();
		self::assertTrue($zip->open($path));
		$files = [];
		for ($i = 0; $i < $zip->numFiles; $i++) {
			$name = (string)$zip->getNameIndex($i);
			$files[$name] = (string)$zip->getFromIndex($i);
		}
		$zip->close();
		return $files;
	}

	public function testAPackageHoldsOnlyNotesAndScansEveryoneMayKeep(): void {
		$package = $this->service()->package('librarian', true);
		self::assertSame('cantoria-catalog-20261130-005320.zip', $package['name']);
		self::assertSame([1, 1], [$package['scores'], $package['scans']]);
		$files = $this->unpack($package['path']);
		$key = (new PageKeys(new FakeCrypto()))->practice(self::version(11));
		$names = array_keys($files);
		sort($names);
		self::assertSame(['LICENSES/AGPL-3.0-or-later.txt', 'README.txt', 'app/cantoria-portable.css', 'app/cantoria-portable.js', 'app/verovio-abc.js',
			'data/catalog.json', 'data/l10n.json', 'icon.svg', 'index.html', 'licenses.txt', 'manifest.webmanifest',
			'scans/' . $key . '.pdf', 'scores/' . $key . '.musicxml', 'sw.js'], $names);
		// cleaned as the score of a link: no encoder, no comment
		self::assertStringContainsString('<score-partwise', $files['scores/' . $key . '.musicxml']);
		self::assertStringNotContainsString('Kim Example', $files['scores/' . $key . '.musicxml']);
		self::assertStringNotContainsString('check measure', $files['scores/' . $key . '.musicxml']);
		self::assertSame("%PDF-1.7\nscan", $files['scans/' . $key . '.pdf']);
		$data = json_decode($files['data/catalog.json'], true);
		self::assertIsArray($data);
		self::assertSame(['score' => 'scores/' . $key . '.musicxml', 'scan' => 'scans/' . $key . '.pdf', 'scanSize' => 13, 'canPlay' => true, 'print' => true,
			'credits' => [['role' => 'lyricist', 'name' => 'Matthias Claudius']], 'notices' => []], $data['entries'][0]['piece']);
		// the version that is not released and the scan without a license for its download stay in the list, without a piece
		self::assertSame([null, null], [$data['entries'][1]['piece'], $data['entries'][2]['piece']]);
		self::assertSame([
			['title' => 'Geschütztes Stück', 'shelfmark' => '1-22', 'file' => 'geschuetzt.musicxml', 'reason' => self::NOT_RELEASED],
			['title' => 'Locus iste', 'shelfmark' => '1-27', 'file' => 'locus.pdf', 'reason' => self::NO_SCAN_LICENSE],
		], $package['skipped']);
		// never a file of a preservation copy, not even named
		self::assertStringNotContainsString('erhaltung', implode("\n", $files));
		// the folder goes onto a web space: its README says how many files stayed out, never which or why
		self::assertStringContainsString('files with notes or scans were left out', $files['README.txt']);
		foreach (['1-22', 'Geschütztes Stück', 'geschuetzt.musicxml', self::NOT_RELEASED] as $internal) {
			self::assertStringNotContainsString($internal, $files['README.txt']);
		}
		self::assertSame('3 entries, 1 scores, 1 scans', $this->audited[0][8]);
		self::assertSame('portable_package_made', $this->audited[0][4]);
	}

	public function testTheWorkerOfAPackageKeepsEveryFileOfIt(): void {
		$files = $this->unpack($this->service()->package('librarian', false)['path']);
		self::assertSame(1, preg_match('/^self\.cantoriaPackage=(\{.*\});\n\/\* worker \*\/$/', $files['sw.js'], $match));
		$list = json_decode($match[1], true);
		self::assertIsArray($list);
		self::assertSame('20261130-005320', $list['stamp']);
		$expected = array_values(array_diff(array_keys($files), ['sw.js', 'README.txt']));
		sort($expected);
		$kept = $list['files'];
		sort($kept);
		self::assertSame($expected, $kept);
		self::assertContains('index.html', $kept);
		// without scans no scan goes in, and none is named as left out
		self::assertSame([], array_values(array_filter(array_keys($files), fn (string $name): bool => str_starts_with($name, 'scans/'))));
		// the page of a package loads only from the package
		self::assertStringContainsString("script-src 'self' 'wasm-unsafe-eval'", $files['index.html']);
		self::assertStringContainsString('<script type="module" src="app/cantoria-portable.js"></script>', $files['index.html']);
		self::assertStringNotContainsString('://', $files['index.html']);
		$manifest = json_decode($files['manifest.webmanifest'], true);
		self::assertIsArray($manifest);
		self::assertSame(['./', './'], [$manifest['start_url'], $manifest['scope']]);
	}

	public function testAFileThatIsNoScoreOrCannotBeReadStaysOut(): void {
		$package = $this->service(score: '<html><script>alert(1)</script></html>')->package('librarian', false);
		self::assertSame(0, $package['scores']);
		self::assertSame(PortableCatalogService::NOT_MUSICXML, $package['skipped'][0]['reason']);
		self::assertSame([], array_values(array_filter(array_keys($this->unpack($package['path'])), fn (string $name): bool => str_starts_with($name, 'scores/'))));
		$gone = $this->service(score: null)->package('librarian', false);
		self::assertSame(PortableCatalogService::NOT_ACCESSIBLE, $gone['skipped'][0]['reason']);
	}

	public function testThePlanSaysWhatAPackageWouldHoldWithoutMakingIt(): void {
		$plan = $this->service()->plan('librarian', true);
		self::assertSame([3, 1, 1, true], [$plan['entries'], $plan['scores'], $plan['scans'], $plan['ready']]);
		self::assertSame(strlen(self::SCORE) + 13, $plan['bytes']);
		self::assertSame(['Geschütztes Stück', 'Locus iste'], array_column($plan['skipped'], 'title'));
		self::assertSame([], $this->audited, 'a plan makes nothing and records nothing');
		$withoutScans = $this->service()->plan('librarian', false);
		self::assertSame([1, 0, 1], [$withoutScans['scores'], $withoutScans['scans'], count($withoutScans['skipped'])]);
	}

	public function testOnlyTheCatalogLibrarianAndAdministratorsMakeIt(): void {
		foreach (['conductor', 'operations', 'reader', 'contributor', 'member'] as $uid) {
			foreach ([fn (PortableCatalogService $service) => $service->plan($uid, false), fn (PortableCatalogService $service) => $service->html($uid),
				fn (PortableCatalogService $service) => $service->package($uid, false)] as $call) {
				try {
					$call($this->service());
					self::fail($uid . ' made the catalog to take along');
				} catch (AccessDeniedException) {
				}
			}
		}
		self::assertSame([], $this->audited);
		self::assertSame(3, $this->service()->plan('admin', false)['entries']);
	}

	public function testAnInstallationWithoutTheBuiltPagesSaysSo(): void {
		self::assertFalse($this->service(built: false)->plan('librarian', false)['ready']);
		$this->expectException(InvalidInputException::class);
		$this->expectExceptionMessage('The pages of the catalog to take along are missing in this installation of Cantoria.');
		$this->service(built: false)->html('librarian');
	}
}
