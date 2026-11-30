<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Service;

use OCA\Cantoria\AppInfo\Application;
use OCA\Cantoria\Db\ArchiveFile;
use OCA\Cantoria\Db\ArchiveFileMapper;
use OCA\Cantoria\Db\Copy;
use OCA\Cantoria\Db\CopyMapper;
use OCA\Cantoria\Db\ExcerptLink;
use OCA\Cantoria\Db\Work;
use OCA\Cantoria\Db\WorkMapper;
use OCA\Cantoria\Db\WorkVersion;
use OCA\Cantoria\Db\WorkVersionMapper;
use OCA\Cantoria\Exception\InvalidInputException;
use OCA\Cantoria\Exception\UserFacingException;
use OCP\App\IAppManager;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\Defaults;
use OCP\Files\File;
use OCP\Files\Folder;
use OCP\IL10N;
use OCP\ITempManager;
use OCP\IUserManager;
use OCP\L10N\IFactory;

/**
 * The catalog to take along (module "portable_catalog"): the catalog as
 * pages that run without Nextcloud, without PHP, without a database and
 * without a network, for the choir members.
 *
 * - `html()`: one HTML file with the list, to search and filter. It holds
 *   the catalog, the translations and its script, loads nothing and opens
 *   from a folder, a stick or a mail.
 * - `package()`: a ZIP with a folder of plain files for any web space: the
 *   same list, and for the versions everyone may keep the notes (MusicXML,
 *   with the score view and the tools for practising) and on request the
 *   scan. Opened once over https, its service worker keeps all of it on
 *   the device.
 *
 * What goes in: every version with a copy in stock (active or lent), with
 * title, composer, kind, arranger, scoring, language, key, duration and, on
 * request, the shelf marks. Never an internal preservation copy (neither
 * the version nor the copy, guideline 2), a note, a rights assessment, a
 * license, an id of the catalog or an account. The key of an entry is the
 * practice key of its version (PageKeys).
 *
 * A file or package has no login and cannot be taken back: whoever holds
 * it keeps it. So notes and scans go in only where a public link could be
 * kept on a device (RightsPolicy::deviceDenial for the public circle):
 * released for publication by the catalog librarian, confirmed public
 * domain without a rights conflict, no license ever. The scan needs what
 * the scan of a public link needs (publicScanDenial). MusicXML goes in
 * checked and cleaned, as the score of a link (MusicXmlExcerpt::whole).
 * Nothing new is decided here; the rules are those of RightsPolicy.
 *
 * Made by the catalog librarian or an administrator; every file and
 * package made is recorded in the audit log with what it holds.
 *
 * @psalm-type PortablePiece = array{score: ?string, scan: ?string, scanSize: ?int, canPlay: bool, print: bool,
 *     credits: list<array{role: string, name: string}>, notices: list<string>}
 * @psalm-type PortableEntry = array{key: string, title: string, composer: string, kind: string, arranger: string, scoring: string,
 *     language: string, keySignature: string, duration: ?int, shelfmarks: list<string>, piece: ?PortablePiece}
 * @psalm-type PortableData = array{format: int, name: string, made: string, version: string, entries: list<PortableEntry>}
 * @psalm-type PortableSkip = array{title: string, shelfmark: string, file: string, reason: string}
 * @psalm-type PortablePlan = array{entries: int, scores: int, scans: int, bytes: int, skipped: list<PortableSkip>, ready: bool}
 */
class PortableCatalogService {
	/** The format of the data; the page refuses a later one (src/portable/data.ts) */
	public const FORMAT = 1;
	/** Statuses of a copy that is in stock */
	public const IN_STOCK = ['active', 'lent'];
	/** A scan larger than this stays out of a package */
	public const MAX_SCAN_BYTES = 50 * 1024 * 1024;
	/** Notes and scans of a package together: more stays out, with the reason */
	public const MAX_PACKAGE_BYTES = 500 * 1024 * 1024;

	/** Why a file stays out, besides the reasons of RightsPolicy (English source strings, translated by the controller) */
	public const NOT_ACCESSIBLE = 'The file is not accessible for your account in the archive folder.';
	public const NOT_MUSICXML = 'The file is not a MusicXML score.';
	public const NOT_PDF = 'The file is not a PDF document.';
	public const SCAN_TOO_LARGE = 'The scan is too large for a package.';
	public const PACKAGE_FULL = 'The package is full: it holds as many notes and scans as one package may.';

	/** Folder of the built pages inside the app (vite.config.ts) */
	private const BUILT = 'js/portable';

	public function __construct(
		private WorkMapper $works,
		private WorkVersionMapper $versions,
		private CopyMapper $copies,
		private ArchiveFileMapper $archiveFiles,
		private RightsPolicy $policy,
		private RightsService $rights,
		private SharedLinkService $shared,
		private ScoreService $scores,
		private PageKeys $keys,
		private AppSettings $settings,
		private AuditLog $audit,
		private Roles $roles,
		private IAppManager $apps,
		private ITempManager $tempManager,
		private IUserManager $userManager,
		private IFactory $l10nFactory,
		private ITimeFactory $time,
		private Defaults $defaults,
	) {
	}

	/**
	 * What a file or a package would hold now, without making it: the
	 * number of entries, of notes and of scans, their size, and the files
	 * that stay out with the reason. Rights and files are checked as for
	 * the package; only the content of the files is not read.
	 *
	 * @return PortablePlan
	 */
	public function plan(string $uid, bool $withScans): array {
		$this->requireMaker($uid);
		$collected = $this->collect($uid, true, $withScans, true, null);
		return [
			'entries' => count($collected['data']['entries']),
			'scores' => $collected['scores'],
			'scans' => $collected['scans'],
			'bytes' => $collected['bytes'],
			'skipped' => $collected['skipped'],
			'ready' => $this->builtPath() !== null,
		];
	}

	/**
	 * The catalog as one HTML file.
	 *
	 * @return array{name: string, content: string}
	 * @throws UserFacingException
	 */
	public function html(string $uid, bool $withShelfmarks = true): array {
		$this->requireMaker($uid);
		$built = $this->requireBuilt();
		$data = $this->collect($uid, false, false, $withShelfmarks, null)['data'];
		$language = $this->languageOf($uid);
		$l = $this->l10nFactory->get(Application::APP_ID, $language);
		// inside the page: nothing in the script may end its element
		$script = str_replace('</script', '<\\/script', self::read($built . '/single.js'));
		$style = self::read($built . '/single.css');
		// only what the page itself brings runs or is loaded: no address, no form, no other source
		$policy = "default-src 'none'; script-src 'sha256-" . base64_encode(hash('sha256', $script, true)) . "'; style-src 'unsafe-inline'; "
			. "img-src data:; base-uri 'none'; form-action 'none'";
		$content = implode("\n", [
			'<!DOCTYPE html>',
			'<html lang="' . self::attribute(str_replace('_', '-', $language)) . '" data-locale="' . self::attribute(str_replace('_', '-', $language)) . '">',
			'<head>',
			'<meta charset="utf-8">',
			'<meta name="viewport" content="width=device-width, initial-scale=1">',
			'<meta http-equiv="Content-Security-Policy" content="' . self::attribute($policy) . '">',
			'<meta name="robots" content="noindex, nofollow">',
			'<meta name="generator" content="Cantoria ' . self::attribute($data['version']) . '">',
			'<title>' . self::attribute($this->title($l, $data['name'])) . '</title>',
			'<style>' . self::inStyle($style) . '</style>',
			'</head>',
			'<body>',
			'<div id="cantoria-portable"></div>',
			'<noscript><p>' . self::attribute($l->t('This catalog needs JavaScript. Please switch it on for this page.')) . '</p></noscript>',
			'<script type="application/json" id="cantoria-data">' . self::inScript($data) . '</script>',
			'<script type="application/json" id="cantoria-l10n">' . self::inScript($this->translations($language)) . '</script>',
			'<script type="text/plain" id="cantoria-licenses">' . self::inPlainScript(self::read($built . '/single-licenses.txt')) . '</script>',
			'<script>' . $script . '</script>',
			'</body>',
			'</html>',
			'',
		]);
		$name = 'cantoria-catalog-' . $this->stamp() . '.html';
		$this->audit->record($this->audit->newOperation(), $uid, 'export', null, 'portable_catalog_made', null, null, $name,
			count($data['entries']) . ' entries' . ($withShelfmarks ? '' : ', without shelf marks'));
		return ['name' => $name, 'content' => $content];
	}

	/**
	 * The catalog as a package for a web space: a ZIP in a temporary file,
	 * which the caller sends (it is removed at the end of the request).
	 *
	 * @return array{name: string, path: string, scores: int, scans: int, skipped: list<PortableSkip>}
	 * @throws UserFacingException
	 */
	public function package(string $uid, bool $withScans, bool $withShelfmarks = true): array {
		$this->requireMaker($uid);
		$built = $this->requireBuilt();
		$language = $this->languageOf($uid);
		$l = $this->l10nFactory->get(Application::APP_ID, $language);
		$path = $this->tempManager->getTemporaryFile('.zip');
		$zip = new \ZipArchive();
		if ($path === false || $zip->open($path, \ZipArchive::CREATE | \ZipArchive::OVERWRITE) !== true) {
			throw new \RuntimeException('Could not create a temporary file for the package.');
		}
		$names = [];
		$add = function (string $name, string $content) use ($zip, &$names): void {
			$zip->addFromString($name, $content);
			$names[] = $name;
		};
		$addFile = function (string $name, string $source) use ($zip, &$names): void {
			$zip->addFile($source, $name);
			$names[] = $name;
		};
		try {
			$collected = $this->collect($uid, true, $withScans, $withShelfmarks, $addFile, $add);
			$data = $collected['data'];
			foreach (self::filesBelow($built . '/app') as $relative => $source) {
				$addFile('app/' . $relative, $source);
			}
			foreach (self::filesBelow($this->apps->getAppPath(Application::APP_ID) . '/LICENSES') as $relative => $source) {
				$addFile('LICENSES/' . $relative, $source);
			}
			$add('licenses.txt', self::read($built . '/licenses.txt'));
			$add('data/catalog.json', self::json($data));
			$add('data/l10n.json', self::json($this->translations($language)));
			$add('icon.svg', self::read($this->apps->getAppPath(Application::APP_ID) . '/img/app-dark.svg'));
			$add('manifest.webmanifest', self::json([
				'name' => $this->title($l, $data['name']),
				'short_name' => $l->t('Catalog'),
				'lang' => str_replace('_', '-', $language),
				'start_url' => './',
				'scope' => './',
				'display' => 'standalone',
				'background_color' => '#ffffff',
				'theme_color' => '#ffffff',
				'icons' => [['src' => 'icon.svg', 'sizes' => 'any', 'type' => 'image/svg+xml', 'purpose' => 'any']],
			]));
			$add('index.html', $this->packagePage($l, $language, $data));
			// the worker keeps every file of the package; the list and the stamp of this copy stand in front of it
			$worker = 'self.cantoriaPackage=' . self::json(['stamp' => $this->stamp(), 'files' => $names]) . ";\n" . self::read($built . '/sw.js');
			$zip->addFromString('sw.js', $worker);
			$zip->addFromString('README.txt', $this->readme($l, $data, $collected));
			if ($zip->close() !== true) {
				throw new \RuntimeException('Could not write the package.');
			}
		} catch (\Throwable $e) {
			// an archive that was never closed keeps its file handles
			@$zip->close();
			throw $e;
		}
		$name = 'cantoria-catalog-' . $this->stamp() . '.zip';
		$this->audit->record($this->audit->newOperation(), $uid, 'export', null, 'portable_package_made', null, null, $name,
			count($data['entries']) . ' entries, ' . $collected['scores'] . ' scores, ' . $collected['scans'] . ' scans'
			. ($withShelfmarks ? '' : ', without shelf marks'));
		return ['name' => $name, 'path' => $path, 'scores' => $collected['scores'], 'scans' => $collected['scans'], 'skipped' => $collected['skipped']];
	}

	/**
	 * The entries of the catalog, and with `$pieces` the notes and scans
	 * that may go into a package. With `$addFile` and `$add` the files are
	 * read and handed over (a package is made); without them only rights,
	 * presence and size are checked (the plan).
	 *
	 * @param (callable(string, string): void)|null $addFile name in the package, path of a local file
	 * @param (callable(string, string): void)|null $add name in the package, content
	 * @return array{data: PortableData, scores: int, scans: int, bytes: int, skipped: list<PortableSkip>}
	 */
	private function collect(string $uid, bool $pieces, bool $withScans, bool $withShelfmarks, ?callable $addFile, ?callable $add = null): array {
		$today = $this->rights->today($uid);
		$l = $this->l10nFactory->get(Application::APP_ID, $this->languageOf($uid));
		$works = $this->works->findAllById();
		$copiesByVersion = [];
		foreach ($this->copies->findAll() as $copy) {
			$copiesByVersion[$copy->getVersionId()][] = $copy;
		}
		$filesByCopy = [];
		$archive = null;
		if ($pieces) {
			foreach ($this->archiveFiles->findFound() as $file) {
				$copyId = $file->getCopyId();
				if ($copyId !== null) {
					$filesByCopy[$copyId][] = $file;
				}
			}
			try {
				$archive = $this->settings->archiveFolder($uid);
			} catch (UserFacingException) {
				// no archive folder for this account: the list without notes and scans
				$archive = null;
			}
		}
		$state = ['scores' => 0, 'scans' => 0, 'bytes' => 0, 'skipped' => []];
		$entries = $this->policy->remembering(function () use ($works, $copiesByVersion, $filesByCopy, $archive, $today, $l, $pieces, $withScans,
			$withShelfmarks, $addFile, $add, &$state): array {
			$entries = [];
			foreach ($this->versions->findAllById() as $version) {
				$work = $works[$version->getWorkId()] ?? null;
				$copies = array_values(array_filter($copiesByVersion[$version->getId()] ?? [],
					fn (Copy $copy): bool => in_array($copy->getStatus(), self::IN_STOCK, true) && !RightsPolicy::isPreservationCopy($version, $copy)));
				if ($work === null || $work->getMergedInto() !== null || $copies === []) {
					continue;
				}
				$key = $this->keys->practice($version);
				$kind = (string)$version->getKind();
				$duration = $version->getDuration();
				$entries[] = [
					'key' => $key,
					'title' => trim((string)$work->getTitle()),
					'composer' => trim((string)$work->getComposer()),
					'kind' => isset(Fields::VERSION_KIND[$kind]) ? $l->t(Fields::VERSION_KIND[$kind]) : '',
					'arranger' => trim((string)$version->getArrangerText()),
					'scoring' => trim((string)$version->getScoring()),
					'language' => trim((string)$version->getLanguage()),
					'keySignature' => trim((string)$version->getKeySignature()),
					'duration' => $duration !== null && $duration > 0 ? $duration : null,
					'shelfmarks' => $withShelfmarks ? array_map(fn (Copy $copy): string => $copy->getShelfmark(), $copies) : [],
					'piece' => $pieces && $archive !== null
						? $this->piece($key, $work, $version, $copies, $filesByCopy, $archive, $today, $withScans, $addFile, $add, $state)
						: null,
				];
			}
			return $entries;
		});
		$data = [
			'format' => self::FORMAT,
			'name' => $this->defaults->getName(),
			'made' => gmdate('Y-m-d\TH:i:s\Z', $this->time->getTime()),
			'version' => $this->apps->getAppVersion(Application::APP_ID),
			'entries' => $entries,
		];
		return ['data' => $data] + $state;
	}

	/**
	 * The notes and the scan of a version for a package, or null when it
	 * has neither or neither may go in. The first copy with a score file
	 * gives the notes, the first with a scan the scan; each is checked with
	 * its copy.
	 *
	 * @param non-empty-list<Copy> $copies the copies in stock, never a preservation copy
	 * @param array<int, list<ArchiveFile>> $filesByCopy
	 * @param (callable(string, string): void)|null $addFile
	 * @param (callable(string, string): void)|null $add
	 * @param array{scores: int, scans: int, bytes: int, skipped: list<PortableSkip>} $state
	 * @return PortablePiece|null
	 */
	private function piece(string $key, Work $work, WorkVersion $version, array $copies, array $filesByCopy, Folder $archive, string $today,
		bool $withScans, ?callable $addFile, ?callable $add, array &$state): ?array {
		$score = null;
		$scan = null;
		$scanSize = null;
		$copyOfPiece = $copies[0];
		$skip = function (Copy $copy, ArchiveFile $file, string $reason) use ($work, &$state): void {
			$state['skipped'][] = ['title' => trim((string)$work->getTitle()), 'shelfmark' => $copy->getShelfmark(), 'file' => $file->getName(),
				'reason' => $reason];
		};
		foreach ($copies as $copy) {
			$file = ScoreService::pick($filesByCopy[$copy->getId()] ?? []);
			if ($file === null) {
				continue;
			}
			$reason = $this->policy->deviceDenial(ExcerptLink::CIRCLE_PUBLIC, $version, $today, $copy);
			$content = null;
			if ($reason === null) {
				$node = $archive->getFirstNodeById($file->getFileId());
				$reason = !$node instanceof File ? self::NOT_ACCESSIBLE
					: ($state['bytes'] + (int)$node->getSize() > self::MAX_PACKAGE_BYTES ? self::PACKAGE_FULL : null);
				if ($reason === null && $node instanceof File && $add !== null) {
					try {
						$content = $this->cleanScore($node);
					} catch (UserFacingException) {
						$reason = self::NOT_MUSICXML;
					}
				}
				if ($reason === null && $node instanceof File) {
					$state['bytes'] += $content === null ? (int)$node->getSize() : strlen($content);
				}
			}
			if ($reason !== null) {
				$skip($copy, $file, $reason);
				continue;
			}
			$score = 'scores/' . $key . '.musicxml';
			if ($addFile !== null && $content !== null) {
				// from a file, as the scans: text given to the archive stays in memory until it is closed
				$path = $this->tempManager->getTemporaryFile('.musicxml');
				if ($path === false || file_put_contents($path, $content) === false) {
					throw new \RuntimeException('Could not create a temporary file for a score.');
				}
				$addFile($score, $path);
			}
			$state['scores']++;
			$copyOfPiece = $copy;
			break;
		}
		foreach ($withScans ? $copies : [] as $copy) {
			$file = SongbookService::firstScan($filesByCopy[$copy->getId()] ?? []);
			if ($file === null) {
				continue;
			}
			$reason = $this->policy->publicScanDenial($version, $today, $copy)
				?? $this->policy->deviceDenial(ExcerptLink::CIRCLE_PUBLIC, $version, $today, $copy, false);
			$node = $reason === null ? $archive->getFirstNodeById($file->getFileId()) : null;
			if ($reason === null) {
				$reason = !$node instanceof File ? self::NOT_ACCESSIBLE
					: (!ScanService::isPdf($node) ? self::NOT_PDF
						: ($node->getSize() > self::MAX_SCAN_BYTES ? self::SCAN_TOO_LARGE
							: ($state['bytes'] + (int)$node->getSize() > self::MAX_PACKAGE_BYTES ? self::PACKAGE_FULL : null)));
			}
			if ($reason !== null || !$node instanceof File) {
				$skip($copy, $file, $reason ?? self::NOT_ACCESSIBLE);
				continue;
			}
			if ($addFile !== null) {
				try {
					$addFile('scans/' . $key . '.pdf', $this->localCopy($node));
				} catch (UserFacingException) {
					$skip($copy, $file, self::NOT_ACCESSIBLE);
					continue;
				}
			}
			$scan = 'scans/' . $key . '.pdf';
			$scanSize = (int)$node->getSize();
			$state['bytes'] += $scanSize;
			$state['scans']++;
			if ($score === null) {
				$copyOfPiece = $copy;
			}
			break;
		}
		if ($score === null && $scan === null) {
			return null;
		}
		return [
			'score' => $score,
			'scan' => $scan,
			'scanSize' => $scanSize,
			'canPlay' => $score !== null && $this->policy->publicPlayDenial($version, $today, $copyOfPiece) === null,
			'print' => $this->policy->printDenial(ExcerptLink::CIRCLE_PUBLIC, $version, $today, $copyOfPiece) === null,
		] + $this->shared->attribution($version, $today);
	}

	/**
	 * The MusicXML of a score file, checked and cleaned as the score of a
	 * link: without encoder, notes, comments and processing instructions,
	 * uncompressed.
	 *
	 * @throws UserFacingException
	 */
	private function cleanScore(File $node): string {
		$content = UserFiles::content($node, ScoreService::MAX_BYTES, new InvalidInputException(self::NOT_ACCESSIBLE));
		if (!$this->scores->isScore($content)) {
			throw new InvalidInputException(self::NOT_MUSICXML);
		}
		return MusicXmlExcerpt::whole($this->scores->scoreText($content)['xml']);
	}

	/**
	 * A scan as a temporary local file, for the ZIP: copied block by block,
	 * never held in memory as a whole.
	 *
	 * @throws UserFacingException
	 */
	private function localCopy(File $node): string {
		$notAccessible = new InvalidInputException(self::NOT_ACCESSIBLE);
		$path = $this->tempManager->getTemporaryFile('.pdf');
		try {
			$source = $node->fopen('r');
		} catch (\Throwable) {
			$source = false;
		}
		$target = $path === false ? false : fopen($path, 'wb');
		if ($source === false || $target === false || $path === false) {
			throw $notAccessible;
		}
		try {
			// one byte more than allowed: the size in the file cache may lag behind the content
			$copied = stream_copy_to_stream($source, $target, self::MAX_SCAN_BYTES + 1);
		} finally {
			fclose($source);
			fclose($target);
		}
		if ($copied === false || $copied > self::MAX_SCAN_BYTES) {
			throw $notAccessible;
		}
		return $path;
	}

	/**
	 * The page of a package: the built page of the app around the files of
	 * the package. Scripts, styles and files only from the package itself;
	 * WebAssembly for the notation engine, as on the pages of the app.
	 *
	 * @param PortableData $data
	 */
	private function packagePage(IL10N $l, string $language, array $data): string {
		$policy = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
			. "font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; "
			. "base-uri 'none'; form-action 'none'";
		return implode("\n", [
			'<!DOCTYPE html>',
			'<html lang="' . self::attribute(str_replace('_', '-', $language)) . '" data-locale="' . self::attribute(str_replace('_', '-', $language)) . '">',
			'<head>',
			'<meta charset="utf-8">',
			'<meta name="viewport" content="width=device-width, initial-scale=1">',
			'<meta http-equiv="Content-Security-Policy" content="' . self::attribute($policy) . '">',
			'<meta name="robots" content="noindex, nofollow">',
			'<meta name="generator" content="Cantoria ' . self::attribute($data['version']) . '">',
			'<title>' . self::attribute($this->title($l, $data['name'])) . '</title>',
			'<link rel="manifest" href="manifest.webmanifest">',
			'<link rel="icon" href="icon.svg" type="image/svg+xml">',
			'<link rel="stylesheet" href="app/cantoria-portable.css">',
			'</head>',
			'<body>',
			// the page replaces this text; it stays where the browser does not run the page (opened from a folder, a file missing)
			'<div id="cantoria-portable"><p>' . self::attribute($l->t('Loading … If this text stays, open the catalog from a web space with https, not from a folder.')) . '</p></div>',
			'<noscript><p>' . self::attribute($l->t('This catalog needs JavaScript. Please switch it on for this page.')) . '</p></noscript>',
			'<script type="module" src="app/cantoria-portable.js"></script>',
			'</body>',
			'</html>',
			'',
		]);
	}

	/**
	 * README.txt of a package, in the language of the account: what it is,
	 * how it gets onto a web space, and how many files stayed out (never
	 * which ones or why: the file is public on the web space).
	 *
	 * @param PortableData $data
	 * @param array{scores: int, scans: int, skipped: list<PortableSkip>, ...} $collected
	 */
	private function readme(IL10N $l, array $data, array $collected): string {
		$lines = [
			$this->title($l, $data['name']),
			$l->t('Made on %1$s with Cantoria %2$s', [substr($data['made'], 0, 10), $data['version']]),
			'',
			$l->n('This folder is the catalog of the sheet music to take along, with %n entry.',
				'This folder is the catalog of the sheet music to take along, with %n entries.', count($data['entries'])),
			$l->t('Notes: %1$s, scans: %2$s. Only versions released for publication whose public domain is confirmed.',
				[(string)$collected['scores'], (string)$collected['scans']]),
			'',
			$l->t('How to use it: put all files of this folder, as they are, on a web space with https and open its address. No PHP, no database and no Nextcloud are needed.'),
			$l->t('Opened once with a network, the browser keeps the catalog on the device; from then on it opens without one.'),
			$l->t('Opened from a folder of a computer (a double click on index.html), the browser refuses to read the files. For that, make the catalog as a single file in Cantoria.'),
			$l->t('The catalog is a copy and cannot be taken back: everyone who gets the address or the files keeps them.'),
			$l->t('A new copy replaces the old one on the web space; the devices fetch it the next time they open the page with a network.'),
			$l->t('Questions: please ask the music librarians.'),
		];
		if ($collected['skipped'] !== []) {
			// only the number: the folder goes onto a web space, and which files stayed out and why (rights,
			// names of files in the archive folder, shelf marks) is shown to the maker before the download only
			$lines[] = '';
			$lines[] = $l->n('%n file with notes or a scan was left out. Cantoria lists them before the download.',
				'%n files with notes or scans were left out. Cantoria lists them before the download.', count($collected['skipped']));
		}
		return implode("\r\n", $lines) . "\r\n";
	}

	private function title(IL10N $l, string $name): string {
		return $name === '' ? $l->t('Catalog of the sheet music') : $l->t('Catalog of the sheet music: %s', [$name]);
	}

	/**
	 * The translations of the app in a language (l10n/<language>.json), or
	 * none: the page is English then.
	 *
	 * @return array{translations: array<string, mixed>}
	 */
	private function translations(string $language): array {
		foreach (array_unique([$language, explode('_', $language)[0]]) as $candidate) {
			$file = $this->apps->getAppPath(Application::APP_ID) . '/l10n/' . $candidate . '.json';
			if (preg_match('/^[a-z]{2,3}(_[A-Z]{2})?$/', $candidate) === 1 && is_file($file)) {
				/** @var mixed $decoded */
				$decoded = json_decode((string)file_get_contents($file), true);
				if (is_array($decoded) && is_array($decoded['translations'] ?? null)) {
					/** @var array<string, mixed> $translations */
					$translations = $decoded['translations'];
					return ['translations' => $translations];
				}
			}
		}
		return ['translations' => []];
	}

	private function languageOf(string $uid): string {
		$language = $this->l10nFactory->getUserLanguage($this->userManager->get($uid));
		return preg_match('/^[a-z]{2,3}(_[A-Z]{2})?$/', $language) === 1 ? $language : 'en';
	}

	/** Names a file or package: the time it was made (UTC) */
	private function stamp(): string {
		return gmdate('Ymd-His', $this->time->getTime());
	}

	/**
	 * The folder of the built pages, or null in an installation without
	 * them (a checkout that was never built).
	 */
	private function builtPath(): ?string {
		$path = $this->apps->getAppPath(Application::APP_ID) . '/' . self::BUILT;
		foreach (['single.js', 'single.css', 'single-licenses.txt', 'licenses.txt', 'sw.js', 'app/cantoria-portable.js', 'app/cantoria-portable.css'] as $file) {
			if (!is_file($path . '/' . $file)) {
				return null;
			}
		}
		return $path;
	}

	/**
	 * @throws InvalidInputException
	 */
	private function requireBuilt(): string {
		return $this->builtPath()
			?? throw new InvalidInputException('The pages of the catalog to take along are missing in this installation of Cantoria. Please install the app again from the App Store.');
	}

	/**
	 * Who makes the catalog to take along: the catalog librarian, or an
	 * administrator (as the hand-over folder).
	 */
	private function requireMaker(string $uid): void {
		if (!$this->roles->isAdmin($uid)) {
			$this->roles->requireRole($uid, [Roles::LIBRARIAN]);
		}
	}

	/**
	 * Every file below a folder: path relative to it => local path, sorted.
	 *
	 * @return array<string, string>
	 */
	private static function filesBelow(string $folder): array {
		if (!is_dir($folder)) {
			return [];
		}
		$files = [];
		$iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($folder, \FilesystemIterator::SKIP_DOTS));
		/** @var \SplFileInfo $file */
		foreach ($iterator as $file) {
			if ($file->isFile()) {
				$files[str_replace('\\', '/', substr($file->getPathname(), strlen($folder) + 1))] = $file->getPathname();
			}
		}
		ksort($files);
		return $files;
	}

	private static function read(string $path): string {
		$content = @file_get_contents($path);
		if ($content === false) {
			throw new \RuntimeException('Could not read ' . basename($path));
		}
		return $content;
	}

	private static function json(mixed $value): string {
		return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
	}

	/**
	 * JSON for a script element of the page: no "<", ">" or "&" as such, so
	 * that no text of the catalog ends the element or starts a comment.
	 */
	private static function inScript(mixed $value): string {
		return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_THROW_ON_ERROR);
	}

	/** Plain text for a script element: nothing in it ends the element */
	private static function inPlainScript(string $text): string {
		return str_replace(['</', '<!--'], ['<\\/', '<\\!--'], $text);
	}

	/** A style sheet for a style element: nothing in it ends the element */
	private static function inStyle(string $css): string {
		return str_replace('</', '<\\/', $css);
	}

	private static function attribute(string $text): string {
		// for text and for attributes in double quotes
		return htmlspecialchars($text, ENT_COMPAT | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
	}
}
