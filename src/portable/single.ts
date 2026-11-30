/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Entry point of the catalog as one file (module "portable_catalog"): the
 * list only, with the catalog, the translations and this script inside the
 * file. It opens from a folder, a stick or a mail, without a server and
 * without a network. Built on its own as one classic script
 * (vite.config.ts); the server puts it into the file.
 */
import './theme.css'
import '../design/tokens.css'
import { createApp } from 'vue'
import PortableApp from './PortableApp.vue'
import { t } from '../l10n.ts'
import { embeddedData, embeddedText, L10N_ELEMENT, LICENSES_ELEMENT, ROOT, showFailure, useTranslations } from './boot.ts'

useTranslations(embeddedText(L10N_ELEMENT))
const data = embeddedData()
if (data === null) {
	showFailure(t('cantoria', 'This file holds no catalog that this page can read. Please ask the music librarians for a new copy.'))
} else {
	createApp(PortableApp, { data, licenses: embeddedText(LICENSES_ELEMENT) }).mount(ROOT)
}
