/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { PlayEvent, Timeline } from '../score/timeline.ts'
import type { Voice } from '../score/voices.ts'

import { describe, expect, it } from 'vitest'
import { addReading, detectPitch, FIRST_READINGS, frequencyToMidi, listeningProblem, nearOctave, NO_READINGS, pitchRange, settledTargetAt, steadyPitch, targetAt, targetNotes, tuningOf } from '../score/pitch.ts'

const RATE = 48000

/**
 * A sung tone: a fundamental with some overtones.
 *
 * @param hz - frequency of the tone
 * @param level - loudness of the fundamental
 */
function tone(hz: number, level = 0.3): Float32Array {
	const samples = new Float32Array(2048)
	for (let i = 0; i < samples.length; i++) {
		const phase = 2 * Math.PI * hz * i / RATE
		samples[i] = level * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.25 * Math.sin(3 * phase))
	}
	return samples
}

/**
 * A playback event.
 *
 * @param voice - voice member key
 * @param pitch - MIDI pitch
 * @param start - seconds
 * @param end - seconds
 * @param sound - false for a tied continuation
 */
function note(voice: string, pitch: number, start: number, end: number, sound = true): PlayEvent {
	return { id: `${voice}-${pitch}-${start}`, voice, pitch, start, end, sound, soundEnd: end, measure: 0 }
}

const ALTO: Voice = { key: '1.2', name: 'Alt', part: 'Alt', number: 1, members: [{ staff: 1, layer: 2 }], notes: 3 }

describe('finding the pitch', () => {
	it('finds the tones of singing voices', () => {
		for (const hz of [98, 220, 261.63, 440, 880]) {
			const found = detectPitch(tone(hz), RATE)
			expect(found).not.toBeNull()
			expect(Math.abs(frequencyToMidi(found!) - frequencyToMidi(hz))).toBeLessThan(0.1)
		}
	})

	it('gives nothing for silence or noise', () => {
		expect(detectPitch(new Float32Array(2048), RATE)).toBeNull()
		expect(detectPitch(tone(440, 0.001), RATE)).toBeNull()
		let seed = 1
		const noise = new Float32Array(2048).map(() => {
			seed = (seed * 16807) % 2147483647
			return seed / 2147483647 - 0.5
		})
		expect(detectPitch(noise, RATE)).toBeNull()
	})

	it('turns frequencies into MIDI pitches', () => {
		expect(frequencyToMidi(440)).toBe(69)
		expect(frequencyToMidi(880)).toBe(81)
		expect(frequencyToMidi(261.63)).toBeCloseTo(60, 2)
	})
})

describe('the tones of the voice', () => {
	const timeline: Timeline = {
		events: [
			note('1.2', 64, 0, 1),
			note('1.2', 64, 1, 2, false),
			note('1.1', 72, 0, 2),
			note('1.2', 67, 2, 3),
			note('1.2', 60, 2, 3),
		],
		measures: [{ index: 0, start: 0, end: 3 }],
		duration: 3,
	}

	it('takes the voice, a tie as one tone', () => {
		expect(targetNotes(timeline, ALTO)).toEqual([
			{ start: 0, end: 2, pitch: 64 },
			{ start: 2, end: 3, pitch: 67 },
			{ start: 2, end: 3, pitch: 60 },
		])
	})

	it('gives the tone at a time, the highest of a chord, none in a rest', () => {
		const notes = targetNotes(timeline, ALTO)
		expect(targetAt(notes, 1.5)).toBe(64)
		expect(targetAt(notes, 2.5)).toBe(67)
		expect(targetAt(notes, 3.5)).toBeNull()
		expect(pitchRange(notes)).toEqual({ low: 57, high: 70 })
		expect(pitchRange([])).toEqual({ low: 55, high: 79 })
	})
})

describe('how it is sung', () => {
	it('compares in the octave of the target', () => {
		expect(nearOctave(57.2, 69)).toBeCloseTo(69.2)
		expect(nearOctave(75, 69)).toBe(63)
		expect(tuningOf(57.2, 69)).toEqual({ cents: 20, tuning: 'in-tune' })
		expect(tuningOf(68.5, 69)).toEqual({ cents: -50, tuning: 'bit-low' })
		expect(tuningOf(69.4, 69)).toEqual({ cents: 40, tuning: 'bit-high' })
		// "just" ends at 50 cents: a half tone off is another tone (review of 29 December 2026, PD9)
		expect(tuningOf(69.8, 69)).toEqual({ cents: 80, tuning: 'high' })
		expect(tuningOf(71, 69)).toEqual({ cents: 200, tuning: 'high' })
		expect(tuningOf(66, 69)).toEqual({ cents: -300, tuning: 'low' })
	})

	it('needs a secure page, the microphone and Web Audio', () => {
		expect(listeningProblem({ isSecureContext: false })).toBe('insecure')
		expect(listeningProblem({ isSecureContext: true, navigator: {} })).toBe('unsupported')
		expect(listeningProblem({ isSecureContext: true, navigator: { mediaDevices: {} }, AudioContext: class {} })).toBeNull()
	})
})

describe('words without judging the onset (review of 4 December 2026, P1)', () => {
	const notes = [{ start: 0, end: 1, pitch: 60 }, { start: 1, end: 2, pitch: 62 }]

	it('says nothing about a tone in its first 200 ms', () => {
		expect(settledTargetAt(notes, 0.1)).toBeNull()
		expect(settledTargetAt(notes, 0.5)).toBe(60)
		expect(settledTargetAt(notes, 1.05)).toBeNull()
		expect(settledTargetAt(notes, 1.3)).toBe(62)
		expect(settledTargetAt(notes, 3)).toBeNull()
	})

	it('waits for the onset in real time, not in seconds of the score (review of 29 December 2026, T13)', () => {
		// at half the tempo 0.1 s of the score are 0.2 s of real time
		expect(settledTargetAt(notes, 0.15, 1)).toBeNull()
		expect(settledTargetAt(notes, 0.15, 0.5)).toBe(60)
		// at double tempo the onset lasts 0.4 s of the score
		expect(settledTargetAt(notes, 0.3, 2)).toBeNull()
		expect(settledTargetAt(notes, 0.45, 2)).toBe(60)
	})

	it('keeps the readings over a short gap and starts anew after silence (P2)', () => {
		let readings = NO_READINGS
		readings = addReading(readings, 60, 0)
		readings = addReading(readings, 60.1, 40)
		// a consonant: no pitch for 120 ms
		readings = addReading(readings, null, 80)
		readings = addReading(readings, null, 120)
		readings = addReading(readings, null, 160)
		expect(readings.pitches).toEqual([60, 60.1])
		readings = addReading(readings, 59.9, 200)
		expect(readings.count).toBe(3)
		// 250 ms without a tone: the voice has stopped
		readings = addReading(readings, null, 450)
		expect(readings).toEqual(NO_READINGS)
	})

	it('counts the readings since the own onset, so a late entry is not judged at once (P2)', () => {
		let readings = NO_READINGS
		for (let i = 0; i < FIRST_READINGS - 1; i++) {
			readings = addReading(readings, 62, i * 40)
		}
		expect(readings.count).toBeLessThan(FIRST_READINGS)
		readings = addReading(readings, 62, 200)
		expect(readings.count).toBe(FIRST_READINGS)
	})

	it('changes a word only 5 cents past a border, so it does not flicker (P2)', () => {
		// 33 cents: past the border of 30, but on the note before
		expect(tuningOf(69.33, 69, 'in-tune').tuning).toBe('in-tune')
		expect(tuningOf(69.36, 69, 'in-tune').tuning).toBe('bit-high')
		// back below 30, but not yet below 25
		expect(tuningOf(69.28, 69, 'bit-high').tuning).toBe('bit-high')
		expect(tuningOf(69.24, 69, 'bit-high').tuning).toBe('in-tune')
		// the border of 50 the same way
		expect(tuningOf(69.53, 69, 'bit-high').tuning).toBe('bit-high')
		expect(tuningOf(69.47, 69, 'high').tuning).toBe('high')
		expect(tuningOf(68.44, 69, 'bit-low').tuning).toBe('low')
		// without a word before, the borders themselves
		expect(tuningOf(69.33, 69).tuning).toBe('bit-high')
	})

	it('takes the middle of the last readings, so vibrato and stray readings do not jump', () => {
		expect(steadyPitch([])).toBeNull()
		expect(steadyPitch([60.4, 59.6, 60.1, 72, 60])).toBe(60.1)
		expect(steadyPitch([60, 61])).toBe(60.5)
	})
})
