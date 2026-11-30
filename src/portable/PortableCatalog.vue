<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * The list of the catalog to take along (module "portable_catalog"): every
 * version the choir has, to search, filter and sort, on a phone as on
 * paper. Plain elements of the browser, no component of Nextcloud: the
 * single file stays small and opens from a folder, a stick or a mail. An
 * entry with notes or a scan in the package links to its piece.
 */
import type { Filter, PortableEntry, SortKey } from './data.ts'

import { n, t } from '../l10n.ts'
import { computed, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'
import { formatDuration } from '../durations.ts'
import { choices, find, hashOfPiece, NO_FILTER } from './data.ts'

const props = defineProps<{
	entries: PortableEntry[]
}>()

/** So many entries at first and with every "Show more": a long list stays quick on a phone */
const STEP = 100

const filter = reactive<Filter>({ ...NO_FILTER })
const shown = ref(STEP)
const searchId = useId()
const scoringId = useId()
const languageId = useId()
const sortId = useId()
const pieceId = useId()

const scorings = computed(() => choices(props.entries, 'scoring'))
const languages = computed(() => choices(props.entries, 'language'))
const anyPiece = computed(() => props.entries.some((entry) => entry.piece !== null))
const found = computed(() => find(props.entries, filter))
const visible = computed(() => found.value.slice(0, shown.value))
const filtered = computed(() => filter.text.trim() !== '' || filter.scoring !== '' || filter.language !== '' || filter.withPiece)

const SORTS: { key: SortKey, label: () => string }[] = [
	{ key: 'title', label: () => t('cantoria', 'Title') },
	{ key: 'composer', label: () => t('cantoria', 'Composer') },
	{ key: 'shelfmark', label: () => t('cantoria', 'Shelf mark') },
]

watch(filter, () => {
	shown.value = STEP
})

const countText = computed(() => filtered.value
	? n('cantoria', '%n of {all} entries', '%n of {all} entries', found.value.length, { all: props.entries.length })
	: n('cantoria', '%n entry', '%n entries', found.value.length))

/** On paper the whole list, not only what "Show more" has opened so far (guideline 8) */
function showAll(): void {
	shown.value = Number.MAX_SAFE_INTEGER
}
onMounted(() => window.addEventListener('beforeprint', showAll))
onBeforeUnmount(() => window.removeEventListener('beforeprint', showAll))

function reset(): void {
	Object.assign(filter, NO_FILTER, { sort: filter.sort })
}

/**
 * The line below the composer: what there is to say about the version.
 *
 * @param entry - the entry
 */
function details(entry: PortableEntry): string {
	return [
		entry.kind,
		entry.arranger,
		entry.scoring,
		entry.language,
		entry.keySignature,
		entry.duration === null ? '' : t('cantoria', '{duration} min', { duration: formatDuration(entry.duration) }),
	].filter((part) => part !== '').join(' · ')
}

/**
 * What the package holds of an entry, said in words next to the title.
 *
 * @param entry - the entry
 */
function pieceText(entry: PortableEntry): string {
	if (entry.piece === null) {
		return ''
	}
	return entry.piece.score !== null
		? (entry.piece.scan !== null ? t('cantoria', 'Notes and scan') : t('cantoria', 'Sheet music'))
		: t('cantoria', 'Scan')
}
</script>

<template>
	<section class="portable-catalog" :aria-label="t('cantoria', 'Catalog')">
		<form class="portable-catalog__filter no-print" role="search" @submit.prevent>
			<div class="portable-catalog__field portable-catalog__field--wide">
				<!-- tied to its control by the id, not wrapped around it -->
				<!-- eslint-disable-next-line vuejs-accessibility/label-has-for -->
				<label :for="searchId">{{ t('cantoria', 'Search title, composer or shelf mark') }}</label>
				<input :id="searchId"
					v-model="filter.text"
					type="search"
					autocomplete="off"
					spellcheck="false">
			</div>
			<div v-if="scorings.length > 1" class="portable-catalog__field">
				<!-- tied to its control by the id, not wrapped around it -->
				<!-- eslint-disable-next-line vuejs-accessibility/label-has-for -->
				<label :for="scoringId">{{ t('cantoria', 'Scoring') }}</label>
				<select :id="scoringId" v-model="filter.scoring">
					<option value="">
						{{ t('cantoria', 'All') }}
					</option>
					<option v-for="scoring in scorings" :key="scoring" :value="scoring">
						{{ scoring }}
					</option>
				</select>
			</div>
			<div v-if="languages.length > 1" class="portable-catalog__field">
				<!-- tied to its control by the id, not wrapped around it -->
				<!-- eslint-disable-next-line vuejs-accessibility/label-has-for -->
				<label :for="languageId">{{ t('cantoria', 'Language') }}</label>
				<select :id="languageId" v-model="filter.language">
					<option value="">
						{{ t('cantoria', 'All') }}
					</option>
					<option v-for="language in languages" :key="language" :value="language">
						{{ language }}
					</option>
				</select>
			</div>
			<div class="portable-catalog__field">
				<!-- tied to its control by the id, not wrapped around it -->
				<!-- eslint-disable-next-line vuejs-accessibility/label-has-for -->
				<label :for="sortId">{{ t('cantoria', 'Sort by') }}</label>
				<select :id="sortId" v-model="filter.sort">
					<option v-for="sort in SORTS" :key="sort.key" :value="sort.key">
						{{ sort.label() }}
					</option>
				</select>
			</div>
			<div v-if="anyPiece" class="portable-catalog__check">
				<input :id="pieceId" v-model="filter.withPiece" type="checkbox">
				<!-- tied to its control by the id, not wrapped around it -->
				<!-- eslint-disable-next-line vuejs-accessibility/label-has-for -->
				<label :for="pieceId">{{ t('cantoria', 'Only pieces with notes or a scan') }}</label>
			</div>
		</form>
		<p class="portable-catalog__count" role="status">
			{{ countText }}
		</p>
		<ul v-if="visible.length > 0" class="portable-catalog__list">
			<li v-for="entry in visible" :key="entry.key" class="portable-catalog__entry">
				<h2 class="portable-catalog__title">
					<a v-if="entry.piece" :href="hashOfPiece(entry.key)">{{ entry.title || t('cantoria', 'Untitled') }}</a>
					<template v-else>
						{{ entry.title || t('cantoria', 'Untitled') }}
					</template>
					<span v-if="entry.piece" class="portable-catalog__badge">{{ pieceText(entry) }}</span>
				</h2>
				<p v-if="entry.composer" class="portable-catalog__composer">
					{{ entry.composer }}
				</p>
				<p v-if="details(entry)" class="portable-catalog__details">
					{{ details(entry) }}
				</p>
				<p v-if="entry.shelfmarks.length > 0" class="portable-catalog__details">
					{{ n('cantoria', 'Shelf mark: {marks}', 'Shelf marks: {marks}', entry.shelfmarks.length, { marks: entry.shelfmarks.join(', ') }) }}
				</p>
			</li>
		</ul>
		<div v-else class="portable-catalog__empty">
			<p>
				{{ entries.length === 0
					? t('cantoria', 'This catalog has no entries.')
					: t('cantoria', 'No entry matches. Try fewer words, or show all entries again.') }}
			</p>
			<button v-if="filtered"
				type="button"
				class="portable-button"
				@click="reset">
				{{ t('cantoria', 'Show all entries') }}
			</button>
		</div>
		<p v-if="found.length > visible.length" class="portable-catalog__more no-print">
			<button type="button" class="portable-button" @click="shown += STEP">
				{{ n('cantoria', 'Show %n more entry', 'Show %n more entries', Math.min(STEP, found.length - visible.length)) }}
			</button>
		</p>
	</section>
</template>

<style scoped>
.portable-catalog__filter {
	display: flex;
	flex-wrap: wrap;
	align-items: flex-end;
	gap: calc(3 * var(--default-grid-baseline));
	padding: calc(3 * var(--default-grid-baseline));
	border: 1px solid var(--color-border-dark);
	border-radius: var(--border-radius-container);
	background-color: var(--color-background-hover);
}

.portable-catalog__field {
	display: flex;
	flex: 1 1 10rem;
	flex-direction: column;
	gap: var(--default-grid-baseline);
	min-width: 0;
}

.portable-catalog__field--wide {
	flex: 3 1 16rem;
}

.portable-catalog__field label {
	font-weight: bold;
}

.portable-catalog__field input,
.portable-catalog__field select {
	box-sizing: border-box;
	width: 100%;
	min-height: 44px;
	padding: 0 calc(3 * var(--default-grid-baseline));
	border: 1px solid var(--color-border-maxcontrast);
	border-radius: var(--border-radius-element);
	background-color: var(--color-main-background);
	color: var(--color-main-text);
}

.portable-catalog__check {
	display: flex;
	flex: 1 1 100%;
	align-items: center;
	gap: calc(2 * var(--default-grid-baseline));
	min-height: 44px;
}

.portable-catalog__check input {
	width: 20px;
	height: 20px;
	margin: 0;
	accent-color: var(--color-primary-element);
}

.portable-catalog__count {
	margin: calc(3 * var(--default-grid-baseline)) 0 var(--default-grid-baseline);
	color: var(--color-text-maxcontrast);
}

.portable-catalog__list {
	margin: 0;
	padding: 0;
	list-style: none;
}

.portable-catalog__entry {
	padding: calc(3 * var(--default-grid-baseline)) 0;
	border-top: 1px solid var(--color-border-dark);
	break-inside: avoid;
}

.portable-catalog__title {
	display: flex;
	flex-wrap: wrap;
	align-items: baseline;
	gap: calc(2 * var(--default-grid-baseline));
	margin: 0;
	font-size: 1.1em;
	font-weight: bold;
	overflow-wrap: anywhere;
}

/* a link in a list of text needs its line: a phone hits it */
.portable-catalog__title a {
	display: inline-block;
	padding: var(--default-grid-baseline) 0;
}

.portable-catalog__badge {
	padding: 0 calc(2 * var(--default-grid-baseline));
	border: 1px solid var(--color-border-maxcontrast);
	border-radius: var(--border-radius-pill);
	font-size: var(--font-size-small);
	font-weight: normal;
	white-space: nowrap;
}

.portable-catalog__composer,
.portable-catalog__details {
	margin: 0;
	overflow-wrap: anywhere;
}

.portable-catalog__details {
	color: var(--color-text-maxcontrast);
}

.portable-catalog__empty {
	padding: calc(6 * var(--default-grid-baseline)) 0;
}

.portable-catalog__more {
	margin: calc(3 * var(--default-grid-baseline)) 0;
}

@media print {
	.portable-catalog__entry {
		padding: 6pt 0;
	}

	.portable-catalog__title a {
		color: #000;
		text-decoration: none;
	}
}
</style>
