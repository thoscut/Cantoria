// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The history of a record (src/components/AuditList.vue): an entry of a
 * choir member shows the day only, the server keeps no time for it
 * (review of 29 December 2026, round 3, T3).
 */
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AuditList from '../components/AuditList.vue'

const ENTRY = {
	id: 1,
	operation: 'insert',
	// 22 October 2026, 00:00 UTC: "02:00" in Germany
	time: Date.UTC(2026, 9, 22) / 1000,
	user_id: null,
	user_name: null,
	roles: 'member',
	object_type: 'work',
	object_id: 7,
	action: 'practice_audio',
	field: null,
	old_value: null,
	new_value: null,
	reason: null,
}

describe('AuditList', () => {
	it('shows the day of a choir member without a time', () => {
		const wrapper = mount(AuditList, { props: { audit: [ENTRY] } })
		const time = wrapper.find('time')
		expect(time.attributes('datetime')).toBe('2026-10-22')
		expect(time.text()).not.toMatch(/\d:\d\d/)
		expect(time.text()).toContain('2026')
	})

	it('keeps date and time for everyone else', () => {
		const wrapper = mount(AuditList, { props: { audit: [{ ...ENTRY, roles: 'admin', user_id: 'anna', action: 'update' }] } })
		expect(wrapper.find('time').text()).toMatch(/\d:\d\d/)
	})
})
