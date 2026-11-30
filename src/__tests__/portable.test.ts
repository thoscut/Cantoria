/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { PortableEntry } from '../portable/data.ts'

import { describe, expect, it } from 'vitest'
import { olderCaches, packageCache, packageFile } from '../portable/cache.ts'
import { choices, entryOf, find, fold, FORMAT, hashOfPiece, NO_FILTER, pieceFromHash, readData } from '../portable/data.ts'

/**
 * An entry of the catalog to take along.
 *
 * @param key - its key
 * @param fields - what differs from an empty entry
 */
function entry(key: string, fields: Partial<PortableEntry> = {}): PortableEntry {
	return { key, title: '', composer: '', kind: '', arranger: '', scoring: '', language: '', keySignature: '', duration: null, shelfmarks: [], piece: null, ...fields }
}

const PIECE = { score: 'scores/aaaaaaaa.musicxml', scan: null, scanSize: null, canPlay: true, print: true, credits: [], notices: [] }

const ENTRIES = [
	entry('aaaaaaaa', { title: 'Locus iste', composer: 'Bruckner, Anton', scoring: 'SATB', language: 'Latein', shelfmarks: ['A 12', 'A 13'], piece: PIECE }),
	entry('bbbbbbbb', { title: 'Abendlied', composer: 'Rheinberger, Josef', scoring: 'SSATTB', language: 'Deutsch', shelfmarks: ['A 2'] }),
	entry('cccccccc', { title: 'Die Straße', composer: '', scoring: 'satb', language: 'Deutsch' }),
]

describe('the data of a catalog to take along', () => {
	it('reads what the server wrote', () => {
		const data = readData({ format: FORMAT, name: 'Choir', made: '2026-01-01T00:00:00Z', version: '1.0.0', entries: [{ ...ENTRIES[0], duration: 180 }] })
		expect(data?.name).toBe('Choir')
		expect(data?.entries).toHaveLength(1)
		expect(data?.entries[0]?.duration).toBe(180)
		expect(data?.entries[0]?.piece?.score).toBe('scores/aaaaaaaa.musicxml')
	})

	it('refuses a later format and something that is no catalog', () => {
		expect(readData({ format: FORMAT + 1, entries: [] })).toBeNull()
		expect(readData({ format: FORMAT })).toBeNull()
		expect(readData('catalog')).toBeNull()
		expect(readData(null)).toBeNull()
	})

	it('takes text only as text and skips entries without a proper key', () => {
		const data = readData({
			format: FORMAT,
			entries: [
				{ key: 'aaaaaaaa', title: 7, composer: { a: 1 }, shelfmarks: ['A 1', 2], duration: -5 },
				{ key: '../x', title: 'Out' },
				'no entry',
			],
		})
		expect(data?.entries).toEqual([entry('aaaaaaaa', { shelfmarks: ['A 1'] })])
	})

	it('takes only paths that stay inside the package', () => {
		const piece = (score: unknown, scan: unknown) => readData({ format: FORMAT, entries: [{ key: 'aaaaaaaa', piece: { score, scan } }] })?.entries[0]?.piece
		expect(piece('https://example.org/a.musicxml', null)).toBeNull()
		expect(piece('scores/../data/catalog.json', null)).toBeNull()
		expect(piece('scans/aaaaaaaa.pdf', null)).toBeNull()
		expect(piece('scores/aaaaaaaa.musicxml', 'javascript:alert(1)')).toMatchObject({ score: 'scores/aaaaaaaa.musicxml', scan: null })
		expect(piece(null, 'scans/aaaaaaaa.pdf')).toMatchObject({ score: null, scan: 'scans/aaaaaaaa.pdf', canPlay: false, print: false })
	})
})

describe('finding entries without a server', () => {
	it('folds accents, case and sharp s', () => {
		expect(fold('Brückner')).toBe('bruckner')
		expect(fold('Straße')).toBe('strasse')
	})

	it('finds every word in any text of an entry', () => {
		const titles = (text: string) => find(ENTRIES, { ...NO_FILTER, text }).map((found) => found.title)
		expect(titles('bruckner locus')).toEqual(['Locus iste'])
		expect(titles('strasse')).toEqual(['Die Straße'])
		expect(titles('a 13')).toEqual(['Locus iste'])
		expect(titles('  ')).toEqual(['Abendlied', 'Die Straße', 'Locus iste'])
		expect(titles('bruckner abendlied')).toEqual([])
	})

	it('filters by scoring, language and what the package holds', () => {
		expect(find(ENTRIES, { ...NO_FILTER, scoring: 'SATB' }).map((found) => found.key)).toEqual(['cccccccc', 'aaaaaaaa'])
		expect(find(ENTRIES, { ...NO_FILTER, language: 'Deutsch', scoring: 'SSATTB' }).map((found) => found.key)).toEqual(['bbbbbbbb'])
		expect(find(ENTRIES, { ...NO_FILTER, withPiece: true }).map((found) => found.key)).toEqual(['aaaaaaaa'])
	})

	it('sorts numbers in shelf marks as numbers and puts empty values last', () => {
		expect(find(ENTRIES, { ...NO_FILTER, sort: 'shelfmark' }).map((found) => found.key)).toEqual(['bbbbbbbb', 'aaaaaaaa', 'cccccccc'])
		expect(find(ENTRIES, { ...NO_FILTER, sort: 'composer' }).map((found) => found.key)).toEqual(['aaaaaaaa', 'bbbbbbbb', 'cccccccc'])
	})

	it('does not change the list it was given', () => {
		const before = ENTRIES.map((one) => one.key)
		find(ENTRIES, { ...NO_FILTER, sort: 'shelfmark' })
		expect(ENTRIES.map((one) => one.key)).toEqual(before)
	})

	it('offers each value of a column once', () => {
		expect(choices(ENTRIES, 'scoring')).toEqual(['SATB', 'SSATTB'])
		expect(choices(ENTRIES, 'language')).toEqual(['Deutsch', 'Latein'])
	})

	it('names a piece in the address of the page', () => {
		expect(pieceFromHash(hashOfPiece('aaaaaaaa'))).toBe('aaaaaaaa')
		expect(pieceFromHash('')).toBeNull()
		expect(pieceFromHash('#/piece/../x')).toBeNull()
		expect(entryOf(ENTRIES, 'bbbbbbbb')?.title).toBe('Abendlied')
		expect(entryOf(ENTRIES, 'zzzzzzzz')).toBeNull()
	})
})

describe('the service worker of a package', () => {
	const SCOPE = 'https://choir.example/catalog/'

	it('keeps each copy in a cache of its own and finds the older ones', () => {
		const now = packageCache(SCOPE, '20260102')
		const names = [now, packageCache(SCOPE, '20260101'), packageCache('https://choir.example/other/', '20260101'), 'cantoria-offline']
		expect(olderCaches(names, SCOPE, '20260102')).toEqual([packageCache(SCOPE, '20260101')])
	})

	it('answers only requests for files of its folder', () => {
		expect(packageFile('GET', SCOPE, SCOPE)).toBe('index.html')
		expect(packageFile('GET', SCOPE + 'scores/aaaaaaaa.musicxml?x=1', SCOPE)).toBe('scores/aaaaaaaa.musicxml')
		expect(packageFile('POST', SCOPE + 'data/catalog.json', SCOPE)).toBeNull()
		expect(packageFile('GET', 'https://choir.example/other/index.html', SCOPE)).toBeNull()
		expect(packageFile('GET', 'https://elsewhere.example/catalog/index.html', SCOPE)).toBeNull()
	})
})
