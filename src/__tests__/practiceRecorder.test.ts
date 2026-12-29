// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Recording oneself (src/components/PracticeRecorder.vue), mounted with a
 * stand-in for the microphone: "Record again" asks first while the last
 * recording is not saved (review of 29 December 2026, P10).
 */
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

let started = 0

vi.mock('../score/recording.ts', async (original) => ({
	...await original<typeof import('../score/recording.ts')>(),
	recordingProblem: () => null,
	SelfRecorder: class {

		async start(): Promise<void> {
			started++
		}

		async stop(): Promise<Blob> {
			return new Blob(['take'], { type: 'audio/webm' })
		}

		cancel(): void {}

	},
}))

const { default: PracticeRecorder } = await import('../components/PracticeRecorder.vue')

async function recorded() {
	const wrapper = mount(PracticeRecorder, {
		attachTo: document.body,
		props: { title: 'Abendlied', playing: false, position: () => 0, startPlayback: async () => {}, pausePlayback: () => {} },
	})
	const button = (text: string) => wrapper.findAll('button').find((candidate) => candidate.text() === text)!
	await button('Record myself').trigger('click')
	await flushPromises()
	await button('Stop recording').trigger('click')
	await flushPromises()
	return { wrapper, button }
}

describe('PracticeRecorder', () => {
	beforeEach(() => {
		started = 0
		document.body.innerHTML = ''
		URL.createObjectURL = () => 'blob:take'
		URL.revokeObjectURL = () => {}
	})

	const dialogButton = (text: string) => [...document.body.querySelectorAll('button')].find((candidate) => candidate.textContent?.trim() === text)!

	it('asks before a new recording replaces one that is not saved', async () => {
		const { button } = await recorded()
		expect(started).toBe(1)
		await button('Record again').trigger('click')
		await flushPromises()
		expect(started).toBe(1)
		expect(document.body.textContent).toContain('Your recording is not saved. A new recording replaces it.')
		dialogButton('Record again without saving').click()
		await flushPromises()
		expect(started).toBe(2)
	})

	it('offers to save first, then records anew (review of 29 December 2026, round 2, D11)', async () => {
		const { wrapper, button } = await recorded()
		const downloads: string[] = []
		const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function(this: HTMLAnchorElement) {
			downloads.push(this.download)
		})
		await button('Record again').trigger('click')
		await flushPromises()
		dialogButton('Save and record again').click()
		await flushPromises()
		click.mockRestore()
		expect(downloads).toEqual(['Abendlied_recording.webm'])
		expect(started).toBe(2)
		expect(wrapper.emitted('update:state')?.at(-1)).toEqual(['recording'])
	})

	it('records again at once after the recording was saved, and tells the view it is saved (P5, T8)', async () => {
		const { wrapper, button } = await recorded()
		expect(wrapper.emitted('update:state')?.at(-1)).toEqual(['ready'])
		// jsdom cannot download: the link only marks the recording as saved here
		document.addEventListener('click', (event) => event.preventDefault(), { once: true })
		await wrapper.find('a[download]').trigger('click')
		await flushPromises()
		// saved: nothing is lost when the piece changes
		expect(wrapper.emitted('update:state')?.at(-1)).toEqual(['idle'])
		await button('Record again').trigger('click')
		await flushPromises()
		expect(started).toBe(2)
		expect(document.body.textContent).not.toContain('A new recording replaces it.')
	})

	it('waits for "Record again" after saving on an iPhone, where the download asks in a sheet (round 3, D8)', async () => {
		const agent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')
		const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
		try {
			const { wrapper, button } = await recorded()
			await button('Record again').trigger('click')
			await flushPromises()
			dialogButton('Save and record again').click()
			await flushPromises()
			expect(started).toBe(1)
			expect(document.activeElement?.textContent?.trim()).toBe('Record myself')
			// where to look, instead of "save it" (round 3, K7)
			expect(wrapper.text()).toContain('Saved? Look for the recording in "Files"')
			expect(wrapper.text()).not.toContain('save it to keep it')
		} finally {
			agent.mockRestore()
			click.mockRestore()
		}
	})

	it('gives one thing to listen for', async () => {
		const { wrapper } = await recorded()
		expect(wrapper.text()).toContain('listen for one thing, such as the entries or the words.')
	})
})
