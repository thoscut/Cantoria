// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The settings for playing and practising of both score views
 * (src/components/PlaybackSettings.vue), mounted (T21): three sections with
 * headings of the same kind, the third one folded until opened, and inside
 * it a small heading for each tool (D4, D25); the measures go to the view.
 */
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import PlaybackSettings from '../components/PlaybackSettings.vue'
import { readStored } from '../storage.ts'

function props(canPlay = true) {
	return {
		voiceOptions: [{ id: '', label: 'No focus voice' }, { id: 'a', label: 'Alto' }],
		canPlay,
		rangeActive: false,
		rangeError: '',
		rangeHint: 'Measures 1 to 12.',
		tempoLabel: 'Tempo: 100 %',
		tempoMin: 50,
		tempoMax: 150,
		tempoHint: 'Percent of the tempo in the score.',
		mixerVoices: [{ key: 'a', label: 'Alto' }],
		playing: false,
		lyricsVoiceLabel: 'Alto',
		syllables: [{ text: 'Der', start: 0, slot: 0, measure: 0, wordEnd: true }],
		position: 0,
		pitchVoiceLabel: 'Alto',
		pitchNotes: [],
		fifths: 0,
		marksKey: 'piece-1',
		shownFrom: '1',
		shownTo: '12',
		title: 'Abendlied',
		playbackPosition: () => 0,
		startPlayback: async () => {},
		pausePlayback: () => {},
		focus: { id: '', label: 'No focus voice' },
		mode: 'all' as const,
		rangeFrom: '1',
		rangeTo: '12',
		loop: false,
		tempo: 100,
		countIn: '0' as const,
		repeats: true,
		mix: {},
		transpose: 0,
		metronome: false,
		lyricsShown: false,
		lyricsStep: '0' as const,
		pitchShown: false,
		pitchProblem: '',
	}
}

describe('PlaybackSettings', () => {
	beforeEach(() => localStorage.clear())

	it('has one word per way of playing for singers and the archive; only the heading differs (review of 29 December 2026, round 2, PD4, K7, D9)', () => {
		const singer = mount(PlaybackSettings, { props: { ...props(), singer: true, voiceNote: 'The conductor does not see who practises.' } })
		const section = singer.findAll('.playback-settings__section')[0]
		const archive = mount(PlaybackSettings, { props: props() })
		const archiveSection = archive.findAll('.playback-settings__section')[0]
		expect(section.find('h3').text()).toBe('My voice')
		expect(archiveSection.find('h3').text()).toBe('Voice')
		for (const words of [section.text(), archiveSection.text()]) {
			for (const word of ['All equal', 'Louder', 'Alone', 'Without']) {
				expect(words).toContain(word)
			}
			expect(words).toContain('Choose a voice: then you hear it louder or alone, or the others without it.')
			// how the voice sounds is chosen with the voice
			expect(words).toContain('Sung voice (vowels of the lyrics)')
		}
		// not a second visible "My voice" above the list
		expect(section.text().match(/My voice/g)).toHaveLength(1)
		expect(section.text()).toContain('The conductor does not see who practises.')
		expect(archiveSection.text()).not.toContain('The conductor does not see')
	})

	it('says below the choice what is heard with a chosen voice (round 3, P2)', () => {
		const wrapper = mount(PlaybackSettings, { props: { ...props(), focus: { id: 'a', label: 'Alto' }, mode: 'without', voiceText: 'All voices play without your voice Alto: you sing it yourself.' } })
		const section = wrapper.findAll('.playback-settings__section')[0]
		expect(section.text()).toContain('you sing it yourself.')
		expect(section.text()).not.toContain('Choose a voice')
	})

	it('says what the conductor does not see once: below the voice, or above the microphone when "More" is open (round 3, D3, P11, P10)', async () => {
		const wrapper = mount(PlaybackSettings, { props: { ...props(), singer: true, voiceNote: 'The conductor does not see who practises.' } })
		const note = () => wrapper.text().match(/The conductor does not see who practises\./g) ?? []
		expect(note()).toHaveLength(1)
		expect(wrapper.findAll('.playback-settings__section')[0].text()).toContain('The conductor does not see')
		expect(wrapper.text()).not.toContain('Use headphones')
		await wrapper.find('button[aria-label="Show more for practising"]').trigger('click')
		expect(note()).toHaveLength(1)
		const more = wrapper.findAll('.playback-settings__section')[2]
		expect(more.text()).toContain('The conductor does not see who practises. Use headphones')
		// the headphones once, also while the pitch is on
		await wrapper.setProps({ pitchShown: true })
		expect(wrapper.text().match(/Use headphones/g)).toHaveLength(1)
	})

	it('keeps the own voice at 100 % in the mixer while it plays louder or alone (round 2, T5)', () => {
		const wrapper = mount(PlaybackSettings, { props: { ...props(), focus: { id: 'a', label: 'Alto' }, mode: 'focus', mix: { a: 0 } } })
		const slider = wrapper.find('.practice-tools__mixer input[type="range"]')
		expect((slider.element as HTMLInputElement).value).toBe('100')
		// reachable, with the reason (round 3, T8, D9)
		expect(slider.attributes('disabled')).toBeUndefined()
		expect(slider.attributes('aria-disabled')).toBe('true')
		const hint = wrapper.find(`#${slider.attributes('aria-describedby')}`)
		expect(hint.text()).toBe('With "Louder" and "Alone" the chosen voice stays at 100 %.')
		// a stored 0 % of the own voice is no change while it plays louder
		expect(wrapper.text()).not.toContain('Mixer (changed)')
	})

	it('has three sections under headings of the same kind', () => {
		const wrapper = mount(PlaybackSettings, { props: props() })
		const headings = wrapper.findAll('h3')
		expect(headings.map((heading) => heading.text())).toEqual(['Voice', 'Measures and tempo', 'More for practising'])
		// the third is a heading, not a button: the button to open it stands beside it
		expect(headings[2].find('button').exists()).toBe(false)
		for (const heading of headings) {
			expect(heading.classes()).toContain('playback-settings__heading')
		}
	})

	it('opens "More for practising" with its button, each tool under a heading of its own', async () => {
		const wrapper = mount(PlaybackSettings, { props: props() })
		const toggle = wrapper.find('button[aria-expanded]')
		expect(toggle.attributes('aria-expanded')).toBe('false')
		await toggle.trigger('click')
		expect(toggle.attributes('aria-expanded')).toBe('true')
		const more = wrapper.find(`#${toggle.attributes('aria-controls')}`)
		expect(more.findAll('h4').map((heading) => heading.text())).toEqual(['Tones and mixer', 'Lyrics', 'Your pitch while singing', 'Record myself'])
		// the remembered passages stand beside the measures they choose (review of 4 December 2026, PD3)
		expect(wrapper.findAll('h4').map((heading) => heading.text())).toContain('Remembered passages')
		expect(more.text()).not.toContain('Remembered passages')
		for (const section of more.findAll('section')) {
			const id = section.attributes('aria-labelledby')
			expect(section.find(`h4#${CSS.escape(id ?? '')}`).exists()).toBe(true)
		}
		// remembered in this browser
		expect(readStored('practice.more')).toBe('1')
	})

	it('leaves out the heading of the lyrics when the piece has none', async () => {
		const wrapper = mount(PlaybackSettings, { props: { ...props(), lyricsVoiceLabel: null, syllables: [] } })
		expect(wrapper.findAll('h4').map((heading) => heading.text())).not.toContain('Lyrics')
	})

	it('without playback offers only voice and measures', () => {
		const wrapper = mount(PlaybackSettings, { props: props(false) })
		expect(wrapper.findAll('h3').map((heading) => heading.text())).toEqual(['Voice', 'Measures'])
		expect(wrapper.find('input[type="range"]').exists()).toBe(false)
	})

	it('names the tempo slider by its label only; the hint is its description (D-7)', () => {
		const wrapper = mount(PlaybackSettings, { props: props() })
		const slider = wrapper.find('input[type="range"]')
		const label = wrapper.find(`label[for="${slider.attributes('id')}"]`)
		expect(label.text()).toBe('Tempo: 100 %')
		expect(label.text()).not.toContain('Percent of the tempo in the score.')
		// neither the slider nor the hint inside the label: screen readers would read them twice
		expect(label.element.contains(slider.element)).toBe(false)
		expect(wrapper.find(`[id="${slider.attributes('aria-describedby')}"]`).text()).toBe('Percent of the tempo in the score.')
	})

	it('shows the measures typed in', async () => {
		const wrapper = mount(PlaybackSettings, { props: props() })
		await wrapper.find('form').trigger('submit')
		expect(wrapper.emitted('applyRange')).toHaveLength(1)
	})
})
