/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Words of the tools for practising (src/practiceLabels.ts): an octave is
 * called so (review of 29 December 2026, round 3, PD2), and a fault of the
 * browser is not shown in its own words (P7).
 */
import { describe, expect, it, vi } from 'vitest'
import { exportErrorText, transposeText } from '../practiceLabels.ts'

describe('practice labels', () => {
	it('calls twelve semitones an octave', () => {
		expect(transposeText(-12)).toBe('one octave lower')
		expect(transposeText(12)).toBe('one octave higher')
		expect(transposeText(-2)).toBe('2 semitones lower')
	})

	it('gives a way out instead of the text of a fault in the browser', () => {
		const console = vi.spyOn(globalThis.console, 'error').mockImplementation(() => {})
		expect(exportErrorText(new TypeError('Cannot read properties of undefined'))).toBe('The file could not be made in this browser. Please try MIDI instead of WAV, or another browser.')
		expect(console).toHaveBeenCalled()
		console.mockRestore()
		expect(exportErrorText(new RangeError('Invalid array length'))).toBe('The file is too large for this browser. Please try MIDI instead of WAV.')
		expect(exportErrorText(new Error('The rights do not allow it.'))).toBe('The rights do not allow it.')
	})
})
