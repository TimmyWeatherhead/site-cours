<script setup lang="ts">
/**
 * The words of the course at its end (styles 1 + 7 chosen by Timmy): a cloud
 * of the words defined by a standard, sized by how often the course uses
 * them, and the same words as a lexicon in alphabetical order. A click, a
 * touch or a key on a word of the cloud opens its definition below; the
 * lexicon gives every definition at once and replaces the cloud on paper.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { cloudLayout } from '../domain/wordCloud.ts'
import type { DescribedTerm } from './explainTerms.ts'

const props = defineProps<{ words: readonly DescribedTerm[] }>()

/** Drawing of the cloud, in the units of its view box (it then scales to the column). */
const CLOUD = {
  width: 640,
  minFont: 15,
  maxFont: 46,
  charWidth: 0.6,
  lineHeight: 1.15,
  padding: 5,
} as const
/**
 * On a phone the cloud is drawn on a narrower box, so that it is not shrunk
 * and its smallest words stay readable.
 */
const NARROW = { below: 520, width: 340, maxFont: 38 } as const
/** Words from this size up are drawn bold. */
const BOLD_FROM = 28
/** Every third word takes the gradient of the titles, the others a colour of the site. */
const GRADIENT_EVERY = 3
const COLOURS = [
  '--color-accent',
  '--color-violet',
  '--color-cyan',
  '--color-green',
  '--color-orange',
]
const NEW_NOTE = 'nouveau pour ta classe'

const label = (word: DescribedTerm) => word.term.toLocaleLowerCase('fr')

const section = ref<HTMLElement>()
const narrow = ref(false)
let observer: ResizeObserver | undefined
onMounted(() => {
  const follow = () => (narrow.value = (section.value?.clientWidth ?? CLOUD.width) < NARROW.below)
  follow()
  if (typeof ResizeObserver === 'function' && section.value) {
    observer = new ResizeObserver(follow)
    observer.observe(section.value)
  }
})
onBeforeUnmount(() => observer?.disconnect())

const box = computed(() =>
  narrow.value ? { ...CLOUD, width: NARROW.width, maxFont: NARROW.maxFont } : CLOUD,
)
const layout = computed(() =>
  cloudLayout(
    props.words.map((word) => ({ id: word.id, label: label(word), weight: word.count })),
    box.value,
  ),
)
const byId = computed(() => new Map(props.words.map((word) => [word.id, word])))
const drawn = computed(() =>
  layout.value.words.map((placed, index) => ({
    ...placed,
    word: byId.value.get(placed.id)!,
    fill:
      index % GRADIENT_EVERY === 0
        ? 'url(#cloud-gradient)'
        : `var(${COLOURS[index % COLOURS.length]})`,
  })),
)
const lexicon = computed(() => [...props.words].sort((a, b) => a.term.localeCompare(b.term, 'fr')))
const maxCount = computed(() => Math.max(1, ...props.words.map((word) => word.count)))

const view = ref<'cloud' | 'lexicon'>('cloud')
const selectedId = ref<string | undefined>()
const selected = computed(() => byId.value.get(selectedId.value ?? '') ?? drawn.value[0]?.word)

function onKey(event: KeyboardEvent, id: string) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  selectedId.value = id
}
</script>

<template>
  <section ref="section" class="word-cloud" aria-labelledby="word-cloud-title">
    <div class="cloud-head">
      <h2 id="word-cloud-title" class="cloud-title">
        <span class="cloud-prompt" aria-hidden="true">$ </span>Les mots du cours
      </h2>
      <div class="cloud-switch" role="group" aria-label="Affichage des mots">
        <button type="button" :aria-pressed="view === 'cloud'" @click="view = 'cloud'">
          Nuage
        </button>
        <button type="button" :aria-pressed="view === 'lexicon'" @click="view = 'lexicon'">
          Lexique
        </button>
      </div>
    </div>
    <p class="cloud-intro">
      Les mots définis par une norme, à la taille du nombre de fois où le cours les emploie.
    </p>

    <div class="cloud-view" :hidden="view !== 'cloud'">
      <svg
        class="cloud-drawing"
        :viewBox="`0 0 ${box.width} ${layout.height}`"
        role="group"
        aria-label="Nuage de mots"
      >
        <defs>
          <linearGradient id="cloud-gradient" x1="0" x2="1">
            <stop offset="0" stop-color="var(--color-accent)" />
            <stop offset="1" stop-color="var(--color-violet)" />
          </linearGradient>
        </defs>
        <text
          v-for="placed in drawn"
          :key="placed.id"
          class="cloud-word"
          :class="{ selected: placed.id === selected?.id }"
          :x="placed.x"
          :y="placed.y"
          :font-size="placed.size"
          :font-weight="placed.size >= BOLD_FROM ? 800 : 600"
          :fill="placed.fill"
          text-anchor="middle"
          dominant-baseline="central"
          role="button"
          tabindex="0"
          :aria-label="`${label(placed.word)}, ${placed.word.count} fois`"
          @click="selectedId = placed.id"
          @keydown="onKey($event, placed.id)"
        >
          {{ label(placed.word) }}
        </text>
      </svg>
      <div v-if="selected" class="cloud-definition" aria-live="polite">
        <p class="cloud-word-name">{{ selected.term }}</p>
        <p class="cloud-text">{{ selected.definition }}</p>
        <p class="cloud-meta">
          <span>{{ selected.count }} fois dans ce cours</span>
          <span v-if="selected.year">niveau {{ selected.year }}</span>
          <span v-if="selected.fresh" class="cloud-new">{{ NEW_NOTE }}</span>
        </p>
        <p v-if="selected.source" class="cloud-source">
          Source : {{ selected.source }}
          <a
            v-if="selected.link"
            :href="selected.link"
            target="_blank"
            rel="noopener noreferrer"
            class="cloud-source-link"
            :aria-label="`Ouvrir la norme ${selected.source} (nouvel onglet)`"
            :title="`Ouvrir la norme ${selected.source} (nouvel onglet)`"
            ><svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
              <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg
          ></a>
        </p>
      </div>
    </div>

    <dl class="cloud-lexicon" :hidden="view !== 'lexicon'">
      <template v-for="word in lexicon" :key="word.id">
        <dt>
          <span class="lexicon-term">{{ word.term }}</span>
          <span class="lexicon-bar" aria-hidden="true"
            ><span :style="{ width: `${(100 * word.count) / maxCount}%` }"></span
          ></span>
          <span class="lexicon-count">{{ word.count }} fois</span>
        </dt>
        <dd>
          {{ word.definition }}
          <small v-if="word.source">Source : {{ word.source }}</small>
        </dd>
      </template>
    </dl>
  </section>
</template>

<style scoped>
.word-cloud {
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
}

.cloud-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.cloud-title {
  margin: 0;
  font-size: 1.4rem;
}

.cloud-prompt {
  color: var(--color-green);
  font-family: var(--font-code);
}

.cloud-intro {
  margin: 0.5rem 0 1rem;
  color: var(--color-muted);
}

.cloud-switch {
  display: inline-flex;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  overflow: hidden;
}

.cloud-switch button {
  min-height: 2.25rem;
  padding: 0.25rem 1rem;
  border: 0;
  background: none;
  color: var(--color-muted);
  font: inherit;
  cursor: pointer;
}

.cloud-switch button[aria-pressed='true'] {
  background: color-mix(in srgb, var(--color-accent) 18%, transparent);
  color: var(--color-text);
  font-weight: 600;
}

.cloud-switch button:focus-visible {
  outline: 2px solid var(--color-violet);
  outline-offset: -2px;
}

.cloud-drawing {
  display: block;
  width: 100%;
  height: auto;
  font-family: var(--font-text);
}

.cloud-word {
  cursor: pointer;
  transition: filter 0.2s;
}

.cloud-word:hover,
.cloud-word:focus-visible,
.cloud-word.selected {
  outline: none;
  filter: drop-shadow(0 0 6px var(--color-violet));
}

.cloud-definition {
  margin-top: 1rem;
  padding: 0.875rem 1rem;
  border: 1px solid var(--color-violet);
  border-radius: 0.75rem;
  background: var(--color-surface);
}

.cloud-definition p {
  margin: 0;
}

.cloud-word-name {
  color: var(--color-violet);
  font-weight: 700;
}

.cloud-text {
  margin-top: 0.25rem !important;
}

.cloud-meta,
.cloud-source {
  margin-top: 0.375rem !important;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
}

.cloud-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
}

.cloud-source-link {
  display: inline-flex;
  vertical-align: -0.15em;
  color: var(--color-violet);
}

.cloud-source-link svg {
  width: 1em;
  height: 1em;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.25;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.cloud-source-link:hover,
.cloud-source-link:focus-visible {
  color: var(--color-accent);
}

.cloud-new {
  color: var(--color-orange);
}

.cloud-lexicon {
  margin: 0;
}

.cloud-lexicon dt {
  display: grid;
  grid-template-columns: minmax(0, 10rem) minmax(0, 1fr) max-content;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.875rem;
  font-weight: 600;
}

.lexicon-bar {
  height: 0.375rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-border) 60%, transparent);
}

.lexicon-bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
}

.lexicon-count {
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
  font-weight: 400;
}

.cloud-lexicon dd {
  margin: 0.25rem 0 0;
}

.cloud-lexicon small {
  display: block;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.75rem;
}

@media print {
  .cloud-switch,
  .cloud-view,
  .cloud-intro {
    display: none !important;
  }

  .cloud-lexicon[hidden] {
    display: block !important;
  }

  .word-cloud {
    break-before: auto;
  }
}
</style>
