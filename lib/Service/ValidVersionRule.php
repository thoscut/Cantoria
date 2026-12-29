<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Service;

use OCA\Cantoria\Db\Copy;
use OCA\Cantoria\Db\WorkVersion;

/**
 * The valid version of a work (module "valid_version"): one rule for the
 * concert page and the start page. Only a work with more than one version
 * needs a choice (review of 29 December 2026, P8; round 2, P8).
 *
 * @psalm-type WorkVersions = array{versions: int, valid: ?int}
 */
final class ValidVersionRule {
	/**
	 * Per work: the number of its versions and the version marked as valid.
	 * Only versions with a copy count: one left empty by moving its copies
	 * is no choice (review of 29 December 2026, round 3, K5).
	 *
	 * @param iterable<WorkVersion> $versions all versions
	 * @param iterable<Copy> $copies all copies
	 * @return array<int, WorkVersions> work id => versions
	 */
	public static function perWork(iterable $versions, iterable $copies): array {
		$withCopies = [];
		foreach ($copies as $copy) {
			$withCopies[$copy->getVersionId()] = true;
		}
		$perWork = [];
		foreach ($versions as $version) {
			if (!isset($withCopies[$version->getId()])) {
				continue;
			}
			$work = $version->getWorkId();
			$perWork[$work] ??= ['versions' => 0, 'valid' => null];
			$perWork[$work]['versions']++;
			if ($version->getValidSince() !== null) {
				$perWork[$work]['valid'] = $version->getId();
			}
		}
		return $perWork;
	}

	/**
	 * Whether a work still needs its valid version chosen: it has more than
	 * one version and none is marked as valid.
	 *
	 * @param WorkVersions|null $work an entry of perWork()
	 */
	public static function needsChoice(?array $work): bool {
		return $work !== null && $work['valid'] === null && $work['versions'] > 1;
	}
}
