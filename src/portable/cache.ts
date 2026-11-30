/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The rules of the service worker of a package (worker.ts): which cache
 * holds a package, which caches are older copies of the same package, and
 * which kept file answers a request. A package is complete and changes
 * only as a whole, so the worker keeps all of it when it is installed and
 * answers from the device first; a new copy on the server has a new stamp
 * and replaces the old one as a whole. No browser API here, so that the
 * rules are tested in Node; no imports: the worker is built from it.
 */

/** What the server writes in front of the worker (PortableCatalogService::worker) */
export interface PackageList {
	/** names this copy of the package: the time it was made */
	stamp: string
	/** every file of the package, relative to its folder; '' is not among them */
	files: string[]
}

/** Every cache of a package starts with this */
export const PACKAGE_PREFIX = 'cantoria-portable:'

/**
 * The start of the names of all caches of the package in a folder: two
 * packages on the same site, in different folders, do not touch each other.
 *
 * @param scope - the folder of the package (the scope of its worker), as a URL
 */
export function packagePrefix(scope: string): string {
	return PACKAGE_PREFIX + new URL(scope).pathname + ':'
}

/**
 * The cache of one copy of a package.
 *
 * @param scope - the folder of the package, as a URL
 * @param stamp - the stamp of the copy
 */
export function packageCache(scope: string, stamp: string): string {
	return packagePrefix(scope) + stamp
}

/**
 * The caches of older copies of this package, to delete once the new one
 * is complete.
 *
 * @param names - the names of all caches of the site
 * @param scope - the folder of the package, as a URL
 * @param stamp - the stamp of the copy that stays
 */
export function olderCaches(names: readonly string[], scope: string, stamp: string): string[] {
	const prefix = packagePrefix(scope)
	return names.filter((name) => name.startsWith(prefix) && name !== prefix + stamp)
}

/**
 * The file of the package a request asks for, relative to its folder, or
 * null for a request the worker leaves to the network: another site,
 * another folder, or no GET. The folder itself is its page.
 *
 * @param method - method of the request
 * @param url - address of the request
 * @param scope - the folder of the package, as a URL
 */
export function packageFile(method: string, url: string, scope: string): string | null {
	const [asked, folder] = [new URL(url), new URL(scope)]
	if (method !== 'GET' || asked.origin !== folder.origin || !asked.pathname.startsWith(folder.pathname)) {
		return null
	}
	const file = asked.pathname.slice(folder.pathname.length)
	return file === '' ? 'index.html' : file
}
