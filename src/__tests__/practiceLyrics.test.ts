// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The lyrics line along the playback (src/components/PracticeLyrics.vue):
 * a screen reader hears that a word is missing, not underscores (review of
 * 29 December 2026, round 2, T9), and a tap on a word plays from there (PD13).
 */
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PracticeLyrics from '../components/PracticeLyrics.vue'

const SYLLABLES = [
	{ text: 'Der', start: 0, slot: 0, measure: 0, wordEnd: true },
	{ text: 'Mond', start: 1, slot: 0, measure: 0, wordEnd: true },
	{ text: 'ist', start: 2, slot: 1, measure: 1, wordEnd: true },
	{ text: 'auf', start: 3, slot: 1, measure: 1, wordEnd: false },
	{ text: 'ge', start: 4, slot: 1, measure: 1, wordEnd: true },
]

function lyrics(step: '0' | '1' | '2' | '3', playable = true) {
	return mount(PracticeLyrics, { props: { syllables: SYLLABLES, position: 0, voiceLabel: 'Alt', part: 'text', shown: true, step, playable } })
}

describe('PracticeLyrics', () => {
	it('hides the underscores from the screen reader and says what is missing (T9)', () => {
		for (const step of ['1', '2', '3'] as const) {
			const line = lyrics(step).find('.practice-lyrics__now')
			for (const hidden of line.findAll('[aria-hidden="true"]')) {
				expect(hidden.text()).toMatch(/_/)
			}
			const spoken = line.findAll('.hidden-visually').map((word) => word.text())
			expect(spoken.length).toBeGreaterThan(0)
			expect(spoken.join(' ')).not.toContain('_')
			if (step === '2') {
				expect(spoken).toContain('M…')
			} else {
				expect(spoken).toContain('(word)')
			}
		}
		// the whole text is read as it is
		expect(lyrics('0').find('.practice-lyrics__now [aria-hidden="true"]').exists()).toBe(false)
	})

	it('plays from a word that is tapped (PD13)', async () => {
		const wrapper = lyrics('0')
		const word = wrapper.findAll('.practice-lyrics__now [data-start]').find((syllable) => syllable.text() === 'Mond')!
		await word.trigger('click')
		expect(wrapper.emitted('play')).toEqual([[1]])
		// a syllable within a word plays from the start of the word (round 3, D12)
		await wrapper.findAll('.practice-lyrics__now [data-start]').find((syllable) => syllable.text() === 'ge')!.trigger('click')
		expect(wrapper.emitted('play')?.[1]).toEqual([3])
	})

	it('makes no sound when a word is tapped on stage or while recording (round 3, T1, D12)', async () => {
		const wrapper = lyrics('0', false)
		await wrapper.find('.practice-lyrics__now [data-start]').trigger('click')
		expect(wrapper.emitted('play')).toBeUndefined()
		expect(wrapper.find('.practice-lyrics__text--playable').exists()).toBe(false)
	})

	it('says once under "Learn the lyrics" that a word can be tapped (round 3, PD7)', () => {
		const choices = mount(PracticeLyrics, { props: { syllables: SYLLABLES, position: 0, voiceLabel: 'Alt', part: 'choices', shown: true, step: '0' } })
		expect(choices.find('.practice-lyrics__hint').text()).toBe('Tap a word to play from there.')
	})
})
