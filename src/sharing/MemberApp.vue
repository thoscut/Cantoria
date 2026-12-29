<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * The page "Shared with me" for choir members (role "member", module
 * "member_links", milestone 0.7). Choir members see nothing of the catalog:
 * only the links that the conductor or the music librarians made for them,
 * and the score view of the chosen link: the whole piece or the measures
 * the server cuts, and the scan (PDF) when the link offers it. The list comes
 * first (milestone 0.12): on a phone it is above the notes, on a wide screen
 * beside them. Each entry is short (milestone 0.19): title, composer and
 * place, validity and whether it is available without a network; the rest
 * stands with the chosen piece, which has a way back to the list.
 * The server sends the list with the page and checks the role, the link and
 * the rights again on every call.
 * With the module "offline" (milestone 0.15) a piece can be made available
 * without a network, where its rights allow downloading it, and then be
 * viewed, played and practised without a network (src/offline/). At every
 * start with a network the kept pieces are checked with the server
 * (src/offline/useKeptPieces.ts, the same as the other two pages).
 * The stage view (milestone 0.19) shows only the piece on the whole screen,
 * as in the concert folder. Opening a piece from the list adds an entry to
 * the history, so that the back gesture of a phone returns to the list.
 * The list (milestone 0.20, U24) shows the pieces of a shared programme under
 * its title and date, in programme order, the next concert first, and the
 * pieces shared on their own below; a piece new since the last visit in
 * this browser is marked "New" (src/sharing/memberList.ts; nothing of it
 * goes to the server).
 */
import type { FocusTarget } from '../focus.ts'
import type { PieceForDevice } from '../offline/rules.ts'
import type { MemberLink, MemberPageState, MemberPracticeAudioInput } from '../types.ts'

import { mdiAlertCircleOutline, mdiArrowDown, mdiArrowUp, mdiCellphoneCheck, mdiCheck, mdiClockAlertOutline, mdiFullscreen, mdiFullscreenExit, mdiNoteTextOutline, mdiOpenInNew } from '@mdi/js'
import { getCurrentUser } from '@nextcloud/auth'
import { loadState } from '@nextcloud/initial-state'
import { n, t } from '../l10n.ts'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import NcAppContent from '@nextcloud/vue/components/NcAppContent'
import NcButton from '@nextcloud/vue/components/NcButton'
import NcContent from '@nextcloud/vue/components/NcContent'
import NcEmptyContent from '@nextcloud/vue/components/NcEmptyContent'
import NcIconSvgWrapper from '@nextcloud/vue/components/NcIconSvgWrapper'
import NcLoadingIcon from '@nextcloud/vue/components/NcLoadingIcon'
import NcNoteCard from '@nextcloud/vue/components/NcNoteCard'
import EmptyArt from '../components/EmptyArt.vue'
import GuideLink from '../components/GuideLink.vue'
import Attribution from './Attribution.vue'
import DiscardRecording from './DiscardRecording.vue'
import ExcerptViewer from './ExcerptViewer.vue'
import KeepOffline from './KeepOffline.vue'
import RemoveFromDevice from './RemoveFromDevice.vue'
import ScanFrame from './ScanFrame.vue'
import { membersGuideUrl } from '../docs.ts'
import { focusAfterUpdate, focusElement } from '../focus.ts'
import { formatDate, toIsoDate } from '../format.ts'
import { deviceErrorText } from '../offline/errors.ts'
import { homeScreenHint } from '../offline/hints.ts'
import { homeScreenAdvice } from '../offline/platform.ts'
import { useKeptPieces } from '../offline/useKeptPieces.ts'
import { authorizeMemberPracticeAudio, fetchMemberLinks, fetchMemberScore } from './api.ts'
import { useLeaveGuard } from './leaveGuard.ts'
import { daysLeft, deviceUntil, endsSoon } from './linkDates.ts'
import { scopeText } from './linkScope.ts'
import { commonNote, forgetVisits, groupByProgramme, newSinceLastVisit } from './memberList.ts'
import { useStage } from './stage.ts'

/**
 * The links from the page; an empty list if the state is missing.
 */
function initialLinks(): MemberLink[] {
	try {
		const state = loadState<MemberPageState>('cantoria', 'member', { links: [] })
		return Array.isArray(state.links) ? state.links : []
	} catch {
		return []
	}
}

/**
 * Practising without a network from the page (module "offline").
 */
function initialOffline(): { enabled: boolean, version: string } {
	try {
		const state = loadState<MemberPageState>('cantoria', 'member', { links: [] })
		return { enabled: state.offline?.enabled === true, version: String(state.offline?.version ?? '') }
	} catch {
		return { enabled: false, version: '' }
	}
}

const links = initialLinks()
const offlineConfig = initialOffline()
/** Tokens of the links that came since the last visit in this browser (U24), and of those with a new note (PD8) */
const since = newSinceLastVisit(links, getCurrentUser()?.uid ?? '')
const newTokens = ref(since.pieces)
const newNotes = ref(since.notes)

/**
 * The first line of the note with a piece, for the list (review of 29 December 2026, round 2, PD8).
 *
 * @param link - member link
 */
function noteLine(link: Pick<MemberLink, 'note'>): string {
	return (link.note ?? '').trim().split('\n')[0].trim()
}
const deviceHeadingId = useId()
const listHeadingId = useId()
const excerptHeadingId = useId()
const excerptHeading = ref<HTMLElement | null>(null)
const listHeading = ref<HTMLElement | null>(null)
const guideUrl = membersGuideUrl()

const selectedToken = ref<string | null>(null)
const selected = computed(() => links.find((link) => link.token === selectedToken.value) ?? null)
const scoreStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const scoreXml = ref('')
const scoreError = ref('')
/** A link from the address that is not (or no longer) in the list. */
const notice = ref('')
/** A recording of oneself waits unsaved in the shown piece */
const recordingUnsaved = ref(false)
/** The piece to open once the person decided about the recording */
const pendingLink = ref<MemberLink | null>(null)
useLeaveGuard(recordingUnsaved)
const stageButton = ref<FocusTarget>(null)
const viewer = ref<InstanceType<typeof ExcerptViewer> | null>(null)
const keepSwitch = ref<InstanceType<typeof KeepOffline> | null>(null)
const { on: stageOn, toggle: toggleStage } = useStage(() => focusAfterUpdate(stageButton))
/** In the stage view the notes are in view: the page shows only the bar and the notes (D27, U48) */
const notesOnStage = computed(() => stageOn.value && scoreStatus.value === 'ready')

/** Enter or leave the stage view; entering it, the focus goes into the notes, which come up to the bar (D27). */
async function toggleStageView(): Promise<void> {
	await toggleStage()
	if (stageOn.value) {
		await nextTick()
		viewer.value?.focusScore()
	}
}

// ---- available without a network (milestones 0.15 and 0.19) ----------------

const device = useKeptPieces('member', {
	enabled: offlineConfig.enabled,
	version: offlineConfig.version,
	fresh: async () => (await fetchMemberLinks()).map(forDevice),
	// "Delete everything" on this page deletes every piece of the app on this device
	deletes: null,
})
const { offlineOn, storage, withoutNetwork, keptCount, storageText, checkedText } = device
/** Token of the piece being kept or removed, or 'all' */
const keeping = ref<string | null>(null)
/** Why keeping a piece did not work, by token; 'all' for the button for all */
const keepErrors = ref<Record<string, string>>({})
/** "3 of 12 pieces ready …" while all are kept */
const keepProgress = ref('')
/** The heading "Without a network": the focus after everything is deleted (D28) */
const deviceHeading = ref<HTMLElement | null>(null)
const deviceStatus = ref('')
/**
 * Whether the message is also to be read, not only heard (U-11): what
 * left the device. What was kept already shows in the count above, in the
 * same words; twice, or with another number, it would confuse.
 */
const deviceStatusShown = ref(false)

/**
 * A message of the section "Without a network".
 *
 * @param text - the message
 * @param shown - also to be read
 */
function reportDevice(text: string, shown: boolean): void {
	deviceStatus.value = text
	deviceStatusShown.value = shown
}
/** Links that may be kept and are not yet */
const notKept = computed(() => links.filter((link) => link.offline && !isKept(link)))
const homeScreen = homeScreenAdvice()
/** The hint for an iPhone or iPad above "Make all … available": then not again at the piece, once per page (U38) */
const keepAllHint = computed(() => homeScreen && keptCount.value === 0 && offlineOn && !withoutNetwork.value && notKept.value.length > 1)

/**
 * What the server says about keeping a link.
 *
 * @param link - member link
 */
function forDevice(link: MemberLink): PieceForDevice {
	// on the device until the link or the license for a copy ends, whichever comes first
	return { key: link.token, title: link.title, composer: link.composer, expires: deviceUntil(link.expires, link.keepUntil), offline: link.offline, scan: link.scan }
}

/**
 * Whether a link is kept on this device.
 *
 * @param link - member link
 */
function isKept(link: MemberLink): boolean {
	return device.isKept(link.token)
}

/**
 * Whether the scan of a kept link is kept, too.
 *
 * @param link - member link
 */
function scanKept(link: MemberLink): boolean {
	return device.scanKept(link.token)
}

/**
 * Why a piece cannot be shown without a network, or ''.
 *
 * @param link - member link
 */
function lockText(link: MemberLink): string {
	return device.lockText(link.token)
}

/**
 * Make a piece available without a network or remove it from this device.
 *
 * @param link - member link
 * @param keep - keep it
 * @param withScan - with the scan (PDF)
 */
async function setKept(link: MemberLink, keep: boolean, withScan: boolean): Promise<void> {
	keeping.value = link.token
	keepErrors.value = { ...keepErrors.value, [link.token]: '' }
	try {
		if (keep) {
			await device.keep([forDevice(link)], withScan)
			reportDevice(t('cantoria', '"{title}" is available without a network.', { title: link.title }), false)
		} else {
			await device.forget([link.token])
			reportDevice(t('cantoria', '"{title}" is removed from this device.', { title: link.title }), true)
		}
	} catch (error) {
		console.warn('Cantoria: keeping a piece on this device failed', error)
		keepErrors.value = { ...keepErrors.value, [link.token]: deviceErrorText(error) }
	} finally {
		keeping.value = null
	}
}

/** Make every piece available without a network that may be, without the scans. */
async function keepAll(): Promise<void> {
	const pieces = notKept.value
	keeping.value = 'all'
	keepErrors.value = { ...keepErrors.value, all: '' }
	const progress = (done: number) => {
		keepProgress.value = t('cantoria', '{done} of {total} pieces ready …', { done, total: pieces.length })
	}
	progress(0)
	try {
		await device.keep(pieces.map(forDevice), false, progress)
		reportDevice(n('cantoria', '%n piece is available without a network.', '%n pieces are available without a network.', pieces.length), false)
	} catch (error) {
		console.warn('Cantoria: keeping the pieces on this device failed', error)
		const missing = pieces.filter((link) => !isKept(link)).length
		keepErrors.value = {
			...keepErrors.value,
			all: n('cantoria', '%n piece is not available without a network yet. {reason}', '%n pieces are not available without a network yet. {reason}', missing,
				{ reason: deviceErrorText(error) }),
		}
	} finally {
		keeping.value = null
		keepProgress.value = ''
	}
}

/**
 * The list in sections (U24): one per programme shared with the choir, in
 * programme order, then the pieces shared on their own; their heading only
 * when there are programmes above them.
 */
const sections = (() => {
	const { programmes, others } = groupByProgramme(links)
	const list = programmes.map((programme) => ({
		key: 'programme-' + programme.key,
		heading: programme.title || t('cantoria', 'Programme'),
		date: programme.date ? formatDate(programme.date) : '',
		links: programme.links,
		// one note for all its pieces: once under the heading (round 3, PD6)
		note: commonNote(programme.links),
	}))
	if (others.length > 0) {
		list.push({ key: 'others', heading: programmes.length > 0 ? t('cantoria', 'More pieces') : '', date: '', links: others, note: '' })
	}
	return list
})()

/**
 * Whether the note of a programme is new: marked once at its heading, not
 * at each of its pieces (round 3, PD6).
 *
 * @param section - a section of the list
 * @param section.note - the note of the programme, '' without one
 * @param section.links - its links
 */
function sectionNoteNew(section: { note: string, links: MemberLink[] }): boolean {
	return section.note !== '' && section.links.some((link) => newNotes.value.has(link.token) && !newTokens.value.has(link.token))
}
/** New pieces, counted once even when they stand in two programmes */
const newCount = computed(() => links.filter((link) => newTokens.value.has(link.token)).length)

/**
 * How soon a link ends, in words, when within a week; '' otherwise (U-2,
 * the same words as in the list of links of the archive). By the day it
 * is shown on: the page may stay open on a home screen for days.
 *
 * @param link - member link
 */
function endingText(link: MemberLink): string {
	const today = toIsoDate(new Date())
	if (!endsSoon(link.expires, today)) {
		return ''
	}
	const days = daysLeft(link.expires, today) ?? 0
	return days === 0 ? t('cantoria', 'Ends today') : n('cantoria', 'Ends in %n day', 'Ends in %n days', days)
}

/** Delete the kept pieces and everything remembered for practising, on this device only. */
async function deleteDevice(): Promise<void> {
	await device.deleteDevice()
	forgetVisits()
	newTokens.value = new Set()
	newNotes.value = new Set()
	reportDevice(t('cantoria', 'Everything Cantoria kept on this device is deleted.'), true)
}

/** What "Delete everything on this device" deletes besides the pieces (U43) */
const deleteConsequence = t('cantoria', 'In this browser, this deletes the pieces available without a network on all pages of Cantoria, the remembered passages and voice, the settings for practising and the marks "New".')

/** Words of a text reference (the same texts as in the archive). */
const WORDS = {
	page: (page: string) => t('cantoria', 'p. {page}', { page }),
	measure: (measure: string) => t('cantoria', 'm. {measure}', { measure }),
	measures: (from: string, to: string) => t('cantoria', 'm. {from}–{to}', { from, to }),
	verse: (verse: string) => t('cantoria', 'verse {verse}', { verse }),
}

/**
 * Whole piece or measures, voice and verse of a link.
 *
 * @param link - member link
 */
function place(link: MemberLink): string {
	return scopeText({ measureFrom: link.measure_from, measureTo: link.measure_to, voice: link.voice, verse: link.verse }, WORDS,
		t('cantoria', 'Whole piece'))
}

/**
 * What is different with the chosen piece, in one line: only what does not
 * go, and the scan; what goes, the buttons show (review of 29 December
 * 2026, D8).
 *
 * @param link - member link
 */
function abilities(link: MemberLink): string {
	// no "Playback: no": the card above the notes says it (review of 29 December 2026, round 2, D10)
	return link.scan ? t('cantoria', 'with scan (PDF)') : ''
}

async function loadSelectedScore(): Promise<void> {
	const link = selected.value
	if (!link) {
		return
	}
	if (withoutNetwork.value && lockText(link) !== '') {
		scoreStatus.value = 'error'
		scoreError.value = lockText(link)
		return
	}
	scoreStatus.value = 'loading'
	scoreError.value = ''
	try {
		const xml = await fetchMemberScore(link.token)
		if (selectedToken.value === link.token) {
			scoreXml.value = xml
			scoreStatus.value = 'ready'
		}
	} catch (error) {
		if (selectedToken.value === link.token) {
			scoreStatus.value = 'error'
			scoreError.value = error instanceof Error && error.message !== '' ? error.message : t('cantoria', 'The score could not be loaded.')
		}
	}
}

/**
 * The address of a link, so that it can be bookmarked.
 *
 * @param link - member link, or null for the list
 */
function linkAddress(link: MemberLink | null): string {
	return window.location.pathname + (link ? '?link=' + encodeURIComponent(link.token) : '') + window.location.hash
}

/**
 * Show an excerpt next to or below the list; the address names it, so
 * that it can be bookmarked. The first piece opened from the list adds an
 * entry to the history, every further one takes its place, so that the
 * back gesture of a phone always returns to the list (U29, U39). An unsaved
 * recording of the shown piece is not lost without a question.
 *
 * @param link - member link
 * @param moveFocus - put the focus on its heading (after a click in the list)
 * @param history - 'push' a new entry (from the list), 'replace' it (from the address) or 'none' (back and forward)
 */
async function select(link: MemberLink, moveFocus = true, history: 'push' | 'replace' | 'none' = 'push'): Promise<void> {
	if (recordingUnsaved.value && link.token !== selectedToken.value) {
		pendingLink.value = link
		return
	}
	// the entry of the history is the list, not yet a piece
	const fromList = (window.history.state as { cantoriaLink?: unknown } | null)?.cantoriaLink === undefined
	notice.value = ''
	selectedToken.value = link.token
	scoreXml.value = ''
	recordingUnsaved.value = false
	if (history === 'push' && fromList) {
		window.history.pushState({ cantoriaLink: link.token }, '', linkAddress(link))
	} else if (history !== 'none') {
		window.history.replaceState({ cantoriaLink: link.token }, '', linkAddress(link))
	}
	if (moveFocus) {
		focusAfterUpdate(excerptHeading)
	}
	await loadSelectedScore()
}

/** The recording may go: open the piece that was asked for. */
function discardAndOpen(): void {
	const link = pendingLink.value
	pendingLink.value = null
	if (link) {
		recordingUnsaved.value = false
		select(link)
	}
}

/** Back to the list (on a phone it is above the notes). */
function toList(): void {
	listHeading.value?.scrollIntoView?.({ block: 'start' })
	focusElement(listHeading.value)
}

/**
 * Back and forward of the browser or the phone: the piece of the address,
 * or the list. With an unsaved recording the piece stays and asks first.
 */
function onPopState(): void {
	const token = new URLSearchParams(window.location.search).get('link')
	const link = token === null ? null : links.find((entry) => entry.token === token) ?? null
	if (link !== null && link.token === selectedToken.value) {
		// e.g. the back gesture closed the scan: the piece stays as it is
		return
	}
	if (recordingUnsaved.value) {
		window.history.pushState({ cantoriaLink: selectedToken.value }, '', linkAddress(selected.value))
		if (link) {
			pendingLink.value = link
		}
		return
	}
	if (stageOn.value) {
		toggleStage()
	}
	if (link) {
		select(link, true, 'none')
	} else {
		toList()
	}
}

/**
 * Ask the server before a practice file of the shown excerpt is made.
 *
 * @param input - voice, mode, format, tempo, repeats
 */
function exportAudio(input: MemberPracticeAudioInput): Promise<void> {
	const link = selected.value
	if (!link) {
		return Promise.reject(new Error(t('cantoria', 'Please choose a piece from the list first.')))
	}
	return authorizeMemberPracticeAudio(link.token, input)
}

onMounted(async () => {
	// registers the worker, or removes it and what it kept when the module is off
	await device.start()
	window.addEventListener('popstate', onPopState)
	const token = new URLSearchParams(window.location.search).get('link')
	const linked = token === null ? null : links.find((link) => link.token === token)
	if (linked) {
		// from a bookmark or a message: straight to the notes, also on a phone
		select(linked, false, 'replace')
		nextTick(() => excerptHeading.value?.scrollIntoView?.({ block: 'start' }))
	} else if (token !== null) {
		// A normal case, not a rejection (review of 29 December 2026, P7)
		notice.value = `${t('cantoria', 'This piece is no longer shared here, mostly because the concert is over or the link has expired. If you still need it, ask the conductor.')} ${t('cantoria', 'Everything else shared with you is listed below.')}`
	} else if (links.length === 1) {
		select(links[0], false, 'replace')
	}
})

onBeforeUnmount(() => window.removeEventListener('popstate', onPopState))
</script>

<template>
	<NcContent app-name="cantoria">
		<!-- The visible heading is the page heading: no hidden second one (WCAG 2.4.6) -->
		<NcAppContent :page-title="t('cantoria', 'Shared with me') + ' - ' + t('cantoria', 'Cantoria')">
			<div class="member-app" :class="{ 'member-app--stage': stageOn }">
				<h1 class="member-app__title no-print">
					{{ t('cantoria', 'Shared with me') }}
				</h1>
				<p class="member-app__intro no-print">
					{{ t('cantoria', 'Pieces and excerpts that the conductor or the music librarians share with the choir members: view, listen and practise your voice. Each link is valid for a limited time.') }}
					<!-- the promise where the worry arises (review of 29 December 2026, P4); with a piece open
					     it stands once, beside the voice where one practises (round 2, P4, K1); "du", not "euch" (round 3, K6) -->
					<template v-if="!selected">
						{{ t('cantoria', 'The conductor does not see who practises.') }}
					</template>
				</p>
				<!-- Always there, not only on the empty page (U33): what to do when something does not work -->
				<p v-if="links.length > 0 && !stageOn" class="member-app__help no-print">
					<GuideLink :href="guideUrl" :label="t('cantoria', 'Guide for choir members')" />
				</p>
				<!-- Not only at the end of the page: on a shared device the way to remove them (S N6) -->
				<RemoveFromDevice v-if="offlineOn && keptCount > 0 && !stageOn"
					:count="keptCount"
					:consequence="deleteConsequence"
					:remove="deleteDevice"
					@removed="focusAfterUpdate(deviceHeading)" />

				<NcNoteCard v-if="notice" type="info" role="status">
					{{ notice }}
				</NcNoteCard>
				<NcNoteCard v-if="withoutNetwork" type="info" role="status">
					{{ keptCount > 0
						? t('cantoria', 'No network: the pieces available without a network can be viewed, played and practised. {checked}', { checked: checkedText })
						: t('cantoria', 'No network, and no piece is available without a network on this device.') }}
				</NcNoteCard>

				<NcEmptyContent v-if="links.length === 0"
					:name="t('cantoria', 'Nothing has been shared with you yet')"
					:description="t('cantoria', 'When the conductor or the music librarians share a piece or an excerpt with the choir members, it appears here. Each link is valid for at most six months.')">
					<template #icon>
						<EmptyArt kind="sheet" />
					</template>
					<template #action>
						<NcButton :href="guideUrl"
							target="_blank"
							rel="noopener noreferrer"
							:aria-label="t('cantoria', 'Guide for choir members (opens in a new tab)')">
							<template #icon>
								<NcIconSvgWrapper :path="mdiOpenInNew" />
							</template>
							{{ t('cantoria', 'Guide for choir members') }}
						</NcButton>
					</template>
				</NcEmptyContent>

				<template v-else>
					<div class="member-app__layout">
						<section class="member-app__list no-print" :aria-labelledby="listHeadingId">
							<h2 :id="listHeadingId" ref="listHeading" class="member-app__list-title">
								{{ n('cantoria', '%n piece or excerpt', '%n pieces and excerpts', links.length) }}
							</h2>
							<div v-if="offlineOn && !withoutNetwork && notKept.length > 1" class="member-app__keep-all">
								<!-- the same hint as at the switch of a piece, before anything is kept (U27) -->
								<NcNoteCard v-if="keepAllHint" type="info" class="member-app__hint">
									{{ homeScreenHint('member') }}
								</NcNoteCard>
								<!-- the label is a sentence: it wraps on a phone (D-1) -->
								<NcButton variant="secondary"
									class="cantoria-button-wrap"
									:disabled="keeping !== null"
									:aria-describedby="keepErrors.all ? `${listHeadingId}-error` : undefined"
									@click="keepAll">
									{{ n('cantoria', 'Make %n available without a network', 'Make all %n available without a network', notKept.length) }}
								</NcButton>
								<p class="member-app__muted">
									{{ t('cantoria', 'Without the scans; each piece can take its scan along.') }}
								</p>
								<p v-if="keepProgress" class="member-app__muted">
									{{ keepProgress }}
								</p>
								<p v-if="keepErrors.all"
									:id="`${listHeadingId}-error`"
									class="member-app__error"
									role="alert">
									<NcIconSvgWrapper :path="mdiAlertCircleOutline" :size="20" aria-hidden="true" />
									<span>{{ keepErrors.all }}</span>
								</p>
							</div>
							<p v-if="newCount > 0" class="member-app__muted">
								{{ n('cantoria', '%n piece added since your last visit', '%n pieces added since your last visit', newCount) }}
							</p>
							<template v-for="section in sections" :key="section.key">
								<!-- A programme above its pieces: larger, with a line above and its date muted, so that it does not read like one more piece (D35) -->
								<h3 v-if="section.heading" :id="`${listHeadingId}-${section.key}`" class="member-app__group-title">
									{{ section.heading }}<template v-if="section.date">
										<span class="member-app__group-date"> · {{ section.date }}</span>
									</template>
									<template v-if="sectionNoteNew(section)">
										<span class="hidden-visually">, {{ t('cantoria', 'New note') }}</span>
										<span class="member-app__new" aria-hidden="true">{{ t('cantoria', 'New note') }}</span>
									</template>
								</h3>
								<!-- the note of the whole programme once, not with each piece (round 3, PD6) -->
								<p v-if="section.note" class="member-app__item-note member-app__group-note">
									<NcIconSvgWrapper :path="mdiNoteTextOutline" :size="16" inline />
									<span>{{ noteLine(section) }}</span>
								</p>
								<ul class="member-app__items" :aria-labelledby="section.heading ? `${listHeadingId}-${section.key}` : listHeadingId">
									<li v-for="link in section.links"
										:key="link.token"
										class="member-app__item"
										:class="{ 'member-app__item--selected': link.token === selectedToken }">
										<span class="member-app__item-head">
											<button type="button"
												class="member-app__open"
												:aria-current="link.token === selectedToken ? 'true' : undefined"
												@click="select(link)">
												{{ link.title }}<span v-if="newTokens.has(link.token)" class="hidden-visually">, {{ t('cantoria', 'New') }}</span><span v-else-if="newNotes.has(link.token) && !section.note" class="hidden-visually">, {{ t('cantoria', 'New note') }}</span>
											</button>
											<!-- a word, not only a color (WCAG 1.4.1); in the name of the button for screen readers (U49, D35) -->
											<span v-if="newTokens.has(link.token)" class="member-app__new" aria-hidden="true">{{ t('cantoria', 'New') }}</span>
											<span v-else-if="newNotes.has(link.token) && !section.note" class="member-app__new" aria-hidden="true">{{ t('cantoria', 'New note') }}</span>
										</span>
										<p class="member-app__muted">
											{{ [link.composer, place(link)].filter(Boolean).join(' · ') }}
										</p>
										<!-- the task of the week without opening each piece (PD8): an icon and words -->
										<p v-if="noteLine(link) && !section.note" class="member-app__item-note">
											<NcIconSvgWrapper :path="mdiNoteTextOutline"
												:size="16"
												inline
												:name="t('cantoria', 'Note with this piece')" />
											<span>{{ noteLine(link) }}</span>
										</p>
										<p v-if="link.expires || (offlineOn && (isKept(link) || withoutNetwork))" class="member-app__meta">
											<span v-if="link.expires" class="member-app__muted">
												{{ t('cantoria', 'Valid until {date}', { date: formatDate(link.expires) }) }}
											</span>
											<!-- ends within a week: an icon and words, not only a color (U-2) -->
											<span v-if="endingText(link)" class="member-app__ending">
												<NcIconSvgWrapper :path="mdiClockAlertOutline" :size="16" aria-hidden="true" />
												{{ endingText(link) }}
											</span>
											<span v-if="offlineOn && isKept(link) && !(withoutNetwork && lockText(link) !== '')" class="member-app__badge">
												<NcIconSvgWrapper :path="mdiCellphoneCheck" :size="16" aria-hidden="true" />
												{{ t('cantoria', 'Available without a network') }}
											</span>
											<span v-else-if="withoutNetwork" class="member-app__muted">
												{{ isKept(link) ? lockText(link) : t('cantoria', 'Needs a network') }}
											</span>
										</p>
									</li>
								</ul>
							</template>
						</section>
						<section v-if="selected"
							class="member-app__excerpt"
							:class="{ 'member-app__excerpt--notes-on-stage': notesOnStage }"
							:aria-labelledby="excerptHeadingId">
							<!-- In the stage view with the notes in view: only the title in one line and the notes; the way out is in the bar (U48) -->
							<div class="member-app__excerpt-head">
								<div class="member-app__excerpt-name">
									<h2 :id="excerptHeadingId" ref="excerptHeading" class="member-app__excerpt-title">
										{{ selected.title }}
									</h2>
									<p v-if="selected.composer" class="member-app__muted member-app__off-stage">
										{{ selected.composer }}
									</p>
								</div>
								<NcButton v-if="scoreStatus === 'ready'"
									ref="stageButton"
									variant="tertiary"
									class="no-print member-app__off-stage"
									:aria-pressed="stageOn ? 'true' : 'false'"
									@click="toggleStageView">
									<template #icon>
										<NcIconSvgWrapper :path="stageOn ? mdiFullscreenExit : mdiFullscreen" />
									</template>
									{{ t('cantoria', 'Stage view') }}
								</NcButton>
							</div>
							<NcButton v-if="links.length > 1"
								variant="tertiary"
								class="member-app__to-list no-print"
								@click="toList">
								<template #icon>
									<NcIconSvgWrapper :path="mdiArrowUp" />
								</template>
								{{ t('cantoria', 'All pieces ({count})', { count: links.length }) }}
							</NcButton>
							<Attribution class="member-app__off-stage" :credits="selected.credits ?? []" :notices="selected.notices ?? []" />
							<!-- The note with the piece as a slip (design proposal V3), not an info bar -->
							<aside v-if="selected.note" class="member-app__note member-app__slip member-app__off-stage" :aria-label="t('cantoria', 'Note with this piece')">
								<p class="member-app__slip-heading">
									<NcIconSvgWrapper :path="mdiNoteTextOutline" :size="18" inline />
									{{ t('cantoria', 'Note with this piece') }}
								</p>
								<p class="member-app__note-text">
									{{ selected.note }}
								</p>
							</aside>
							<p class="member-app__muted member-app__off-stage">
								{{ place(selected) }}<template v-if="selected.expires">
									· {{ t('cantoria', 'Valid until {date}', { date: formatDate(selected.expires) }) }}
								</template>
								<template v-if="abilities(selected)">
									· {{ abilities(selected) }}
								</template>
							</p>
							<!-- Music first: the switch and the scan are below the notes, here only one line (D8);
							     before it is kept, the button keeps it and leads to the switch with its progress
							     (review of 29 December 2026, round 2, D2; round 3, D2) -->
							<p v-if="offlineOn && isKept(selected)" class="member-app__kept member-app__off-stage no-print">
								<NcIconSvgWrapper :path="mdiCheck" :size="16" aria-hidden="true" />
								<span>{{ t('cantoria', 'Available without a network') }}</span>
							</p>
							<p v-else-if="offlineOn && selected.offline === true && !withoutNetwork" class="member-app__off-stage no-print">
								<NcButton variant="tertiary" @click="keepSwitch?.keep()">
									<template #icon>
										<NcIconSvgWrapper :path="mdiArrowDown" />
									</template>
									{{ t('cantoria', 'Make it available without a network') }}
								</NcButton>
							</p>
							<!-- ends within a week: said in time, with who can help (U-2) -->
							<p v-if="endingText(selected)" class="member-app__ending member-app__off-stage no-print">
								<NcIconSvgWrapper :path="mdiClockAlertOutline" :size="16" aria-hidden="true" />
								<span>{{ endingText(selected) }} · {{ t('cantoria', 'The conductor or the music librarians can extend the link.') }}</span>
							</p>
							<NcEmptyContent v-if="scoreStatus === 'loading'" :name="t('cantoria', 'Loading the score …')">
								<template #icon>
									<NcLoadingIcon :size="64" />
								</template>
							</NcEmptyContent>
							<NcEmptyContent v-else-if="scoreStatus === 'error'"
								:name="t('cantoria', 'The score cannot be shown')"
								:description="scoreError">
								<template #icon>
									<NcIconSvgWrapper :path="mdiAlertCircleOutline" />
								</template>
								<template #action>
									<NcButton @click="loadSelectedScore">
										{{ t('cantoria', 'Try again') }}
									</NcButton>
								</template>
							</NcEmptyContent>
							<ExcerptViewer v-else-if="scoreStatus === 'ready'"
								:key="selected.token"
								ref="viewer"
								v-model:unsaved-recording="recordingUnsaved"
								:xml="scoreXml"
								:title="selected.title"
								:composer="selected.composer"
								:measure-from="selected.measure_from"
								:measure-to="selected.measure_to"
								:voice="selected.voice"
								remember-voice
								:verse="selected.verse"
								:tempo="selected.tempo"
								:can-play="selected.canPlay"
								:play-reason="selected.reason"
								:export-audio="selected.canExportAudio ? exportAudio : null"
								:practice-key="selected.practiceKey ?? null"
								:offline="withoutNetwork"
								:stage="stageOn"
								:focus-on-ready="stageOn"
								:printable="selected.print === true">
								<template v-if="stageOn" #bar>
									<NcButton variant="tertiary"
										:aria-label="t('cantoria', 'Leave the stage view')"
										:title="t('cantoria', 'Leave the stage view')"
										@click="toggleStageView">
										<template #icon>
											<NcIconSvgWrapper :path="mdiFullscreenExit" />
										</template>
									</NcButton>
								</template>
							</ExcerptViewer>
							<KeepOffline v-if="offlineOn"
								:key="selected.token"
								ref="keepSwitch"
								class="no-print member-app__off-stage"
								:kept="isKept(selected)"
								:scan-kept="scanKept(selected)"
								:scan-offered="selected.scan === true"
								:scan-size="selected.scanSize ?? null"
								:allowed="selected.offline === true"
								:without-network="withoutNetwork"
								:busy="keeping === selected.token"
								:locked="keeping !== null && keeping !== selected.token"
								:progress="keeping === selected.token ? t('cantoria', 'Making it available without a network …') : ''"
								:error="keepErrors[selected.token] ?? ''"
								:lock="isKept(selected) ? lockText(selected) : ''"
								:first-keep="keptCount === 0 && !keepAllHint"
								@change="(keep: boolean, withScan: boolean) => setKept(selected!, keep, withScan)" />
							<p v-if="selected.scan && withoutNetwork && !scanKept(selected)" class="member-app__muted no-print member-app__off-stage">
								{{ t('cantoria', 'The scan is not available without a network.') }}
							</p>
							<ScanFrame v-else-if="selected.scan"
								:key="selected.token"
								class="no-print member-app__off-stage"
								collection="member"
								:piece-key="selected.token"
								:title="selected.title" />
						</section>
						<p v-else class="member-app__muted">
							{{ t('cantoria', 'Choose a piece from the list to see and hear it.') }}
						</p>
					</div>
				</template>

				<section class="member-app__device-section no-print" :aria-labelledby="deviceHeadingId">
					<h2 :id="deviceHeadingId" ref="deviceHeading" class="member-app__list-title">
						{{ t('cantoria', 'Without a network') }}
					</h2>
					<template v-if="offlineOn">
						<p>
							{{ n('cantoria', '%n piece is available without a network.', '%n pieces are available without a network.', keptCount) }}
							{{ storageText }}
						</p>
						<p class="member-app__muted">
							{{ t('cantoria', 'Cantoria keeps them in this browser on this device; another browser does not see them.') }}
							<template v-if="keptCount > 0">
								{{ checkedText }}
								{{ storage?.persisted ? t('cantoria', 'The browser keeps them even when space runs short.') : t('cantoria', 'The browser may delete them when space runs short.') }}
							</template>
						</p>
						<p v-if="homeScreen && keptCount > 0" class="member-app__muted">
							{{ t('cantoria', 'Safari and the home screen keep pieces apart: open this page the way you want to use it without a network.') }}
						</p>
					</template>
					<p v-else-if="offlineConfig.enabled" class="member-app__muted">
						<!-- with the next step (U-8) -->
						{{ t('cantoria', 'This browser cannot keep pieces for practising without a network.') }}
						{{ t('cantoria', 'This happens in a private window, for example. A normal window or another browser usually works.') }}
					</p>
					<p class="member-app__muted">
						{{ t('cantoria', 'Passages and settings for practising are remembered in this browser only. On a shared device, delete them when you are done.') }}
						{{ t('cantoria', 'Signing out of Nextcloud usually deletes all of this too, in some browsers only the next time Cantoria opens on this device.') }}
					</p>
					<RemoveFromDevice :consequence="deleteConsequence" :remove="deleteDevice" @removed="focusAfterUpdate(deviceHeading)" />
					<!-- What left the device is to be read, too, not only heard (U-11); one live region for all messages -->
					<p class="member-app__muted" :class="{ 'hidden-visually': !deviceStatusShown }" role="status">
						{{ deviceStatus }}
					</p>
				</section>
			</div>
			<DiscardRecording v-if="pendingLink"
				:next="pendingLink.title"
				@discard="discardAndOpen"
				@stay="pendingLink = null" />
		</NcAppContent>
	</NcContent>
</template>

<style scoped>
.member-app {
	display: flex;
	flex-direction: column;
	gap: calc(3 * var(--default-grid-baseline));
	box-sizing: border-box;
	max-width: 100%;
	padding: calc(3 * var(--default-grid-baseline));
}

.member-app p {
	margin: 0;
}

.member-app__title {
	margin: 0;
	font-size: 1.4em;
	font-weight: bold;
}

.member-app__intro {
	max-width: 80ch;
}

.member-app__help {
	margin: 0;
}

.member-app__layout {
	display: flex;
	flex-direction: column;
	gap: calc(3 * var(--default-grid-baseline));
}

.member-app__excerpt {
	display: flex;
	flex-direction: column;
	gap: var(--default-grid-baseline);
	min-width: 0;
}

.member-app__list {
	padding-bottom: calc(3 * var(--default-grid-baseline));
	border-bottom: 1px solid var(--color-border);
}

/* Wide screens: the list beside the notes */
@media (min-width: 1024px) {
	.member-app__layout {
		display: grid;
		grid-template-columns: minmax(16rem, 22rem) minmax(0, 1fr);
		align-items: start;
	}

	.member-app__list {
		padding-bottom: 0;
		border-bottom: none;
	}

	/* the list stands beside the notes */
	.member-app__to-list {
		display: none !important;
	}
}

.member-app__excerpt-head {
	display: flex;
	flex-wrap: wrap;
	align-items: flex-start;
	justify-content: space-between;
	gap: var(--default-grid-baseline);
}

/* Stage view: only the piece, on the whole screen where the browser can */
.member-app--stage .member-app__list,
.member-app--stage .member-app__device-section,
.member-app--stage .member-app__intro,
.member-app--stage .member-app__title,
.member-app--stage .member-app__to-list {
	display: none !important;
}

.member-app--stage .member-app__layout {
	display: block;
}

/* In the stage view with the notes in view: only the title in one line,
   the bar and the notes (D27, U48) */
.member-app__excerpt--notes-on-stage .member-app__off-stage {
	display: none !important;
}

.member-app__excerpt--notes-on-stage .member-app__excerpt-name {
	flex: 1 1 auto;
	min-width: 0;
}

.member-app__excerpt--notes-on-stage .member-app__excerpt-title {
	overflow: hidden;
	font-size: 1em;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.member-app__hint {
	margin: 0;
}

.member-app__excerpt-title,
.member-app__list-title {
	margin: 0;
	font-size: 1.2em;
	font-weight: bold;
	overflow-wrap: anywhere;
}

.member-app__excerpt-title:focus-visible {
	outline: 2px solid var(--color-main-text);
	outline-offset: 2px;
}

.member-app__muted {
	color: var(--color-text-maxcontrast);
}

.member-app__note-text {
	margin: 0;
	white-space: pre-wrap;
	overflow-wrap: anywhere;
}

/* A slip of paper pinned to the piece: slightly turned, a soft shadow */
.member-app__slip {
	align-self: flex-start;
	max-inline-size: 36rem;
	padding: calc(2.5 * var(--default-grid-baseline)) calc(3.5 * var(--default-grid-baseline)) calc(3 * var(--default-grid-baseline));
	border: 1px solid var(--color-border-maxcontrast);
	border-inline-start: 4px solid var(--color-primary-element);
	border-radius: 2px 10px 10px 2px;
	background: var(--color-background-hover);
	box-shadow: var(--cantoria-shadow);
	transform: rotate(-0.4deg);
}

.member-app__slip-heading {
	display: flex;
	align-items: center;
	gap: calc(1.5 * var(--default-grid-baseline));
	margin: 0 0 var(--default-grid-baseline);
	color: var(--color-text-maxcontrast);
	font-size: var(--font-size-small, 13px);
	font-weight: 600;
}

@media (prefers-reduced-motion: reduce), print {
	.member-app__slip {
		box-shadow: none;
		transform: none;
	}
}

.member-app__items {
	display: flex;
	flex-direction: column;
}

.member-app__item {
	padding: var(--default-grid-baseline) calc(2 * var(--default-grid-baseline));
	border-bottom: 1px solid var(--color-border);
}

.member-app__item:last-child {
	border-bottom: none;
}

/* the title of a programme above its pieces: larger than their titles,
   not underlined, with a line above it; the date muted (D35) */
.member-app__group-title {
	margin: calc(3 * var(--default-grid-baseline)) 0 0;
	padding: calc(2 * var(--default-grid-baseline)) calc(2 * var(--default-grid-baseline)) 0;
	border-top: 1px solid var(--color-border-dark, var(--color-border));
	font-size: 1.1em;
	font-weight: bold;
	overflow-wrap: anywhere;
}

/* the note of a programme, below its heading, in line with it */
.member-app__group-note {
	padding: var(--default-grid-baseline) calc(2 * var(--default-grid-baseline)) 0;
}

.member-app__group-date {
	color: var(--color-text-maxcontrast);
	font-weight: normal;
}

.member-app__item-head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0 var(--default-grid-baseline);
}

/* "New": a word in a frame, not only a color */
.member-app__item-note {
	display: flex;
	align-items: flex-start;
	gap: calc(var(--default-grid-baseline) / 2);
	margin: 0;
	overflow-wrap: anywhere;
}

.member-app__group-title .member-app__new {
	margin-inline-start: var(--default-grid-baseline);
	font-weight: normal;
}

.member-app__new {
	padding: 0 var(--default-grid-baseline);
	border: 1px solid var(--color-primary-element);
	border-radius: var(--border-radius-small, 4px);
	color: var(--color-main-text);
	font-size: 0.9em;
}

/* the chosen excerpt: a bar at the start, not only a color (WCAG 1.4.1);
   the padding gives way to the bar, so that choosing moves nothing (D-12) */
.member-app__item--selected {
	padding-inline-start: calc(2 * var(--default-grid-baseline) - 4px);
	border-inline-start: 4px solid var(--color-primary-element);
	background-color: var(--color-background-hover);
}

.member-app__open {
	min-height: var(--default-clickable-area);
	margin: 0;
	padding: 0;
	border: none;
	background: none;
	color: var(--color-main-text);
	font: inherit;
	font-weight: bold;
	text-align: start;
	text-decoration: underline;
	cursor: pointer;
	overflow-wrap: anywhere;
}

.member-app__open:focus-visible {
	outline: 2px solid var(--color-main-text);
	outline-offset: 2px;
}

.member-app__meta {
	display: flex;
	flex-wrap: wrap;
	gap: 0 calc(2 * var(--default-grid-baseline));
}

/* "available without a network", "ends in 3 days": an icon and words, not only a color */
.member-app__badge,
.member-app__ending,
.member-app__kept {
	display: inline-flex;
	align-items: center;
	gap: calc(var(--default-grid-baseline) / 2);
	color: var(--color-main-text);
}

.member-app__error {
	display: flex;
	align-items: flex-start;
	gap: var(--default-grid-baseline);
	color: var(--color-error-text);
	font-weight: bold;
}

.member-app__to-list {
	align-self: flex-start;
}

.member-app__keep-all {
	display: flex;
	flex-direction: column;
	gap: var(--default-grid-baseline);
	margin-top: var(--default-grid-baseline);
}

.member-app__device-section {
	display: flex;
	flex-direction: column;
	gap: var(--default-grid-baseline);
	max-width: 80ch;
	padding-top: calc(3 * var(--default-grid-baseline));
	border-top: 1px solid var(--color-border);
}

/* Touch: targets of at least 44 pixels */
@media (pointer: coarse) {
	.member-app {
		--default-clickable-area: 44px;
	}
}

/* larger targets at the music stand, also on touch (D32): after the rule
   for touch, with two classes */
.member-app.member-app--stage {
	--default-clickable-area: 48px;
}

/* Printing: the piece only (title, composer, note, what is shared and the
   score), black on white */
@media print {
	.member-app .no-print,
	.member-app :deep(.notecard[role="status"]) {
		display: none !important;
	}

	.member-app__layout {
		display: block;
	}

	.member-app,
	.member-app__muted {
		color: #000;
	}
}
</style>

<style>
/* Stage view: the header of Nextcloud goes, too */
body:has(.member-app--stage) {
	--header-height: 0px;
}

body:has(.member-app--stage) #header {
	display: none;
}
</style>
