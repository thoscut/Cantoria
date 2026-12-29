<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * The settings of the playback and the tools for practising, the same in
 * the score view of the archive and in the view of a shared piece
 * (milestone 0.19). Three sections with visible headings, in the order of
 * the most frequent way of practising: choose one's voice, then the
 * measures and the tempo; the further tools are folded and remembered in
 * this browser. The views keep the state; this component only lays it out.
 */
import type { Mark } from '../score/marks.ts'
import type { PlayMode } from '../score/player.ts'
import type { TargetNote } from '../score/pitch.ts'
import type { Mix } from '../score/practising.ts'
import type { LyricSyllable } from '../score/lyrics.ts'
import type { VoiceGroup } from '../score/voiceGroups.ts'

import { mdiChevronDown, mdiChevronUp } from '@mdi/js'
import { t } from '../l10n.ts'
import { computed, ref, useId, watch } from 'vue'
import NcButton from '@nextcloud/vue/components/NcButton'
import NcCheckboxRadioSwitch from '@nextcloud/vue/components/NcCheckboxRadioSwitch'
import NcIconSvgWrapper from '@nextcloud/vue/components/NcIconSvgWrapper'
import NcRadioGroup from '@nextcloud/vue/components/NcRadioGroup'
import NcRadioGroupButton from '@nextcloud/vue/components/NcRadioGroupButton'
import NcSelect from '@nextcloud/vue/components/NcSelect'
import NcTextField from '@nextcloud/vue/components/NcTextField'
import PracticeLyrics from './PracticeLyrics.vue'
import PracticeMarks from './PracticeMarks.vue'
import PracticePitch from './PracticePitch.vue'
import PracticeRecorder from './PracticeRecorder.vue'
import PracticeTools from './PracticeTools.vue'
import { readStored, writeStored } from '../storage.ts'
import { sungVoice } from '../score/sungVoice.ts'
import { MODE_WORDS } from '../practiceLabels.ts'

export interface VoiceOption {
	id: string
	label: string
}

export type RecorderState = 'idle' | 'recording' | 'ready'

const props = withDefaults(defineProps<{
	/** "No focus voice" first, then every voice */
	voiceOptions: VoiceOption[]
	/** whether the playback is available at all (else only voice and measures) */
	canPlay: boolean
	/** whether a range of measures other than all is shown */
	rangeActive: boolean
	rangeError: string
	/** printed measure numbers of the piece, and the pickup */
	rangeHint: string
	/** label, limits and hint of the tempo slider */
	tempoLabel: string
	tempoMin: number
	tempoMax: number
	tempoHint: string
	mixerVoices: { key: string, label: string, group?: VoiceGroup | null }[]
	playing: boolean
	/** voice to read the lyrics along with, null without lyrics */
	lyricsVoiceLabel: string | null
	syllables: LyricSyllable[]
	position: number
	/** focus voice for the pitch display, null without one */
	pitchVoiceLabel: string | null
	pitchNotes: TargetNote[]
	fifths: number | null
	/** key of the passages remembered in this browser */
	marksKey: string
	shownFrom: string
	shownTo: string
	/** title of the piece, for the file name of a recording */
	title: string
	playbackPosition: () => number
	startPlayback: (from: number) => Promise<void>
	pausePlayback: () => void
	/**
	 * The page of a singer: the heading says "My voice", the archive "Voice";
	 * the ways of playing have the same words in both (review of 29 December
	 * 2026, D4; round 2, PD4, K7, D9)
	 */
	singer?: boolean
	/**
	 * what the conductor does not see (round 2, P4): below the voice, and
	 * with the microphone once "More for practising" is open, not twice
	 * (round 3, D3, P11)
	 */
	voiceNote?: string
	/** what is heard with the chosen voice, below the choice (round 3, P2) */
	voiceText?: string
}>(), { singer: false, voiceNote: '', voiceText: '' })

const emit = defineEmits<{
	applyRange: []
	showAll: []
	tones: []
	applyMark: [mark: Mark]
	announce: [text: string]
}>()

const focus = defineModel<VoiceOption>('focus', { required: true })
const mode = defineModel<PlayMode>('mode', { required: true })
const rangeFrom = defineModel<string>('rangeFrom', { required: true })
const rangeTo = defineModel<string>('rangeTo', { required: true })
const loop = defineModel<boolean>('loop', { required: true })
const tempo = defineModel<number>('tempo', { required: true })
const countIn = defineModel<'0' | '1' | '2'>('countIn', { required: true })
const repeats = defineModel<boolean>('repeats', { required: true })
const mix = defineModel<Mix>('mix', { required: true })
const transpose = defineModel<number>('transpose', { required: true })
const metronome = defineModel<boolean>('metronome', { required: true })
const lyricsShown = defineModel<boolean>('lyricsShown', { required: true })
const lyricsStep = defineModel<'0' | '1' | '2' | '3'>('lyricsStep', { required: true })
const pitchShown = defineModel<boolean>('pitchShown', { required: true })
const pitchProblem = defineModel<string>('pitchProblem', { required: true })
/** whether a recording runs or waits unsaved; shown in the bar of the view */
const recorder = defineModel<RecorderState>('recorder', { default: 'idle' })

const voiceHeadingId = useId()
const measuresHeadingId = useId()
const moreHeadingId = useId()
const moreId = useId()
const toolIds = { mixer: useId(), lyrics: useId(), pitch: useId(), marks: useId(), recorder: useId() }
const tempoId = useId()
const tempoHintId = useId()
const rangeErrorId = useId()
const rangeHintId = useId()

const hasFocus = computed(() => focus.value.id !== '')
const voiceHeading = computed(() => props.singer ? t('cantoria', 'My voice') : t('cantoria', 'Voice'))

/** The further tools: folded until opened, remembered in this browser */
const MORE_KEY = 'practice.more'
const moreShown = ref(readStored(MORE_KEY) === '1')
watch(moreShown, (shown) => writeStored(MORE_KEY, shown ? '1' : '0'))

const describedBy = computed(() => props.rangeError !== '' ? `${rangeErrorId} ${rangeHintId}` : rangeHintId)
</script>

<template>
	<div class="playback-settings">
		<section class="playback-settings__section" :aria-labelledby="voiceHeadingId">
			<h3 :id="voiceHeadingId" class="playback-settings__heading">
				{{ voiceHeading }}
			</h3>
			<div class="playback-settings__row">
				<!-- the heading names the list; not a second visible "My voice" (D9) -->
				<NcSelect v-model="focus"
					class="playback-settings__voice"
					v-bind="{ ariaLabelCombobox: voiceHeading }"
					:options="voiceOptions"
					:clearable="false"
					:searchable="false" />
				<!-- one word per way of playing, the same at the chip of the voice (PD4, K7) -->
				<NcRadioGroup v-if="canPlay" v-model="mode" :label="t('cantoria', 'Voices during playback')">
					<NcRadioGroupButton value="all" :label="MODE_WORDS.all()" />
					<NcRadioGroupButton value="focus" :label="MODE_WORDS.focus()" :disabled="!hasFocus" />
					<NcRadioGroupButton value="solo" :label="MODE_WORDS.solo()" :disabled="!hasFocus" />
					<NcRadioGroupButton value="without" :label="MODE_WORDS.without()" :disabled="!hasFocus" />
				</NcRadioGroup>
				<!-- how the voice sounds belongs to the voice, not to the tempo (review of 29 December 2026, PD11) -->
				<!-- the sung voice: vowels of the lyrics through formants; the organ tone otherwise -->
				<NcCheckboxRadioSwitch v-if="canPlay" v-model="sungVoice" type="switch">
					{{ t('cantoria', 'Sung voice (vowels of the lyrics)') }}
				</NcCheckboxRadioSwitch>
			</div>
			<p v-if="canPlay && !hasFocus" class="playback-settings__hint">
				{{ t('cantoria', 'Choose a voice: then you hear it louder or alone, or the others without it.') }}
			</p>
			<!-- with a remembered voice the hint above is gone: what the word means, in a sentence (round 3, P2) -->
			<p v-else-if="canPlay && voiceText" class="playback-settings__hint">
				{{ voiceText }}
			</p>
			<p v-if="voiceNote && !(canPlay && moreShown)" class="playback-settings__hint">
				{{ voiceNote }}
			</p>
		</section>

		<section class="playback-settings__section" :aria-labelledby="measuresHeadingId">
			<h3 :id="measuresHeadingId" class="playback-settings__heading">
				{{ canPlay ? t('cantoria', 'Measures and tempo') : t('cantoria', 'Measures') }}
			</h3>
			<form class="playback-settings__row" @submit.prevent="emit('applyRange')">
				<!-- NcTextField puts a class on its input, not on its box: the width is set here -->
				<div class="playback-settings__measure-field">
					<NcTextField v-model="rangeFrom"
						:label="t('cantoria', 'From measure')"
						:error="rangeError !== ''"
						:aria-describedby="describedBy" />
				</div>
				<div class="playback-settings__measure-field">
					<NcTextField v-model="rangeTo"
						:label="t('cantoria', 'To measure')"
						:error="rangeError !== ''"
						:aria-describedby="describedBy" />
				</div>
				<!-- not only "Show": the button of "More for practising" below shows something else (D36) -->
				<NcButton type="submit">
					{{ t('cantoria', 'Show measures') }}
				</NcButton>
				<NcButton v-if="rangeActive" variant="tertiary" @click="emit('showAll')">
					{{ t('cantoria', 'All measures') }}
				</NcButton>
				<!-- A–B loop: the measures of the two fields again and again -->
				<NcCheckboxRadioSwitch v-if="canPlay"
					v-model="loop"
					class="playback-settings__loop"
					type="switch">
					{{ t('cantoria', 'Loop') }}
				</NcCheckboxRadioSwitch>
			</form>
			<p v-if="rangeError"
				:id="rangeErrorId"
				class="playback-settings__error"
				role="alert">
				{{ rangeError }}
			</p>
			<p :id="rangeHintId" class="playback-settings__hint">
				{{ rangeHint }}
				<template v-if="canPlay">
					{{ t('cantoria', '"Loop" plays the shown measures again and again.') }}
				</template>
			</p>
			<!-- remembered passages beside the measures they choose: in the order of learning (review of 4 December 2026, PD3) -->
			<section v-if="canPlay" class="playback-settings__tool" :aria-labelledby="toolIds.marks">
				<h4 :id="toolIds.marks" class="playback-settings__tool-heading">
					{{ t('cantoria', 'Remembered passages') }}
				</h4>
				<PracticeMarks :piece="marksKey"
					:from="shownFrom"
					:to="shownTo"
					@apply="emit('applyMark', $event)"
					@announce="emit('announce', $event)" />
			</section>
			<div v-if="canPlay" class="playback-settings__row">
				<!-- the label holds the name only: the hint is the description and is not read twice (D-7) -->
				<div class="playback-settings__slider">
					<!-- tied to the slider by its id, not wrapped around it -->
					<!-- eslint-disable-next-line vuejs-accessibility/label-has-for -->
					<label :for="tempoId">{{ tempoLabel }}</label>
					<input :id="tempoId"
						v-model.number="tempo"
						type="range"
						:min="tempoMin"
						:max="tempoMax"
						step="5"
						:aria-describedby="tempoHintId"
						:aria-valuetext="t('cantoria', '{percent} % of the tempo', { percent: tempo })">
					<span :id="tempoHintId" class="playback-settings__hint">{{ tempoHint }}</span>
				</div>
				<NcRadioGroup v-model="countIn" :label="t('cantoria', 'Count-in')">
					<NcRadioGroupButton value="0" :label="t('cantoria', 'Off')" />
					<NcRadioGroupButton value="1" :label="t('cantoria', '1 bar')" />
					<NcRadioGroupButton value="2" :label="t('cantoria', '2 bars')" />
				</NcRadioGroup>
				<div class="playback-settings__switches">
					<NcCheckboxRadioSwitch v-model="repeats" type="switch">
						{{ t('cantoria', 'Play repeats') }}
					</NcCheckboxRadioSwitch>
					<!-- the score view adds "Scroll along" and the volume -->
					<slot name="playback" />
				</div>
			</div>
		</section>

		<section v-if="canPlay" class="playback-settings__section" :aria-labelledby="moreHeadingId">
			<!-- a heading like the other two, the button to open it beside it -->
			<div class="playback-settings__heading-row">
				<h3 :id="moreHeadingId" class="playback-settings__heading">
					{{ t('cantoria', 'More for practising') }}
				</h3>
				<!-- the name says what it shows, also for voice control; it contains the visible word (WCAG 2.5.3, D36) -->
				<NcButton variant="tertiary"
					:aria-expanded="moreShown ? 'true' : 'false'"
					:aria-controls="moreId"
					:aria-label="moreShown ? t('cantoria', 'Hide more for practising') : t('cantoria', 'Show more for practising')"
					@click="moreShown = !moreShown">
					<template #icon>
						<NcIconSvgWrapper :path="moreShown ? mdiChevronUp : mdiChevronDown" />
					</template>
					{{ moreShown ? t('cantoria', 'Hide') : t('cantoria', 'Show') }}
				</NcButton>
			</div>
			<p v-if="!moreShown" class="playback-settings__hint">
				{{ t('cantoria', 'Starting tones, metronome, transposing, mixer, lyrics, your pitch and recording yourself.') }}
			</p>
			<!-- opened: once for the pitch and the recording, whatever they show (round 3, P10, D8);
			     what the conductor does not see moves here from the voice, where the microphone is (D3, P11) -->
			<p v-else class="playback-settings__hint">
				{{ voiceNote }}
				{{ t('cantoria', 'Use headphones and leave one ear free, so that you hear yourself.') }}
			</p>
			<!-- v-show: a running recording or the microphone go on while folded -->
			<!-- each tool under a small heading of its own (D25) -->
			<div v-show="moreShown" :id="moreId" class="playback-settings__more">
				<section class="playback-settings__tool" :aria-labelledby="toolIds.mixer">
					<h4 :id="toolIds.mixer" class="playback-settings__tool-heading">
						{{ t('cantoria', 'Tones and mixer') }}
					</h4>
					<PracticeTools v-model:mix="mix"
						v-model:transpose="transpose"
						v-model:metronome="metronome"
						:voices="mixerVoices"
						:heard="hasFocus && (mode === 'focus' || mode === 'solo') ? focus.id : null"
						:playing="playing"
						@tones="emit('tones')" />
				</section>
				<section v-if="lyricsVoiceLabel && syllables.length > 0" class="playback-settings__tool" :aria-labelledby="toolIds.lyrics">
					<h4 :id="toolIds.lyrics" class="playback-settings__tool-heading">
						{{ t('cantoria', 'Lyrics') }}
					</h4>
					<PracticeLyrics v-model:shown="lyricsShown"
						v-model:step="lyricsStep"
						part="choices"
						:syllables="syllables"
						:position="position"
						:voice-label="lyricsVoiceLabel" />
				</section>
				<section class="playback-settings__tool" :aria-labelledby="toolIds.pitch">
					<h4 :id="toolIds.pitch" class="playback-settings__tool-heading">
						{{ t('cantoria', 'Your pitch while singing') }}
					</h4>
					<PracticePitch v-model:shown="pitchShown"
						v-model:problem="pitchProblem"
						part="choices"
						:notes="pitchNotes"
						:position="position"
						:playing="playing"
						:voice-label="pitchVoiceLabel"
						:fifths="fifths"
						@announce="emit('announce', $event)" />
				</section>
				<section class="playback-settings__tool" :aria-labelledby="toolIds.recorder">
					<h4 :id="toolIds.recorder" class="playback-settings__tool-heading">
						{{ t('cantoria', 'Record myself') }}
					</h4>
					<PracticeRecorder v-model:state="recorder"
						:title="title"
						:playing="playing"
						:position="playbackPosition"
						:start-playback="startPlayback"
						:pause-playback="pausePlayback"
						@announce="emit('announce', $event)" />
				</section>
			</div>
		</section>
	</div>
</template>

<style scoped>
.playback-settings {
	display: flex;
	flex-direction: column;
	gap: calc(3 * var(--default-grid-baseline));
	min-width: 0;
}

.playback-settings p {
	margin: 0;
}

.playback-settings__section {
	display: flex;
	flex-direction: column;
	gap: calc(2 * var(--default-grid-baseline));
	min-width: 0;
}

/* Three sections, each under a fine line and a heading a little larger
   than the labels of the fields (D25) */
.playback-settings__section + .playback-settings__section {
	padding-top: calc(2 * var(--default-grid-baseline));
	border-top: 1px solid var(--color-border);
}

.playback-settings__heading {
	margin: 0;
	font-size: 1.1em;
	font-weight: bold;
}

.playback-settings__heading-row {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: var(--default-grid-baseline) calc(2 * var(--default-grid-baseline));
}

.playback-settings__tool {
	display: flex;
	flex-direction: column;
	gap: var(--default-grid-baseline);
	min-width: 0;
}

.playback-settings__tool-heading {
	margin: 0;
	color: var(--color-text-maxcontrast);
	font-size: var(--default-font-size, 15px);
	font-weight: bold;
}

.playback-settings__row,
.playback-settings__switches {
	display: flex;
	flex-wrap: wrap;
	align-items: flex-end;
	gap: calc(2 * var(--default-grid-baseline)) calc(4 * var(--default-grid-baseline));
	min-width: 0;
}

.playback-settings__more {
	display: flex;
	flex-wrap: wrap;
	align-items: flex-start;
	gap: calc(3 * var(--default-grid-baseline)) calc(6 * var(--default-grid-baseline));
	min-width: 0;
}

/* wide enough for "No focus voice" and "Tenor 1, voice 2"; .nc-select sets
   min-width: 260px with three classes, one more wins */
.playback-settings__row .playback-settings__voice.nc-select {
	min-width: min(100%, 20em);
}

.playback-settings__measure-field {
	width: 8em;
}

.playback-settings__slider {
	display: flex;
	flex-direction: column;
	gap: calc(var(--default-grid-baseline) / 2);
	min-width: 12em;
}

.playback-settings__slider input[type='range'] {
	width: 100%;
	min-height: var(--default-clickable-area);
	margin: 0;
	accent-color: var(--color-primary-element);
}

.playback-settings__slider input[type='range']:focus-visible {
	outline: 2px solid var(--color-main-text);
	outline-offset: 2px;
}

.playback-settings__hint {
	color: var(--color-text-maxcontrast);
}

.playback-settings__error {
	color: var(--color-error-text, var(--color-error));
}

@media (max-width: 512px) {
	.playback-settings__slider,
	.playback-settings__row .playback-settings__voice.nc-select {
		min-width: 100%;
	}
}
</style>
