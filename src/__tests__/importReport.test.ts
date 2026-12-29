// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The import report (src/components/ImportReport.vue), mounted: the rows
 * that were skipped come first, apart from the other warnings and open,
 * and the groups of works "Merge" proposes are named while the module is on
 * (review of 29 December 2026, round 2, E6, E7).
 */
import type { ImportReport } from '../types.ts'

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import ImportReportView from '../components/ImportReport.vue'

const modules = { merge: true }

vi.mock('../store.ts', () => ({
	choiceLabel: (_level: string, _field: string, key: string) => key,
	isModuleActive: (key: string) => modules[key as keyof typeof modules] ?? false,
}))

function report(extra: { skipped?: number, mergeGroups?: number }): ImportReport {
	return {
		dryRun: true,
		source: 'Werkverzeichnis.xlsx',
		sha256: 'abc',
		operation: null,
		restore: false,
		snapshot: null,
		snapshotOmitted: 0,
		rows: 3,
		created: 1,
		changed: 0,
		unchanged: 0,
		fieldsChanged: 0,
		notInCsv: [],
		withMusicxml: 0,
		preservationCopies: 0,
		rule1Assumed: 0,
		workGroups: 0,
		groupedCopies: 0,
		distribution: { rightsStatus: {}, repertoire: {}, publication: {}, status: {} },
		warnings: ['Row 7: shelf mark "X-1" is invalid and was skipped.', 'Row 9 (5-2), column "Rechtestatus": the value "unklar" is not valid there.'],
		...extra,
	} as ImportReport
}

describe('the import report', () => {
	it('names the skipped rows first and apart from the warnings', () => {
		const wrapper = mount(ImportReportView, { props: { report: report({ skipped: 1, mergeGroups: 2 }) } })
		const lists = wrapper.findAll('details')
		expect(lists).toHaveLength(2)
		expect(lists[0].find('summary').text()).toBe('1 row was skipped')
		expect(lists[0].attributes('open')).toBeDefined()
		expect(lists[0].text()).toContain('X-1')
		expect(lists[1].find('summary').text()).toBe('1 warning')
		expect(lists[1].text()).toContain('unklar')
		expect(wrapper.text()).toContain('2 groups of works have the same title and composer')
	})

	it('shows all warnings as before without the count, and no groups with "Merge" off', () => {
		modules.merge = false
		const wrapper = mount(ImportReportView, { props: { report: report({ mergeGroups: 2 }) } })
		const lists = wrapper.findAll('details')
		expect(lists).toHaveLength(1)
		expect(lists[0].find('summary').text()).toBe('2 warnings')
		expect(wrapper.text()).not.toContain('groups of works')
	})
})
