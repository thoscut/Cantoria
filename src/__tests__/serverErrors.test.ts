// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it, vi } from 'vitest'
import { errorMessage } from '../api.ts'
import { statusMessage } from '../serverErrors.ts'

describe('messages for server errors', () => {
	it('say what to do instead of a bare status', () => {
		expect(statusMessage(401)).toContain('log in again')
		expect(statusMessage(403)).toContain('role')
		expect(statusMessage(404)).toContain('reload the page')
		expect(statusMessage(412)).toContain('reload the page')
		expect(statusMessage(413)).toContain('smaller file')
		for (const status of [401, 403, 404, 412, 413, 500, 503]) {
			expect(statusMessage(status)).not.toMatch(/HTTP/)
		}
	})

	it('give the request ID of a server error for the log', () => {
		expect(statusMessage(500, 'abc123')).toContain('abc123')
		expect(statusMessage(502)).toContain('the time')
	})

	it('name the status only when there is nothing better to say', () => {
		expect(statusMessage(409)).toContain('HTTP 409')
	})
})

describe('messages for failed requests', () => {
	/**
	 * A failed request as axios reports it.
	 *
	 * @param status - HTTP status
	 * @param data - body of the response
	 */
	function failed(status: number, data: unknown): unknown {
		// what isAxiosError() looks for
		return { isAxiosError: true, message: 'failed', response: { status, data, headers: {} } }
	}

	it('use our own text for a lost login and an expired token, not that of Nextcloud', () => {
		expect(errorMessage(failed(401, { message: 'Current user is not logged in' }))).toBe(statusMessage(401))
		expect(errorMessage(failed(412, { message: 'CSRF check failed' }))).toBe(statusMessage(412))
	})

	it('keep the text of the app for other errors', () => {
		expect(errorMessage(failed(400, { error: 'Please fill in "Title".' }))).toBe('Please fill in "Title".')
	})

	it('do not show the raw text of a fault in the browser', () => {
		vi.spyOn(console, 'error').mockImplementation(() => {})
		// not the person's fault, with the next step (round 3, P6)
		expect(errorMessage(new TypeError('Failed to fetch'))).toBe('That did not work; it is not your fault. Reload the page; if it happens again, say when it was.')
		expect(errorMessage(new Error('Please enter a date.'))).toBe('Please enter a date.')
	})

	it('say "no connection" for a fault without a network, as for keeping pieces (round 3, K11)', () => {
		const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
		try {
			expect(errorMessage(new TypeError('Failed to fetch'))).toBe('The server cannot be reached. Please check your connection.')
		} finally {
			online.mockRestore()
		}
	})

	it('give the next step first for an expired token (round 3, P5)', () => {
		expect(statusMessage(412)).toBe('Please reload the page and try again; if you just typed something, copy it first.')
	})
})
