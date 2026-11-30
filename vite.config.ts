/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: CC0-1.0
 */

import { createAppConfig } from '@nextcloud/vite-config'
import vue from '@vitejs/plugin-vue'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs'
import { dirname, join, resolve } from 'path'
import { build } from 'vite'
import { shellFiles } from './src/offline/rules.ts'

// Unit tests (npm test) run the pure logic in Node, without the build plugins;
// tools/l10n checks the translations, .github/scripts the scripts of the CI.
// Tests of components compile them with the Vue plugin and choose jsdom in
// their file (@vitest-environment jsdom). tools/tour checks the web tour.
const testConfig = {
	plugins: [vue()],
	test: {
		include: ['src/**/*.test.ts', 'tools/l10n/*.test.mjs', 'tools/tour/*.test.mjs', '.github/scripts/*.test.mjs'],
		environment: 'node',
		// the components of Nextcloud import their styles: through Vite, not Node
		server: { deps: { inline: [/@nextcloud\/vue/] } },
		// npm run test:coverage: line coverage of src/ (job "Frontend" in the CI)
		coverage: {
			provider: 'v8' as const,
			include: ['src/**/*.{ts,vue}'],
			exclude: ['src/__tests__/**'],
			reporter: ['text-summary', 'json-summary'],
			reportsDirectory: 'build/coverage-js',
		},
	},
}

/**
 * The service worker of the pages that keep pieces on a device (milestone
 * 0.15): a classic script without imports, built after the app into
 * js/cantoria-offline-worker.js; OfflineController::worker serves it from
 * the app's path, so that it covers the pages. It carries the list of the
 * scripts and styles of these pages from Vite's manifest of the build
 * (.vite/manifest.json), which it loads before it takes over after an
 * update of the app (A1), with the style sheet of each page, which the
 * server adds to the page (templates/*.php).
 */
const OFFLINE_PAGES: Record<string, string> = { 'src/member.ts': 'member', 'src/public.ts': 'public', 'src/concertFolder.ts': 'concert-folder' }
const offlineWorker = {
	name: 'cantoria-offline-worker',
	apply: 'build' as const,
	async closeBundle() {
		const manifest = JSON.parse(readFileSync(join('.vite', 'manifest.json'), 'utf-8'))
		const styles = Object.values(OFFLINE_PAGES).map((page) => `css/cantoria-${page}.css`)
		const files = [...shellFiles(manifest, Object.keys(OFFLINE_PAGES)), ...styles.filter((file) => existsSync(file))]
		if (!Object.values(OFFLINE_PAGES).every((page) => files.includes(`js/cantoria-${page}.mjs`))) {
			throw new Error('The manifest of the build lacks the pages that keep pieces')
		}
		await build({
			configFile: false,
			logLevel: 'warn',
			define: { __CANTORIA_SHELL_FILES__: JSON.stringify(files) },
			build: {
				outDir: 'js',
				emptyOutDir: false,
				copyPublicDir: false,
				minify: true,
				lib: {
					entry: resolve(join('src', 'offline', 'worker.ts')),
					formats: ['iife'],
					name: 'cantoriaOfflineWorker',
					fileName: () => 'cantoria-offline-worker.js',
				},
			},
		})
	},
}

/**
 * Third-party code in the built scripts with its license text
 * (js/third-party-licenses.txt, part of the release archive): MIT, BSD and
 * ISC ask for the copyright notice and the license with every copy. The
 * release script adds the full texts of the GPL, LGPL and OFL to LICENSES/
 * (tools/release/package.sh).
 */
const thirdPartyLicenses = (target: string, title: string) => ({
	name: 'cantoria-third-party-licenses',
	apply: 'build' as const,
	enforce: 'post' as const,
	generateBundle(_options: unknown, bundle: Record<string, { type: string, moduleIds?: string[] }>) {
		const roots = new Set<string>()
		for (const chunk of Object.values(bundle)) {
			for (const id of chunk.type === 'chunk' ? chunk.moduleIds ?? [] : []) {
				// virtual modules of the CommonJS plugin start with \0
				const match = id.replace(/^\0/, '').replace(/\\/g, '/').match(/^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//)
				if (match) {
					roots.add(match[1])
				}
			}
		}
		const packages = [...roots].map((root) => {
			const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8')) as { name?: string, version?: string, license?: string, repository?: string | { url?: string }, homepage?: string }
			const texts = readdirSync(root)
				.filter((file) => /^(licen[cs]e|copying|notice)/i.test(file) && statSync(join(root, file)).isFile())
				.sort()
				.map((file) => readFileSync(join(root, file), 'utf-8').trim())
			const source = typeof manifest.repository === 'string' ? manifest.repository : manifest.repository?.url ?? manifest.homepage
			return { name: manifest.name ?? root, version: manifest.version ?? '', license: manifest.license ?? 'not stated', source, texts }
		})
		const unique = new Map(packages.map((entry) => [`${entry.name}@${entry.version}`, entry]))
		const parts = [...unique.values()]
			.sort((x, y) => x.name.localeCompare(y.name))
			.map((entry) => {
				const head = [`${entry.name} ${entry.version}`, `License: ${entry.license}`]
				if (entry.source) {
					head.push(`Source: ${entry.source}`)
				}
				if (entry.name === 'verovio') {
					head.push('Verovio embeds the SMuFL music fonts Bravura, Gootville, Leipzig, Leland and Petaluma under the SIL Open Font License 1.1 (LICENSES/OFL-1.1.txt) and the text font Liberation Serif 1.04 under the GPL version 2 with the font exception (LICENSES/GPL-2.0-only.txt, LICENSES/Font-exception-2.0.txt; see the notices at the end). The texts of the LGPL and GPL are in LICENSES/LGPL-3.0-or-later.txt and LICENSES/GPL-3.0-or-later.txt.')
				}
				const texts = entry.texts.length > 0 ? entry.texts : ['The package ships no license file; the text of the license named above is in LICENSES/ or at https://spdx.org/licenses/.']
				return [head.join('\n'), ...texts].join('\n\n')
			})
		mkdirSync(dirname(target), { recursive: true })
		writeFileSync(target, [title, ...parts].join('\n\n' + '-'.repeat(72) + '\n\n') + '\n')
	},
})

/**
 * The catalog to take along (module "portable_catalog"): pages that run
 * without Nextcloud, built after the app into js/portable/, from where the
 * server puts them into the file or the package it hands out
 * (PortableCatalogService). Always the production build, without source
 * maps: the files travel by mail and on sticks.
 *
 * - `single.js` and `single.css`: the list as one classic script, for the
 *   single HTML file that opens from a folder (file://).
 * - `single-licenses.txt`: the licenses of the code in that script.
 * - `app/`: the page of a package, with the score view and the tools for
 *   practising, as modules with a fixed name for the entry
 *   (`app/cantoria-portable.js`, `app/cantoria-portable.css`; `.js`, not `.mjs`,
 *   as simple web servers know no type for `.mjs`); the server
 *   writes the page around them and adds the catalog, notes and scans.
 * - `sw.js`: the service worker of a package, a classic script; the server
 *   writes the list of the package's files in front of it.
 * - `licenses.txt`: the licenses of the code in a package.
 */
const PORTABLE = join('js', 'portable')
const portableDefine = {
	'process.env.NODE_ENV': JSON.stringify('production'),
	__VUE_OPTIONS_API__: 'true',
	__VUE_PROD_DEVTOOLS__: 'false',
	__VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
}
const portableCatalog = {
	name: 'cantoria-portable-catalog',
	apply: 'build' as const,
	async closeBundle() {
		await build({
			configFile: false,
			logLevel: 'warn',
			mode: 'production',
			plugins: [vue(), thirdPartyLicenses(join(PORTABLE, 'single-licenses.txt'), 'Third-party software in this page')],
			define: portableDefine,
			build: {
				outDir: PORTABLE,
				emptyOutDir: true,
				copyPublicDir: false,
				minify: true,
				sourcemap: false,
				lib: {
					entry: resolve(join('src', 'portable', 'single.ts')),
					formats: ['iife'],
					name: 'cantoriaPortable',
					fileName: () => 'single.js',
					cssFileName: 'single',
				},
			},
		})
		await build({
			configFile: false,
			logLevel: 'warn',
			mode: 'production',
			// relative addresses: a package works in any folder of a web space
			base: './',
			plugins: [vue(), thirdPartyLicenses(join(PORTABLE, 'licenses.txt'), 'Third-party software in this package')],
			define: portableDefine,
			build: {
				outDir: join(PORTABLE, 'app'),
				emptyOutDir: true,
				copyPublicDir: false,
				minify: true,
				sourcemap: false,
				cssCodeSplit: false,
				lib: {
					entry: resolve(join('src', 'portable', 'package.ts')),
					formats: ['es'],
					fileName: () => 'cantoria-portable.js',
					cssFileName: 'cantoria-portable',
				},
				rollupOptions: { output: { chunkFileNames: '[name]-[hash].js' } },
			},
		})
		await build({
			configFile: false,
			logLevel: 'warn',
			mode: 'production',
			build: {
				outDir: PORTABLE,
				emptyOutDir: false,
				copyPublicDir: false,
				minify: true,
				sourcemap: false,
				lib: {
					entry: resolve(join('src', 'portable', 'worker.ts')),
					formats: ['iife'],
					name: 'cantoriaPortableWorker',
					fileName: () => 'sw.js',
				},
			},
		})
	},
}

export default process.env.VITEST
	? testConfig
	: createAppConfig(
		{
			main: resolve(join('src', 'main.ts')),
			// Action "Open in Cantoria" in the Files app (small: no score viewer, no Vue)
			files: resolve(join('src', 'files.ts')),
			// Administration → Cantoria: only the settings, without the
			// catalog and the score viewer
			'admin-settings': resolve(join('src', 'adminSettings.ts')),
			// Page "Shared with me" for choir members (milestone 0.7: excerpts only, no catalog)
			member: resolve(join('src', 'member.ts')),
			// Page of a public link (milestone 0.7: one excerpt, no further requests)
			public: resolve(join('src', 'public.ts')),
			// Concert folder of the conductor (milestone 0.15: programmes, also without a network)
			'concert-folder': resolve(join('src', 'concertFolder.ts')),
		},
		{
			createEmptyCSSEntryPoints: true,
			extractLicenseInformation: true,
			thirdPartyLicense: false,
			config: {
				plugins: [offlineWorker, portableCatalog, thirdPartyLicenses(join('js', 'third-party-licenses.txt'), 'Third-party software in the scripts of Cantoria')],
				// the list of the built files, for the service worker (.vite/manifest.json)
				build: { manifest: true },
			},
		},
	)
