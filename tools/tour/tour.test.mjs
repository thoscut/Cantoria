/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

// The web tour: the script is valid, the paths make sense for their
// people, and the pages in docs/tour are built from it (after a change to
// tour.mjs or player.js: npm run tour).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
// eslint-disable-next-line import/named, n/no-unpublished-import -- the test runner, a development dependency
import { describe, expect, it } from 'vitest'
import { allScenes, MAX_TEXT, outputs, pathScenes, ROOT, validate } from './build.mjs'
import { chapters, paths } from './tour.mjs'

const START_PAGE = ['start-page-due', 'start-page']
const shots = (scene) => (typeof scene.shot === 'string' ? [scene.shot] : Object.values(scene.shot))

describe('web tour', () => {
	it('has pictures in both languages, short texts, valid roles and highlights inside the picture', () => {
		expect(validate()).toEqual([])
	})

	it('finds what is wrong', () => {
		const broken = [{
			id: 'x',
			title: { en: 'X', de: '' },
			scenes: [{ shot: 'no-such-picture', roles: ['singer'], title: { en: 'T', de: 'T' }, text: { en: 'a'.repeat(MAX_TEXT + 1), de: 'b' }, highlight: [90, 0, 20, 10] }],
		}]
		const errors = validate(broken).join('\n')
		expect(errors).toContain('chapter title in de missing')
		expect(errors).toContain('no-such-picture.png does not exist')
		expect(errors).toContain('at most 200')
		expect(errors).toContain('not a rectangle inside 0–100')
		expect(errors).toContain('unknown role singer')
		expect(errors).toContain('fewer than two scenes')
	})

	it('offers a path for every role and one for everything', () => {
		expect(paths.map((path) => path.id)).toEqual(['member', 'conductor', 'librarian', 'board', 'all'])
	})

	it('keeps the path of the singers short and without the pages they never see', () => {
		const singers = pathScenes('member')
		expect(singers.length).toBeGreaterThanOrEqual(5)
		expect(singers.length).toBeLessThanOrEqual(8)
		expect(singers.flatMap(shots).filter((shot) => START_PAGE.includes(shot))).toEqual([])
	})

	it('does not start with the page "Due"', () => {
		expect(START_PAGE).not.toContain(shots(allScenes(chapters)[0])[0])
	})

	it('has pages that are up to date (npm run tour)', () => {
		for (const [path, content] of Object.entries(outputs(chapters))) {
			expect(readFileSync(join(ROOT, path), 'utf8'), path).toBe(content)
		}
	})
})
