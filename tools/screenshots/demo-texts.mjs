/**
 * The demo texts in German, for the German pictures.
 *
 * prepare.mjs writes the demo state once, with English texts (notes,
 * questions, reasons, the names of the demo accounts and groups). A German
 * choir would write them in German, so shoot.mjs replaces them in the page
 * right before each German picture. Only these texts of the demo change;
 * the interface is German through the account's language anyway.
 *
 * A text is replaced wherever it stands as a whole word or sentence, also
 * inside a longer text ("Board" in "Dashboard" stays). Longer texts come
 * first, so that a name inside a sentence does not break the sentence.
 */
export const DEMO_TEXTS_DE = {
	// Accounts and groups (tools/screenshots/README.md, step 2)
	'Demo Librarian': 'Demo Archivverwaltung',
	'Demo Conductor': 'Demo Chorleitung',
	'Demo Contributor': 'Demo Mitarbeit',
	'Demo Administrator': 'Demo Administration',
	'Demo Choir Member': 'Demo Chormitglied',
	'Music librarians': 'Archivteam',
	Conductors: 'Chorleitung',
	Board: 'Vorstand',
	'Transcription tools': 'Übertragungswerkzeuge',
	'Choir members': 'Chormitglieder',
	// Rights, licenses, valid versions (prepare.mjs)
	'Everyone involved died more than 70 years ago; see the persons of this version.': 'Alle Beteiligten sind vor mehr als 70 Jahren gestorben; siehe die Personen dieser Fassung.',
	'Life dates in the register of persons; title page of the print': 'Lebensdaten im Personenregister; Titelseite des Drucks',
	'Life dates in the register of persons': 'Lebensdaten im Personenregister',
	'Invoice 2025-017 (demo)': 'Rechnung 2025-017 (Demo)',
	'Contract 2026-041 (demo)': 'Vertrag 2026-041 (Demo)',
	'The version the choir sings': 'Die Fassung, die der Chor singt',
	'Public domain, own setting under CC0': 'Gemeinfrei, eigener Satz unter CC0',
	'Bruckner died in 1896; the text is liturgical.': 'Bruckner starb 1896; der Text ist liturgisch.',
	'Traditional part (demo)': 'Überlieferter Teil (Demo)',
	'Critical edition (demo)': 'Kritische Ausgabe (Demo)',
	// Tasks, proposals, links
	'Tenor II in bar 6: slur or tie? The scan is unclear.': 'Tenor II in Takt 6: Bogen oder Haltebogen? Der Scan ist undeutlich.',
	'Please count the copies in binder 1 before Advent.': 'Bitte vor dem Advent die Exemplare in Mappe 1 zählen.',
	'Is there an edition with the third verse for the concert?': 'Gibt es für das Konzert eine Ausgabe mit der dritten Strophe?',
	'Read from the MusicXML file': 'Aus der MusicXML-Datei gelesen',
	'Transcription round (demo)': 'Übertragungsrunde (Demo)',
	'D major': 'D-Dur',
	'Slur or tie in bar 6?': 'Bogen oder Haltebogen in Takt 6?',
	'Please practise the alto until Thursday.': 'Bitte die Altstimme bis Donnerstag üben.',
	'For the Advent concert: please practise your voice.': 'Für das Adventskonzert: Bitte übt eure Stimme.',
	// Revisions of a score
	'Wrong note in bar 3, compared with the printed edition': 'Falsche Note in Takt 3, mit der gedruckten Ausgabe verglichen',
	'The choir sings the corrected note.': 'Der Chor singt die korrigierte Note.',
	// Folder book
	'1-6, page 2': '1-6, Seite 2',
	Alto: 'Alt',
}

/**
 * Replaces the demo texts in the page: text, form fields and the labels that
 * a picture shows (title, placeholder, aria-label).
 *
 * @param {import('puppeteer-core').Page} page the page of the next picture
 * @param {Record<string, string>} texts English text => text in the language of the picture
 * @return {Promise<number>} number of replaced places
 */
export async function replaceDemoTexts(page, texts) {
	const pairs = Object.entries(texts).sort(([a], [b]) => b.length - a.length)
	const count = async (frame) => frame.evaluate((pairs) => {
		const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
		const rules = pairs.map(([from, to]) => [new RegExp(`(?<![\\p{L}\\p{N}])${escape(from)}(?![\\p{L}\\p{N}])`, 'gu'), to])
		let replaced = 0
		const apply = (text) => {
			let result = text
			for (const [pattern, to] of rules) {
				result = result.replace(pattern, () => {
					replaced++
					return to
				})
			}
			return result
		}
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
		for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
			const text = apply(node.nodeValue)
			if (text !== node.nodeValue) {
				node.nodeValue = text
			}
		}
		// A name split over several elements, e.g. "Music " and "librarians" in
		// a chip of a select (it keeps the end visible when it is cut): the
		// smallest element that holds exactly that name gets it as one text
		const names = new Map(pairs)
		for (const element of [...document.body.querySelectorAll('*')].reverse()) {
			const to = names.get(element.textContent.trim())
			if (to !== undefined && element.children.length > 0 && ![...element.children].some((child) => child.textContent.trim() === element.textContent.trim())) {
				const texts = []
				const parts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
				for (let node = parts.nextNode(); node !== null; node = parts.nextNode()) {
					texts.push(node)
				}
				const first = texts.find((node) => node.nodeValue.trim() !== '')
				texts.forEach((node) => {
					node.nodeValue = node === first ? to : ''
				})
				replaced++
			}
		}
		for (const field of document.querySelectorAll('input, textarea')) {
			const value = apply(field.value)
			if (value !== field.value) {
				field.value = value
			}
		}
		for (const element of document.querySelectorAll('[title], [placeholder], [aria-label]')) {
			for (const name of ['title', 'placeholder', 'aria-label']) {
				const value = element.getAttribute(name)
				const text = value === null ? null : apply(value)
				if (text !== value) {
					element.setAttribute(name, text)
				}
			}
		}
		return replaced
	}, pairs)
	let total = 0
	for (const frame of page.frames()) {
		total += await count(frame).catch(() => 0)
	}
	return total
}
