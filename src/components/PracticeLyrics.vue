<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup lang="ts">
/**
 * Reading the lyrics along (milestone 0.14): the line of the voice that is
 * sung now, large, the sung syllable marked, the next line below; and a
 * learning mode that hides the text step by step (score/lyrics.ts). The
 * viewer shows the choices in its settings and the text in the bar that
 * stays at the top, so the text stays in view while the score scrolls.
 */
import type { LyricSyllable } from '../score/lyrics.ts'

import { t } from '../l10n.ts'
import { computed } from 'vue'
import NcCheckboxRadioSwitch from '@nextcloud/vue/components/NcCheckboxRadioSwitch'
import NcRadioGroup from '@nextcloud/vue/components/NcRadioGroup'
import NcRadioGroupButton from '@nextcloud/vue/components/NcRadioGroupButton'
import { currentSyllable, lyricLines, maskSyllable, wordNumbers } from '../score/lyrics.ts'

const props = withDefaults(defineProps<{
	/** syllables of the voice in playing order */
	syllables: LyricSyllable[]
	/** current place of the playback, seconds of the timeline */
	position: number
	/** name of the voice the lyrics belong to */
	voiceLabel: string
	/** 'choices': the switch and the learning mode (in the settings); 'text': the lyrics (in the bar that stays at the top) */
	part: 'choices' | 'text'
	/** words of the whole piece before each measure (wordsBefore), so that words take turns in any range (round 3, PD1) */
	wordsBefore?: number[]
	/**
	 * whether a tap on a word plays: not on stage, and not while a recording
	 * runs (review of 29 December 2026, round 3, T1, D12)
	 */
	playable?: boolean
}>(), { wordsBefore: undefined, playable: true })

const emit = defineEmits<{
	/** a tap on a word: play from there, seconds of the timeline (review of 29 December 2026, round 2, PD13) */
	play: [time: number]
}>()

const shown = defineModel<boolean>('shown', { required: true })
const step = defineModel<'0' | '1' | '2' | '3'>('step', { required: true })

const lines = computed(() => lyricLines(props.syllables))
const current = computed(() => currentSyllable(props.syllables, props.position))
/** The line with the sung syllable, or the first before the start */
const lineIndex = computed(() => {
	const syllable = props.syllables[current.value]
	return syllable ? lines.value.findIndex((line) => line.includes(syllable)) : 0
})

interface Shown {
	text: string
	/** for the screen reader instead of a hidden syllable; null: the text as it is (round 2, T9) */
	spoken: string | null
	sung: boolean
	space: boolean
	/** where a tap plays from: the start of the word (round 3, D12) */
	start: number
	wordStart: boolean
}

/**
 * A line as shown: masked syllables, the sung one marked.
 *
 * @param line - syllables of the line
 */
function shownLine(line: LyricSyllable[] | undefined): Shown[] {
	if (!line) {
		return []
	}
	const sung = props.syllables[current.value]
	let start = line[0]?.start ?? 0
	return line.map((syllable) => {
		const index = props.syllables.indexOf(syllable)
		const wordStart = index <= 0 || props.syllables[index - 1].wordEnd
		if (wordStart) {
			start = syllable.start
		}
		const text = maskSyllable(syllable.text, Number(step.value), wordStart, words.value[index])
		// not "underscore underscore …": a word that is missing, or its first letter (T9)
		let spoken: string | null = null
		if (text !== syllable.text) {
			spoken = !wordStart ? '' : (step.value === '2' ? `${text.charAt(0)}…` : t('cantoria', '(word)'))
		}
		// without text a mark per syllable, apart from each other
		return { text, spoken, sung: syllable === sung, space: syllable.wordEnd || step.value === '3', start, wordStart }
	})
}

/** The number of the word of each syllable, for "every second word missing" (PD6) */
const words = computed(() => wordNumbers(props.syllables, props.wordsBefore))

/**
 * A tap or click on a word of the lines plays from there; the keyboard has
 * the arrow keys in the score.
 *
 * @param event - click on the lines
 */
function onClick(event: MouseEvent): void {
	const start = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-start]')?.dataset.start
	if (props.playable && start !== undefined) {
		emit('play', Number(start))
	}
}

const now = computed(() => shownLine(lines.value[lineIndex.value]))
const next = computed(() => shownLine(lines.value[lineIndex.value + 1]))
</script>

<template>
	<div v-if="syllables.length > 0 && (part === 'choices' || shown)" class="practice-lyrics">
		<div v-if="part === 'choices'" class="practice-lyrics__choices">
			<NcCheckboxRadioSwitch v-model="shown" type="switch">
				{{ t('cantoria', 'Read the lyrics along ({voice})', { voice: voiceLabel }) }}
			</NcCheckboxRadioSwitch>
			<NcRadioGroup v-if="shown" v-model="step" :label="t('cantoria', 'Learn the lyrics')">
				<NcRadioGroupButton value="0" :label="t('cantoria', 'Whole text')" />
				<NcRadioGroupButton value="1" :label="t('cantoria', 'Every second word missing')" />
				<NcRadioGroupButton value="2" :label="t('cantoria', 'First letters')" />
				<NcRadioGroupButton value="3" :label="t('cantoria', 'No text')" />
			</NcRadioGroup>
			<!-- the tap on a word is found by reading, not by chance (round 3, PD7, T7, D12) -->
			<p v-if="shown && playable" class="practice-lyrics__hint">
				{{ t('cantoria', 'Tap a word to play from there.') }}
			</p>
		</div>
		<!-- Not a live region: the screen reader reads the lyrics when the person goes there.
		     A tap on a word plays from there (PD13); the keyboard has the arrow keys in the score -->
		<!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -->
		<div v-else
			class="practice-lyrics__text"
			:class="{ 'practice-lyrics__text--playable': playable }"
			@click="onClick">
			<p class="practice-lyrics__now">
				<template v-for="(syllable, index) in now" :key="index">
					<!-- on one line: a line break would put a space into the word -->
					<!-- eslint-disable vue/multiline-html-element-content-newline, vue/singleline-html-element-content-newline -->
					<component :is="syllable.sung ? 'mark' : 'span'"
						:class="{ 'practice-lyrics__sung': syllable.sung, 'practice-lyrics__word-start': syllable.wordStart, 'practice-lyrics__word-end': syllable.space }"
						:data-start="syllable.start"><template v-if="syllable.spoken === null">{{ syllable.text }}</template><template v-else><span aria-hidden="true">{{ syllable.text }}</span><span v-if="syllable.spoken" class="hidden-visually">{{ syllable.spoken }}</span></template></component>{{ syllable.space ? ' ' : '' }}
				</template>
			</p>
			<p class="practice-lyrics__next">
				<template v-for="(syllable, index) in next" :key="index">
					<span :class="{ 'practice-lyrics__word-start': syllable.wordStart, 'practice-lyrics__word-end': syllable.space }" :data-start="syllable.start"><template v-if="syllable.spoken === null">{{ syllable.text }}</template><template v-else><span aria-hidden="true">{{ syllable.text }}</span><span v-if="syllable.spoken" class="hidden-visually">{{ syllable.spoken }}</span></template></span>{{ syllable.space ? ' ' : '' }}
				</template>
			</p>
			<!-- eslint-enable vue/multiline-html-element-content-newline, vue/singleline-html-element-content-newline -->
		</div>
	</div>
</template>

<style scoped>
.practice-lyrics {
	display: flex;
	flex-direction: column;
	gap: var(--default-grid-baseline);
	flex-basis: 100%;
}

.practice-lyrics__choices {
	display: flex;
	flex-wrap: wrap;
	gap: calc(2 * var(--default-grid-baseline)) calc(4 * var(--default-grid-baseline));
	align-items: center;
}

.practice-lyrics__text p {
	margin: 0;
}

.practice-lyrics__now {
	font-size: 1.5em;
	line-height: 1.4;
	min-height: 1.4em;
}

.practice-lyrics__next {
	color: var(--color-text-maxcontrast);
	min-height: 1.4em;
}

/* a word to tap: play from there; a little room at its edges, so that
   short words are easier to hit (round 3, PD7), none within a word */
.practice-lyrics__text--playable [data-start] {
	cursor: pointer;
}

.practice-lyrics__text--playable .practice-lyrics__word-start {
	padding-inline-start: 0.15em;
}

.practice-lyrics__text--playable .practice-lyrics__word-end {
	padding-inline-end: 0.15em;
}

.practice-lyrics__hint {
	flex-basis: 100%;
	margin: 0;
	color: var(--color-text-maxcontrast);
}

/* The sung syllable: bold and underlined, not only in color (WCAG 1.4.1) */
.practice-lyrics__sung {
	background: var(--color-primary-element-light, transparent);
	color: inherit;
	font-weight: bold;
	text-decoration: underline;
	text-decoration-thickness: 2px;
}

/* A phone, upright or held sideways: one line, smaller */
@media (max-width: 600px), (max-height: 560px) {
	.practice-lyrics__now {
		font-size: 1.2em;
	}

	.practice-lyrics__next {
		display: none;
	}
}
</style>
