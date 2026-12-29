/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The lyrics of one voice along the playback (milestone 0.14): the
 * syllables in playing order with their times, the verse of each pass of a
 * repeat, lines of a few measures for reading along, and a learning mode
 * that hides letters step by step.
 */
import type { MeiNote, MeiSyllable } from './mei.ts'
import type { ScoreModel } from './model.ts'
import type { Timeline } from './timeline.ts'
import type { Voice } from './voices.ts'

import { slotAt } from './countIn.ts'
import { memberKey } from './voices.ts'

/** One syllable to sing, in seconds of the timeline at 100 % tempo. */
export interface LyricSyllable {
	text: string
	start: number
	/** index into timeline.measures */
	slot: number
	/** index of the measure in the score, the same with any range shown */
	measure: number
	/** the last syllable of a word (a space follows) */
	wordEnd: boolean
	/** the first syllable of a word; false for the rest of a word from the measure before */
	wordStart?: boolean
}

/** Measures per line when reading along */
export const LINE_MEASURES = 4

/**
 * The syllable of a note for a pass: the verse of the pass, otherwise the
 * highest verse below it (a refrain printed once), otherwise the first.
 *
 * @param lyrics - syllables of the note
 * @param pass - 1 for the first pass of a measure, 2 for its repeat …
 */
export function syllableFor(lyrics: MeiSyllable[], pass: number): MeiSyllable | null {
	if (lyrics.length === 0) {
		return null
	}
	const exact = lyrics.find((syllable) => syllable.verse === pass)
	if (exact) {
		return exact
	}
	const below = lyrics.filter((syllable) => syllable.verse < pass).sort((a, b) => b.verse - a.verse)[0]
	return below ?? [...lyrics].sort((a, b) => a.verse - b.verse)[0]
}

/**
 * The syllables of a voice in playing order. A voice without lyrics of its
 * own takes those of its staff: a choir score often prints the text once
 * for the two voices of a staff.
 *
 * @param model - the score
 * @param timeline - playback events
 * @param voice - the voice to read along with
 */
export function lyricSyllables(model: Pick<ScoreModel, 'notesByMeasure'>, timeline: Timeline, voice: Voice): LyricSyllable[] {
	const notes = new Map<string, MeiNote>()
	for (const note of model.notesByMeasure.flat()) {
		if (note.lyrics) {
			notes.set(note.id, note)
		}
	}
	const own = new Set(voice.members.map((member) => memberKey(member.staff, member.layer)))
	const staves = new Set(voice.members.map((member) => member.staff))
	const hasOwn = timeline.events.some((event) => own.has(event.voice) && notes.has(event.id))
	const belongs = (key: string) => hasOwn ? own.has(key) : staves.has(Number(key.split('.')[0]))

	// How often each measure was played before: the pass of a repeat
	const passes = new Map<number, number>()
	const passOfSlot = timeline.measures.map((slot) => {
		const pass = (passes.get(slot.index) ?? 0) + 1
		passes.set(slot.index, pass)
		return pass
	})

	const syllables: LyricSyllable[] = []
	let lastStart = -Infinity
	for (const event of timeline.events) {
		const note = notes.get(event.id)
		if (!note?.lyrics || !event.sound || !belongs(event.voice)) {
			continue
		}
		// two voices or a chord at the same time: one syllable
		if (Math.abs(event.start - lastStart) < 1e-6) {
			continue
		}
		const slot = Math.max(0, slotAt(timeline.measures, event.start))
		const syllable = syllableFor(note.lyrics, passOfSlot[slot] ?? 1)
		if (!syllable) {
			continue
		}
		lastStart = event.start
		syllables.push({ text: syllable.text, start: event.start, slot, measure: timeline.measures[slot]?.index ?? slot, wordEnd: syllable.wordpos === '' || syllable.wordpos === 's' || syllable.wordpos === 't', wordStart: syllable.wordpos === '' || syllable.wordpos === 's' || syllable.wordpos === 'i' })
	}
	return syllables
}

/**
 * The syllables in lines of LINE_MEASURES measures of the playback.
 *
 * @param syllables - in playing order
 */
export function lyricLines(syllables: LyricSyllable[]): LyricSyllable[][] {
	const lines: LyricSyllable[][] = []
	let key = -1
	for (const syllable of syllables) {
		const line = Math.floor(syllable.slot / LINE_MEASURES)
		if (line !== key) {
			lines.push([])
			key = line
		}
		lines[lines.length - 1].push(syllable)
	}
	return lines
}

/**
 * Index of the syllable sung at a time: the last one that has started; -1
 * before the first.
 *
 * @param syllables - in playing order
 * @param time - seconds of the timeline
 */
export function currentSyllable(syllables: LyricSyllable[], time: number): number {
	let found = -1
	for (let i = 0; i < syllables.length && syllables[i].start <= time + 1e-6; i++) {
		found = i
	}
	return found
}

/**
 * Whether a syllable starts a word: after the end of a word, or as the first
 * of the list when it is not the rest of a word.
 *
 * @param syllables - in playing order
 * @param index - of the syllable
 */
function startsWord(syllables: LyricSyllable[], index: number): boolean {
	return index === 0 ? syllables[0].wordStart !== false : syllables[index - 1].wordEnd
}

/**
 * For each measure of the score, the number of words that start before it,
 * counted along the whole piece without repeats: the first pass of each
 * measure.
 *
 * @param syllables - of the whole piece, in playing order
 */
export function wordsBefore(syllables: LyricSyllable[]): number[] {
	const counts: number[] = []
	const firstSlot = new Map<number, number>()
	syllables.forEach((syllable, index) => {
		if (!firstSlot.has(syllable.measure)) {
			firstSlot.set(syllable.measure, syllable.slot)
		}
		if (firstSlot.get(syllable.measure) === syllable.slot && startsWord(syllables, index)) {
			counts[syllable.measure] = (counts[syllable.measure] ?? 0) + 1
		}
	})
	const before: number[] = []
	let sum = 0
	for (let measure = 0; measure <= counts.length; measure++) {
		before.push(sum)
		sum += counts[measure] ?? 0
	}
	return before
}

/**
 * The number of the word of each syllable, for "every second word
 * missing": the words of the whole piece before its measure, plus its
 * place in the measure. So the words take turns, also with two or four
 * words in a measure, and the same words are missing in the whole piece
 * and in a range or loop that starts anywhere (review of 29 December 2026,
 * round 2, PD6; round 3, PD1). A syllable within a word keeps the number
 * of its word.
 *
 * @param syllables - in playing order
 * @param before - from wordsBefore() for the whole piece; without, the syllables are the whole piece
 */
export function wordNumbers(syllables: LyricSyllable[], before: number[] = wordsBefore(syllables)): number[] {
	let word = 0
	let inSlot = 0
	let slot = -1
	return syllables.map((syllable, index) => {
		if (syllable.slot !== slot) {
			slot = syllable.slot
			inSlot = 0
		}
		const first = before[syllable.measure] ?? before[before.length - 1] ?? 0
		if (startsWord(syllables, index)) {
			word = first + inSlot
			inSlot++
		} else if (index === 0) {
			// the rest of a word from the measure before
			word = first - 1
		}
		return word
	})
}

/**
 * Steps of the learning mode, from reading to recalling (review of
 * 29 December 2026, PD6): 0 the whole text, 1 every second word missing,
 * 2 only the first letter of each word, 3 no text, only a mark per
 * syllable in the rhythm.
 */
export const MASK_STEPS = 3

const LETTER = /\p{L}/u

/**
 * A syllable as shown in the learning mode. The same words stay hidden
 * while the step stays, so the text can be learned line by line.
 *
 * @param text - the syllable
 * @param step - 0 … MASK_STEPS
 * @param wordStart - whether the syllable starts a word
 * @param word - number of its word in the lyrics, from 0
 */
export function maskSyllable(text: string, step: number, wordStart: boolean, word = 0): string {
	if (step <= 0 || (step === 1 && word % 2 === 0)) {
		return text
	}
	if (step >= MASK_STEPS) {
		return '_'
	}
	let letter = 0
	return [...text].map((char) => {
		if (!LETTER.test(char)) {
			return char
		}
		const first = wordStart && letter++ === 0
		return step === 2 && first ? char : '_'
	}).join('')
}
