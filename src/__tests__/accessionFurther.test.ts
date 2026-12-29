// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * "Further copy of this version" in the form for a new accession
 * (src/components/AccessionView.vue), mounted: one line per version with
 * what tells versions apart, no further copy of a preservation copy, the
 * focus on the sentence that explains the choice, and after recording the
 * copy's own tab instead of the rights (review of 29 December 2026, round 3,
 * E1–E4, D7, T9).
 */
import type { Entry } from '../types.ts'

import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import AccessionView from '../components/AccessionView.vue'
import { entries as catalog } from '../store.ts'

const mocks = vi.hoisted(() => ({
	createAccession: vi.fn(),
	openEntry: vi.fn(),
}))

/**
 * A copy of the catalog.
 *
 * @param fields - fields that differ
 */
function entry(fields: Partial<Entry>): Entry {
	return { id: 1, shelfmark: '5-12', status: 'active', title: 'Abendlied', composer: 'Josef Rheinberger', arranger_text: null, scoring: null, preservation_copy: false, version_id: 10, ...fields } as Entry
}

vi.mock('../api.ts', () => ({
	createAccession: mocks.createAccession,
	errorMessage: (caught: unknown) => String(caught),
	fetchLabels: vi.fn(async () => []),
	fetchNextShelfmark: vi.fn(async () => ({ proposal: { binder: 5, number: 20, shelfmark: '5-20' }, binders: [{ binder: 5, highest: 19, next: 20 }], openBinders: [5] })),
	saveOpenBinders: vi.fn(),
}))
vi.mock('../store.ts', async (importOriginal) => ({
	...await importOriginal<typeof import('../store.ts')>(),
	choiceLabel: (_level: string, _key: string, value: string) => value,
	fieldInfo: () => undefined,
	isLibrarian: true,
	loadEntries: vi.fn(async () => undefined),
	openEntry: mocks.openEntry,
}))
vi.mock('@nextcloud/dialogs', () => ({ showSuccess: vi.fn(), getFilePickerBuilder: vi.fn(), FilePickerClosed: Error, FilePickerType: {} }))

// A plain input per field, named by its key (the field directory is not loaded)
const FieldInput = defineComponent({
	props: { modelValue: { type: [String, Number, null], default: null }, label: { type: String, default: '' } },
	emits: ['update:modelValue'],
	setup(props, { emit }) {
		return () => h('input', { 'aria-label': props.label, value: props.modelValue, onInput: (event: Event) => emit('update:modelValue', (event.target as HTMLInputElement).value) })
	},
})

/** The view, with the title typed. */
async function mountView() {
	const wrapper = mount(AccessionView, { attachTo: document.body, global: { stubs: { FieldInput, LabelSheet: true, ViewHeader: true, NcSelect: true } } })
	await flushPromises()
	await wrapper.find('input[aria-label="title"]').setValue('Abendlied')
	return wrapper
}

describe('a further copy of a version', () => {
	beforeEach(() => {
		document.body.innerHTML = ''
		mocks.openEntry.mockClear()
		catalog.value = [
			entry({ id: 1, shelfmark: '5-12', scoring: 'SATB' }),
			entry({ id: 2, shelfmark: '5-13', status: 'retired' }),
			entry({ id: 3, shelfmark: '7-1', version_id: 11, scoring: 'SSA' }),
			entry({ id: 4, shelfmark: '8-2', version_id: 12, preservation_copy: true }),
		]
	})

	it('lists one line per version, tells them apart and offers no further copy of a preservation copy', async () => {
		const wrapper = await mountView()
		const lines = wrapper.findAll('.accession-view__similar li')
		expect(lines).toHaveLength(3)
		expect(lines[0].text()).toContain('5-12, 5-13 (retired) · Abendlied · Josef Rheinberger · SATB')
		expect(lines[1].text()).toContain('7-1 · Abendlied · Josef Rheinberger · SSA')
		expect(lines[2].text()).not.toContain('Further copy of this version')
		const further = lines[1].findAll('button')[1]
		expect(further.text()).toBe('Further copy of this version')
		expect(document.getElementById(further.attributes('aria-describedby')!)?.textContent).toContain('7-1')
		expect(wrapper.text()).toContain('raise the number of originals')
		wrapper.unmount()
	})

	it('explains the choice, takes it back with a clear button and records the copy', async () => {
		const wrapper = await mountView()
		await wrapper.findAll('.accession-view__similar li')[1].findAll('button')[1].trigger('click')
		await flushPromises()
		const note = wrapper.find('.accession-view__further')
		expect(document.activeElement).toBe(note.element)
		expect(note.text()).toContain('Further copy of 7-1 · Abendlied')
		expect(note.text()).toContain('apply to this copy too')
		expect(wrapper.find('input[aria-label="title"]').exists()).toBe(false)
		expect(wrapper.find('button[type="submit"]').text()).toBe('Record copy')

		await wrapper.find('input[aria-label="title_source"]').setValue('Titelblatt')
		await wrapper.find('input[aria-label="Origin"]').setValue('Leihe')
		mocks.createAccession.mockResolvedValueOnce({ copyId: 99, versionId: 11, workId: 3, shelfmark: '5-20', label: { copyId: 99 } })
		await wrapper.find('form').trigger('submit')
		await flushPromises()
		expect(mocks.createAccession.mock.calls[0][0].version_id).toBe(11)
		expect(wrapper.text()).toContain('Its label is on the sheet below. Next: check the number of originals')
		await wrapper.find('.accession-view__result button').trigger('click')
		expect(mocks.openEntry).toHaveBeenCalledWith(99, 'overview')
		wrapper.unmount()
	})

	it('records a new piece after all', async () => {
		const wrapper = await mountView()
		await wrapper.findAll('.accession-view__similar li')[0].findAll('button')[1].trigger('click')
		const back = wrapper.findAll('.accession-view__similar button').find((button) => button.text() === 'Record as a new piece after all')
		await back!.trigger('click')
		expect(wrapper.find('input[aria-label="title"]').exists()).toBe(true)
		expect(wrapper.find('button[type="submit"]').text()).toBe('Record accession')
		wrapper.unmount()
	})
})
