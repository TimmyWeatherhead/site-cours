<script setup lang="ts">
/**
 * Line under the sentence that opens a course (choice A of Timmy, 2026-12-23):
 * the year it is read at, its reading time and how far it is read, then four
 * buttons, « ✓ » (read), « ☆ » (favorite), the sharing and « ⋯ ». This last one unfolds the
 * sheet of the course: detail of the calculations, level, date, reference,
 * credit, printing and tags. The course so starts on the first screen of a
 * phone. On paper the sheet is always written out, without its buttons.
 */
import { ref, useId } from 'vue'
import { RouterLink } from 'vue-router'
import MakerCredit from '../../app/maker/MakerCredit.vue'
import FavoriteButton from '../../favorites/ui/FavoriteButton.vue'
import type { ReadingGuideDocument } from '../../reading/application/readingGuide.ts'
import CalculationDetail from '../../reading/ui/CalculationDetail.vue'
import ReadingLevel from '../../reading/ui/ReadingLevel.vue'
import ReadingPathSteps from '../../reading/ui/ReadingPathSteps.vue'
import { searchAddress } from './searchAddress.ts'
import ShareButton from '../../sharing/ui/ShareButton.vue'

/** A line of the sheet: date of the last change, reference. */
export interface CourseFact {
  readonly icon: string
  readonly text: string
  readonly datetime?: string
}

defineProps<{
  courseId: string
  title: string
  /** Given only when the course can be read at several years. */
  guide: ReadingGuideDocument | undefined
  /** Year of a course read at this year only. */
  year: string | undefined
  /** « Avancé », « Débutant à Avancé »; none for a course without level. */
  level: string | undefined
  minutes: number | undefined
  percent: number
  read: boolean
  calculations: boolean
  printable: boolean
  facts: readonly CourseFact[]
  tags: readonly string[]
}>()
defineEmits<{ toggleRead: []; print: [] }>()

const sheetId = useId()
const sheetOpen = ref(false)
</script>

<template>
  <div class="course-tools">
    <div class="course-line">
      <ReadingLevel v-if="guide" :guide="guide" :course-id="courseId" />
      <span v-else-if="year" class="course-year">{{ year }}</span>
      <p class="course-pace">
        <span v-if="minutes" class="reading-time"
          >≈ {{ minutes }} min<span class="pace-words"> de lecture</span></span
        >
        <span class="review-percent"><span class="pace-words">lu à </span>{{ percent }} %</span>
      </p>
      <div class="course-actions" role="group" aria-label="Réviser ce cours">
        <button
          type="button"
          class="tool-button read-button"
          :class="{ done: read }"
          :aria-pressed="read"
          aria-label="Marquer comme lu"
          :title="read ? 'Lu. Marquer comme non lu' : 'Marquer comme lu'"
          @click="$emit('toggleRead')"
        >
          ✓
        </button>
        <FavoriteButton :course-id="courseId" :title="title" compact />
        <ShareButton label="Partager ce cours" />
        <button
          type="button"
          class="tool-button sheet-button"
          :aria-expanded="sheetOpen"
          :aria-controls="sheetId"
          aria-label="Réglages et fiche du cours"
          title="Réglages et fiche du cours"
          @click="sheetOpen = !sheetOpen"
        >
          ⋯
        </button>
      </div>
    </div>
    <ReadingPathSteps v-if="guide" :guide="guide" :course-id="courseId" />
    <div :id="sheetId" class="course-sheet" :class="{ open: sheetOpen }">
      <CalculationDetail v-if="calculations" />
      <p v-if="level" class="course-level">Niveau : {{ level }}</p>
      <ul v-if="facts.length > 0" class="course-facts">
        <li v-for="fact in facts" :key="fact.icon">
          <span class="fact-icon" aria-hidden="true">{{ fact.icon }}</span>
          <time v-if="fact.datetime" :datetime="fact.datetime">{{ fact.text }}</time>
          <template v-else>{{ fact.text }}</template>
        </li>
      </ul>
      <MakerCredit class="course-maker" />
      <button v-if="printable" type="button" class="print-button" @click="$emit('print')">
        <span aria-hidden="true">⎙ </span>Imprimer / PDF
      </button>
      <ul v-if="tags.length > 0" aria-label="Étiquettes" class="tags">
        <li v-for="tag in tags" :key="tag">
          <RouterLink :to="searchAddress('', { tag })">{{ tag }}</RouterLink>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.course-tools {
  margin: 0.75rem 0;
  color: var(--color-muted);
  font-size: 0.8rem;
}

/* One line on every screen: short of room, the time and the percentage go one
   under the other, then the list of the years gets narrower. */
.course-line {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.course-line :deep(.reading-level) {
  flex: 0 1 auto;
  min-width: 0;
}

.course-year {
  padding: 0.2rem 0.7rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  white-space: nowrap;
}

.course-pace {
  display: flex;
  flex: 0 1000 auto;
  flex-wrap: wrap;
  column-gap: 0.4rem;
  margin: 0;
  line-height: 1.3;
}

.course-pace > span {
  white-space: nowrap;
}

.reading-time + .review-percent::before {
  content: '· ' / '';
}

.course-actions {
  display: flex;
  flex: none;
  gap: 0.4rem;
  margin-inline-start: auto;
  color: var(--color-text);

  --share-size: 2.5rem;
}

.tool-button,
.course-actions .favorite-button.compact {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: color-mix(in srgb, var(--color-surface) 70%, transparent);
  font: 600 1.05rem / 1 var(--font-text);
  cursor: pointer;
}

.tool-button {
  color: var(--color-text);
}

.tool-button:hover,
.tool-button[aria-expanded='true'] {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.tool-button:focus-visible,
.print-button:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.read-button.done {
  border-color: var(--color-green);
  background: color-mix(in srgb, var(--color-green) 15%, transparent);
  color: var(--color-green);
}

.course-sheet {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: start;
  gap: 0.6rem;
  margin-top: 0.5rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
}

.course-level {
  margin: 0;
}

/* On the tinted sheet, the credit needs its full colour to stay readable. */
.course-sheet .course-maker {
  opacity: 1;
}

.course-facts {
  display: grid;
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.fact-icon {
  margin-right: 0.35rem;
  color: var(--color-cyan);
  font-weight: 600;
}

.print-button {
  padding: 0.25rem 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  background: var(--color-background);
  color: var(--color-text);
  font: 500 0.8rem var(--font-text);
  cursor: pointer;
}

.print-button:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tags a {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  border: 1px solid color-mix(in srgb, var(--color-cyan) 45%, transparent);
  border-radius: 0.4rem;
  background: var(--color-surface);
  color: var(--color-cyan);
  font-size: 0.8rem;
  text-decoration: none;
}

.tags a::before {
  content: '#' / '';
  opacity: 0.7;
}

.tags a:hover {
  border-color: var(--color-cyan);
  box-shadow: 0 0 0.75rem color-mix(in srgb, var(--color-cyan) 35%, transparent);
}

@media screen {
  .course-sheet:not(.open) {
    display: none;
  }
}

/* Smartphones: « 54 min · 3 % », the other words kept for screen readers. */
@media screen and (max-width: 39.99rem) {
  .pace-words {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

/* Small screens: with the large text size, the line still shows the whole year. */
@media (max-width: 29.99rem) {
  .course-tools,
  .course-tools :deep(.reading-choice),
  .course-tools :deep(.reading-choice-label) {
    font-size: min(0.8rem, 3.6vw);
  }

  .course-actions {
    --share-size: min(2.25rem, 10vw);
  }

  .tool-button,
  .course-actions .favorite-button.compact {
    width: min(2.25rem, 10vw);
    height: min(2.25rem, 10vw);
  }
}

@media print {
  .course-actions,
  .review-percent,
  .print-button {
    display: none;
  }

  .course-sheet {
    padding: 0;
    border: 0;
    background: none;
  }
}
</style>
