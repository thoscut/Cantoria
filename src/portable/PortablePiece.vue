<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * A piece of a package of the catalog to take along (module
 * "portable_catalog"): its notes with the tools for practising, as on the
 * page of a public link, and its scan. Both are files of the package; the
 * server put in only what everyone may keep. What is practised (passages,
 * tempo, mixer) stays in this browser.
 */
import type { PortableEntry } from './data.ts'

import { n, t } from '../l10n.ts'
import { onMounted, ref } from 'vue'
import NcLoadingIcon from '@nextcloud/vue/components/NcLoadingIcon'
import NcNoteCard from '@nextcloud/vue/components/NcNoteCard'
import Attribution from '../sharing/Attribution.vue'
import ExcerptViewer from '../sharing/ExcerptViewer.vue'
import { formatSize } from '../format.ts'
import { useLeaveGuard } from '../sharing/leaveGuard.ts'

const props = defineProps<{
	entry: PortableEntry
}>()

const piece = props.entry.piece
const xml = ref('')
const loading = ref(piece?.score !== null)
const failed = ref(false)
/** A recording of oneself waits unsaved */
const recordingUnsaved = ref(false)
useLeaveGuard(recordingUnsaved)

onMounted(async () => {
	if (!piece || piece.score === null) {
		return
	}
	try {
		const response = await fetch(piece.score)
		if (!response.ok) {
			throw new Error('HTTP ' + response.status)
		}
		xml.value = await response.text()
	} catch (error) {
		console.warn('Cantoria: the notes of this piece could not be read', error)
		failed.value = true
	} finally {
		loading.value = false
	}
})
</script>

<template>
	<div v-if="piece" class="portable-piece">
		<Attribution :credits="piece.credits" :notices="piece.notices" />
		<p v-if="entry.shelfmarks.length > 0" class="portable-piece__line">
			{{ n('cantoria', 'Shelf mark: {marks}', 'Shelf marks: {marks}', entry.shelfmarks.length, { marks: entry.shelfmarks.join(', ') }) }}
		</p>
		<p v-if="piece.scan" class="portable-piece__line no-print">
			<a :href="piece.scan" target="_blank" rel="noopener">{{ piece.scanSize === null
				? t('cantoria', 'Open the scan (PDF, new tab)')
				: t('cantoria', 'Open the scan (PDF, {size}, new tab)', { size: formatSize(piece.scanSize) }) }}</a>
		</p>
		<template v-if="piece.score">
			<NcLoadingIcon v-if="loading" :name="t('cantoria', 'Loading the notes …')" />
			<NcNoteCard v-else-if="failed" type="error">
				{{ t('cantoria', 'The notes of this piece could not be read. Open the catalog once with a network, so that this device keeps all of it.') }}
			</NcNoteCard>
			<template v-else>
				<NcNoteCard type="info" class="no-print">
					{{ t('cantoria', 'Playback comes from a simple synthesizer in your browser; it is no substitute for a recording.') }}
				</NcNoteCard>
				<ExcerptViewer v-model:unsaved-recording="recordingUnsaved"
					:xml="xml"
					:title="entry.title"
					:composer="entry.composer"
					:measure-from="null"
					:measure-to="null"
					:can-play="piece.canPlay"
					:practice-key="entry.key"
					:printable="piece.print" />
			</template>
		</template>
	</div>
</template>

<style scoped>
.portable-piece {
	display: flex;
	flex-direction: column;
	gap: calc(2 * var(--default-grid-baseline));
	margin-top: calc(2 * var(--default-grid-baseline));
}

.portable-piece__line {
	margin: 0;
}

.portable-piece__line a {
	display: inline-block;
	padding: calc(2 * var(--default-grid-baseline)) 0;
}
</style>
