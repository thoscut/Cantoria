/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { parse } from 'vue/compiler-sfc'
import { describe, expect, it } from 'vitest'

/** The part of a template node that is looked at */
interface TemplateNode {
	type: number
	props?: { type: number, name: string, value?: { content: string }, arg?: { content: string }, exp?: { content: string } }[]
	children?: TemplateNode[]
	loc: { start: { line: number } }
}

/** Node types of the Vue compiler (NodeTypes): an element, an attribute, a directive */
const ELEMENT = 1
const ATTRIBUTE = 6
const DIRECTIVE = 7

/** All components */
const FILES = import.meta.glob('../**/*.vue', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

/**
 * Primary buttons inside an element with v-for (a list row), with their line.
 *
 * @param source - the .vue file
 */
function primaryInLoops(source: string): number[] {
	const found: number[] = []
	const walk = (nodes: TemplateNode[], inLoop: boolean) => {
		for (const node of nodes) {
			if (node.type !== ELEMENT) {
				continue
			}
			const props = node.props ?? []
			const loop = inLoop || props.some((prop) => prop.type === DIRECTIVE && prop.name === 'for')
			// also a bound variant that can be primary, `:variant="x ? 'primary' : …"` (round 3, T12)
			const primary = props.some((prop) => (prop.type === ATTRIBUTE && prop.name === 'variant' && prop.value?.content === 'primary')
				|| (prop.type === DIRECTIVE && prop.name === 'bind' && prop.arg?.content === 'variant' && /['"`]primary['"`]/.test(prop.exp?.content ?? '')))
			if (loop && primary) {
				found.push(node.loc.start.line)
			}
			walk(node.children ?? [], loop)
		}
	}
	walk((parse(source).descriptor.template?.ast?.children ?? []) as unknown as TemplateNode[], false)
	return found
}

describe('at most one primary button per view (docs/design.md, review of 29 December 2026, D5)', () => {
	it('finds a primary button in a row, also with a bound variant', () => {
		expect(primaryInLoops('<template><ul><li v-for="x in xs"><NcButton variant="primary" /></li></ul></template>')).toEqual([1])
		expect(primaryInLoops('<template><ul><li v-for="x in xs">\n<NcButton :variant="x.on ? \'primary\' : \'secondary\'" /></li></ul></template>')).toEqual([2])
		expect(primaryInLoops('<template><NcButton :variant="on ? \'primary\' : \'secondary\'" /></template>')).toEqual([])
	})

	it('has no primary button in the rows of a list', () => {
		const offending = Object.entries(FILES)
			.map(([file, source]) => [file, primaryInLoops(source)] as const)
			.filter(([, lines]) => lines.length > 0)
			.map(([file, lines]) => `${file}:${lines.join(',')}`)
		expect(offending).toEqual([])
	})
})
