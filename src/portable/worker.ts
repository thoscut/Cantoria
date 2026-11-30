/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The service worker of a package of the catalog to take along (module
 * "portable_catalog"): it keeps the whole package on the device when the
 * page is first opened with a network (https), and from then on the page,
 * the notes and the scans open without one. Nothing in it asks a server
 * of the choir: the package was checked when it was made, and holds only
 * what everyone may keep (PortableCatalogService). The rules are in
 * cache.ts. A classic script without imports at run time; the server
 * writes the list of the files in front of it.
 */
import type { PackageList } from './cache.ts'

import { olderCaches, packageCache, packageFile } from './cache.ts'

interface ExtendableEvent extends Event {
	waitUntil(promise: Promise<unknown>): void
}
interface FetchEvent extends ExtendableEvent {
	request: Request
	respondWith(response: Promise<Response>): void
}
interface WorkerScope {
	cantoriaPackage?: PackageList
	registration: { scope: string }
	clients: { claim(): Promise<void> }
	skipWaiting(): Promise<void>
	addEventListener(type: 'install' | 'activate', listener: (event: ExtendableEvent) => void): void
	addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void
}

const worker = self as unknown as WorkerScope
const list: PackageList = worker.cantoriaPackage ?? { stamp: 'none', files: [] }
const scope = worker.registration.scope
const cacheName = packageCache(scope, list.stamp)

worker.addEventListener('install', (event) => {
	// all or nothing: a package kept in part would open without a network and then miss a piece
	event.waitUntil(caches.open(cacheName)
		.then((cache) => cache.addAll(list.files.map((file) => new Request(new URL(file, scope).href, { cache: 'reload' }))))
		.then(() => worker.skipWaiting()))
})

worker.addEventListener('activate', (event) => {
	event.waitUntil(caches.keys()
		.then((names) => Promise.all(olderCaches(names, scope, list.stamp).map((name) => caches.delete(name))))
		.then(() => worker.clients.claim()))
})

worker.addEventListener('fetch', (event) => {
	const file = packageFile(event.request.method, event.request.url, scope)
	if (file === null) {
		return
	}
	event.respondWith(caches.open(cacheName)
		.then((cache) => cache.match(new URL(file, scope).href))
		.then((kept) => kept ?? fetch(event.request)))
})
