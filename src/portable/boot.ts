/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * What the catalog to take along reads from its own page instead of from
 * Nextcloud: the translations of the language it was made in, and in the
 * single file the catalog itself. The server writes them into elements of
 * the page (PortableCatalogService); nothing is loaded from elsewhere.
 */
import type { PortableData } from './data.ts'

import { register } from '@nextcloud/l10n'
import { readData } from './data.ts'

/** The element the page is drawn into */
export const ROOT = '#cantoria-portable'
/** Elements of the single file: the catalog, the translations and the license texts */
export const DATA_ELEMENT = 'cantoria-data'
export const L10N_ELEMENT = 'cantoria-l10n'
export const LICENSES_ELEMENT = 'cantoria-licenses'

/**
 * The text of an element of the page, '' when it is missing.
 *
 * @param id - id of the element
 */
export function embeddedText(id: string): string {
	return document.getElementById(id)?.textContent ?? ''
}

/**
 * Make the translations known that the server wrote (l10n/<language>.json
 * of the app); without them the page is English.
 *
 * @param json - `{ translations }` as text, or the parsed object
 */
export function useTranslations(json: unknown): void {
	try {
		const bundle = typeof json === 'string' ? (json.trim() === '' ? null : JSON.parse(json)) : json
		const translations = (bundle as { translations?: unknown } | null)?.translations
		if (typeof translations === 'object' && translations !== null) {
			register('cantoria', translations as Record<string, string | string[]>)
		}
	} catch (error) {
		console.warn('Cantoria: the translations of this page could not be read', error)
	}
}

/**
 * The catalog inside the page, or null when it cannot be read.
 */
export function embeddedData(): PortableData | null {
	try {
		return readData(JSON.parse(embeddedText(DATA_ELEMENT)))
	} catch {
		return null
	}
}

/**
 * Say in the page that the catalog cannot be shown, in plain elements:
 * the page may have got this far without its translations.
 *
 * @param message - what happened and what to do
 */
export function showFailure(message: string): void {
	const root = document.querySelector(ROOT)
	if (root) {
		const text = document.createElement('p')
		text.setAttribute('role', 'alert')
		text.style.padding = '16px'
		text.textContent = message
		root.replaceChildren(text)
	}
}
