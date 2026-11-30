/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Entry point of a package of the catalog to take along (module
 * "portable_catalog"): the list, and the pieces whose notes or scan the
 * package holds, with the tools for practising. The package is a folder of
 * plain files on any web space; no PHP, no database, no Nextcloud. Opened
 * once over https, its service worker keeps all of it on the device, and
 * it opens without a network from then on (worker.ts). Built on its own
 * (vite.config.ts); the server adds the catalog, the notes and the scans.
 */
import './theme.css'
import '../design/tokens.css'
import { createApp, defineAsyncComponent, h, ref } from 'vue'
import PortableApp from './PortableApp.vue'
import { t } from '../l10n.ts'
import { ROOT, showFailure, useTranslations } from './boot.ts'
import { readData } from './data.ts'

/** Files of the package, written by the server next to the page */
const DATA_FILE = 'data/catalog.json'
const L10N_FILE = 'data/l10n.json'
const LICENSES_FILE = 'licenses.txt'
const WORKER_FILE = 'sw.js'

/**
 * A file of the package as JSON; null when it is missing or broken.
 *
 * @param file - path inside the package
 */
async function readJson(file: string): Promise<unknown> {
	try {
		const response = await fetch(file)
		return response.ok ? await response.json() : null
	} catch {
		return null
	}
}

const status = ref('')
const newer = ref(false)

/**
 * Keep the package on this device, and say how far that is. Without https
 * (a plain http address in a local network) the browser offers no service
 * worker: the page works while the server is reachable, and says so.
 */
async function keepOnDevice(): Promise<void> {
	if (!('serviceWorker' in navigator) || window.isSecureContext !== true) {
		status.value = t('cantoria', 'This address is not secured (no https), so the browser cannot keep the catalog on this device: it opens only while this server is reachable.')
		return
	}
	// a worker that takes over while the page is open brings a newer copy of the package
	const hadWorker = navigator.serviceWorker.controller !== null
	navigator.serviceWorker.addEventListener('controllerchange', () => {
		if (hadWorker) {
			newer.value = true
			status.value = t('cantoria', 'A newer copy of the catalog is on this device now. Reload the page to see it.')
		}
	})
	try {
		if (!hadWorker) {
			status.value = t('cantoria', 'Keeping the catalog on this device …')
		}
		const registration = await navigator.serviceWorker.register(WORKER_FILE)
		// a worker that cannot keep every file gives up without an error here: "ready" would wait for ever
		const coming = registration.active === null ? registration.installing ?? registration.waiting : null
		await Promise.race([
			navigator.serviceWorker.ready,
			new Promise((resolve, reject) => {
				coming?.addEventListener('statechange', () => {
					if (coming.state === 'redundant') {
						reject(new Error('the worker could not keep every file of the package'))
					}
				})
			}),
		])
		if (!newer.value) {
			status.value = t('cantoria', 'Kept on this device: the catalog opens without a network.')
		}
	} catch (error) {
		console.warn('Cantoria: keeping the catalog on this device failed', error)
		status.value = t('cantoria', 'The catalog could not be kept on this device (no room, or a private window). It opens only with a network.')
	}
}

async function start(): Promise<void> {
	useTranslations(await readJson(L10N_FILE))
	const data = readData(await readJson(DATA_FILE))
	if (data === null) {
		showFailure(window.location.protocol === 'file:'
			? t('cantoria', 'A package of the catalog needs a web space: opened from a folder, the browser reads none of its files. Ask the music librarians for the catalog as a single file.')
			: t('cantoria', 'The catalog of this package could not be read. Please reload the page; if it stays like this, ask the music librarians for a new copy.'))
		return
	}
	const pieceView = defineAsyncComponent(() => import('./PortablePiece.vue'))
	createApp({
		render: () => h(PortableApp, { data, pieceView, licensesFile: LICENSES_FILE, status: status.value, reload: newer.value }),
	}).mount(ROOT)
	// says in the page how far it got; a failure is caught there
	keepOnDevice().catch(() => undefined)
}

start().catch((error) => {
	console.error('Cantoria: the catalog could not be started', error)
	showFailure(t('cantoria', 'The catalog could not be started. Please reload the page.'))
})
