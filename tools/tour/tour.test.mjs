/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

// The web tour: the script is valid, and the pages in docs/tour are built
// from it (after a change to tour.mjs or player.js: npm run tour).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
// eslint-disable-next-line import/named, n/no-unpublished-import -- the test runner, a development dependency
import { describe, expect, it } from 'vitest'
import { MAX_TEXT, outputs, ROOT, validate } from './build.mjs'
import { chapters } from './tour.mjs'

describe('web tour', () => {
	it('has pictures in both languages, short texts and highlights inside the picture', () => {
		expect(validate()).toEqual([])
	})

	it('finds what is wrong', () => {
		const broken = [{
			id: 'x',
			title: { en: 'X', de: '' },
			scenes: [{ shot: 'no-such-picture', title: { en: 'T', de: 'T' }, text: { en: 'a'.repeat(MAX_TEXT + 1), de: 'b' }, highlight: [90, 0, 20, 10] }],
		}]
		const errors = validate(broken).join('\n')
		expect(errors).toContain('chapter title in de missing')
		expect(errors).toContain('no-such-picture.png does not exist')
		expect(errors).toContain('at most 200')
		expect(errors).toContain('not a rectangle inside 0–100')
	})

	it('has pages that are up to date (npm run tour)', () => {
		for (const [path, content] of Object.entries(outputs(chapters))) {
			expect(readFileSync(join(ROOT, path), 'utf8'), path).toBe(content)
		}
	})
})
