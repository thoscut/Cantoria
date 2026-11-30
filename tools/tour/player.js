/**
 * SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/* eslint-env browser */

// The player of the web tour, inlined into docs/tour/**/index.html by
// build.mjs. It reads the scenes from the JSON in #tour-data: buttons,
// arrow keys, Home and End, an optional autoplay with pause (WCAG 2.2.2),
// #step-N in the address, and no movement with prefers-reduced-motion.
(function() {
	'use strict'

	const data = JSON.parse(document.getElementById('tour-data').textContent)
	const scenes = data.scenes
	const ui = data.ui
	const AUTOPLAY_MS = 8000

	const $ = (id) => document.getElementById(id)
	const clip = $('tour-clip')
	const view = $('tour-view')
	const image = $('tour-image')
	const frame = $('tour-frame')
	const chapter = $('tour-chapter')
	const title = $('tour-title')
	const text = $('tour-text')
	const counter = $('tour-counter')
	const progress = $('tour-progress')
	const live = $('tour-live')
	const previous = $('tour-previous')
	const next = $('tour-next')
	const autoplay = $('tour-autoplay')
	const language = $('tour-language')
	const chapterButtons = Array.from(document.querySelectorAll('[data-step]'))
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

	let current = 0
	let timer = null

	/**
	 * The step from the address (#step-N, counted from 1).
	 *
	 * @return {number} index of the scene
	 */
	function fromHash() {
		const match = /^#step-(\d+)$/.exec(window.location.hash)
		const step = match ? Number(match[1]) - 1 : 0
		return Math.min(Math.max(step, 0), scenes.length - 1)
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
		if (!zoom || reduced.matches) {
			view.style.transform = ''
			return
		}
		// Scale so that the highlight fills about two thirds, at most 2.2 times
		const scale = Math.min(2.2, Math.max(1, 66 / Math.max(box[2], box[3])))
		const shift = (start, size) => {
			const wanted = 50 - (start + size / 2) * scale
			return Math.min(0, Math.max(100 - 100 * scale, wanted))
		}
		view.style.transform = `translate(${shift(box[0], box[2])}%, ${shift(box[1], box[3])}%) scale(${scale})`
	}

	/**
	 * Shows a scene.
	 *
	 * @param {number} index - index of the scene
	 * @param {boolean} announce - whether to announce it to screen readers
	 */
	function show(index, announce) {
		current = Math.min(Math.max(index, 0), scenes.length - 1)
		const scene = scenes[current]
		const step = current + 1
		image.width = scene.width
		image.height = scene.height
		image.src = scene.src
		image.alt = scene.title + ': ' + scene.text
		clip.style.setProperty('--aspect', (scene.width / scene.height).toFixed(4))
		place(scene.highlight, scene.zoom)
		chapter.textContent = scene.chapter
		title.textContent = scene.title
		text.textContent = scene.text
		counter.textContent = ui.counter.replace('{step}', step).replace('{count}', scenes.length)
		progress.value = step
		// aria-disabled instead of disabled: the focus stays on the button
		previous.setAttribute('aria-disabled', String(current === 0))
		next.setAttribute('aria-disabled', String(current === scenes.length - 1))
		for (const button of chapterButtons) {
			const first = Number(button.dataset.step)
			const last = Number(button.dataset.last)
			if (current >= first && current <= last) {
				button.setAttribute('aria-current', 'step')
			} else {
				button.removeAttribute('aria-current')
			}
		}
		language.href = data.otherLanguage + '#step-' + step
		if (window.location.hash !== '#step-' + step) {
			window.history.replaceState(null, '', '#step-' + step)
		}
		if (announce) {
			live.textContent = counter.textContent + '. ' + scene.title
		}
		// Load the next picture ahead
		if (current + 1 < scenes.length) {
			new Image().src = scenes[current + 1].src
		}
		if (current === scenes.length - 1) {
			stop()
		}
	}

	/** Stops the autoplay. */
	function stop() {
		window.clearInterval(timer)
		timer = null
		autoplay.setAttribute('aria-pressed', 'false')
		autoplay.textContent = ui.play
	}

	/** Starts or pauses the autoplay. */
	function toggle() {
		if (timer !== null) {
			stop()
			return
		}
		if (current === scenes.length - 1) {
			show(0, true)
		}
		autoplay.setAttribute('aria-pressed', 'true')
		autoplay.textContent = ui.pause
		timer = window.setInterval(() => show(current + 1, true), AUTOPLAY_MS)
	}

	previous.addEventListener('click', () => show(current - 1, true))
	next.addEventListener('click', () => show(current + 1, true))
	autoplay.addEventListener('click', toggle)
	for (const button of chapterButtons) {
		button.addEventListener('click', () => show(Number(button.dataset.step), true))
	}
	document.addEventListener('keydown', (event) => {
		if (event.altKey || event.ctrlKey || event.metaKey) {
			return
		}
		const keys = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: scenes.length - 1 }
		if (event.key in keys) {
			event.preventDefault()
			show(keys[event.key], true)
		}
	})
	window.addEventListener('hashchange', () => show(fromHash(), true))
	document.documentElement.classList.add('tour-ready')
	show(fromHash(), false)
})()
