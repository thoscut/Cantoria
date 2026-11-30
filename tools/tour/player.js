/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/* eslint-env browser */

// The player of the web tour, inlined into docs/tour/**/index.html by
// build.mjs. It reads the scenes from the JSON in #tour-data. The start
// screen offers a path per role; the address holds the path and the step
// (#weg=singen&schritt=3, #path=sing&step=3; #step-N is the path "all").
// Buttons, arrow keys, Home and End, an optional autoplay with pause
// (WCAG 2.2.2), and no movement with prefers-reduced-motion (a zoom then jumps instead of gliding).
(function() {
	'use strict'

	const data = JSON.parse(document.getElementById('tour-data').textContent)
	const ui = data.ui

	const $ = (id) => document.getElementById(id)
	const start = $('tour-start')
	const run = $('tour-run')
	const clip = $('tour-clip')
	const view = $('tour-view')
	const image = $('tour-image')
	const frame = $('tour-frame')
	const pathName = $('tour-path')
	const chapterList = $('tour-chapters')
	const chapter = $('tour-chapter')
	const who = $('tour-who')
	const title = $('tour-title')
	const text = $('tour-text')
	const tryIt = $('tour-try')
	const steps = $('tour-steps')
	const more = $('tour-more')
	const link = $('tour-link')
	const counter = $('tour-counter')
	const progress = $('tour-progress')
	const live = $('tour-live')
	const previous = $('tour-previous')
	const next = $('tour-next')
	const autoplay = $('tour-autoplay')
	const language = $('tour-language')
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

	/** The chosen path: { id, label, hash, otherHash } or null on the start screen */
	let path = null
	/** Indexes of the scenes of the path */
	let list = []
	let current = 0
	let timer = null

	/**
	 * Whether a scene belongs to a path (as inPath in build.mjs).
	 *
	 * @param {object} scene - a scene
	 * @param {string} id - id of the path
	 * @return {boolean}
	 */
	function inPath(scene, id) {
		if (scene.path) {
			return scene.path === id
		}
		return id === 'all' || scene.roles.includes(id)
	}

	/**
	 * Path and step from the address.
	 *
	 * @return {{ path: object|null, step: number }}
	 */
	function fromHash() {
		const hash = window.location.hash.slice(1)
		const legacy = /^step-(\d+)$/.exec(hash)
		if (legacy) {
			return { path: data.paths.find((p) => p.id === 'all'), step: Number(legacy[1]) }
		}
		const params = new URLSearchParams(hash)
		const name = params.get(data.params.path) ?? params.get(data.otherParams.path)
		const step = Number(params.get(data.params.step) ?? params.get(data.otherParams.step) ?? 1)
		const found = data.paths.find((p) => p.hash === name || p.otherHash === name) ?? null
		return { path: found, step: Number.isFinite(step) ? step : 1 }
	}

	/**
	 * The address of a path and a step.
	 *
	 * @param {object} p - the path
	 * @param {number} step - counted from 1
	 * @param {boolean} other - in the other language
	 * @return {string}
	 */
	function hashOf(p, step, other) {
		const params = other ? data.otherParams : data.params
		return '#' + params.path + '=' + (other ? p.otherHash : p.hash) + '&' + params.step + '=' + step
	}

	/**
	 * Moves the view onto the highlight, or back to the whole picture.
	 *
	 * @param {number[]|null} box - [x, y, width, height] in percent
	 * @param {boolean} zoom - whether the scene zooms
	 */
	function place(box, zoom) {
		if (box === null) {
			frame.hidden = true
			view.style.transform = ''
			return
		}
		frame.hidden = false
		frame.style.left = box[0] + '%'
		frame.style.top = box[1] + '%'
		frame.style.width = box[2] + '%'
		frame.style.height = box[3] + '%'
		// With reduced motion the picture is still enlarged, only without the animation (CSS)
		if (!zoom) {
			view.style.transform = ''
			return
		}
		// The highlight fills about 85 % of the picture, at most 2.5 times enlarged
		const scale = Math.max(1, Math.min(2.5, 85 / box[2], 85 / box[3]))
		const shift = (begin, length) => {
			const wanted = 50 - (begin + length / 2) * scale
			return Math.min(0, Math.max(100 - 100 * scale, wanted))
		}
		view.style.transform = `translate(${shift(box[0], box[2])}%, ${shift(box[1], box[3])}%) scale(${scale})`
	}

	/** Builds the list of chapters of the path. */
	function buildChapters() {
		chapterList.textContent = ''
		let number = 0
		for (const ch of data.chapters) {
			const first = list.findIndex((index) => data.scenes[index].chapter === ch.id)
			if (first < 0) {
				continue
			}
			number++
			const item = document.createElement('li')
			const button = document.createElement('button')
			button.type = 'button'
			button.dataset.chapter = ch.id
			const digit = document.createElement('span')
			digit.className = 'tour__number'
			digit.textContent = number + '.'
			button.append(digit, ' ' + ch.title)
			button.addEventListener('click', () => show(first, true))
			item.append(button)
			chapterList.append(item)
		}
	}

	/**
	 * Shows a scene of the path.
	 *
	 * @param {number} position - position in the path
	 * @param {boolean} announce - whether to announce it to screen readers
	 */
	function show(position, announce) {
		current = Math.min(Math.max(position, 0), list.length - 1)
		const scene = data.scenes[list[current]]
		const step = current + 1
		image.width = scene.width
		image.height = scene.height
		image.src = scene.src
		image.alt = scene.alt
		clip.style.setProperty('--aspect', (scene.width / scene.height).toFixed(4))
		place(scene.highlight, scene.zoom)
		chapter.textContent = data.chapters.find((ch) => ch.id === scene.chapter).title
		who.hidden = scene.who.length === 0
		who.textContent = who.dataset.label + ' ' + scene.who.join(' / ')
		title.textContent = scene.title
		text.textContent = scene.text
		tryIt.hidden = scene.try === null
		tryIt.textContent = tryIt.dataset.label + ' ' + (scene.try ?? '')
		steps.textContent = ''
		steps.hidden = scene.steps === null
		for (const line of scene.steps ?? []) {
			const item = document.createElement('li')
			item.textContent = line
			steps.append(item)
		}
		more.hidden = scene.link === null
		if (scene.link) {
			link.href = scene.link.href
			link.textContent = scene.link.label
		}
		counter.textContent = ui.counter.replace('{step}', step).replace('{count}', list.length)
		progress.max = list.length
		progress.value = step
		// aria-disabled instead of disabled: the focus stays on the button
		previous.setAttribute('aria-disabled', String(current === 0))
		next.setAttribute('aria-disabled', String(current === list.length - 1))
		for (const button of chapterList.querySelectorAll('button')) {
			if (button.dataset.chapter === scene.chapter) {
				button.setAttribute('aria-current', 'step')
				// A row of chapters to scroll (narrow screen): keep the current one in view
				if (chapterList.scrollWidth > chapterList.clientWidth && !reduced.matches) {
					button.scrollIntoView({ inline: 'center', block: 'nearest' })
				}
			} else {
				button.removeAttribute('aria-current')
			}
		}
		language.href = data.otherLanguage + hashOf(path, step, true)
		const hash = hashOf(path, step, false)
		if (window.location.hash !== hash) {
			window.history.replaceState(null, '', hash)
		}
		if (announce) {
			live.textContent = counter.textContent + '. ' + scene.title
		}
		// Load the next picture ahead
		if (current + 1 < list.length) {
			new Image().src = data.scenes[list[current + 1]].src
		}
		if (timer !== null) {
			schedule()
		}
	}

	/**
	 * Opens a path at a step.
	 *
	 * @param {object} p - the path
	 * @param {number} step - counted from 1
	 */
	function open(p, step) {
		const fresh = path === null || path.id !== p.id
		path = p
		list = data.scenes.map((scene, index) => (inPath(scene, p.id) ? index : -1)).filter((index) => index >= 0)
		pathName.textContent = p.label
		if (fresh) {
			buildChapters()
		}
		start.hidden = true
		run.hidden = false
		show(step - 1, !fresh)
		if (fresh) {
			title.focus()
		}
	}

	/** Back to the start screen. */
	function home() {
		stop()
		path = null
		run.hidden = true
		start.hidden = false
		language.href = data.otherLanguage
		$('tour-question').focus()
	}

	/** Reads the address. */
	function route() {
		const { path: p, step } = fromHash()
		if (p === null) {
			if (path !== null || start.hidden) {
				home()
			}
			return
		}
		if (path !== null && path.id === p.id && step - 1 === current) {
			return
		}
		open(p, step)
	}

	/** Time to read a scene: at least 15 seconds, longer for longer texts. */
	function duration() {
		const scene = data.scenes[list[current]]
		const length = scene.text.length + (scene.try ?? '').length + (scene.steps ?? []).join(' ').length
		return Math.max(15000, 6000 + length * 70)
	}

	/** Shows the next scene after the reading time. */
	function schedule() {
		window.clearTimeout(timer)
		if (current === list.length - 1) {
			stop()
			return
		}
		timer = window.setTimeout(() => show(current + 1, true), duration())
	}

	/** Stops the autoplay. */
	function stop() {
		window.clearTimeout(timer)
		timer = null
		autoplay.textContent = ui.play
	}

	/** Starts or pauses the autoplay; the label says what the button does. */
	function toggle() {
		if (timer !== null) {
			stop()
			return
		}
		if (current === list.length - 1) {
			show(0, true)
		}
		autoplay.textContent = ui.pause
		timer = 0
		schedule()
	}

	previous.addEventListener('click', () => show(current - 1, true))
	next.addEventListener('click', () => show(current + 1, true))
	autoplay.addEventListener('click', toggle)
	$('tour-change').addEventListener('click', (event) => {
		event.preventDefault()
		window.history.replaceState(null, '', window.location.pathname)
		home()
	})
	document.addEventListener('keydown', (event) => {
		if (run.hidden || event.altKey || event.ctrlKey || event.metaKey) {
			return
		}
		const keys = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: list.length - 1 }
		if (event.key in keys) {
			event.preventDefault()
			show(keys[event.key], true)
		}
	})
	window.addEventListener('hashchange', route)
	route()
})()
