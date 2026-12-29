<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

// "Not activated yet" for accounts without a role and "No access yet" for
// the concert folder (Nextcloud's error layout): what is wrong, whom to ask,
// and the guides. The texts are
// translated by the controller.

/** @var array{heading: string, message: string, membersGuideUrl?: string, membersGuideLabel?: string, guideUrl: string, guideLabel: string} $_ */
?>

<div class="guest-box">
	<h2><?php p($_['heading']); ?></h2>
	<p class="hint"><?php p($_['message']); ?></p>
	<?php if (isset($_['membersGuideUrl'], $_['membersGuideLabel'])): ?>
	<p><a href="<?php p($_['membersGuideUrl']); ?>" target="_blank" rel="noopener noreferrer"><?php p($_['membersGuideLabel']); ?></a></p>
	<?php endif; ?>
	<p><a href="<?php p($_['guideUrl']); ?>" target="_blank" rel="noopener noreferrer"><?php p($_['guideLabel']); ?></a></p>
</div>
