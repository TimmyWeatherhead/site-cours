<script setup lang="ts">
/**
 * One document of the project: what it is for, who takes part, what it is
 * written from and the courses that help. A sheet that rises from the bottom
 * on a phone, a window in the middle on a wide screen.
 */
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { DocumentSheet } from '../application/projectView.ts'
import type { Actor } from '../domain/documentMap.ts'
import { groupColour } from './groupColours.ts'

const props = defineProps<{
  sheet: DocumentSheet
  actors: ReadonlyMap<string, Actor>
  phase: string
  /** Titles of the published courses, by id. */
  courseTitles: ReadonlyMap<string, string>
  done: boolean
}>()
const emit = defineEmits<{ close: []; open: [id: string]; toggle: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const title = useTemplateRef<HTMLHeadingElement>('title')

onMounted(() => {
  dialog.value?.showModal()
  title.value?.focus()
})
// Another document in the same sheet is read from its top.
watch(
  () => props.sheet.line.document.id,
  async () => {
    await nextTick()
    dialog.value?.scrollTo?.({ top: 0 })
    title.value?.focus()
  },
)

const file = computed(() => props.sheet.line.document)
const names = (ids: readonly string[]) =>
  ids.map((id) => props.actors.get(id)?.name ?? id).join(' ; ')
const people = computed(() =>
  [
    { role: 'Écrit par', names: names([file.value.author]) },
    { role: 'Avec l’aide de', names: names(file.value.contributors) },
    { role: 'Validé par', names: names([file.value.approver]) },
    { role: 'Envoyé à', names: names(file.value.recipients) },
  ].filter((line) => line.names !== ''),
)
const links = computed(() =>
  [
    { id: 'inputs', heading: 'Il te faut d’abord', lines: props.sheet.inputs },
    { id: 'uses', heading: 'Il sert ensuite à', lines: props.sheet.uses },
  ].filter((group) => group.lines.length > 0),
)
const courses = computed(() =>
  file.value.courses.flatMap((id) => {
    const name = props.courseTitles.get(id)
    return name === undefined ? [] : [{ id, name }]
  }),
)

function closeFromBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) emit('close')
}
</script>

<template>
  <dialog
    ref="dialog"
    class="document-sheet"
    aria-labelledby="document-sheet-title"
    :style="{ '--group-colour': groupColour(actors.get(file.author)?.group) }"
    @cancel.prevent="emit('close')"
    @click="closeFromBackdrop"
  >
    <div class="sheet-body">
      <header class="sheet-head">
        <p class="sheet-place">Document {{ sheet.line.number }} · {{ phase }}</p>
        <button type="button" class="close" aria-label="Fermer" @click="emit('close')">✕</button>
      </header>
      <h2 id="document-sheet-title" ref="title" tabindex="-1">{{ file.title }}</h2>
      <p v-if="sheet.line.decisive" class="decisive">★ Document décisif pour ce projet</p>
      <p class="purpose">{{ file.purpose }}</p>
      <p v-if="file.deadline" class="deadline">À avoir {{ file.deadline }}.</p>

      <label class="done">
        <input type="checkbox" :checked="done" @change="emit('toggle')" />
        Ce document est fait
      </label>

      <dl class="people">
        <div v-for="line in people" :key="line.role">
          <dt>{{ line.role }}</dt>
          <dd>{{ line.names }}</dd>
        </div>
      </dl>

      <section v-if="courses.length > 0" aria-labelledby="sheet-courses">
        <h3 id="sheet-courses">Les cours pour l’écrire</h3>
        <ul class="links">
          <li v-for="course in courses" :key="course.id">
            <RouterLink :to="`${COURSE_ROUTE}/${course.id}`">{{ course.name }}</RouterLink>
          </li>
        </ul>
      </section>

      <section v-for="group in links" :key="group.id" :aria-labelledby="`sheet-${group.id}`">
        <h3 :id="`sheet-${group.id}`">{{ group.heading }}</h3>
        <ul class="links">
          <li v-for="line in group.lines" :key="line.document.id">
            <button type="button" @click="emit('open', line.document.id)">
              <span class="number">{{ line.number }}</span> {{ line.document.title }}
            </button>
          </li>
        </ul>
      </section>
    </div>

    <nav class="sheet-nav" aria-label="Documents voisins">
      <button
        type="button"
        :disabled="!sheet.previous"
        @click="sheet.previous && emit('open', sheet.previous.document.id)"
      >
        ← Précédent
      </button>
      <button
        type="button"
        :disabled="!sheet.next"
        @click="sheet.next && emit('open', sheet.next.document.id)"
      >
        Suivant →
      </button>
    </nav>
  </dialog>
</template>

<style scoped>
.document-sheet {
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  max-height: 88dvh;
  margin: auto 0 0;
  padding: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--color-border);
  border-top: 4px solid var(--group-colour);
  border-radius: 1rem 1rem 0 0;
  background: var(--color-surface);
  color: var(--color-text);
  animation: rise 0.25s ease-out;
}

.document-sheet::backdrop {
  background: rgb(0 0 0 / 0.55);
}

@keyframes rise {
  from {
    transform: translateY(2rem);
    opacity: 0;
  }
}

.sheet-body {
  padding: 0.5rem 1rem 1rem;
}

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.sheet-place {
  margin: 0;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
}

.close {
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  margin-right: -0.6rem;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--color-muted);
  font-size: 1.1rem;
  cursor: pointer;
}

.close:hover {
  color: var(--color-text);
}

h2 {
  margin: 0;
  font-size: 1.3rem;
  line-height: 1.3;
}

h2:focus {
  outline: none;
}

h3 {
  margin: 1.25rem 0 0.35rem;
  font-size: 1rem;
}

.decisive {
  margin: 0.35rem 0 0;
  color: var(--color-yellow);
  font-size: 0.92rem;
}

.purpose {
  margin: 0.6rem 0 0;
}

.deadline {
  margin: 0.4rem 0 0;
  color: var(--color-orange);
}

.done {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-height: 2.75rem;
  margin: 0.75rem 0;
  padding: 0 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  cursor: pointer;
}

.done input {
  width: 1.25rem;
  height: 1.25rem;
  accent-color: var(--color-green);
}

.people {
  margin: 0;
}

.people div {
  display: grid;
  grid-template-columns: 7.5rem 1fr;
  gap: 0.5rem;
  padding: 0.35rem 0;
  border-top: 1px solid var(--color-border);
}

.people dt {
  color: var(--color-muted);
}

.people dd {
  margin: 0;
}

.links {
  margin: 0;
  padding: 0;
  list-style: none;
}

.links a,
.links button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  box-sizing: border-box;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.35rem 0;
  border: 0;
  border-top: 1px solid var(--color-border);
  background: transparent;
  color: var(--color-accent);
  font: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.links a:hover,
.links button:hover {
  text-decoration: underline;
}

.number {
  min-width: 1.75rem;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.sheet-nav {
  position: sticky;
  bottom: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
  padding-bottom: env(safe-area-inset-bottom);
}

.sheet-nav button {
  min-height: 3rem;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.sheet-nav button + button {
  border-left: 1px solid var(--color-border);
}

.sheet-nav button:disabled {
  color: var(--color-muted);
  opacity: 0.5;
  cursor: default;
}

@media (min-width: 40rem) {
  .document-sheet {
    width: min(38rem, 100% - 2rem);
    margin: auto;
    border-radius: 1rem;
  }

  .sheet-body {
    padding: 0.75rem 1.5rem 1.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .document-sheet {
    animation: none;
  }
}
</style>
