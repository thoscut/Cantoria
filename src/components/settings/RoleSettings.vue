<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * Settings "Roles and groups": which Nextcloud groups hold which role.
 * Roles are bound to groups, never to persons. The roles are grouped as
 * archive management, choir and further roles, one row each. Before
 * saving, the form lists which groups get or lose a role and warns when
 * nobody would keep the catalog.
 */
import type { Settings } from '../../types.ts'

import { showSuccess } from '@nextcloud/dialogs'
import { t } from '../../l10n.ts'
import { computed, reactive, ref, watch } from 'vue'
import NcButton from '@nextcloud/vue/components/NcButton'
import NcLoadingIcon from '@nextcloud/vue/components/NcLoadingIcon'
import NcNoteCard from '@nextcloud/vue/components/NcNoteCard'
import GroupSelect from './GroupSelect.vue'
import GuideLink from '../GuideLink.vue'
import { errorMessage, saveSettings } from '../../api.ts'
import { ADMIN_GUIDE, adminGuideUrl } from '../../docs.ts'
import { translateLabel } from '../../format.ts'
import { catalogRoleEmpty, roleChanges } from '../../settings.ts'
import { showError } from '../../toasts.ts'
import { useUnsavedGuard } from '../../unsaved.ts'

const props = withDefaults(defineProps<{
	settings: Settings
	/** in the guided setup "Save and continue" is the main action: the button of the form steps back */
	embedded?: boolean
}>(), {
	embedded: false,
})

const emit = defineEmits<{
	/** the roles were saved; the settings as the server has them now */
	saved: [settings: Settings]
}>()

const draft = reactive<Record<string, string[]>>({})
const saving = ref(false)

/** Role keys with their translated labels, in the order of the server. */
const roles = computed(() => Object.entries(props.settings.roleLabels)
	.map(([key, label]) => ({ key, label: translateLabel(label), description: roleDescription(key), details: roleDetails(key) })))

/** The groups of roles on the form; a role of no group goes to the further roles */
const ROLE_SECTIONS: { key: string, legend: string, roles: string[] }[] = [
	{ key: 'archive', legend: t('cantoria', 'Archive management'), roles: ['librarian', 'operations'] },
	{ key: 'choir', legend: t('cantoria', 'Choir'), roles: ['conductor', 'member'] },
]
const sections = computed(() => {
	const placed = ROLE_SECTIONS.flatMap((section) => section.roles)
	return [
		...ROLE_SECTIONS.map((section) => ({ ...section, roles: roles.value.filter((role) => section.roles.includes(role.key)) })),
		{ key: 'more', legend: t('cantoria', 'Further roles'), roles: roles.value.filter((role) => !placed.includes(role.key)) },
	].filter((section) => section.roles.length > 0)
})

/**
 * Short explanation of what a role may do.
 *
 * @param role - role key
 */
function roleDescription(role: string): string {
	switch (role) {
	case 'librarian':
		return t('cantoria', 'Maintains works, versions and rights; imports the catalog and runs the file sync.')
	case 'operations':
		return t('cantoria', 'Maintains the status and counts of copies.')
	case 'conductor':
		return t('cantoria', 'Decides which version is valid for the choir.')
	case 'contributor':
		return t('cantoria', 'Tools and transcription rounds: proposals only.')
	case 'reader':
		return t('cantoria', 'Reads everything, including the audit log.')
	case 'member':
		return t('cantoria', 'Sees only the pieces and excerpts shared with choir members, while the module "Links for choir members" is on; no access to the catalog.')
	default:
		return ''
	}
}

/**
 * Who typically holds a role and what it may and may not do, for the
 * explanation that opens below the role. Kept short; the administration
 * guide has the full table.
 *
 * @param role - role key
 */
function roleDetails(role: string): { holder: string, may: string[], mayNot: string[] } | null {
	switch (role) {
	case 'librarian':
		return {
			holder: t('cantoria', 'Typically the person who keeps the music archive.'),
			may: [
				t('cantoria', 'Edit works, versions and rights; record licenses and releases'),
				t('cantoria', 'Import the catalog, run the file sync, make exports and backups'),
				t('cantoria', 'Accept proposals, close tasks, make practice audio files'),
			],
			mayNot: [t('cantoria', 'Change the settings of the app, unless the administration gave them to the group')],
		}
	case 'operations':
		return {
			holder: t('cantoria', 'Typically the person who hands out and collects the choir folders.'),
			may: [t('cantoria', 'Change the status, kind and number of copies'), t('cantoria', 'Take the inventory')],
			mayNot: [t('cantoria', 'Change works, versions or rights')],
		}
	case 'conductor':
		return {
			holder: t('cantoria', 'The conductor and the deputy.'),
			may: [
				t('cantoria', 'Choose the version that is valid for the choir'),
				t('cantoria', 'Plan concerts and song lists, answer questions'),
				t('cantoria', 'Review transcriptions, make practice audio files, use the concert folder'),
			],
			mayNot: [t('cantoria', 'Change rights and licenses')],
		}
	case 'contributor':
		return {
			holder: t('cantoria', 'Helpers or tools that transcribe scores.'),
			may: [t('cantoria', 'Propose changes and ask questions')],
			mayNot: [t('cantoria', 'Change anything directly: the music librarians accept or reject every proposal')],
		}
	case 'reader':
		return {
			holder: t('cantoria', 'Typically the board and the auditors.'),
			may: [t('cantoria', 'Read the whole catalog, the lists and the audit log')],
			mayNot: [t('cantoria', 'Change anything')],
		}
	case 'member':
		return {
			holder: t('cantoria', 'The singers.'),
			may: [t('cantoria', 'View and play the pieces and excerpts shared with choir members, on the page "Shared with me"')],
			mayNot: [t('cantoria', 'See the catalog or anything not shared with them')],
		}
	default:
		return null
	}
}

// The form follows the settings of the server (on load and after saving)
watch(() => props.settings.roles, (value) => {
	for (const key of Object.keys(draft)) {
		delete draft[key]
	}
	for (const key of Object.keys(props.settings.roleLabels)) {
		draft[key] = [...(value[key] ?? [])]
	}
}, { immediate: true })

/**
 * Display name of a group (the id for a group found only now).
 *
 * @param id - group id
 */
function groupName(id: string): string {
	return props.settings.groupNames[id] ?? id
}

/** What saving would change, per role, in words */
const changes = computed(() => roleChanges(props.settings.roles, draft).map((change) => ({
	role: translateLabel(props.settings.roleLabels[change.role] ?? change.role),
	added: change.added.map(groupName).join(', '),
	removed: change.removed.map(groupName).join(', '),
})))
const noCatalogRole = computed(() => catalogRoleEmpty(draft))

/** Groups are chosen but not saved */
const dirty = computed(() => changes.value.length > 0)
// Leaving the page asks first; the guided setup saves with "Save and continue"
useUnsavedGuard(dirty)

/**
 * Save the roles.
 *
 * @return whether they were saved
 */
async function save(): Promise<boolean> {
	saving.value = true
	try {
		emit('saved', await saveSettings({ roles: { ...draft } }))
		showSuccess(t('cantoria', 'The roles have been saved.'))
		return true
	} catch (error) {
		showError(errorMessage(error))
		return false
	} finally {
		saving.value = false
	}
}

defineExpose({ dirty, save })
</script>

<template>
	<form class="settings-block" @submit.prevent="save">
		<NcNoteCard type="info">
			<p>{{ t('cantoria', 'Roles are linked to groups. Whoever has no role cannot see the app.') }}</p>
			<GuideLink :href="adminGuideUrl(ADMIN_GUIDE.roles)" :label="t('cantoria', 'Roles and groups (administration guide)')" />
		</NcNoteCard>
		<NcNoteCard v-if="settings.groupsMissing.length > 0" type="warning">
			{{ t('cantoria', 'These groups no longer exist: {groups}. Remove them from their role and choose the right group instead.', { groups: settings.groupsMissing.join(', ') }) }}
		</NcNoteCard>
		<fieldset v-for="section in sections" :key="section.key" class="settings-roles__section">
			<legend class="settings-roles__legend">
				{{ section.legend }}
			</legend>
			<GroupSelect v-for="role in section.roles"
				:key="role.key"
				:model-value="draft[role.key] ?? []"
				:input-id="`settings-role-${role.key}`"
				:label="role.label"
				:description="role.description"
				:names="settings.groupNames"
				:disabled="saving"
				@update:model-value="draft[role.key] = $event">
				<details v-if="role.details" class="settings-roles__details">
					<summary>{{ t('cantoria', 'What this role may do') }}</summary>
					<p>{{ role.details.holder }}</p>
					<p class="settings-roles__may">
						{{ t('cantoria', 'May') }}
					</p>
					<ul>
						<li v-for="item in role.details.may" :key="item">
							{{ item }}
						</li>
					</ul>
					<p class="settings-roles__may">
						{{ t('cantoria', 'May not') }}
					</p>
					<ul>
						<li v-for="item in role.details.mayNot" :key="item">
							{{ item }}
						</li>
					</ul>
				</details>
			</GroupSelect>
		</fieldset>

		<!-- What saving does, before saving -->
		<div v-if="changes.length > 0" class="settings-block settings-roles__changes">
			<p><strong>{{ t('cantoria', 'Not saved yet. Saving changes:') }}</strong></p>
			<ul>
				<li v-for="change in changes" :key="change.role">
					{{ change.role }}:
					<template v-if="change.added">
						{{ t('cantoria', 'gets {groups}', { groups: change.added }) }}<template v-if="change.removed">
							;
						</template>
					</template>
					<template v-if="change.removed">
						{{ t('cantoria', 'loses {groups}', { groups: change.removed }) }}
					</template>
				</li>
			</ul>
			<p class="settings-block__muted">
				{{ t('cantoria', 'Members of a group get or lose the role at once. Afterwards check access to the archive folder: new role holders need it, too.') }}
			</p>
		</div>
		<NcNoteCard v-if="noCatalogRole" type="warning">
			{{ t('cantoria', 'The catalog role (music librarians) has no group: nobody can import or keep the catalog.') }}
		</NcNoteCard>

		<div class="settings-block__actions">
			<NcButton type="submit" :variant="embedded ? 'secondary' : 'primary'" :disabled="saving">
				<template v-if="saving" #icon>
					<NcLoadingIcon />
				</template>
				{{ t('cantoria', 'Save roles') }}
			</NcButton>
		</div>
	</form>
</template>

<style scoped src="./settings-block.css"></style>

<style scoped>
.settings-roles__section {
	max-width: 62em;
	margin: 0;
	padding: 0;
	border: none;
}

.settings-roles__details {
	margin-top: var(--default-grid-baseline);
}

.settings-roles__details summary {
	display: inline-flex;
	align-items: center;
	min-height: var(--default-clickable-area);
	cursor: pointer;
	text-decoration: underline;
}

.settings-roles__details summary:focus-visible {
	outline: 2px solid var(--color-main-text);
	outline-offset: 2px;
}

.settings-roles__details p {
	margin: var(--default-grid-baseline) 0 0;
}

.settings-roles__may {
	font-weight: bold;
}

.settings-roles__details ul {
	margin: 0;
	padding-inline-start: 1.5em;
	list-style: disc;
}

.settings-roles__legend {
	padding: 0;
	font-weight: bold;
	font-size: 1.1em;
}

.settings-roles__changes {
	padding: calc(2 * var(--default-grid-baseline));
	border-inline-start: 4px solid var(--color-border-maxcontrast);
}

.settings-roles__changes ul {
	margin: 0;
	padding-inline-start: 1.5em;
	list-style: disc;
}
</style>
