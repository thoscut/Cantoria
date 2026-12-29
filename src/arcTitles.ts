/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Titles of the blocks in the programme band: two versions of the same song
 * get their shelf mark in front, so that they can be told apart
 * (review of 29 December 2026, D15).
 */

export interface ArcTitleSource {
	title: string
	shelfmark?: string | null
}

/**
 * Title of each block, with the shelf mark in front when another block has
 * the same title.
 *
 * @param pieces - title and shelf mark of each block, in order
 */
export function arcTitles(pieces: ArcTitleSource[]): string[] {
	const counts = new Map<string, number>()
	for (const piece of pieces) {
		counts.set(piece.title, (counts.get(piece.title) ?? 0) + 1)
	}
	return pieces.map((piece) => (counts.get(piece.title)! > 1 && piece.shelfmark ? `${piece.shelfmark} ${piece.title}` : piece.title))
}
