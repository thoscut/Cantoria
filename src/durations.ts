/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Durations of programme items: stored in seconds, entered and shown in
 * table columns as "m:ss" (or "h:mm:ss" for long works); in running text
 * and printouts in words, so that they are not read as a time of day
 * (docs/design.md, "Words"). Pure functions.
 */
import { getLanguage } from '@nextcloud/l10n'
import { n, t } from './l10n.ts'

/**
 * "3:05" for 185 seconds; "1:02:03" from one hour on; '' for no value.
 *
 * @param seconds - duration in seconds
 */
export function formatDuration(seconds: number | null | undefined): string {
	if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
		return ''
	}
	const total = Math.round(seconds)
	const hours = Math.floor(total / 3600)
	const minutes = Math.floor((total % 3600) / 60)
	const rest = total % 60
	const ss = String(rest).padStart(2, '0')
	if (hours > 0) {
		return `${hours}:${String(minutes).padStart(2, '0')}:${ss}`
	}
	return `${minutes}:${ss}`
}

/**
 * A duration in words with the units of the language: "17 min 40 sec" for
 * 1060 seconds, "1 hr 15 min" from one hour on (seconds left out), "0 min"
 * for none (German "17 Min. 40 Sek.", "1 Std. 15 Min."). From one hour on
 * it is rounded to whole minutes first: 1:59:30 is "2 hr", never
 * "1 hr 60 min" (review of 29 December 2026, round 3, D1).
 *
 * @param seconds - duration in seconds
 * @param locale - BCP 47 language; by default the language of the account
 */
export function formatDurationWords(seconds: number | null | undefined, locale = userLocale()): string {
	const total = seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0 ? 0 : Math.round(seconds)
	const unit = (value: number, name: 'hour' | 'minute' | 'second') => new Intl.NumberFormat(locale, { style: 'unit', unit: name, unitDisplay: 'short' }).format(value)
	if (total >= 3600) {
		const all = Math.round(total / 60)
		const hours = Math.floor(all / 60)
		const minutes = all % 60
		return minutes > 0 ? `${unit(hours, 'hour')} ${unit(minutes, 'minute')}` : unit(hours, 'hour')
	}
	const minutes = Math.floor(total / 60)
	const rest = total % 60
	if (rest === 0) {
		return unit(minutes, 'minute')
	}
	return minutes > 0 ? `${unit(minutes, 'minute')} ${unit(rest, 'second')}` : unit(rest, 'second')
}

/**
 * Language of the account, German if it is not known. The units are words
 * of the language, not of the regional format: German with the format
 * "en_US" says "17 Min. 40 Sek." (review of 29 December 2026, round 3, D6).
 */
function userLocale(): string {
	try {
		return getLanguage().replace('_', '-') || 'de'
	} catch {
		return 'de'
	}
}

/**
 * Seconds from "m:ss" or "h:mm:ss" (also with "." as separator). Empty input
 * gives null; invalid input gives undefined.
 *
 * @param input - what the user typed
 */
export function parseDuration(input: string): number | null | undefined {
	const value = input.trim()
	if (value === '') {
		return null
	}
	const match = value.match(/^(?:(\d{1,2})[:.])?(\d{1,3})[:.]([0-5]\d)$/)
	if (!match) {
		return undefined
	}
	const hours = match[1] === undefined ? 0 : Number.parseInt(match[1], 10)
	const minutes = Number.parseInt(match[2], 10)
	if (hours > 0 && minutes > 59) {
		return undefined
	}
	return hours * 3600 + minutes * 60 + Number.parseInt(match[3], 10)
}

/**
 * "Total duration: 52 min" for a printout. The server adds up the known
 * durations only: with pieces still without one, the total is a lower bound
 * and says so, "Total duration: at least 52 min (3 pieces without a
 * duration)" (review of 29 December 2026, round 3, E7).
 *
 * @param seconds - sum of the known durations
 * @param missing - pieces without a duration
 */
export function totalDurationLine(seconds: number, missing: number): string {
	const duration = formatDurationWords(seconds)
	return missing > 0
		? n('cantoria', 'Total duration: at least {duration} (%n piece without a duration)', 'Total duration: at least {duration} (%n pieces without a duration)', missing, { duration })
		: t('cantoria', 'Total duration: {duration}', { duration })
}
