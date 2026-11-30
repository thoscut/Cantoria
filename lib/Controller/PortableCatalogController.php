<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Controller;

use OCA\Cantoria\AppInfo\Application;
use OCA\Cantoria\Attribute\RequiresModule;
use OCA\Cantoria\Exception\UserFacingException;
use OCA\Cantoria\Service\Modules;
use OCA\Cantoria\Service\PortableCatalogService;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\FrontpageRoute;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\OpenAPI;
use OCP\AppFramework\Http\Attribute\UserRateLimit;
use OCP\AppFramework\Http\DataDownloadResponse;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Response;
use OCP\AppFramework\Http\StreamResponse;
use OCP\IL10N;
use OCP\IRequest;
use Psr\Log\LoggerInterface;

/**
 * The catalog to take along (module "portable_catalog", see docs/api.md):
 * what a file or a package would hold, and the two downloads, for the
 * catalog librarian and administrators (checked by the service). The
 * downloads are plain links of the browser, read the catalog and the
 * archive folder and write nothing but the entry in the audit log.
 *
 * @psalm-import-type PortableSkip from PortableCatalogService
 * @psalm-suppress UnusedClass
 */
#[OpenAPI(OpenAPI::SCOPE_IGNORE)]
#[RequiresModule(Modules::PORTABLE_CATALOG)]
class PortableCatalogController extends Controller {
	use RunsActions;

	public function __construct(
		IRequest $request,
		private ?string $userId,
		private PortableCatalogService $portable,
		private IL10N $l,
		private LoggerInterface $logger,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	/**
	 * What a file or a package would hold now, and what stays out with the
	 * reason; nothing is made.
	 */
	#[NoAdminRequired]
	#[UserRateLimit(limit: 30, period: 600)]
	#[FrontpageRoute(verb: 'GET', url: '/api/portable-catalog')]
	public function plan(int $scans = 0): JSONResponse {
		return $this->run(function (string $uid) use ($scans): array {
			$plan = $this->portable->plan($uid, $scans === 1);
			$plan['skipped'] = array_map(fn (array $skipped): array => ['reason' => $this->l->t($skipped['reason'])] + $skipped, $plan['skipped']);
			return $plan;
		});
	}

	/**
	 * The catalog as one HTML file.
	 */
	#[NoAdminRequired]
	#[NoCSRFRequired]
	#[UserRateLimit(limit: 10, period: 600)]
	#[FrontpageRoute(verb: 'GET', url: '/api/portable-catalog/file')]
	public function file(int $shelfmarks = 1): Response {
		return $this->download(function (string $uid) use ($shelfmarks): Response {
			$file = $this->portable->html($uid, $shelfmarks === 1);
			return new DataDownloadResponse($file['content'], $file['name'], 'text/html; charset=utf-8');
		});
	}

	/**
	 * The catalog as a package (ZIP) for a web space, with the notes and,
	 * with `scans=1`, the scans that everyone may keep.
	 */
	#[NoAdminRequired]
	#[NoCSRFRequired]
	#[UserRateLimit(limit: 5, period: 600)]
	#[FrontpageRoute(verb: 'GET', url: '/api/portable-catalog/package')]
	public function package(int $scans = 0, int $shelfmarks = 1): Response {
		return $this->download(function (string $uid) use ($scans, $shelfmarks): Response {
			$package = $this->portable->package($uid, $scans === 1, $shelfmarks === 1);
			// sent from the temporary file, never held in memory as a whole
			$response = new StreamResponse($package['path'], Http::STATUS_OK, ['Content-Type' => 'application/zip']);
			// the name holds only letters, digits, a hyphen and a dot
			$response->addHeader('Content-Disposition', 'attachment; filename="' . $package['name'] . '"');
			return $response;
		});
	}

	/**
	 * A download for the logged-in account; a refusal as JSON with its
	 * status, as the other downloads of the app.
	 *
	 * @param callable(string): Response $make
	 */
	private function download(callable $make): Response {
		if ($this->userId === null) {
			return new JSONResponse(['error' => $this->l->t('Not logged in.')], Http::STATUS_UNAUTHORIZED);
		}
		try {
			$response = $make($this->userId);
		} catch (UserFacingException $e) {
			return $this->errorResponse($e);
		} catch (\Throwable $e) {
			$this->logger->error('Cantoria: ' . $e->getMessage(), ['exception' => $e]);
			return new JSONResponse(['error' => $this->l->t('The server could not finish this. Please try again in a moment. If it happens again, tell the administration this request ID for the Nextcloud log: %s',
				[$this->request->getId()])], Http::STATUS_INTERNAL_SERVER_ERROR);
		}
		$response->addHeader('X-Content-Type-Options', 'nosniff');
		// a copy of the catalog: not for the caches between the server and the browser
		$response->cacheFor(0, false, false);
		return $response;
	}
}
