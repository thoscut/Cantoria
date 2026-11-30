<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * The page of the catalog to take along (module "portable_catalog"): the
 * list, and in a package the piece the address names (`#/piece/<key>`), so
 * that the back button of the browser leads from a piece to the list as it
 * was. Around both: whose catalog it is and from when, and at the foot
 * which program made it, with its license and the licenses of what it
 * brings along.
 */
import type { Component } from 'vue'
import type { PortableData } from './data.ts'

import { t } from '../l10n.ts'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PortableCatalog from './PortableCatalog.vue'
import { formatDate } from '../format.ts'
import { entryOf, pieceFromHash } from './data.ts'

const props = withDefaults(defineProps<{
	data: PortableData
	/** the view of a piece; only a package has one */
	pieceView?: Component | null
	/** license texts of the code this page brings along (the single file) */
	licenses?: string
	/** the file with these texts (a package) */
	licensesFile?: string
	/** what the package says about itself, e.g. that it is kept on this device */
	status?: string
	/** offer to reload the page: a newer copy of the package is on the device */
	reload?: boolean
}>(), {
	pieceView: null,
	licenses: '',
	licensesFile: '',
	status: '',
	reload: false,
})

/** Where the source of the program is offered (AGPL) */
const SOURCE = 'https://github.com/thoscut/Cantoria'

const hash = ref(window.location.hash)
const piece = computed(() => {
	const key = props.pieceView === null ? null : pieceFromHash(hash.value)
	const entry = key === null ? null : entryOf(props.data.entries, key)
	return entry !== null && entry.piece !== null ? entry : null
})
const heading = ref<HTMLElement | null>(null)
/** Where the list stood when a piece was opened */
let listScroll = 0

function reloadPage(): void {
	window.location.reload()
}

function onHashChange(): void {
	if (piece.value === null) {
		listScroll = window.scrollY
	}
	hash.value = window.location.hash
}

onMounted(() => window.addEventListener('hashchange', onHashChange))
onBeforeUnmount(() => window.removeEventListener('hashchange', onHashChange))

// A change of view moves the focus to its heading (WCAG 2.4.3) and the list back to where it was
watch(piece, async (now) => {
	await nextTick()
	if (now === null) {
		window.scrollTo(0, listScroll)
	} else {
		window.scrollTo(0, 0)
		heading.value?.focus()
	}
})

const madeText = computed(() => {
	const day = props.data.made.slice(0, 10)
	return day === '' ? '' : t('cantoria', 'Made on {date}', { date: formatDate(day) })
})

const title = computed(() => props.data.name === ''
	? t('cantoria', 'Catalog of the sheet music')
	: t('cantoria', 'Catalog of the sheet music: {name}', { name: props.data.name }))

watch(() => piece.value?.title ?? title.value, (text) => {
	document.title = text
}, { immediate: true })
</script>

<template>
	<div class="portable">
		<header class="portable__header">
			<h1 class="portable__name">
				{{ title }}
			</h1>
			<p class="portable__made">
				{{ madeText }}
			</p>
			<p class="portable__made no-print" role="status">
				{{ status }}
			</p>
			<button v-if="reload"
				type="button"
				class="portable-button no-print"
				@click="reloadPage">
				{{ t('cantoria', 'Reload') }}
			</button>
		</header>
		<main class="portable__main">
			<!-- The list stays as it is while a piece is open: search and place are kept -->
			<PortableCatalog v-show="piece === null" :entries="data.entries" />
			<section v-if="piece !== null && pieceView !== null" class="portable__piece">
				<p class="no-print">
					<a href="#/" class="portable__back">{{ t('cantoria', 'Back to the catalog') }}</a>
				</p>
				<h2 ref="heading" class="portable__piece-title" tabindex="-1">
					{{ piece.title }}
				</h2>
				<p v-if="piece.composer" class="portable__made">
					{{ piece.composer }}
				</p>
				<component :is="pieceView" :key="piece.key" :entry="piece" />
			</section>
		</main>
		<footer class="portable__footer no-print">
			<p>
				{{ t('cantoria', 'This catalog works without a network. It is a copy: changes are made in the archive of the choir, which hands out a new copy.') }}
			</p>
			<p>
				{{ t('cantoria', 'Made with Cantoria {version}, free software under the GNU Affero General Public License, version 3 or later.', { version: data.version }) }}
				<a :href="SOURCE" rel="noopener noreferrer" target="_blank">{{ t('cantoria', 'Source code (opens a website)') }}</a>
			</p>
			<p v-if="licensesFile">
				<a :href="licensesFile" target="_blank" rel="noopener">{{ t('cantoria', 'Licenses of the software in this page (new tab)') }}</a>
			</p>
			<details v-if="licenses">
				<summary>{{ t('cantoria', 'Licenses of the software in this page') }}</summary>
				<pre class="portable__licenses">{{ licenses }}</pre>
			</details>
		</footer>
	</div>
</template>

<style scoped>
.portable {
	box-sizing: border-box;
	max-width: 1200px;
	margin: 0 auto;
	padding: calc(4 * var(--default-grid-baseline));
}

.portable__name {
	margin: 0;
	font-size: 1.5em;
	overflow-wrap: anywhere;
}

.portable__made {
	margin: 0;
	color: var(--color-text-maxcontrast);
}

.portable__main {
	margin-top: calc(4 * var(--default-grid-baseline));
}

.portable__back {
	display: inline-block;
	padding: calc(2 * var(--default-grid-baseline)) 0;
}

.portable__piece-title {
	margin: 0;
	font-size: 1.3em;
	overflow-wrap: anywhere;
}

.portable__footer {
	margin-top: calc(8 * var(--default-grid-baseline));
	padding-top: calc(3 * var(--default-grid-baseline));
	border-top: 1px solid var(--color-border-dark);
	color: var(--color-text-maxcontrast);
}

.portable__footer summary {
	padding: calc(2 * var(--default-grid-baseline)) 0;
	cursor: pointer;
}

.portable__licenses {
	max-height: 60vh;
	overflow: auto;
	font-size: var(--font-size-small);
	white-space: pre-wrap;
}
</style>

<style>
.portable-button {
	min-height: 44px;
	padding: 0 calc(4 * var(--default-grid-baseline));
	border: 1px solid var(--color-border-maxcontrast);
	border-radius: var(--border-radius-element);
	background-color: var(--color-main-background);
	color: var(--color-main-text);
	font-weight: bold;
	cursor: pointer;
}

.portable-button:hover {
	background-color: var(--color-background-hover);
}

@media print {
	.no-print {
		display: none !important;
	}
}
</style>
