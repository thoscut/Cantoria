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
import { chapters, meta, paths, ROLES } from './tour.mjs'

// Run from the root of the repository (npm run tour, npm test)
export const ROOT = process.cwd()
const HERE = join(ROOT, 'tools', 'tour')
export const LANGUAGES = ['en', 'de']
/** Plain language (guideline 11): longer texts belong into the guides */
export const MAX_TEXT = 200
/** About this many seconds per scene, for the duration on the start screen */
const SECONDS_PER_SCENE = 25

/** Words of the player per language */
const UI = {
	en: {
		counter: 'Step {step} of {count}',
		previous: 'Previous',
		next: 'Next',
		play: 'Play automatically',
		pause: 'Pause',
		chapters: 'Chapters',
		doneBy: 'Done by:',
		try: 'Try it:',
		screenshot: 'Screenshot: {title}',
		change: 'Choose another path',
		pathLabel: 'Path:',
		duration: '{count} steps · about {minutes} min',
		other: 'Deutsch',
		otherLang: 'de',
		keys: 'Arrow keys: previous and next step; Home and End: first and last step.',
		guide: 'User guide',
		guideHref: '../user-guide.md',
		noscript: 'The tour needs JavaScript. The pictures are in the folder docs/screenshots.',
		params: { path: 'path', step: 'step' },
	},
	de: {
		counter: 'Schritt {step} von {count}',
		previous: 'Zurück',
		next: 'Weiter',
		play: 'Automatisch abspielen',
		pause: 'Anhalten',
		chapters: 'Kapitel',
		doneBy: 'Das macht:',
		try: 'Probier es aus:',
		screenshot: 'Bildschirmfoto: {title}',
		change: 'Anderen Weg wählen',
		pathLabel: 'Weg:',
		duration: '{count} Schritte · etwa {minutes} Min.',
		other: 'English',
		otherLang: 'en',
		keys: 'Pfeiltasten: vorheriger und nächster Schritt; Pos1 und Ende: erster und letzter Schritt.',
		guide: 'Benutzerhandbuch',
		guideHref: '../../de/benutzerhandbuch.md',
		noscript: 'Der Rundgang braucht JavaScript. Die Bilder liegen im Ordner docs/screenshots/de.',
		params: { path: 'weg', step: 'schritt' },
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
 * All scenes in order, each with the id of its chapter.
 *
 * @param {Array} list - the chapters
 * @return {Array}
 */
export function allScenes(list = chapters) {
	return list.flatMap((chapter) => chapter.scenes.map((scene) => ({ ...scene, chapter: chapter.id })))
}

/**
 * Whether a scene belongs to a path.
 *
 * @param {object} scene - a scene
 * @param {string} path - id of the path
 * @return {boolean}
 */
export function inPath(scene, path) {
	if (scene.path) {
		return scene.path === path
	}
	return path === 'all' || (scene.roles ?? []).includes(path)
}

/**
 * The scenes of a path, in order.
 *
 * @param {string} path - id of the path
 * @param {Array} list - the chapters
 * @return {Array}
 */
export function pathScenes(path, list = chapters) {
	return allScenes(list).filter((scene) => inPath(scene, path))
}

/**
 * Checks a text field in both languages.
 *
 * @param {string[]} errors - collects the errors
 * @param {string} where - for the message
 * @param {string} field - name of the field
 * @param {any} value - { en, de }
 * @param {boolean} required - whether it must be there
 */
function checkText(errors, where, field, value, required) {
	if (value === undefined && !required) {
		return
	}
	for (const lang of LANGUAGES) {
		const text = value?.[lang]
		if (typeof text !== 'string' || text.trim() === '') {
			errors.push(`${where}: ${field} in ${lang} missing`)
		} else if (text.length > MAX_TEXT) {
			errors.push(`${where}: ${field} in ${lang} has ${text.length} characters, at most ${MAX_TEXT}`)
		}
	}
}

/**
 * Checks the script: paths, pictures in both languages, texts, highlights.
 *
 * @param {Array} list - the chapters
 * @return {string[]} the errors, empty when all is right
 */
export function validate(list = chapters) {
	const errors = []
	const ids = new Set()
	const pathIds = paths.map((path) => path.id)
	let count = 0
	for (const chapterOf of list) {
		if (!chapterOf.id || ids.has(chapterOf.id)) {
			errors.push(`chapter without a unique id: ${chapterOf.id}`)
		}
		ids.add(chapterOf.id)
		checkText(errors, chapterOf.id, 'chapter title', chapterOf.title, true)
		if (!Array.isArray(chapterOf.scenes) || chapterOf.scenes.length === 0) {
			errors.push(`${chapterOf.id}: no scenes`)
			continue
		}
		for (const scene of chapterOf.scenes) {
			count++
			const where = `${chapterOf.id}, scene ${count}`
			checkText(errors, where, 'title', scene.title, true)
			checkText(errors, where, 'text', scene.text, true)
			checkText(errors, where, 'alt', scene.alt, false)
			checkText(errors, where, 'try', scene.try, false)
			if (scene.path !== undefined && !pathIds.includes(scene.path)) {
				errors.push(`${where}: unknown path ${scene.path}`)
			}
			if (scene.path === undefined && (!Array.isArray(scene.roles) || scene.roles.length === 0)) {
				errors.push(`${where}: roles missing`)
			}
			for (const role of [...(scene.roles ?? []), ...(scene.who ?? [])]) {
				if (!(role in ROLES)) {
					errors.push(`${where}: unknown role ${role}`)
				}
			}
			if (scene.steps !== undefined) {
				for (const lang of LANGUAGES) {
					const steps = scene.steps[lang]
					if (!Array.isArray(steps) || steps.length === 0 || steps.length !== scene.steps.en.length) {
						errors.push(`${where}: steps in ${lang} missing or not as many as in English`)
					} else if (steps.some((step) => typeof step !== 'string' || step.length > MAX_TEXT)) {
						errors.push(`${where}: a step in ${lang} is empty or longer than ${MAX_TEXT} characters`)
					}
				}
			}
			for (const lang of LANGUAGES) {
				const name = forLanguage(scene.shot, lang)
				if (typeof name !== 'string' || name === '') {
					errors.push(`${where}: picture for ${lang} missing`)
				} else if (!existsSync(picture(scene, lang).file)) {
					errors.push(`${where}: docs/screenshots/${picture(scene, lang).path} does not exist`)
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
	for (const path of paths) {
		checkText(errors, `path ${path.id}`, 'label', path.label, true)
		const scenes = pathScenes(path.id, list)
		if (scenes.length < 2) {
			errors.push(`path ${path.id}: fewer than two scenes`)
		} else if (scenes.at(-1).path !== path.id) {
			errors.push(`path ${path.id}: does not end with its closing scene`)
		}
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
	--accent: #00679e; --accent-text: #ffffff; --border: #7d848b;
	--frame: #e2a400; --ring: #1d1f21; --dim: rgba(0, 0, 0, 0.45); --focus: #1d1f21;
	--hint: #fff4d6;
}
@media (prefers-color-scheme: dark) {
	:root {
		--bg: #15181b; --panel: #1f2327; --text: #eef0f2; --muted: #b3bac1;
		--accent: #4fb3ea; --accent-text: #0b1620; --border: #80878e;
		--frame: #ffc933; --ring: #1d1f21; --dim: rgba(0, 0, 0, 0.55); --focus: #eef0f2;
		--hint: #3a3220;
	}
}
* { box-sizing: border-box; }
body {
	margin: 0; background: var(--bg); color: var(--text);
	font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
a { color: var(--accent); }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
/* Headings get the focus only to move the reading position; they are not controls */
h2[tabindex="-1"]:focus { outline: none; }
[hidden] { display: none !important; }
.tour { max-width: 1440px; margin: 0 auto; padding: 16px; }
.tour__head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px; }
.tour__head h1 { margin: 0; font-size: 1.6rem; }
.tour__intro { margin: 4px 0 16px; max-width: 65ch; }
.tour__start h2 { font-size: 1.3rem; margin: 0 0 12px; }
.tour__paths { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; }
.tour__path {
	display: flex; flex-direction: column; gap: 4px; height: 100%; min-height: 44px; padding: 16px;
	border: 1px solid var(--border); border-radius: 12px; background: var(--panel); color: var(--text); text-decoration: none;
}
.tour__path:hover { border-color: var(--accent); }
.tour__path strong { font-size: 1.15rem; color: var(--accent); }
.tour__path small { color: var(--muted); }
.tour__run { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.tour__pathline { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin: 0; color: var(--muted); }
.tour__pathline strong { color: var(--text); }
.tour__pathline a { display: inline-flex; align-items: center; min-height: 44px; }
.tour__chapters ol { display: flex; gap: 6px; margin: 0; padding: 0; list-style: none; }
.tour__chapters button {
	display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; padding: 6px 14px;
	border: 1px solid var(--border); border-radius: 22px; background: var(--panel); color: var(--text);
	font: inherit; font-size: 0.95rem; text-align: start; cursor: pointer; white-space: nowrap;
}
.tour__chapters button[aria-current] { background: var(--accent); border-color: var(--accent); color: var(--accent-text); font-weight: 600; }
.tour__number { min-width: 1.4em; font-variant-numeric: tabular-nums; }
.tour__stage {
	position: relative; display: flex; align-items: center; justify-content: center; margin: 0;
	height: min(52vh, 78vw); container-type: size; overflow: hidden;
	border: 1px solid var(--border); border-radius: 8px; background: var(--panel);
}
/* The picture, contained in the stage; the zoom stays inside it */
.tour__clip {
	position: relative; overflow: hidden;
	width: min(100cqw, calc(100cqh * var(--aspect, 1.6))); aspect-ratio: var(--aspect, 1.6);
}
.tour__view { position: relative; width: 100%; height: 100%; transform-origin: 0 0; transition: transform 0.7s ease; }
.tour__view img { display: block; width: 100%; height: 100%; }
/* Yellow frame between two dark rings: at least 3:1 against both sides (WCAG 1.4.11) */
.tour__frame {
	position: absolute; border: 3px solid var(--frame); border-radius: 6px; pointer-events: none;
	box-shadow: 0 0 0 2px var(--ring), inset 0 0 0 2px var(--ring), 0 0 0 9999px var(--dim);
	transition: left 0.5s ease, top 0.5s ease, width 0.5s ease, height 0.5s ease;
	animation: tour-pulse 1.6s ease-in-out 2;
}
@keyframes tour-pulse { 50% { border-color: var(--ring); } }
.tour__meta { margin: 0; color: var(--muted); font-size: 0.9rem; }
.tour__who { display: inline-block; margin: 6px 0 0; padding: 2px 10px; border: 1px solid var(--border); border-radius: 12px; font-size: 0.85rem; }
.tour__text h2 { margin: 6px 0 4px; font-size: 1.3rem; }
.tour__text p { margin: 0; max-width: 65ch; }
.tour__text ul { margin: 8px 0 0; padding-inline-start: 1.3em; }
.tour__text li + li { margin-top: 4px; }
.tour__try { margin-top: 8px !important; padding: 6px 10px; border-inline-start: 4px solid var(--frame); background: var(--hint); }
.tour__more { margin-top: 8px !important; }
.tour__controls {
	display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
	position: sticky; bottom: 0; padding: 8px 0; background: var(--bg);
}
.tour__controls button {
	min-height: 44px; min-width: 44px; padding: 8px 16px; border: 1px solid var(--accent); border-radius: 22px;
	background: var(--panel); color: var(--text); font: inherit; font-weight: 600; cursor: pointer;
}
.tour__controls #tour-next { background: var(--accent); color: var(--accent-text); }
.tour__controls button[aria-disabled="true"] { opacity: 0.45; cursor: default; }
.tour progress { flex: 1 1 100%; height: 8px; accent-color: var(--accent); }
.tour__keys { margin: 0; color: var(--muted); font-size: 0.85rem; }
.hidden-visually { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
/* Narrow: the chapters as one row to scroll */
@media (max-width: 999px) {
	.tour__chapters ol { flex-wrap: nowrap; overflow-x: auto; scroll-snap-type: x proximity; padding-bottom: 4px; }
	.tour__chapters li { flex: 0 0 auto; scroll-snap-align: center; }
}
/* Wide: picture on the left, a column with chapters, text and buttons on the right */
@media (min-width: 1000px) {
	.tour__run {
		grid-template-columns: minmax(0, 1fr) minmax(320px, 380px); column-gap: 24px;
		grid-template-areas: "stage path" "stage nav" "stage text" "stage controls" "stage keys";
		grid-template-rows: auto auto auto auto 1fr; align-items: start;
	}
	.tour__stage { grid-area: stage; height: min(78vh, 46vw); }
	.tour__pathline { grid-area: path; }
	.tour__chapters { grid-area: nav; }
	/* Two columns, so that the text stays in view */
	.tour__chapters ol { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
	.tour__chapters button { height: 100%; padding: 4px 10px; border-radius: 10px; white-space: normal; font-size: 0.9rem; line-height: 1.25; }
	.tour__text { grid-area: text; }
	.tour__controls { grid-area: controls; position: static; }
	.tour__keys { grid-area: keys; }
}
@media (max-width: 480px) {
	.tour { padding: 8px; }
	.tour__head h1 { font-size: 1.3rem; }
	.tour__controls button { flex: 1 1 auto; }
}
@media (pointer: coarse) {
	.tour__keys { display: none; }
}
@media (prefers-reduced-motion: reduce) {
	.tour__view, .tour__frame { transition: none; animation: none; }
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
	const scenes = allScenes(list).map((scene) => {
		const { path, file } = picture(scene, lang)
		const link = scene.link ? { href: scene.link.href[lang], label: scene.link.label[lang] } : null
		return {
			src: up + path,
			...size(file),
			chapter: scene.chapter,
			roles: scene.roles ?? [],
			path: scene.path ?? null,
			who: (scene.who ?? []).map((role) => ROLES[role][lang]),
			title: scene.title[lang],
			text: scene.text[lang],
			alt: scene.alt?.[lang] ?? ui.screenshot.replace('{title}', scene.title[lang]),
			try: scene.try?.[lang] ?? null,
			steps: scene.steps?.[lang] ?? null,
			link,
			highlight: forLanguage(scene.highlight, lang),
			zoom: scene.zoom === true,
		}
	})
	const other = lang === 'en' ? 'de' : 'en'
	const data = {
		scenes,
		chapters: list.map((chapter) => ({ id: chapter.id, title: chapter.title[lang] })),
		paths: paths.map((path) => ({ id: path.id, label: path.label[lang], hash: path.hash[lang], otherHash: path.hash[other] })),
		otherLanguage: lang === 'en' ? 'de/' : '../',
		params: ui.params,
		otherParams: UI[other].params,
		ui: { counter: ui.counter, play: ui.play, pause: ui.pause },
	}
	const pathItems = paths.map((path) => {
		const count = pathScenes(path.id, list).length
		const minutes = Math.max(1, Math.round(count * SECONDS_PER_SCENE / 60))
		return `<li><a class="tour__path" href="#${ui.params.path}=${path.hash[lang]}&amp;${ui.params.step}=1">`
			+ `<strong>${escape(path.label[lang])}</strong><span>${escape(path.hint[lang])}</span>`
			+ `<small>${escape(ui.duration.replace('{count}', count).replace('{minutes}', minutes))}</small></a></li>`
	})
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
	<section id="tour-start" class="tour__start" aria-labelledby="tour-question">
		<p class="tour__intro">${escape(meta.intro[lang])} <a href="${ui.guideHref}">${escape(ui.guide)}</a></p>
		<h2 id="tour-question" tabindex="-1">${escape(meta.question[lang])}</h2>
		<ul class="tour__paths">
			${pathItems.join('\n\t\t\t')}
		</ul>
	</section>
	<section id="tour-run" class="tour__run" aria-labelledby="tour-title" hidden>
		<p class="tour__pathline">${escape(ui.pathLabel)} <strong id="tour-path"></strong> <a id="tour-change" href="#">${escape(ui.change)}</a></p>
		<nav class="tour__chapters" aria-label="${escape(ui.chapters)}"><ol id="tour-chapters"></ol></nav>
		<figure class="tour__stage">
			<div id="tour-clip" class="tour__clip">
				<div id="tour-view" class="tour__view">
					<img id="tour-image" src="${escape(scenes[0].src)}" alt="" width="${scenes[0].width}" height="${scenes[0].height}">
					<div id="tour-frame" class="tour__frame" hidden></div>
				</div>
			</div>
		</figure>
		<div class="tour__text">
			<p class="tour__meta"><span id="tour-counter"></span> · <span id="tour-chapter"></span></p>
			<p id="tour-who" class="tour__who" data-label="${escape(ui.doneBy)}"></p>
			<h2 id="tour-title" tabindex="-1"></h2>
			<p id="tour-text"></p>
			<p id="tour-try" class="tour__try" data-label="${escape(ui.try)}"></p>
			<ul id="tour-steps"></ul>
			<p id="tour-more" class="tour__more"><a id="tour-link" href="#"></a></p>
		</div>
		<div class="tour__controls">
			<button id="tour-previous" type="button">${escape(ui.previous)}</button>
			<button id="tour-next" type="button">${escape(ui.next)}</button>
			<button id="tour-autoplay" type="button">${escape(ui.play)}</button>
			<progress id="tour-progress" max="1" value="1" aria-labelledby="tour-counter"></progress>
		</div>
		<p class="tour__keys">${escape(ui.keys)}</p>
	</section>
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
	console.log(`${allScenes().length} scenes in ${chapters.length} chapters; paths: `
		+ paths.map((path) => `${path.id} ${pathScenes(path.id).length}`).join(', '))
}
