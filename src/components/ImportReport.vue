<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * Report of a catalog import (dry run or real import), in plain words.
 */
import type { ImportReport } from '../types.ts'

import { n, t } from '../l10n.ts'
import { computed } from 'vue'
import NcButton from '@nextcloud/vue/components/NcButton'
import NcNoteCard from '@nextcloud/vue/components/NcNoteCard'
import ReportList from './ReportList.vue'
import { navigate } from '../navigation.ts'
import { choiceLabel, isModuleActive } from '../store.ts'

const props = defineProps<{
	report: ImportReport
}>()

/**
 * The server names the skipped rows first and counts them (`skipped`), and
 * the groups of works "Merge" proposes (`mergeGroups`; review of 29 December
 * 2026, round 2, E6, E7). The example row of the template is a note, not
 * a skipped row (`exampleRow`, round 3, E6). Older servers send none of them.
 */
const extra = computed(() => props.report as ImportReport & { skipped?: number, mergeGroups?: number, exampleRow?: string | null })
const skipped = computed(() => props.report.warnings.slice(0, extra.value.skipped ?? 0))
const otherWarnings = computed(() => props.report.warnings.slice(extra.value.skipped ?? 0))
const mergeGroups = computed(() => (isModuleActive('merge') ? extra.value.mergeGroups ?? 0 : 0))

/**
 * Skipped rows come right below the result, folded from 20 on with the
 * first reason in the summary. Only the count is announced, not the whole
 * list; when no row could be read, a sentence says why that usually is
 * instead of the counts (review of 29 December 2026, round 3, D4, T6).
 */
const SKIPPED_OPEN_UP_TO = 20
const skippedSummary = computed(() => {
	const count = n('cantoria', '%n row was skipped', '%n rows were skipped', skipped.value.length)
	return skipped.value.length > SKIPPED_OPEN_UP_TO ? `${count} – ${skipped.value[0]}` : count
})
const nothingRead = computed(() => skipped.value.length > 0
	&& props.report.created + props.report.changed + props.report.unchanged === 0)

const counts = computed(() => [
	{ label: t('cantoria', 'Rows in the file'), value: props.report.rows },
	{ label: props.report.dryRun ? t('cantoria', 'New copies (would be created)') : t('cantoria', 'New copies (created)'), value: props.report.created },
	{ label: props.report.dryRun ? t('cantoria', 'Copies with changes (would be updated)') : t('cantoria', 'Copies with changes (updated)'), value: props.report.changed },
	{ label: t('cantoria', 'Unchanged copies'), value: props.report.unchanged },
	{ label: t('cantoria', 'Changed fields in total'), value: props.report.fieldsChanged },
	{ label: t('cantoria', 'With MusicXML'), value: props.report.withMusicxml },
	{ label: t('cantoria', 'Internal preservation copies'), value: props.report.preservationCopies },
	{ label: t('cantoria', 'Of them with the original as working assumption ("ZU PRÜFEN")'), value: props.report.rule1Assumed ?? 0 },
	{ label: t('cantoria', 'Work groups in the file'), value: props.report.workGroups ?? 0 },
	{ label: t('cantoria', 'Copies that joined the work of their group'), value: props.report.groupedCopies ?? 0 },
])

type Distribution = { label: string, rows: { label: string, count: number }[] }

/**
 * Value => count as sorted rows.
 *
 * @param values - distribution from the report
 * @param label - how to name a value
 */
function rows(values: Record<string, number> | unknown[] | undefined, label: (key: string) => string): { label: string, count: number }[] {
	if (!values || Array.isArray(values)) {
		return []
	}
	return Object.entries(values)
		.map(([key, count]) => ({ label: key === '' ? t('cantoria', '(empty)') : label(key), count }))
		.sort((a, b) => b.count - a.count)
}

const distributions = computed<Distribution[]>(() => [
	{
		label: t('cantoria', 'Status of the copies'),
		rows: rows(props.report.distribution?.status, (key) => choiceLabel('copy', 'status', key)),
	},
	{
		label: t('cantoria', 'Rights status'),
		rows: rows(props.report.distribution?.rightsStatus, (key) => choiceLabel('version', 'rights_status', key)),
	},
	{
		label: t('cantoria', 'Repertoire'),
		rows: rows(props.report.distribution?.repertoire, (key) => key),
	},
	{
		label: t('cantoria', 'Publication'),
		rows: rows(props.report.distribution?.publication, (key) => key),
	},
].filter((distribution) => distribution.rows.length > 0))
</script>

<template>
	<div class="import-report">
		<NcNoteCard v-if="report.dryRun"
			type="info"
			:heading="t('cantoria', 'Dry run – nothing has been changed yet')">
			{{ t('cantoria', 'Please check the report. The catalog only changes when you click "Import now".') }}
		</NcNoteCard>
		<NcNoteCard v-else
			type="success"
			:heading="t('cantoria', 'Import completed')">
			<template v-if="report.snapshot">
				{{ t('cantoria', 'The previous state was saved as a snapshot: {path}', { path: report.snapshot }) }}
				<template v-if="report.snapshotOmitted > 0">
					{{ n('cantoria', 'The snapshot in the archive folder leaves out %n internal preservation copy; the complete state is in the backup folder.', 'The snapshot in the archive folder leaves out %n internal preservation copies; the complete state is in the backup folder.', report.snapshotOmitted) }}
				</template>
			</template>
			<template v-else>
				{{ t('cantoria', 'Every change is recorded in the audit log.') }}
			</template>
		</NcNoteCard>

		<!-- role "note": an error card is an alert, which would read out every row (T6) -->
		<NcNoteCard v-if="skipped.length > 0" type="error" role="note">
			<p class="hidden-visually" role="alert">
				{{ n('cantoria', '%n row was skipped', '%n rows were skipped', skipped.length) }}
			</p>
			<p v-if="nothingRead">
				{{ t('cantoria', 'No row could be read. Usually the separator or the header row does not match.') }}
			</p>
			<ReportList :summary="skippedSummary"
				:items="skipped"
				:open-up-to="SKIPPED_OPEN_UP_TO" />
		</NcNoteCard>

		<p v-if="extra.exampleRow">
			{{ t('cantoria', 'The example row of the template (row {row}) was left out.', { row: extra.exampleRow }) }}
		</p>

		<p>
			<strong>{{ report.restore ? t('cantoria', 'Restore: yes') : t('cantoria', 'Restore: no') }}</strong>
			–
			<template v-if="report.restore">
				{{ t('cantoria', 'The catalog is still empty, so all columns of the file are taken over, including read-only ones.') }}
			</template>
			<template v-else>
				{{ t('cantoria', 'The catalog already contains data. Copies are matched by their shelf mark and updated; read-only fields are kept.') }}
			</template>
		</p>

		<dl v-if="!nothingRead" class="import-report__counts">
			<div v-for="count in counts" :key="count.label">
				<dt>{{ count.label }}</dt>
				<dd>{{ count.value }}</dd>
			</div>
		</dl>

		<div v-if="distributions.length > 0" class="import-report__distributions">
			<table v-for="distribution in distributions" :key="distribution.label" class="import-report__table">
				<caption>{{ distribution.label }}</caption>
				<tbody>
					<tr v-for="row in distribution.rows" :key="row.label">
						<th scope="row">
							{{ row.label }}
						</th>
						<td>{{ row.count }}</td>
					</tr>
				</tbody>
			</table>
		</div>

		<NcNoteCard v-if="otherWarnings.length > 0" type="warning">
			<ReportList :summary="n('cantoria', '%n warning', '%n warnings', otherWarnings.length)"
				:items="otherWarnings" />
		</NcNoteCard>

		<p v-if="mergeGroups > 0" class="import-report__merge">
			{{ n('cantoria', '%n work may be in the catalog more than once (same title and composer).', '%n works may be in the catalog more than once (same title and composer).', mergeGroups) }}
			<NcButton v-if="!report.dryRun" @click="navigate('merges')">
				{{ t('cantoria', 'Merge') }}
			</NcButton>
		</p>

		<div v-if="report.notInCsv.length > 0">
			<ReportList :summary="n('cantoria', '%n copy is no longer in the import file', '%n copies are no longer in the import file', report.notInCsv.length)"
				:items="report.notInCsv"
				inline
				:open-up-to="40" />
			<p class="import-report__muted">
				{{ t('cantoria', 'They stay in the catalog – nothing is deleted. If a copy is really gone, change its status.') }}
			</p>
		</div>

		<p class="import-report__muted import-report__source">
			{{ t('cantoria', 'File: {source}', { source: report.source }) }}
			<br>
			{{ t('cantoria', 'Checksum (SHA-256): {sha256}', { sha256: report.sha256 }) }}
		</p>
	</div>
</template>

<style scoped>
.import-report {
	display: flex;
	flex-direction: column;
	gap: calc(2 * var(--default-grid-baseline));
}

.import-report__counts {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
	gap: calc(2 * var(--default-grid-baseline));
	margin: 0;
}

.import-report__counts div {
	padding: calc(2 * var(--default-grid-baseline));
	border: 1px solid var(--color-border);
	border-radius: var(--border-radius-large, 10px);
}

.import-report__counts dt {
	/* the label above its number: the core styles set dt and dd inline */
	display: block;
	color: var(--color-text-maxcontrast);
	font-size: var(--font-size-small, 13px);
}

.import-report__counts dd {
	display: block;
	margin: 0;
	font-size: 1.4em;
	font-weight: bold;
}

.import-report__distributions {
	display: flex;
	flex-wrap: wrap;
	gap: calc(4 * var(--default-grid-baseline));
}

.import-report__table caption {
	text-align: start;
	font-weight: bold;
}

.import-report__table th,
.import-report__table td {
	padding: 2px calc(2 * var(--default-grid-baseline)) 2px 0;
	text-align: start;
	font-weight: normal;
}

.import-report__table td {
	text-align: end;
	font-variant-numeric: tabular-nums;
}

.import-report__merge {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: calc(2 * var(--default-grid-baseline));
}

.import-report__muted {
	color: var(--color-text-maxcontrast);
}

.import-report__source {
	font-size: var(--font-size-small, 13px);
	overflow-wrap: anywhere;
}
</style>
