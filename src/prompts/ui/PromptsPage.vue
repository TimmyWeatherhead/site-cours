<script setup lang="ts">
/**
 * The prompt library (« Prompts », asked by Timmy on 2026-12-07): every
 * prompt that built the site and its courses, in the groups of prompts.md
 * of the course repository, so that a visitor copies one and gives it to an
 * AI to rebuild the site, write a course or review one.
 */
import { computed, ref } from 'vue'
import ErrorNotice from '../../app/errors/ErrorNotice.vue'
import { setPageTitle } from '../../catalog/ui/pageTitle.ts'
import type { PromptsDocument } from '../application/promptsDocument.ts'
import PromptCard from './PromptCard.vue'
import { usePromptsSource } from './promptsSource.ts'

setPageTitle('Prompts')

type PageState =
  { status: 'loading' } | { status: 'error' } | { status: 'found'; library: PromptsDocument }

const source = usePromptsSource()
const state = ref<PageState>({ status: 'loading' })

function load() {
  state.value = { status: 'loading' }
  if (source === undefined) {
    state.value = { status: 'error' }
    return
  }
  source.loadPrompts().then(
    (library) => (state.value = { status: 'found', library }),
    () => (state.value = { status: 'error' }),
  )
}
load()

const groups = computed(() => (state.value.status === 'found' ? state.value.library.groups : []))
const total = computed(() => groups.value.reduce((sum, group) => sum + group.prompts.length, 0))
</script>

<template>
  <main class="prompts-page">
    <p class="command" aria-hidden="true"><span class="prompt">$ ls</span> prompts/</p>
    <h1 class="aurora-title">Prompts</h1>
    <p class="intro">
      Tous les prompts qui ont servi à créer ce site et ses cours. Copie-en un et donne-le à une IA
      pour refaire le site chez toi, écrire un nouveau cours ou relire les tiens.
    </p>

    <p v-if="state.status === 'loading'" class="loading">Chargement des prompts…</p>
    <ErrorNotice
      v-else-if="state.status === 'error'"
      kind="network"
      heading="h2"
      title="Chargement impossible"
      message="Les prompts n'ont pas pu être chargés. Vérifie ta connexion puis réessaie."
      @retry="load"
    />
    <template v-else>
      <nav class="group-links" aria-label="Groupes de prompts">
        <span class="count">{{ total }} prompts</span>
        <a v-for="group in groups" :key="group.id" :href="`#${group.id}`"
          ><span aria-hidden="true">## </span>{{ group.name }}</a
        >
      </nav>
      <section
        v-for="group in groups"
        :id="group.id"
        :key="group.id"
        class="group"
        :aria-labelledby="`${group.id}-name`"
      >
        <h2 :id="`${group.id}-name`" class="section-mark">
          {{ group.name }} <span class="group-count">({{ group.prompts.length }})</span>
        </h2>
        <p v-if="group.description" class="description">{{ group.description }}</p>
        <div class="cards">
          <PromptCard v-for="prompt in group.prompts" :key="prompt.id" :prompt="prompt" />
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
.prompts-page {
  max-width: 72rem;
  margin: 0 auto;
  padding: 1rem;
}

.command {
  margin: 0;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.prompt {
  color: var(--color-green);
}

.intro {
  max-width: 46rem;
  line-height: 1.7;
}

.loading {
  color: var(--color-muted);
}

.group-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 1.25rem 0 0.5rem;
  font: 0.85rem var(--font-code);
}

.group-links .count {
  margin-right: 0.25rem;
  color: var(--color-muted);
}

.group-links a {
  padding: 0.2rem 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-text);
  text-decoration: none;
}

.group-links a span {
  color: var(--color-violet);
}

.group-links a:hover,
.group-links a:focus-visible {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.group {
  scroll-margin-top: 5rem;
}

h2 {
  margin: 2.25rem 0 0.25rem;
  font-size: 1.3rem;
}

.group-count {
  color: var(--color-muted);
  font: 400 0.95rem var(--font-code);
}

.description {
  max-width: 46rem;
  margin: 0 0 1rem;
  color: var(--color-muted);
  line-height: 1.6;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
  align-items: start;
  gap: 0.75rem;
}

/* An open prompt takes the whole width, so its text is easy to read. */
.cards :deep(.prompt-card:has(.prompt-text)) {
  grid-column: 1 / -1;
}
</style>
