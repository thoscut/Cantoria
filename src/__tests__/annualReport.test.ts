// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The annual report (src/components/AnnualReport.vue), mounted: "New
 * accessions" means the same on the screen and in the booklet (the copies of
 * the accession assistant), and the figures that are zero for most choirs are
 * left out by what they are, not by their place (review of 29 December 2026,
 * round 3, E10).
 */
import type { AnnualReport } from '../types.ts'

import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import AnnualReportView from '../components/AnnualReport.vue'

const buildReport = vi.hoisted(() => vi.fn(async () => ({ bytes: new Uint8Array(), pages: 4 })))

const report: AnnualReport = {
	year: 2026,
	today: '2026-12-29',
	concerts: [],
	totals: { year: 2026, concerts: 3, planned: 0, pieces: 30, works: 20 },
	additions: { year: 2026, accession: 5, import: 0, other: 2, total: 7 },
	accessions: [],
	accessionsOmitted: 0,
	licenses: { validOn: '2026-12-31', valid: 4, started: [], ended: [], omitted: 0 },
	openRights: { open: 0, none: 0, publicDomainUnconfirmed: 0, protectedUnconfirmed: 0, protectionEnded: 0, conflicts: 0, rightsTasks: 0 },
	stock: { works: 10, versions: 11, copies: 12, active: 12 },
}

vi.mock('../api.ts', () => ({
	annualReportCsvUrl: () => '/csv',
	errorMessage: (error: unknown) => String(error),
	fetchAnnualReport: async () => report,
}))
vi.mock('../report/build.ts', () => ({ buildReport }))

describe('the annual report', () => {
	it('counts the new accessions the same way on the screen and in the booklet', async () => {
		URL.createObjectURL = vi.fn(() => 'blob:x')
		URL.revokeObjectURL = vi.fn()
		const wrapper = mount(AnnualReportView, { props: { today: '2026-12-29', firstYear: 2020 } })
		await flushPromises()
		const rows = wrapper.findAll('tr').map((row) => row.text())
		expect(rows).toContain('New accessions5')
		expect(rows).toContain('Other new copies2')
		expect(rows.some((row) => row.startsWith('From the catalog import'))).toBe(false)
		expect(rows.some((row) => row.startsWith('Planned concerts'))).toBe(false)

		await wrapper.findAll('button').find((button) => button.text().includes('booklet'))!.trigger('click')
		await flushPromises()
		const figures = (buildReport.mock.calls[0] as unknown as [{ figures: { label: string, value: string }[] }])[0].figures
		expect(figures.map((figure) => `${figure.label} ${figure.value}`)).toEqual(expect.arrayContaining(['New accessions 5', 'Other new copies 2']))
		expect(figures.some((figure) => figure.label === 'From the catalog import')).toBe(false)
	})
})
