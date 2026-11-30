/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The catalog to take along (module "portable_catalog"): what the server
 * writes into the file or the package (PortableCatalogService) and how the
 * page finds entries in it. The page runs without Nextcloud, without a
 * server and without a network, so searching, filtering and sorting happen
 * here. Pure functions, no browser API.
 */
import type { Credit } from '../types.ts'

/** The format this page reads; a file of a later format is refused with a message */
export const FORMAT = 1

/** The notes and the scan of an entry; only a package has them */
export interface PortablePiece {
	/** path of the MusicXML file inside the package, or null */
	score: string | null
	/** path of the scan (PDF) inside the package, or null */
	scan: string | null
	/** size of the scan in bytes */
	scanSize: number | null
	canPlay: boolean
	/** the rights allow printing the notes */
	print: boolean
	credits: Credit[]
	notices: string[]
}

/** One version of a work with the copies the choir has of it */
export interface PortableEntry {
	/** stable key of the version: no id of the catalog, the same in every export */
	key: string
	title: string
	composer: string
	/** kind of the version in the language of the export, e.g. "Arrangement" */
	kind: string
	arranger: string
	scoring: string
	language: string
	keySignature: string
	/** seconds */
	duration: number | null
	shelfmarks: string[]
	piece: PortablePiece | null
}

export interface PortableData {
	format: number
	/** name of the choir's Nextcloud */
	name: string
	/** when the export was made (ISO time, UTC) */
	made: string
	/** version of the app that made it */
	version: string
	entries: PortableEntry[]
}

export type SortKey = 'title' | 'composer' | 'shelfmark'

export interface Filter {
	text: string
	scoring: string
	language: string
	/** only entries with notes or a scan in the package */
	withPiece: boolean
	sort: SortKey
}

export const NO_FILTER: Filter = { text: '', scoring: '', language: '', withPiece: false, sort: 'title' }

const text = (value: unknown): string => typeof value === 'string' ? value : ''

/**
 * The piece of an entry as the server wrote it, or null. Paths are taken
 * only when they stay inside the package (no scheme, no "..").
 *
 * @param value - `piece` of an entry
 */
function readPiece(value: unknown): PortablePiece | null {
	if (typeof value !== 'object' || value === null) {
		return null
	}
	const raw = value as Record<string, unknown>
	const path = (name: unknown, folder: string): string | null => {
		return typeof name === 'string' && new RegExp('^' + folder + '/[A-Za-z0-9]+\\.[a-z]+$').test(name) ? name : null
	}
	const score = path(raw.score, 'scores')
	const scan = path(raw.scan, 'scans')
	if (score === null && scan === null) {
		return null
	}
	const credits = Array.isArray(raw.credits) ? raw.credits : []
	return {
		score,
		scan,
		scanSize: typeof raw.scanSize === 'number' ? raw.scanSize : null,
		canPlay: raw.canPlay === true,
		print: raw.print === true,
		credits: credits.flatMap((credit: unknown): Credit[] => {
			const one = (typeof credit === 'object' && credit !== null ? credit : {}) as Record<string, unknown>
			return typeof one.name === 'string' && typeof one.role === 'string' ? [{ role: one.role, name: one.name } as Credit] : []
		}),
		notices: Array.isArray(raw.notices) ? raw.notices.filter((notice): notice is string => typeof notice === 'string') : [],
	}
}

/**
 * The data of a file or a package, checked: everything the page shows is
 * text from here on. Null for something that is no catalog to take along,
 * or one of a later format.
 *
 * @param value - the parsed JSON
 */
export function readData(value: unknown): PortableData | null {
	if (typeof value !== 'object' || value === null) {
		return null
	}
	const raw = value as Record<string, unknown>
	if (raw.format !== FORMAT || !Array.isArray(raw.entries)) {
		return null
	}
	const entries: PortableEntry[] = []
	for (const item of raw.entries) {
		if (typeof item !== 'object' || item === null) {
			continue
		}
		const entry = item as Record<string, unknown>
		if (!/^[A-Za-z0-9]{8,64}$/.test(text(entry.key))) {
			continue
		}
		entries.push({
			key: text(entry.key),
			title: text(entry.title),
			composer: text(entry.composer),
			kind: text(entry.kind),
			arranger: text(entry.arranger),
			scoring: text(entry.scoring),
			language: text(entry.language),
			keySignature: text(entry.keySignature),
			duration: typeof entry.duration === 'number' && entry.duration > 0 ? entry.duration : null,
			shelfmarks: Array.isArray(entry.shelfmarks) ? entry.shelfmarks.filter((mark): mark is string => typeof mark === 'string') : [],
			piece: readPiece(entry.piece),
		})
	}
	return { format: FORMAT, name: text(raw.name), made: text(raw.made), version: text(raw.version), entries }
}

/**
 * A text for comparing: lower case, without accents, "ß" as "ss", so that
 * "bruckner" finds "Brückner" and "strasse" finds "Straße".
 *
 * @param value - any text
 */
export function fold(value: string): string {
	return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss')
}

/**
 * The values of a column that occur, each once, sorted: the choices of a
 * filter. Values that differ only in case or accents count as one.
 *
 * @param entries - the entries
 * @param field - the column
 */
export function choices(entries: readonly PortableEntry[], field: 'scoring' | 'language'): string[] {
	const seen = new Map<string, string>()
	for (const entry of entries) {
		const value = entry[field].trim()
		if (value !== '' && !seen.has(fold(value))) {
			seen.set(fold(value), value)
		}
	}
	return [...seen.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
}

/**
 * Whether an entry holds every word of the search, in any of its texts.
 *
 * @param entry - the entry
 * @param words - the folded words of the search
 */
function holds(entry: PortableEntry, words: readonly string[]): boolean {
	if (words.length === 0) {
		return true
	}
	const all = fold([entry.title, entry.composer, entry.arranger, entry.kind, entry.scoring, entry.language, entry.keySignature,
		...entry.shelfmarks].join('\n'))
	return words.every((word) => all.includes(word))
}

/**
 * The entries a filter leaves, in its order. The search looks for every
 * word in title, composer, arranger, kind, scoring, language, key and shelf
 * marks.
 *
 * @param entries - all entries
 * @param filter - what the person chose
 */
export function find(entries: readonly PortableEntry[], filter: Filter): PortableEntry[] {
	const words = fold(filter.text).split(/\s+/).filter((word) => word !== '')
	const scoring = fold(filter.scoring.trim())
	const language = fold(filter.language.trim())
	const found = entries.filter((entry) => holds(entry, words)
		&& (scoring === '' || fold(entry.scoring.trim()) === scoring)
		&& (language === '' || fold(entry.language.trim()) === language)
		&& (!filter.withPiece || entry.piece !== null))
	const compare = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
	const by: Record<SortKey, (entry: PortableEntry) => string> = {
		title: (entry) => entry.title,
		composer: (entry) => entry.composer,
		shelfmark: (entry) => entry.shelfmarks[0] ?? '',
	}
	const key = by[filter.sort]
	return found.sort((a, b) => {
		// entries without a value come last, whatever the order
		const [x, y] = [key(a), key(b)]
		return x === '' || y === '' ? (x === '' ? 1 : 0) - (y === '' ? 1 : 0) || compare(a.title, b.title) : compare(x, y) || compare(a.title, b.title)
	})
}

/**
 * The entry of a key, e.g. from the address of the page.
 *
 * @param entries - all entries
 * @param key - the key
 */
export function entryOf(entries: readonly PortableEntry[], key: string): PortableEntry | null {
	return entries.find((entry) => entry.key === key) ?? null
}

/** Address of a piece inside the page: `#/piece/<key>` */
const PIECE_HASH = /^#\/piece\/([A-Za-z0-9]{8,64})$/

/**
 * The key of the piece the address of the page names, or null for the list.
 *
 * @param hash - `location.hash`
 */
export function pieceFromHash(hash: string): string | null {
	return PIECE_HASH.exec(hash)?.[1] ?? null
}

/**
 * The address of a piece inside the page.
 *
 * @param key - the key of the entry
 */
export function hashOfPiece(key: string): string {
	return '#/piece/' + key
}
