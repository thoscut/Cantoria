/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it, vi } from 'vitest'
import { formatDuration, formatDurationWords, parseDuration, totalDurationLine } from '../durations.ts'

// German as the language, American as the regional format
vi.mock('@nextcloud/l10n', async (importOriginal) => ({ ...await importOriginal<object>(), getLanguage: () => 'de', getCanonicalLocale: () => 'en-US' }))

describe('formatDuration', () => {
	it('formats minutes and seconds', () => {
		expect(formatDuration(185)).toBe('3:05')
		expect(formatDuration(59)).toBe('0:59')
		expect(formatDuration(0)).toBe('0:00')
	})

	it('adds hours for long works', () => {
		expect(formatDuration(3723)).toBe('1:02:03')
	})

	it('rounds fractions of seconds', () => {
		expect(formatDuration(184.6)).toBe('3:05')
	})

	it('gives an empty text for missing or invalid values', () => {
		expect(formatDuration(null)).toBe('')
		expect(formatDuration(undefined)).toBe('')
		expect(formatDuration(-1)).toBe('')
		expect(formatDuration(Number.NaN)).toBe('')
	})
})

describe('parseDuration', () => {
	it('reads minutes:seconds', () => {
		expect(parseDuration('3:05')).toBe(185)
		expect(parseDuration(' 12:00 ')).toBe(720)
		expect(parseDuration('0:59')).toBe(59)
	})

	it('accepts a dot as separator', () => {
		expect(parseDuration('3.05')).toBe(185)
	})

	it('reads hours:minutes:seconds', () => {
		expect(parseDuration('1:02:03')).toBe(3723)
	})

	it('gives null for empty input', () => {
		expect(parseDuration('')).toBeNull()
		expect(parseDuration('   ')).toBeNull()
	})

	it('rejects invalid input', () => {
		expect(parseDuration('3')).toBeUndefined()
		expect(parseDuration('3:5')).toBeUndefined()
		expect(parseDuration('3:60')).toBeUndefined()
		expect(parseDuration('1:60:00')).toBeUndefined()
		expect(parseDuration('abc')).toBeUndefined()
	})

	it('round-trips with formatDuration', () => {
		for (const seconds of [0, 1, 59, 60, 185, 3599, 3600, 7322]) {
			expect(parseDuration(formatDuration(seconds))).toBe(seconds)
		}
	})
})

describe('formatDurationWords (running text and printouts, review of 29 December 2026, D3)', () => {
	it('names the units, so that a duration is not read as a time of day', () => {
		expect(formatDurationWords(1060, 'en-US')).toBe('17 min 40 sec')
		expect(formatDurationWords(1060, 'de-DE')).toBe('17 Min. 40 Sek.')
		expect(formatDurationWords(4520, 'en-US')).toBe('1 hr 15 min')
	})

	it('leaves out empty parts', () => {
		expect(formatDurationWords(180, 'en-US')).toBe('3 min')
		expect(formatDurationWords(40, 'en-US')).toBe('40 sec')
		expect(formatDurationWords(7200, 'en-US')).toBe('2 hr')
		expect(formatDurationWords(0, 'en-US')).toBe('0 min')
		expect(formatDurationWords(null, 'en-US')).toBe('0 min')
	})

	it('rounds to whole minutes first from one hour on (round 3, D1)', () => {
		expect(formatDurationWords(7170, 'de-DE')).toBe('2 Std.')
		expect(formatDurationWords(3599.6, 'en-US')).toBe('1 hr')
		expect(formatDurationWords(3570, 'de-DE')).toBe('59 Min. 30 Sek.')
		expect(formatDurationWords(3629, 'en-US')).toBe('1 hr')
		expect(formatDurationWords(3630, 'en-US')).toBe('1 hr 1 min')
	})

	it('takes the units from the language, not the regional format (round 3, D6)', () => {
		expect(formatDurationWords(1060)).toBe('17 Min. 40 Sek.')
	})
})

describe('totalDurationLine (printout of the programme, round 3, E7)', () => {
	it('says that the total is a lower bound while pieces have no duration', () => {
		expect(totalDurationLine(3120, 0)).toBe('Total duration: 52 Min.')
		expect(totalDurationLine(3120, 3)).toBe('Total duration: at least 52 Min. (3 pieces without a duration)')
		expect(totalDurationLine(3120, 1)).toBe('Total duration: at least 52 Min. (1 piece without a duration)')
	})
})
