// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The switches of the modules (src/components/ModuleSettings.vue), mounted:
 * a module switched on together with another one is marked "newly on" in
 * words, until the page is loaded again (review of 29 December 2026,
 * round 3, D11).
 */
import type { ModuleInfo, ModuleSettings } from '../types.ts'

import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import ModuleSettingsView from '../components/ModuleSettings.vue'

/**
 * A module.
 *
 * @param key - its key
 * @param fields - fields that differ
 */
function module(key: string, fields: Partial<ModuleInfo> = {}): ModuleInfo {
	return { key, group: 'g', label: key.toUpperCase(), description: '', requires: [], enabled: false, active: false, ...fields }
}

/**
 * Settings with the modules.
 *
 * @param modules - the modules
 */
function settings(modules: ModuleInfo[]): ModuleSettings {
	return { modules, groups: [{ key: 'g', label: 'Group' }], presets: [], scenarios: [], core: [], publicModules: [] }
}

const api = vi.hoisted(() => ({ fetchModuleSettings: vi.fn(), saveModules: vi.fn() }))
vi.mock('../api.ts', () => ({ ...api, errorMessage: (caught: unknown) => String(caught) }))
vi.mock('@nextcloud/dialogs', () => ({ showError: vi.fn(), showSuccess: vi.fn() }))

describe('modules switched on with another one', () => {
	it('are marked "newly on"', async () => {
		api.fetchModuleSettings.mockResolvedValue(settings([module('events'), module('concerts', { requires: ['events'] })]))
		api.saveModules.mockResolvedValue({
			...settings([module('events', { enabled: true, active: true }), module('concerts', { requires: ['events'], enabled: true, active: true })]),
			changes: { enabled: ['concerts'], alsoEnabled: ['events'], disabled: [], inactive: [], activated: [] },
		})
		const wrapper = mount(ModuleSettingsView)
		await flushPromises()
		expect(wrapper.text()).not.toContain('newly on')
		const concerts = wrapper.findAll('input[type="checkbox"]')[1]
		await concerts.setValue(true)
		await flushPromises()
		const marks = wrapper.findAll('.module-settings__new')
		expect(marks).toHaveLength(1)
		expect(marks[0].element.closest('.module-settings__module')?.textContent).toContain('EVENTS')
	})
})
