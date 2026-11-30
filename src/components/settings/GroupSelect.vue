<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * Choose Nextcloud groups for a role, as a row: the name and what the role
 * may do on the left, the field on the right; on a narrow screen one below
 * the other. The groups are searched through the
 * app (`GET /api/settings/groups`): Nextcloud's own list of groups needs
 * further administration privileges, which the groups given the settings
 * page do not have.
 */
import type { GroupOption } from '../../types.ts'

import { t } from '../../l10n.ts'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import NcSelect from '@nextcloud/vue/components/NcSelect'
import { errorMessage, searchGroups } from '../../api.ts'

const props = withDefaults(defineProps<{
	/** id of the input, for the label */
	inputId: string
	/** visible label */
	label: string
	/** explanation below the field, read with it */
	description?: string
	/** display names of the groups chosen so far */
	names?: Record<string, string>
	disabled?: boolean
}>(), {
	description: '',
	names: () => ({}),
	disabled: false,
})

/** The chosen group ids. */
const model = defineModel<string[]>({ required: true })

/** Groups found so far, by id */
const found = ref<Record<string, GroupOption>>({})
const loading = ref(false)
const searchError = ref('')

const selected = computed<GroupOption[]>(() => model.value.map((id) => found.value[id] ?? { id, displayName: props.names[id] ?? id }))
const options = computed<GroupOption[]>(() => Object.values(found.value).filter((group) => !model.value.includes(group.id)))

let request = 0
let timer: ReturnType<typeof setTimeout> | undefined

/**
 * Search the groups.
 *
 * @param search - part of the id or the display name
 */
async function load(search: string): Promise<void> {
	const current = ++request
	loading.value = true
	try {
		const groups = await searchGroups(search)
		if (current === request) {
			found.value = { ...found.value, ...Object.fromEntries(groups.map((group) => [group.id, group])) }
			searchError.value = ''
		}
	} catch (error) {
		if (current === request) {
			searchError.value = errorMessage(error)
		}
	} finally {
		if (current === request) {
			loading.value = false
		}
	}
}

/**
 * Search while typing, after a short pause.
 *
 * @param search - text typed so far
 */
function onSearch(search: string): void {
	clearTimeout(timer)
	timer = setTimeout(() => load(search), 250)
}

/**
 * Groups match by display name and id.
 *
 * @param option - a group
 * @param label - its display name
 * @param search - text typed so far
 */
function filterBy(option: GroupOption, label: string, search: string): boolean {
	return `${label} ${option.id}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())
}

/**
 * The selection changed.
 *
 * @param value - chosen groups
 */
function onUpdate(value: GroupOption[] | null): void {
	model.value = (value ?? []).map((group) => group.id)
}

onMounted(() => load(''))
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
	<div class="group-select">
		<div class="group-select__text">
			<!-- eslint-disable-next-line vuejs-accessibility/label-has-for -- the input with this id is inside NcSelect -->
			<label :for="inputId" class="group-select__label">{{ label }}</label>
			<!-- shown here, read with the field as its helper text -->
			<p v-if="description" class="group-select__description" aria-hidden="true">
				{{ description }}
			</p>
			<!-- more about the role, e.g. what it may do -->
			<slot />
		</div>
		<div class="group-select__field">
			<NcSelect :model-value="selected"
				:options="options"
				:input-id="inputId"
				label-outside
				:helper-text="description"
				label="displayName"
				:placeholder="t('cantoria', 'Choose groups')"
				:filter-by="filterBy"
				:loading="loading"
				:disabled="disabled"
				keep-open
				multiple
				@search="onSearch"
				@update:model-value="onUpdate" />
			<p v-if="searchError" class="group-select__error" role="alert">
				{{ t('cantoria', 'The groups could not be searched: {error}', { error: searchError }) }}
			</p>
		</div>
	</div>
</template>

<style scoped>
/* A row per role; the columns wrap below each other on a narrow screen */
.group-select {
	display: flex;
	flex-wrap: wrap;
	align-items: flex-start;
	gap: var(--default-grid-baseline) calc(4 * var(--default-grid-baseline));
	padding-block: calc(2 * var(--default-grid-baseline));
	border-bottom: 1px solid var(--color-border);
}

.group-select__text {
	flex: 1 1 16em;
	max-width: 30em;
}

/* One width for every role, whatever the groups chosen */
.group-select__field {
	flex: 1 1 18em;
	max-width: 30em;
}

.group-select__label {
	display: block;
	font-weight: bold;
}

.group-select__description {
	margin: 0;
	color: var(--color-text-maxcontrast);
}

.group-select :deep(.v-select.select) {
	width: 100%;
	margin: 0;
}

/* The helper text of the field is read with it; the description on the left shows it */
.group-select :deep(.select__helper-text) {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip-path: inset(50%);
	white-space: nowrap;
}

.group-select__error {
	margin: var(--default-grid-baseline) 0 0;
	color: var(--color-error-text, var(--color-error));
}
</style>
