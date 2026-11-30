// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The section "Catalog to take along" of the archive management
 * (src/components/PortableCatalogExport.vue), mounted with the server
 * replaced: it says beforehand what a package would hold and what stays
 * out, and the two downloads carry the chosen options.
 */

import type { PortablePlan } from '../types.ts'

import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

const server = vi.hoisted(() => ({
	plan: null as unknown,
	fails: false,
	asked: [] as boolean[],
}))

vi.mock('../api.ts', () => ({
	errorMessage: (caught: unknown) => String(caught),
	fetchPortablePlan: vi.fn(async (scans: boolean) => {
		server.asked.push(scans)
		if (server.fails) {
			throw new Error('Your role does not allow this.')
		}
		return server.plan
	}),
	portableFileUrl: (shelfmarks: boolean) => '/file?shelfmarks=' + (shelfmarks ? 1 : 0),
	portablePackageUrl: (scans: boolean, shelfmarks: boolean) => '/package?scans=' + (scans ? 1 : 0) + '&shelfmarks=' + (shelfmarks ? 1 : 0),
}))

/** A button of Nextcloud: a link when it has an address */
const NcButton = defineComponent({
	name: 'NcButton',
	props: { href: String, disabled: Boolean },
	setup(props, { slots }) {
		return () => h('a', { class: 'button', href: props.disabled ? undefined : props.href, 'aria-disabled': props.disabled ? 'true' : undefined }, slots.default?.())
	},
})

/** A switch of Nextcloud: a plain checkbox */
const NcCheckboxRadioSwitch = defineComponent({
	name: 'NcCheckboxRadioSwitch',
	props: { modelValue: Boolean },
	emits: ['update:modelValue'],
	setup(props, { slots, emit }) {
		return () => h('label', [
			h('input', { type: 'checkbox', checked: props.modelValue, onChange: (event: Event) => emit('update:modelValue', (event.target as HTMLInputElement).checked) }),
			slots.default?.(),
		])
	},
})

/** A note of Nextcloud: its text */
const NcNoteCard = defineComponent({
	name: 'NcNoteCard',
	props: { type: String },
	setup(props, { slots }) {
		return () => h('p', { class: 'note note--' + props.type }, slots.default?.())
	},
})

const { default: PortableCatalogExport } = await import('../components/PortableCatalogExport.vue')

const PLAN: PortablePlan = {
	entries: 120,
	scores: 14,
	scans: 0,
	bytes: 3 * 1024 * 1024,
	skipped: [{ title: 'Abendlied', shelfmark: '1-21', file: 'abendlied.musicxml', reason: 'Not released for publication.' }],
	ready: true,
}

async function mountSection() {
	const wrapper = mount(PortableCatalogExport, {
		global: { stubs: { NcButton, NcCheckboxRadioSwitch, NcNoteCard, NcLoadingIcon: true, NcIconSvgWrapper: true } },
	})
	await flushPromises()
	return wrapper
}

describe('PortableCatalogExport', () => {
	beforeEach(() => {
		server.plan = PLAN
		server.fails = false
		server.asked = []
	})

	it('says what a package would hold and what stays out with the reason', async () => {
		const wrapper = await mountSection()
		const status = wrapper.find('[role="status"]').text()
		expect(status).toContain('120 entries in the catalog.')
		expect(status).toContain('notes of 14 pieces')
		expect(status).not.toContain('scan.')
		expect(wrapper.find('details').text()).toContain('1 file stays out of the package')
		expect(wrapper.find('details li').text()).toBe('Abendlied · 1-21 · abendlied.musicxml: Not released for publication.')
		expect(wrapper.find('.note--warning').exists()).toBe(false)
	})

	it('puts the chosen options into the two downloads and counts again with scans', async () => {
		const wrapper = await mountSection()
		const links = () => wrapper.findAll('a.button').map((link) => link.attributes('href'))
		expect(links()).toEqual(['/file?shelfmarks=1', '/package?scans=0&shelfmarks=1'])
		const [shelfmarks, scans] = wrapper.findAll('input[type="checkbox"]')
		await shelfmarks!.setValue(false)
		server.plan = { ...PLAN, scans: 3 }
		await scans!.setValue(true)
		await flushPromises()
		expect(links()).toEqual(['/file?shelfmarks=0', '/package?scans=1&shelfmarks=0'])
		expect(server.asked).toEqual([false, true])
		expect(wrapper.find('[role="status"]').text()).toContain('It holds 3 scans.')
	})

	it('offers no download while the built page is missing, and shows a refusal of the server', async () => {
		server.plan = { ...PLAN, ready: false }
		const missing = await mountSection()
		expect(missing.find('.note--warning').text()).toContain('npm run build')
		expect(missing.findAll('a.button').map((link) => link.attributes('href'))).toEqual([undefined, undefined])

		server.fails = true
		const refused = await mountSection()
		expect(refused.find('.note--error').text()).toContain('Your role does not allow this.')
	})
})
