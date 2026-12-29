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
		syllables: [{ text: 'Der', start: 0, slot: 0, wordEnd: true }],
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

	it('says "My voice" on the page of a singer, and keeps the words of the archive there (review of 29 December 2026, D4, PD11)', () => {
		const singer = mount(PlaybackSettings, { props: { ...props(), singer: true } })
		const labels = singer.findAll('.playback-settings__section')[0].text()
		expect(labels).toContain('Mine louder')
		expect(labels).toContain('Only mine')
		expect(labels).toContain('Without mine')
		expect(labels).toContain('Choose your voice: then you hear it louder or alone, or you sing it yourself.')
		// how the voice sounds is chosen with the voice
		expect(labels).toContain('Sung voice (vowels of the lyrics)')
		const archive = mount(PlaybackSettings, { props: props() })
		expect(archive.text()).toContain('Focus voice louder')
		expect(archive.text()).toContain('Choose a focus voice to hear it louder, alone or without it.')
	})

	it('has three sections under headings of the same kind', () => {
		const wrapper = mount(PlaybackSettings, { props: props() })
		const headings = wrapper.findAll('h3')
		expect(headings.map((heading) => heading.text())).toEqual(['My voice', 'Measures and tempo', 'More for practising'])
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
		expect(wrapper.findAll('h3').map((heading) => heading.text())).toEqual(['My voice', 'Measures'])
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
