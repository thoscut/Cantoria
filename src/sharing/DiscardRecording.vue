<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * Asks before another piece replaces the shown one, or the score view of the
 * archive closes, while a recording of oneself is not saved (milestone 0.19):
 * the view of each piece is new, and the recording would be gone without a
 * word.
 */
import NcButton from '@nextcloud/vue/components/NcButton'
import NcDialog from '@nextcloud/vue/components/NcDialog'
import { t } from '../l10n.ts'

defineProps<{
	/** the piece that would be opened; without one, the score view would close */
	next?: string
	/** a new recording would replace it (review of 29 December 2026, P10) */
	again?: boolean
}>()

const emit = defineEmits<{
	/** open the other piece or record anew; the recording is gone */
	discard: []
	/** stay with the recording */
	stay: []
	/** with "again": save the recording first, then record anew (review of 29 December 2026, round 2, D11) */
	save: []
}>()
</script>

<template>
	<!-- Both answers in full: where they do not fit side by side, they stand one below the other (D29) -->
	<NcDialog :name="again ? t('cantoria', 'New recording?') : t('cantoria', 'Discard the recording?')"
		:open="true"
		size="small"
		dialog-classes="discard-recording"
		@update:open="(open: boolean) => open || emit('stay')">
		<p v-if="again">
			{{ t('cantoria', 'Your recording is not saved. A new recording replaces it.') }}
		</p>
		<p v-else-if="next !== undefined">
			{{ t('cantoria', 'Your recording is not saved. If you open "{title}" now, it is gone.', { title: next }) }}
		</p>
		<p v-else>
			{{ t('cantoria', 'Your recording is not saved. If you close the score now, it is gone.') }}
		</p>
		<!-- before a new recording the most frequent wish is to keep both: save first (D11) -->
		<template v-if="again" #actions>
			<NcButton variant="tertiary" @click="emit('stay')">
				{{ t('cantoria', 'Cancel') }}
			</NcButton>
			<NcButton variant="tertiary" @click="emit('discard')">
				{{ t('cantoria', 'Record again without saving') }}
			</NcButton>
			<!-- two steps, both in the name (round 3, D8) -->
			<NcButton variant="primary" @click="emit('save')">
				{{ t('cantoria', 'Save and record again') }}
			</NcButton>
		</template>
		<template v-else #actions>
			<NcButton variant="tertiary" @click="emit('discard')">
				{{ next !== undefined ? t('cantoria', 'Discard and open') : t('cantoria', 'Discard and close') }}
			</NcButton>
			<NcButton variant="primary" @click="emit('stay')">
				{{ t('cantoria', 'Keep the recording') }}
			</NcButton>
		</template>
	</NcDialog>
</template>

<style>
/* The answers in full (D29): they wrap below each other and keep their words */
.discard-recording .dialog__actions {
	flex-wrap: wrap;
}

.discard-recording .dialog__actions .button-vue {
	max-width: 100%;
}

.discard-recording .dialog__actions .button-vue__text {
	white-space: normal;
	text-align: center;
}
</style>
