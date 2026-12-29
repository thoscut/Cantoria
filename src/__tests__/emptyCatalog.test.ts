/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest'
import { showsEmptyCatalog } from '../emptyCatalog.ts'

describe('showsEmptyCatalog', () => {
	it('shows the empty page for the catalog and the start page', () => {
		expect(showsEmptyCatalog(true, 'catalog')).toBe(true)
		expect(showsEmptyCatalog(true, 'due')).toBe(true)
		expect(showsEmptyCatalog(true, 'tasks')).toBe(true)
	})

	it('opens the first piece and the concerts without a catalog (D2)', () => {
		expect(showsEmptyCatalog(true, 'accession')).toBe(false)
		expect(showsEmptyCatalog(true, 'concerts')).toBe(false)
		expect(showsEmptyCatalog(true, 'songLists')).toBe(false)
		expect(showsEmptyCatalog(true, 'event')).toBe(false)
	})

	it('never shows the empty page with a catalog', () => {
		expect(showsEmptyCatalog(false, 'catalog')).toBe(false)
	})
})
