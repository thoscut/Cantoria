<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * The catalog to take along (module "portable_catalog"): what a file or a
 * package would hold now, what stays out with the reason, and the two
 * downloads. Nothing is made before a download is chosen. Used in the
 * archive management.
 */
import type { PortablePlan } from '../types.ts'

import { mdiDownload } from '@mdi/js'
import { n, t } from '../l10n.ts'
import { onMounted, ref, watch } from 'vue'
import NcButton from '@nextcloud/vue/components/NcButton'
import NcCheckboxRadioSwitch from '@nextcloud/vue/components/NcCheckboxRadioSwitch'
import NcIconSvgWrapper from '@nextcloud/vue/components/NcIconSvgWrapper'
import NcLoadingIcon from '@nextcloud/vue/components/NcLoadingIcon'
import NcNoteCard from '@nextcloud/vue/components/NcNoteCard'
import { errorMessage, fetchPortablePlan, portableFileUrl, portablePackageUrl } from '../api.ts'
import { formatSize } from '../format.ts'

const plan = ref<PortablePlan | null>(null)
const error = ref('')
const busy = ref(false)
const withScans = ref(false)
const withShelfmarks = ref(true)

async function load(): Promise<void> {
	busy.value = true
	error.value = ''
	try {
		plan.value = await fetchPortablePlan(withScans.value)
	} catch (caught) {
		error.value = errorMessage(caught)
	} finally {
		busy.value = false
	}
}

onMounted(load)
watch(withScans, load)

/**
 * What a skipped file belongs to, in one line.
 *
 * @param skipped - the skipped file
 * @param skipped.title - title of the version
 * @param skipped.shelfmark - shelf mark of a copy, or empty
 * @param skipped.file - name of the file
 */
function skippedName(skipped: { title: string, shelfmark: string, file: string }): string {
	return [skipped.title || t('cantoria', 'Untitled'), skipped.shelfmark, skipped.file].filter((part) => part !== '').join(' · ')
}
</script>

<template>
	<div class="portable-export">
		<p>
			{{ t('cantoria', 'The catalog for people without Nextcloud, as a page that needs no server. The single file lists every work with a search and opens from a folder, a stick or a mail.') }}
		</p>
		<p>
			{{ t('cantoria', 'The package also holds the notes that everyone may keep, with the score view and the practice tools. Unpacked on a web space with HTTPS, it works without a connection after the first visit.') }}
		</p>
		<p class="portable-export__muted">
			{{ t('cantoria', 'It lists versions with a copy in stock, never preservation copies, notes, remarks or loans. Whoever has the file or the address of the package can read it.') }}
		</p>
		<NcCheckboxRadioSwitch v-model="withShelfmarks" type="switch">
			{{ t('cantoria', 'With shelf marks') }}
		</NcCheckboxRadioSwitch>
		<NcCheckboxRadioSwitch v-model="withScans" type="switch">
			{{ t('cantoria', 'Package with scans (PDF) that everyone may keep') }}
		</NcCheckboxRadioSwitch>
		<NcNoteCard v-if="error" type="error">
			{{ error }}
		</NcNoteCard>
		<div class="portable-export__status" role="status">
			<p v-if="busy" class="portable-export__busy">
				<NcLoadingIcon />
				{{ t('cantoria', 'Counting …') }}
			</p>
			<p v-else-if="plan">
				{{ n('cantoria', '%n entry in the catalog.', '%n entries in the catalog.', plan.entries) }}
				{{ n('cantoria', 'The package holds the notes of %n piece.', 'The package holds the notes of %n pieces.', plan.scores) }}
				<template v-if="withScans">
					{{ n('cantoria', 'It holds %n scan.', 'It holds %n scans.', plan.scans) }}
				</template>
				{{ t('cantoria', 'Notes and scans together: about {size}.', { size: formatSize(plan.bytes) }) }}
			</p>
		</div>
		<NcNoteCard v-if="plan && !plan.ready" type="warning">
			{{ t('cantoria', 'The page of the catalog to take along is missing in this installation (js/portable). It is part of a release of the app; a copy from the repository needs "npm run build" first.') }}
		</NcNoteCard>
		<details v-if="plan && plan.skipped.length > 0" class="portable-export__skipped">
			<summary>{{ n('cantoria', '%n file stays out of the package', '%n files stay out of the package', plan.skipped.length) }}</summary>
			<ul>
				<li v-for="(skipped, index) in plan.skipped" :key="index">
					<strong>{{ skippedName(skipped) }}</strong>: {{ skipped.reason }}
				</li>
			</ul>
		</details>
		<div class="portable-export__actions">
			<NcButton :href="portableFileUrl(withShelfmarks)" :disabled="plan !== null && !plan.ready" download>
				<template #icon>
					<NcIconSvgWrapper :path="mdiDownload" />
				</template>
				{{ t('cantoria', 'Download catalog (one HTML file)') }}
			</NcButton>
			<NcButton :href="portablePackageUrl(withScans, withShelfmarks)" :disabled="plan !== null && !plan.ready" download>
				<template #icon>
					<NcIconSvgWrapper :path="mdiDownload" />
				</template>
				{{ t('cantoria', 'Download package with notes (ZIP)') }}
			</NcButton>
		</div>
	</div>
</template>

<style scoped>
.portable-export {
	display: flex;
	flex-direction: column;
	gap: calc(2 * var(--default-grid-baseline));
}

.portable-export p {
	margin: 0;
}

.portable-export__muted {
	color: var(--color-text-maxcontrast);
}

.portable-export__busy {
	display: flex;
	align-items: center;
	gap: calc(2 * var(--default-grid-baseline));
}

.portable-export__skipped summary {
	min-height: var(--default-clickable-area);
	cursor: pointer;
}

.portable-export__skipped ul {
	padding-inline-start: calc(4 * var(--default-grid-baseline));
	list-style: disc;
	overflow-wrap: anywhere;
}

.portable-export__actions {
	display: flex;
	flex-wrap: wrap;
	gap: calc(2 * var(--default-grid-baseline));
}
</style>
