// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest'
import { taskShownFor } from '../navigation.ts'

describe('the status filter of the tasks (one choice, review of 29 December 2026, D8)', () => {
	it('shows open and answered tasks by default', () => {
		expect(taskShownFor('open', '')).toBe(true)
		expect(taskShownFor('answered', '')).toBe(true)
		expect(taskShownFor('applied', '')).toBe(false)
	})

	it('keeps "only open" to open tasks', () => {
		expect(taskShownFor('open', 'open')).toBe(true)
		expect(taskShownFor('answered', 'open')).toBe(false)
		expect(taskShownFor('discarded', 'open')).toBe(false)
	})

	it('shows closed tasks only under "closed" and "all"', () => {
		expect(taskShownFor('applied', 'closed')).toBe(true)
		expect(taskShownFor('discarded', 'closed')).toBe(true)
		expect(taskShownFor('open', 'closed')).toBe(false)
		expect(taskShownFor('discarded', 'all')).toBe(true)
	})
})
