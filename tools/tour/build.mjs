/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

// Builds the web tour from tour.mjs: docs/tour/index.html (English) and
// docs/tour/de/index.html (German), each one page with its styles and the
// player (player.js) inline, the pictures from docs/screenshots.
// Usage: npm run tour   (node tools/tour/build.mjs)

/* eslint-disable no-console -- a command line tool */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { chapters, meta } from './tour.mjs'

// Run from the root of the repository (npm run tour, npm test)
export const ROOT = process.cwd()
const HERE = join(ROOT, 'tools', 'tour')
export const LANGUAGES = ['en', 'de']
/** Plain language (guideline 11): longer texts belong into the guides */
export const MAX_TEXT = 200

/** Words of the player per language */
const UI = {
	en: {
		counter: 'Step {step} of {count}',
		previous: 'Previous',
		next: 'Next',
		play: 'Play automatically',
		pause: 'Pause',
		chapters: 'Chapters',
		other: 'Deutsch',
		otherLang: 'de',
		keys: 'Arrow keys: previous and next step; Home and End: first and last step.',
		guide: 'User guide',
		guideHref: '../user-guide.md',
		noscript: 'The tour needs JavaScript. The pictures are in the folder docs/screenshots.',
	},
	de: {
		counter: 'Schritt {step} von {count}',
		previous: 'Zurück',
		next: 'Weiter',
		play: 'Automatisch abspielen',
		pause: 'Anhalten',
		chapters: 'Kapitel',
		other: 'English',
		otherLang: 'en',
		keys: 'Pfeiltasten: vorheriger und nächster Schritt; Pos1 und Ende: erster und letzter Schritt.',
		guide: 'Benutzerhandbuch',
		guideHref: '../../de/benutzerhandbuch.md',
		noscript: 'Der Rundgang braucht JavaScript. Die Bilder liegen im Ordner docs/screenshots/de.',
	},
}

/**
 * The value of a field for a language: the same for both, or { en, de }.
 *
 * @param {any} value - a value or an object by language
 * @param {string} lang - language code
 * @return {any}
 */
function forLanguage(value, lang) {
	if (value === undefined || value === null || Array.isArray(value) || typeof value !== 'object') {
		return value ?? null
	}
	return value[lang] ?? null
}

/**
 * The picture of a scene: path below docs/screenshots and the file on disk.
 *
 * @param {object} scene - a scene of tour.mjs
 * @param {string} lang - language code
 * @return {{ path: string, file: string }}
 */
export function picture(scene, lang) {
	const name = forLanguage(scene.shot, lang)
	const path = lang === 'en' || scene.deFromEnglish ? `${name}.png` : `${lang}/${name}.png`
	return { path, file: join(ROOT, 'docs', 'screenshots', path) }
}

/**
 * Width and height of a PNG picture, from its header.
 *
 * @param {string} file - path of the picture
 * @return {{ width: number, height: number }}
 */
export function size(file) {
	const header = readFileSync(file).subarray(16, 24)
	return { width: header.readUInt32BE(0), height: header.readUInt32BE(4) }
}

/**
 * Checks the script: pictures in both languages, texts, highlights.
 *
 * @param {Array} list - the chapters
 * @return {string[]} the errors, empty when all is right
 */
export function validate(list = chapters) {
	const errors = []
	const ids = new Set()
	let count = 0
	for (const chapterOf of list) {
		if (!chapterOf.id || ids.has(chapterOf.id)) {
			errors.push(`chapter without a unique id: ${chapterOf.id}`)
		}
		ids.add(chapterOf.id)
		for (const lang of LANGUAGES) {
			if (!chapterOf.title?.[lang]) {
				errors.push(`${chapterOf.id}: chapter title in ${lang} missing`)
			}
		}
		if (!Array.isArray(chapterOf.scenes) || chapterOf.scenes.length === 0) {
			errors.push(`${chapterOf.id}: no scenes`)
			continue
		}
		for (const scene of chapterOf.scenes) {
			count++
			const where = `${chapterOf.id}, scene ${count}`
			for (const lang of LANGUAGES) {
				const name = forLanguage(scene.shot, lang)
				if (typeof name !== 'string' || name === '') {
					errors.push(`${where}: picture for ${lang} missing`)
				} else if (!existsSync(picture(scene, lang).file)) {
					errors.push(`${where}: docs/screenshots/${picture(scene, lang).path} does not exist`)
				}
				for (const field of ['title', 'text']) {
					const value = scene[field]?.[lang]
					if (typeof value !== 'string' || value.trim() === '') {
						errors.push(`${where}: ${field} in ${lang} missing`)
					} else if (value.length > MAX_TEXT) {
						errors.push(`${where}: ${field} in ${lang} has ${value.length} characters, at most ${MAX_TEXT}`)
					}
				}
				const box = forLanguage(scene.highlight, lang)
				if (box !== null) {
					const [x, y, width, height] = box
					const numbers = box.length === 4 && box.every((n) => typeof n === 'number' && Number.isFinite(n))
					if (!numbers || x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > 100.01 || y + height > 100.01) {
						errors.push(`${where}: highlight for ${lang} is not a rectangle inside 0–100: ${JSON.stringify(box)}`)
					}
				}
			}
		}
	}
	if (count === 0) {
		errors.push('the tour has no scenes')
	}
	return errors
}

/**
 * Escapes text for HTML.
 *
 * @param {string} value - text
 * @return {string}
 */
function escape(value) {
	return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[c])
}

const STYLE = `
:root {
	color-scheme: light dark;
	--bg: #f4f6f8; --panel: #ffffff; --text: #1d1f21; --muted: #545a61;
	--accent: #00679e; --accent-text: #ffffff; --border: #c9ced3;
	--frame: #e2a400; --dim: rgba(0, 0, 0, 0.45); --focus: #1d1f21;
}
@media (prefers-color-scheme: dark) {
	:root {
		--bg: #15181b; --panel: #1f2327; --text: #eef0f2; --muted: #b3bac1;
		--accent: #4fb3ea; --accent-text: #0b1620; --border: #3b4248;
		--frame: #ffc933; --dim: rgba(0, 0, 0, 0.55); --focus: #eef0f2;
	}
}
* { box-sizing: border-box; }
body {
	margin: 0; background: var(--bg); color: var(--text);
	font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
a { color: var(--accent); }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.tour { max-width: 1400px; margin: 0 auto; padding: 16px; }
/* Picture and text side by side on a wide window, one below the other on a narrow one */
.tour__body { display: grid; gap: 12px 24px; }
@media (min-width: 1000px) {
	.tour__body { grid-template-columns: minmax(0, 1fr) 340px; align-items: start; }
	.tour__text { margin-top: 0; }
}
.tour__head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px; }
.tour__head h1 { margin: 0; font-size: 1.6rem; }
.tour__intro { margin: 4px 0 12px; color: var(--muted); }
.tour__chapters ol { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; padding: 0; list-style: none; }
.tour__chapters button {
	min-height: 32px; padding: 4px 12px; border: 1px solid var(--border); border-radius: 16px;
	background: var(--panel); color: var(--text); font: inherit; font-size: 0.9rem; cursor: pointer;
}
.tour__chapters button[aria-current] { background: var(--accent); border-color: var(--accent); color: var(--accent-text); font-weight: 600; }
.tour__stage {
	position: relative; overflow: hidden; margin: 0; border: 1px solid var(--border);
	border-radius: 8px; background: var(--panel);
}
.tour__stage { display: flex; justify-content: center; }
/* As wide as the stage, but never taller than about three quarters of the window (half on a phone) */
.tour__clip { position: relative; overflow: hidden; width: min(100%, calc(75vh * var(--aspect, 1.6))); }
.tour__view { position: relative; transform-origin: 0 0; transition: transform 0.7s ease; }
.tour__view img { display: block; width: 100%; height: auto; }
.tour__frame {
	position: absolute; border: 3px solid var(--frame); border-radius: 6px;
	box-shadow: 0 0 0 9999px var(--dim); pointer-events: none;
	transition: left 0.5s ease, top 0.5s ease, width 0.5s ease, height 0.5s ease;
	animation: tour-pulse 1.6s ease-in-out 2;
}
@keyframes tour-pulse { 50% { border-color: transparent; } }
.tour__text { margin: 12px 0; }
.tour__meta { margin: 0; color: var(--muted); font-size: 0.9rem; }
.tour__text h2 { margin: 2px 0 4px; font-size: 1.3rem; }
.tour__text p { margin: 0; max-width: 65ch; }
.tour__controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tour__controls button {
	min-height: 44px; min-width: 44px; padding: 8px 16px; border: 1px solid var(--accent); border-radius: 22px;
	background: var(--panel); color: var(--text); font: inherit; font-weight: 600; cursor: pointer;
}
.tour__controls #tour-next { background: var(--accent); color: var(--accent-text); }
.tour__controls button[aria-disabled="true"] { opacity: 0.45; cursor: default; }
.tour__controls button[aria-pressed="true"] { background: var(--accent); color: var(--accent-text); }
.tour progress { flex: 1 1 120px; height: 8px; accent-color: var(--accent); }
.tour__keys { color: var(--muted); font-size: 0.85rem; }
.hidden-visually { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
	.tour__view, .tour__frame { transition: none; animation: none; }
}
@media (max-width: 999px) {
	.tour__clip { width: min(100%, calc(50vh * var(--aspect, 1.6))); }
}
@media (max-width: 480px) {
	.tour { padding: 8px; }
	.tour__head h1 { font-size: 1.3rem; }
	.tour__controls button { flex: 1 1 auto; }
}
`

/**
 * The page of the tour in one language.
 *
 * @param {string} lang - language code
 * @param {Array} list - the chapters
 * @return {string} the HTML
 */
export function render(lang, list = chapters) {
	const ui = UI[lang]
	const up = lang === 'en' ? '../screenshots/' : '../../screenshots/'
	const scenes = []
	const chapterItems = []
	for (const chapterOf of list) {
		const first = scenes.length
		for (const scene of chapterOf.scenes) {
			const { path, file } = picture(scene, lang)
			scenes.push({
				src: up + path,
				...size(file),
				chapter: chapterOf.title[lang],
				title: scene.title[lang],
				text: scene.text[lang],
				highlight: forLanguage(scene.highlight, lang),
				zoom: scene.zoom === true,
			})
		}
		chapterItems.push(`<li><button type="button" data-step="${first}" data-last="${scenes.length - 1}">${escape(chapterOf.title[lang])}</button></li>`)
	}
	const first = scenes[0]
	const data = {
		scenes,
		otherLanguage: lang === 'en' ? 'de/' : '../',
		ui: { counter: ui.counter, play: ui.play, pause: ui.pause },
	}
	// "</" must not end the script element early
	const json = JSON.stringify(data).replace(/</g, '\\u003c')
	const player = readFileSync(join(HERE, 'player.js'), 'utf8')
	return `<!DOCTYPE html>
<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
  - Generated by tools/tour/build.mjs from tools/tour/tour.mjs: do not edit, run npm run tour.
-->
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(meta.title[lang])}</title>
<style>${STYLE}</style>
</head>
<body>
<main class="tour">
	<header class="tour__head">
		<h1>${escape(meta.title[lang])}</h1>
		<a id="tour-language" href="${data.otherLanguage}" hreflang="${ui.otherLang}" lang="${ui.otherLang}">${ui.other}</a>
	</header>
	<p class="tour__intro">${escape(meta.intro[lang])} <a href="${ui.guideHref}">${escape(ui.guide)}</a></p>
	<nav class="tour__chapters" aria-label="${escape(ui.chapters)}">
		<ol>
			${chapterItems.join('\n\t\t\t')}
		</ol>
	</nav>
	<div class="tour__body">
	<figure class="tour__stage">
		<div id="tour-clip" class="tour__clip" style="--aspect: ${(first.width / first.height).toFixed(4)}">
			<div id="tour-view" class="tour__view">
				<img id="tour-image" src="${escape(first.src)}" alt="${escape(first.title + ': ' + first.text)}" width="${first.width}" height="${first.height}">
				<div id="tour-frame" class="tour__frame" hidden></div>
			</div>
		</div>
	</figure>
	<div class="tour__side">
	<div class="tour__text">
		<p class="tour__meta"><span id="tour-counter"></span> · <span id="tour-chapter"></span></p>
		<h2 id="tour-title">${escape(first.title)}</h2>
		<p id="tour-text">${escape(first.text)}</p>
	</div>
	<div class="tour__controls">
		<button id="tour-previous" type="button">${escape(ui.previous)}</button>
		<button id="tour-next" type="button">${escape(ui.next)}</button>
		<button id="tour-autoplay" type="button" aria-pressed="false">${escape(ui.play)}</button>
		<progress id="tour-progress" max="${scenes.length}" value="1" aria-labelledby="tour-counter"></progress>
	</div>
	<p class="tour__keys">${escape(ui.keys)}</p>
	</div>
	</div>
	<p id="tour-live" class="hidden-visually" aria-live="polite"></p>
	<noscript><p>${escape(ui.noscript)}</p></noscript>
</main>
<script type="application/json" id="tour-data">${json}</script>
<script>${player}</script>
</body>
</html>
`
}

/**
 * The files to write.
 *
 * @param {Array} list - the chapters
 * @return {Record<string, string>} path below the repository => content
 */
export function outputs(list = chapters) {
	return {
		'docs/tour/index.html': render('en', list),
		'docs/tour/de/index.html': render('de', list),
	}
}

if (process.argv[1] && resolve(process.argv[1]) === join(HERE, 'build.mjs')) {
	const errors = validate()
	if (errors.length > 0) {
		throw new Error('The tour has errors:\n  ' + errors.join('\n  '))
	}
	for (const [path, content] of Object.entries(outputs())) {
		mkdirSync(dirname(join(ROOT, path)), { recursive: true })
		writeFileSync(join(ROOT, path), content)
		console.log(`written: ${path}`)
	}
	console.log(`${chapters.reduce((sum, c) => sum + c.scenes.length, 0)} scenes in ${chapters.length} chapters`)
}
