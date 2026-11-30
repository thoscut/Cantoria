<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Command;

use OCA\Cantoria\Exception\UserFacingException;
use OCA\Cantoria\Service\Modules;
use OCA\Cantoria\Service\PortableCatalogService;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * The catalog to take along from the command line, e.g. for a job that
 * puts a fresh package on a web space every night: the same file or
 * package as in the app, for the same accounts, with the same entry in the
 * audit log.
 */
class PortableCatalog extends Command {
	public function __construct(
		private PortableCatalogService $portable,
		private Modules $modules,
	) {
		parent::__construct();
	}

	#[\Override]
	protected function configure(): void {
		$this->setName('cantoria:portable-catalog')
			->setDescription('Write the catalog to take along: one HTML file, or with --package a ZIP for a web space')
			->addArgument('user', InputArgument::REQUIRED, 'account that makes it: the catalog librarian or an administrator; its language and its view of the archive folder are used')
			->addArgument('target', InputArgument::REQUIRED, 'file to write (.html, or .zip with --package); an existing file is replaced')
			->addOption('package', null, InputOption::VALUE_NONE, 'a package (ZIP) with the notes of the versions everyone may keep')
			->addOption('scans', null, InputOption::VALUE_NONE, 'with --package: also the scans (PDF) everyone may keep')
			->addOption('no-shelfmarks', null, InputOption::VALUE_NONE, 'leave out the shelf marks');
	}

	#[\Override]
	protected function execute(InputInterface $input, OutputInterface $output): int {
		$uid = (string)$input->getArgument('user');
		$target = (string)$input->getArgument('target');
		$shelfmarks = !$input->getOption('no-shelfmarks');
		if (!$this->modules->isEnabled(Modules::PORTABLE_CATALOG)) {
			$output->writeln('<error>The module "portable_catalog" is switched off (occ cantoria:modules).</error>');
			return 1;
		}
		try {
			if ($input->getOption('package')) {
				$package = $this->portable->package($uid, (bool)$input->getOption('scans'), $shelfmarks);
				$written = copy($package['path'], $target);
				$summary = $package['scores'] . ' scores, ' . $package['scans'] . ' scans, ' . count($package['skipped']) . ' files left out (see README.txt in the package)';
			} else {
				$written = file_put_contents($target, $this->portable->html($uid, $shelfmarks)['content']) !== false;
				$summary = 'the list without notes';
			}
		} catch (UserFacingException $e) {
			$output->writeln('<error>' . vsprintf($e->getMessage(), $e->getParameters()) . '</error>');
			return 1;
		}
		if (!$written) {
			$output->writeln('<error>Could not write ' . $target . '</error>');
			return 1;
		}
		$output->writeln($target . ': ' . $summary);
		return 0;
	}
}
