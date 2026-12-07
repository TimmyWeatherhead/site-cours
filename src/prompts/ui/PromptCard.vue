<script setup lang="ts">
/**
 * One prompt of the library: its title, what it is for, its file in the
 * course repository, and the ways to use it: copy its whole text, read it
 * here, open its course page when it is also a course.
 */
import { onBeforeUnmount, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import { COPIED_MS } from '../../catalog/ui/copyableCode.ts'
import { courseFileLink } from '../../app/footer/sourceLinks.ts'
import type { PromptDocument } from '../application/promptsDocument.ts'

const { prompt } = defineProps<{ prompt: PromptDocument }>()

const COPY_LABELS = { idle: 'Copier', copied: 'Copié', failed: 'Échec de la copie' } as const
type CopyState = keyof typeof COPY_LABELS

const open = ref(false)
const copyState = ref<CopyState>('idle')
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  clearTimeout(timer)
  try {
    await navigator.clipboard.writeText(prompt.text)
    copyState.value = 'copied'
  } catch {
    copyState.value = 'failed'
  }
  timer = setTimeout(() => (copyState.value = 'idle'), COPIED_MS)
}

onBeforeUnmount(() => clearTimeout(timer))

const linesText = prompt.lines === 1 ? '1 ligne' : `${prompt.lines} lignes`
</script>

<template>
  <article :id="prompt.id" class="card prompt-card" :aria-labelledby="`${prompt.id}-title`">
    <h3 :id="`${prompt.id}-title`">{{ prompt.title }}</h3>
    <p v-if="prompt.summary" class="summary">{{ prompt.summary }}</p>
    <p class="file">
      <a class="source" :href="courseFileLink(prompt.source)">{{ prompt.source }}</a>
      <span aria-hidden="true"> · </span>{{ linesText }}
    </p>
    <div class="actions">
      <button
        type="button"
        :class="['copy', copyState]"
        :aria-label="copyState === 'idle' ? `Copier le prompt « ${prompt.title} »` : undefined"
        @click="copy"
      >
        {{ COPY_LABELS[copyState] }}
      </button>
      <button
        type="button"
        class="read"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-controls="`${prompt.id}-text`"
        @click="open = !open"
      >
        {{ open ? 'Masquer' : 'Lire' }}
      </button>
      <RouterLink v-if="prompt.courseId" class="course" :to="`${COURSE_ROUTE}/${prompt.courseId}`">
        Voir le cours
      </RouterLink>
    </div>
    <pre v-if="open" :id="`${prompt.id}-text`" class="prompt-text" tabindex="0">{{
      prompt.text.replace(/\n$/, '')
    }}</pre>
  </article>
</template>

<style scoped>
.prompt-card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}

h3 {
  margin: 0;
  font-size: 1.05rem;
}

.summary {
  margin: 0;
  line-height: 1.6;
}

.file {
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--color-muted);
  font: 0.8rem var(--font-code);
}

.source {
  color: inherit;
}

.source:hover {
  color: var(--color-accent);
}

/* Leaves the site: read out by screen readers as « (autre site) ». */
.source::after {
  content: ' ↗' / ' (autre site)';
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: auto;
  padding-top: 0.25rem;
}

.actions button,
.actions .course {
  padding: 0.3rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  background: var(--color-background);
  color: var(--color-text);
  font: 500 0.85rem var(--font-code);
  text-decoration: none;
  cursor: pointer;
}

.actions button:hover,
.actions button:focus-visible,
.actions .course:hover,
.actions .course:focus-visible {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.actions .copy {
  border-color: color-mix(in srgb, var(--color-accent) 55%, var(--color-border));
}

.actions .copy.copied {
  border-color: var(--color-green);
  color: var(--color-green);
}

.actions .copy.failed {
  border-color: var(--color-orange);
  color: var(--color-orange);
}

.prompt-text {
  max-height: 28rem;
  margin: 0.25rem 0 0;
  padding: 0.75rem;
  overflow: auto;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  background: var(--color-background);
  font: 0.8rem/1.55 var(--font-code);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
