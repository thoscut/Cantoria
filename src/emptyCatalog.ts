/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Which views open while the catalog is still empty. The others show the
 * empty page with the next step instead (review of 29 December 2026, D2).
 */
import type { ViewName } from './startParams.ts'

/**
 * Views that work without a catalog: recording the first piece, and
 * planning concerts and song lists, whose pieces are linked later.
 */
export const VIEWS_WITHOUT_CATALOG: readonly ViewName[] = ['accession', 'concerts', 'songLists', 'event']

/**
 * Whether the empty page stands instead of the view. The notices of the
 * app stand on the empty page then, otherwise under the heading of the
 * view; never both (review of 29 December 2026, T8).
 *
 * @param catalogEmpty - the catalog is loaded and has no entries
 * @param view - the current view
 */
export function showsEmptyCatalog(catalogEmpty: boolean, view: ViewName): boolean {
	return catalogEmpty && !VIEWS_WITHOUT_CATALOG.includes(view)
}
