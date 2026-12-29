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
import { getCanonicalLocale } from '@nextcloud/l10n'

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
 * for none (German "17 Min. 40 Sek.", "1 Std. 15 Min.").
 *
 * @param seconds - duration in seconds
 * @param locale - BCP 47 locale; by default that of the account
 */
export function formatDurationWords(seconds: number | null | undefined, locale = userLocale()): string {
	const total = seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0 ? 0 : Math.round(seconds)
	const unit = (value: number, name: 'hour' | 'minute' | 'second') => new Intl.NumberFormat(locale, { style: 'unit', unit: name, unitDisplay: 'short' }).format(value)
	const hours = Math.floor(total / 3600)
	if (hours > 0) {
		const minutes = Math.round((total % 3600) / 60)
		return minutes > 0 ? `${unit(hours, 'hour')} ${unit(minutes, 'minute')}` : unit(hours, 'hour')
	}
	const minutes = Math.floor(total / 60)
	const rest = total % 60
	if (rest === 0) {
		return unit(minutes, 'minute')
	}
	return minutes > 0 ? `${unit(minutes, 'minute')} ${unit(rest, 'second')}` : unit(rest, 'second')
}

/** Locale of the account, German if it is not known. */
function userLocale(): string {
	try {
		return getCanonicalLocale()
	} catch {
		return 'de-DE'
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
