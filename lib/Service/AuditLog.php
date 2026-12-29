<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Cantoria\Service;

use OCA\Cantoria\Db\AuditEntry;
use OCA\Cantoria\Db\AuditEntryMapper;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IUserManager;

/**
 * Writes the audit log: who, when, what, old, new, reason. Changes that belong
 * together share one operation id. Choir members are recorded by their role
 * only, without account or name, and with the day only (in a small voice
 * group the time of day could tell who it was).
 */
class AuditLog {
	public function __construct(
		private AuditEntryMapper $mapper,
		private IUserManager $userManager,
		private Roles $roles,
		private ITimeFactory $time,
	) {
	}

	public function newOperation(): string {
		return bin2hex(random_bytes(16));
	}

	public function record(
		string $operation,
		?string $uid,
		string $objectType,
		?int $objectId,
		string $action,
		?string $field = null,
		mixed $oldValue = null,
		mixed $newValue = null,
		?string $reason = null,
	): void {
		$roles = $uid === null ? [] : $this->roles->rolesOf($uid);
		if ($uid !== null && $roles === [] && $this->roles->isMember($uid)) {
			$this->recordForMember($operation, $objectType, $objectId, $action, $field, $oldValue, $newValue, $reason);
			return;
		}
		$this->write($operation, $uid, $roles, $this->time->getTime(), $objectType, $objectId, $action, $field, $oldValue, $newValue, $reason);
	}

	/**
	 * Records what a choir member did (practice audio of a shared excerpt):
	 * without account and name, only the role (milestone 0.11), and at the
	 * start of the day (UTC) instead of to the second. The way of the choir
	 * members uses it for every account, also one with a role in the archive
	 * (review of 29 December 2026, round 2, T1).
	 */
	public function recordForMember(
		string $operation,
		string $objectType,
		?int $objectId,
		string $action,
		?string $field = null,
		mixed $oldValue = null,
		mixed $newValue = null,
		?string $reason = null,
	): void {
		$time = $this->time->getTime();
		$this->write($operation, null, [Roles::MEMBER], $time - $time % 86400, $objectType, $objectId, $action, $field, $oldValue, $newValue, $reason);
	}

	/**
	 * Prepares entries for reading (the audit list, the history of a piece):
	 * practice audio files recorded without an account leave out their id,
	 * whose order would place them between entries with a time, and those of
	 * the current day are not shown yet, so that nobody can watch them come in
	 * (review of 29 December 2026, round 3, T2). Their id becomes a negative
	 * number taken from the random operation id: unique, but in no order.
	 *
	 * @param list<AuditEntry> $entries
	 * @return list<AuditEntry>
	 */
	public static function forReaders(array $entries, int $now): array {
		$today = $now - $now % 86400;
		$shown = [];
		foreach ($entries as $entry) {
			if ($entry->getUserId() === null && $entry->getAction() === PracticeAudioService::ACTION) {
				if ($entry->getTime() >= $today) {
					continue;
				}
				$entry->setId(-1 - crc32($entry->getOperation()));
			}
			$shown[] = $entry;
		}
		return $shown;
	}

	/**
	 * @param list<string> $roles
	 */
	private function write(string $operation, ?string $uid, array $roles, int $time, string $objectType, ?int $objectId, string $action,
		?string $field, mixed $oldValue, mixed $newValue, ?string $reason): void {
		$entry = new AuditEntry();
		$entry->setOperation($operation);
		$entry->setTime($time);
		$entry->setUserId($uid);
		$entry->setUserName($uid === null ? null : $this->userManager->getDisplayName($uid));
		$entry->setRoles($roles === [] && $uid === null ? null : implode(',', $roles));
		$entry->setObjectType($objectType);
		$entry->setObjectId($objectId);
		$entry->setAction($action);
		$entry->setField($field);
		$entry->setOldValue(self::asText($oldValue));
		$entry->setNewValue(self::asText($newValue));
		$entry->setReason($reason === '' ? null : $reason);
		$this->mapper->insert($entry);
	}

	private static function asText(mixed $value): ?string {
		if ($value === null) {
			return null;
		}
		if (is_bool($value)) {
			return $value ? '1' : '0';
		}
		if (is_scalar($value)) {
			return (string)$value;
		}
		return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
	}
}
