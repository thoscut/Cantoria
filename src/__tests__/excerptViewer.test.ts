// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The view of a shared piece (src/sharing/ExcerptViewer.vue), mounted with
 * stand-ins for Verovio and the player (review of 29 December 2026, T9 and
 * PD12): the rules that take pressure off singers are kept by a test. A
 * chip makes the voice louder and says so, the stage makes no sound by a
 * key or a tap, the learning mode hides the text under the notes but not
 * on stage, and the way of playing is remembered per piece.
 */
import type { ScoreModel } from '../score/model.ts'

import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

class FakePlayer {

	static all: { isPlaying: boolean }[] = []

	isPlaying = false
	time = 0
	gains: ((voice: string) => number) | null = null
	constructor() {
		FakePlayer.all.push(this)
	}

	setTimeline(): void {}
	setRate(): void {}
	setVolume(): void {}
	setGains(gains: (voice: string) => number): void {
		this.gains = gains
	}

	setMetronome(): void {}
	setTimbre(): void {}
	setLoop(): void {}
	async play(): Promise<void> {
		this.isPlaying = true
	}

	pause(): void {
		this.isPlaying = false
	}

	stop(): void {
		this.isPlaying = false
	}

	seek(time: number): void {
		this.time = time
	}

	currentTime(): number {
		return this.time
	}

	async playTones(): Promise<void> {}
	destroy(): void {}

}

vi.mock('../score/player.ts', async (original) => ({
	...await original<typeof import('../score/player.ts')>(),
	ScorePlayer: FakePlayer,
}))

const MODEL = {
	measures: [{ id: 'm1', number: '1' }, { id: 'm2', number: '2' }],
	parts: [],
	voices: [
		{ key: '1.1', name: 'Sopran', part: 'Sopran', number: 1, members: [{ staff: 1, layer: 1 }], notes: 1 },
		{ key: '2.1', name: 'Alt', part: 'Alt', number: 1, members: [{ staff: 2, layer: 1 }], notes: 1 },
	],
	notesByMeasure: [[], []],
	straightOrder: [0, 1],
	timing: { measures: [], notes: new Map() },
	ties: [],
	pickup: false,
	signatures: { fifths: 0, time: '4/4' },
	tempo: null,
	quarterTempo: 100,
	tempoInFile: false,
	noteCount: 2,
} as unknown as ScoreModel

vi.mock('../score/toolkit.ts', () => ({
	createToolkit: async () => ({ setOptions: () => {}, destroy: () => {} }),
}))

vi.mock('../score/model.ts', async (original) => ({
	...await original<typeof import('../score/model.ts')>(),
	loadScore: () => MODEL,
	selectMeasures: () => {},
	renderPages: () => ['<svg><g class="measure" data-id="m1"><g class="note" data-id="n1"><use/></g><g class="verse"><text>Der</text></g></g></svg>'],
	playbackTimeline: () => ({ events: [], measures: [{ index: 0, start: 0, end: 2 }, { index: 1, start: 2, end: 4 }], duration: 4 }),
}))

const { default: ExcerptViewer } = await import('../sharing/ExcerptViewer.vue')
const { default: PracticeLyrics } = await import('../components/PracticeLyrics.vue')

/**
 * The view of a piece, loaded.
 *
 * @param props - more properties
 */
async function viewer(props: Record<string, unknown> = {}) {
	const wrapper = mount(ExcerptViewer, {
		attachTo: document.body,
		props: { xml: '<score-partwise/>', title: 'Abendlied', measureFrom: null, measureTo: null, canPlay: true, practiceKey: 'p1', ...props },
	})
	// the view lets the browser paint before it engraves
	await vi.waitFor(() => {
		if (wrapper.text().includes('Engraving the score')) {
			throw new Error('still loading')
		}
	})
	await flushPromises()
	return wrapper
}

const chip = (wrapper: Awaited<ReturnType<typeof viewer>>, name: string) => wrapper.findAll('.excerpt-viewer__chip').find((button) => button.text().includes(name))!

describe('ExcerptViewer', () => {
	beforeEach(() => {
		FakePlayer.all.length = 0
		localStorage.clear()
		document.body.innerHTML = ''
		// jsdom does not scroll
		Element.prototype.scrollBy = () => {}
	})

	it('makes a chosen voice louder, shows the way as a word and says it (PD1, PD3, T10)', async () => {
		const wrapper = await viewer()
		const alt = chip(wrapper, 'Alt')
		expect(alt.attributes('aria-pressed')).toBe('false')
		await alt.trigger('click')
		expect(alt.attributes('aria-pressed')).toBe('true')
		// the word of the settings, seen but not in the name of the button: the live region says it (round 2, PD4, T7, D13)
		expect(alt.text()).toContain('Alt · Louder')
		expect(alt.find('.excerpt-viewer__chip-mode').attributes('aria-hidden')).toBe('true')
		expect(wrapper.text()).toContain('Your voice Alt plays louder.')
		expect(wrapper.text()).toContain('My voice: Alt')
		// the chip again: no voice, all equal
		await alt.trigger('click')
		expect(alt.attributes('aria-pressed')).toBe('false')
		expect(wrapper.text()).toContain('No voice chosen: all voices play equally.')
	})

	it('adds no word to the chosen chip for "All equal" (round 3, P12)', async () => {
		const wrapper = await viewer()
		await chip(wrapper, 'Alt').trigger('click')
		await wrapper.findAll('input[type="radio"]').find((input) => input.attributes('value') === 'all')!.setValue(true)
		await nextTick()
		expect(chip(wrapper, 'Alt').attributes('aria-pressed')).toBe('true')
		expect(chip(wrapper, 'Alt').find('.excerpt-viewer__chip-mode').exists()).toBe(false)
	})

	it('remembers the way of playing per piece (PD4)', async () => {
		const first = await viewer({ rememberVoice: true })
		await chip(first, 'Alt').trigger('click')
		const without = first.findAll('input[type="radio"]').find((input) => input.attributes('value') === 'without')!
		await without.setValue(true)
		await nextTick()
		expect(JSON.parse(localStorage.getItem('cantoria.practice.p1') ?? '{}').mode).toBe('without')
		first.unmount()
		const again = await viewer({ rememberVoice: true })
		expect(chip(again, 'Alt').text()).toContain('Without')
		again.unmount()
		// a link that names its voice plays it louder, whatever was remembered (round 2, T10)
		const excerpt = await viewer({ voice: 'Alt', rememberVoice: true })
		expect(chip(excerpt, 'Alt').text()).toContain('Louder')
		expect(JSON.parse(localStorage.getItem('cantoria.practice.p1') ?? '{}').mode, 'and it does not change what is remembered').toBe('without')
	})

	it('brings the own voice back louder after it was given up once (round 2, PD1)', async () => {
		const first = await viewer({ rememberVoice: true })
		const alt = chip(first, 'Alt')
		await alt.trigger('click')
		// the chip again: all voices equally, to listen to the whole piece
		await alt.trigger('click')
		await nextTick()
		expect(JSON.parse(localStorage.getItem('cantoria.practice.p1') ?? '{}').mode).not.toBe('all')
		first.unmount()
		const again = await viewer({ rememberVoice: true })
		expect(chip(again, 'Alt').attributes('aria-pressed')).toBe('true')
		expect(chip(again, 'Alt').text()).toContain('Louder')
	})

	it('hides the text under the notes while learning the lyrics, not on stage (PD12, T9)', async () => {
		const wrapper = await viewer()
		const pages = () => wrapper.find('.excerpt-viewer__pages')
		expect(pages().classes()).not.toContain('excerpt-viewer__pages--learning')
		const vm = wrapper.vm as unknown as { $: { setupState: { lyricsShown: boolean, lyricsStep: string } } }
		vm.$.setupState.lyricsShown = true
		vm.$.setupState.lyricsStep = '1'
		await nextTick()
		expect(pages().classes()).toContain('excerpt-viewer__pages--learning')
		await wrapper.setProps({ stage: true })
		expect(pages().classes()).not.toContain('excerpt-viewer__pages--learning')
	})

	it('makes no sound on stage by Space or a tap into the notes (T9)', async () => {
		const wrapper = await viewer({ stage: true })
		await wrapper.find('.excerpt-viewer__score').trigger('keydown', { key: ' ' })
		await wrapper.find('g.note').trigger('click')
		await flushPromises()
		expect(FakePlayer.all.some((player) => player.isPlaying)).toBe(false)
		// off stage the same key plays
		await wrapper.setProps({ stage: false })
		await wrapper.find('.excerpt-viewer__score').trigger('keydown', { key: ' ' })
		await flushPromises()
		expect(FakePlayer.all.some((player) => player.isPlaying)).toBe(true)
	})

	it('makes no sound on stage or while recording by a tap on a word (round 3, T1, D12)', async () => {
		const wrapper = await viewer({ stage: true })
		await chip(wrapper, 'Alt').trigger('click')
		const lyrics = () => wrapper.findComponent(PracticeLyrics)
		expect(lyrics().props('playable')).toBe(false)
		await wrapper.setProps({ stage: false })
		expect(lyrics().props('playable')).toBe(true)
		const vm = wrapper.vm as unknown as { $: { setupState: { recorderState: string } } }
		vm.$.setupState.recorderState = 'recording'
		await nextTick()
		expect(lyrics().props('playable')).toBe(false)
	})

	it('says "Pickup" for the measure 0 (D9)', async () => {
		MODEL.measures[0].number = '0'
		try {
			const wrapper = await viewer()
			expect(wrapper.find('.excerpt-viewer__measure').text()).toBe('Pickup')
		} finally {
			MODEL.measures[0].number = '1'
		}
	})

	it('shows a remembered change of the sound in the bar, with the way back (PD5)', async () => {
		localStorage.setItem('cantoria.practice.p1', JSON.stringify({ v: 1, tempo: 100, linkTempo: null, transpose: -2, metronome: false, mix: { 2.1: 0 } }))
		const wrapper = await viewer()
		const changed = wrapper.find('.excerpt-viewer__changed')
		expect(changed.text()).toContain('Transposed: 2 semitones lower')
		expect(changed.text()).toContain('Mixer changed')
		await changed.find('button[aria-label="Reset transposing"]').trigger('click')
		await flushPromises()
		expect(wrapper.find('.excerpt-viewer__changed').text()).not.toContain('Transposed')
		// the focus does not fall to the page: to the other "Reset", then to the settings (round 2, T6)
		expect(document.activeElement?.getAttribute('aria-label')).toBe('Reset the mixer')
		await wrapper.find('button[aria-label="Reset the mixer"]').trigger('click')
		await flushPromises()
		expect(wrapper.find('.excerpt-viewer__changed').exists()).toBe(false)
		expect(document.activeElement?.classList.contains('excerpt-viewer__settings-button')).toBe(true)
	})

	it('gives the calm sentence of the server to choir members, a neutral one elsewhere (P6, round 2, T3)', async () => {
		const member = await viewer({ canPlay: false, playReason: 'There is no playback of this piece here. Ask the conductor.' })
		expect(member.text()).toContain('Ask the conductor.')
		member.unmount()
		const elsewhere = await viewer({ canPlay: false })
		expect(elsewhere.text()).toContain('There is no playback of this piece here.')
		expect(elsewhere.text()).not.toContain('conductor')
	})

	it('says to choir members what the conductor does not see, beside the voice (round 2, P4, K1)', async () => {
		const member = await viewer({ rememberVoice: true })
		expect(member.find('.excerpt-viewer__controls').text()).toContain('The conductor does not see who practises.')
		member.unmount()
		const elsewhere = await viewer()
		expect(elsewhere.text()).not.toContain('The conductor does not see')
	})
})
