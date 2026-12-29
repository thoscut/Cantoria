// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The dialog that makes a link (src/components/LinkDialog.vue), mounted: a
 * link for the choir does not take over the voice the conductor listened
 * to, and the box of what the recipients see says which voice they hear
 * (review of 29 December 2026, PD1 and PD13).
 */
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h } from 'vue'

const OPTION = { available: true, allowed: true, reason: null, scan: false, scanReason: null, playback: true, practiceAudio: true, offline: null, until: null, quantity: null }

vi.mock('../api.ts', () => ({
	createLink: vi.fn(),
	errorMessage: (caught: unknown) => String(caught),
	fetchLinkOptions: vi.fn(async () => ({ members: OPTION, public: OPTION, scans: [] })),
	linkUrl: (token: string) => '/s/' + token,
}))
vi.mock('../store.ts', () => ({ canShareOutside: computed(() => true) }))
vi.mock('@nextcloud/dialogs', () => ({ showSuccess: vi.fn() }))

const ActionDialog = defineComponent({
	name: 'ActionDialog',
	setup(props, { slots }) {
		return () => h('div', { class: 'dialog' }, slots.default?.())
	},
})
const DateField = defineComponent({
	name: 'DateField',
	setup() {
		return () => h('input', { class: 'date' })
	},
})

const { default: LinkDialog } = await import('../components/LinkDialog.vue')

/**
 * The dialog as the score view opens it, with the voice it showed.
 *
 * @param voice - the highlighted voice of the score view
 */
async function dialog(voice: string | null) {
	const wrapper = mount(LinkDialog, {
		props: { copyId: 1, shelfmark: '6-8', prefill: { voice, tempo: 70 } },
		global: { stubs: { ActionDialog, DateField } },
	})
	await flushPromises()
	return wrapper
}

const voiceField = (wrapper: Awaited<ReturnType<typeof dialog>>) => wrapper.findAll('input').find((input) => input.element.closest('.input-field')?.textContent?.includes('Voice'))!

describe('LinkDialog', () => {
	it('leaves the voice of the score view out of a link for the choir members and says why', async () => {
		const wrapper = await dialog('Alt')
		expect((voiceField(wrapper).element as HTMLInputElement).value).toBe('Alt')
		await wrapper.find('input[type="radio"][value="members"]').setValue(true)
		await flushPromises()
		expect((voiceField(wrapper).element as HTMLInputElement).value).toBe('')
		// one explanation, the preview; no helper text that says it again (K8)
		expect(wrapper.text()).not.toContain('Leave empty')
		expect(wrapper.find('.link-dialog__preview-voice').text()).toBe('Each choir member hears their own voice the way they practised it last (at first louder). Whoever has not chosen a voice yet hears all voices equally.')
	})

	it('says when all choir members hear one voice', async () => {
		const wrapper = await dialog(null)
		await wrapper.find('input[type="radio"][value="members"]').setValue(true)
		await flushPromises()
		await voiceField(wrapper).setValue('Tenor')
		expect(wrapper.find('.link-dialog__preview-voice').text()).toBe('All choir members hear Tenor louder.')
	})
})
