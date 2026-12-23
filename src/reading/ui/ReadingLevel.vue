<script setup lang="ts">
/**
 * « Lire au niveau » (reading levels B + C) in the head of a course: the
 * visitor picks a school year among those the course is written for (its own
 * year and the two before it); the course is then explained for that year
 * (words explained, deep sections folded, see the course page), and the
 * courses to read before it are listed (ReadingPathSteps.vue). The passages
 * written for several years change at once (src/reading/ui/levelText.ts); a
 * printed page or PDF names the level it was read at in its head.
 */
import { computed } from 'vue'
import { readingChoices, type ReadingGuideDocument } from '../application/readingGuide.ts'
import { useReaderGrade } from './readerGrade.ts'

const props = defineProps<{
  guide: ReadingGuideDocument
  courseId: string
}>()

const { grade, choose } = useReaderGrade()

/** Only the years the course is written for: its own and the two before it. */
const choices = computed(() =>
  readingChoices(props.guide, props.courseId, grade.value ?? undefined),
)
const reader = computed(() => choices.value.reader)
const courseGrade = computed(() => choices.value.course)

function onChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  choose(value === '' ? null : value)
}
</script>

<template>
  <section class="reading-level" aria-label="Niveau de lecture">
    <label class="reading-level-choice" title="Lire au niveau">
      <span class="reading-level-prompt reading-choice-label">Lire au niveau</span>
      <select class="reading-choice" :value="reader?.id ?? ''" @change="onChange">
        <optgroup v-if="choices.easier.length > 0" label="Plus facile">
          <option v-for="option in choices.easier" :key="option.id" :value="option.id">
            {{ option.name }}
          </option>
        </optgroup>
        <!-- The closed list only shows the name of the year: it stays short. -->
        <optgroup label="Classe du cours">
          <option value="">{{ courseGrade?.name ?? 'du cours' }}</option>
        </optgroup>
      </select>
    </label>
    <p class="reading-level-printed">
      Lu au niveau : {{ reader?.name ?? courseGrade?.name ?? 'du cours' }}
    </p>
  </section>
</template>

<style scoped>
.reading-level-choice {
  display: flex;
  max-width: 100%;
}

/* As wide as the year it shows, not as the longest one, where the browser can. */
.reading-choice {
  field-sizing: content;
}

/* The label is there for screen readers: the year of the pill speaks for itself. */
.reading-level-prompt {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.reading-level-printed {
  display: none;
}

@media print {
  .reading-level-choice {
    display: none;
  }

  .reading-level-printed {
    display: block;
    margin: 0;
    font-weight: 600;
  }
}
</style>
