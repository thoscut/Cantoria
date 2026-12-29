/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest'
import { arcTitles } from '../arcTitles.ts'

describe('arcTitles', () => {
	it('keeps titles that occur once', () => {
		expect(arcTitles([{ title: 'Abendlied', shelfmark: '1-1' }, { title: 'Ave verum', shelfmark: '2-4' }]))
			.toEqual(['Abendlied', 'Ave verum'])
	})

	it('puts the shelf mark in front of equal titles (D15)', () => {
		expect(arcTitles([
			{ title: 'Der Mond ist aufgegangen', shelfmark: '1-1' },
			{ title: 'Abendlied', shelfmark: '3-2' },
			{ title: 'Der Mond ist aufgegangen', shelfmark: '4-7' },
		])).toEqual(['1-1 Der Mond ist aufgegangen', 'Abendlied', '4-7 Der Mond ist aufgegangen'])
	})

	it('leaves a title without a shelf mark as it is', () => {
		expect(arcTitles([{ title: 'Zugabe' }, { title: 'Zugabe', shelfmark: null }])).toEqual(['Zugabe', 'Zugabe'])
	})
})
