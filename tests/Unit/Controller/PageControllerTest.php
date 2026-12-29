<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Tests\Unit\Controller;

use OCA\Cantoria\Controller\PageController;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The page "Not activated yet" links the guide for choir members and the
 * section of the guide about a missing role, in the language of the account (the anchors themselves are
 * checked against the guides in src/__tests__/docs.test.ts).
 */
#[CoversClass(PageController::class)]
final class PageControllerTest extends TestCase {
	public function testLinksTheGermanUserGuideForGerman(): void {
		foreach (['de', 'de_DE'] as $language) {
			self::assertSame('https://github.com/thoscut/Cantoria/blob/main/docs/de/benutzerhandbuch.md#kein-zugang-zum-notenarchiv',
				PageController::noAccessGuideUrl($language));
		}
	}

	public function testLinksTheEnglishUserGuideOtherwise(): void {
		self::assertSame('https://github.com/thoscut/Cantoria/blob/main/docs/user-guide.md#no-access-to-the-music-archive',
			PageController::noAccessGuideUrl('en'));
	}

	/**
	 * The page speaks to the singers first and links their guide (review of
	 * 29 December 2026, round 2, P11).
	 */
	public function testLinksTheGuideForChoirMembersInTheLanguageOfTheAccount(): void {
		$docs = 'https://github.com/thoscut/Cantoria/blob/main/docs/';
		foreach (['de_DE' => 'de/fuer-chormitglieder.md', 'en' => 'for-choir-members.md'] as $language => $file) {
			self::assertSame($docs . $file, PageController::membersGuideUrl($language));
			self::assertFileExists(dirname(__DIR__, 3) . '/docs/' . $file);
		}
	}
}
