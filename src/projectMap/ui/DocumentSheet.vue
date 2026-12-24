<script setup lang="ts">
/**
 * One document of the project: what it is for, who takes part, what it is
 * written from, the courses that help and the instruction for an AI assistant.
 */
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { DocumentSheet } from '../application/projectView.ts'
import type { Actor, AssistantTask } from '../domain/documentMap.ts'
import { groupColour } from './groupColours.ts'
import SheetFrame from './SheetFrame.vue'

const props = defineProps<{
  sheet: DocumentSheet
  actors: ReadonlyMap<string, Actor>
  phase: string
  /** Titles of the published courses, by id. */
  courseTitles: ReadonlyMap<string, string>
  done: boolean
  docked: boolean
  /** The instruction to give an AI assistant for this document. */
  brief: string
}>()
const emit = defineEmits<{ close: []; open: [id: string]; toggle: [] }>()

const file = computed(() => props.sheet.line.document)
const names = (ids: readonly string[]) =>
  ids.map((id) => props.actors.get(id)?.name ?? id).join('\u00A0; ')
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

const ASSISTANT: Readonly<Record<AssistantTask, string>> = {
  draft: 'Une IA peut écrire la première version. Tu relis et tu signes.',
  prepare: 'Une IA peut préparer la trame et les questions. Les faits viennent du terrain.',
  check: 'Une IA peut le comparer aux exigences et lister les écarts.',
}
const copyState = ref<'idle' | 'copied' | 'failed'>('idle')
watch(
  () => props.brief,
  () => (copyState.value = 'idle'),
)
async function copyBrief() {
  try {
    await navigator.clipboard.writeText(props.brief)
    copyState.value = 'copied'
  } catch {
    copyState.value = 'failed'
  }
}
</script>

<template>
  <SheetFrame
    :subject="file.id"
    :title="file.title"
    :place="`Document ${sheet.line.number} · ${phase}`"
    :colour="groupColour(actors.get(file.author)?.group)"
    :docked="docked"
    @close="emit('close')"
  >
    <template #nav>
      <button
        type="button"
        class="step"
        aria-label="Document précédent"
        :disabled="!sheet.previous"
        @click="sheet.previous && emit('open', sheet.previous.document.id)"
      >
        ←
      </button>
      <button
        type="button"
        class="step"
        aria-label="Document suivant"
        :disabled="!sheet.next"
        @click="sheet.next && emit('open', sheet.next.document.id)"
      >
        →
      </button>
    </template>
    <div class="columns" :class="{ 'side-by-side': docked }">
      <div>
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
      </div>
      <div>
        <section v-if="courses.length > 0" aria-labelledby="sheet-courses">
          <h3 id="sheet-courses">Les cours pour l’écrire</h3>
          <ul class="links">
            <li v-for="course in courses" :key="course.id">
              <RouterLink :to="`${COURSE_ROUTE}/${course.id}`">{{ course.name }}</RouterLink>
            </li>
          </ul>
        </section>

        <section aria-labelledby="sheet-assistant">
          <h3 id="sheet-assistant">Avec une IA</h3>
          <p class="assistant">{{ ASSISTANT[file.assistant] }}</p>
          <button type="button" class="copy" @click="copyBrief">
            Copier la consigne pour l’IA
          </button>
          <p class="copy-state" aria-live="polite">
            <template v-if="copyState === 'copied'">Consigne copiée.</template>
            <template v-else-if="copyState === 'failed'"
              >La copie a été refusée par le navigateur.</template
            >
          </p>
        </section>
      </div>
      <div>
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
    </div>
  </SheetFrame>
</template>

<style scoped>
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

.assistant,
.copy-state {
  margin: 0;
}

.copy-state {
  color: var(--color-green);
  font-size: 0.9rem;
}

.copy {
  min-height: 2.75rem;
  margin-top: 0.5rem;
  padding: 0.4rem 1rem;
  border: 0;
  border-radius: 0.5rem;
  background: var(--color-accent);
  color: var(--color-background);
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}

.step {
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.step:disabled {
  opacity: 0.4;
  cursor: default;
}

/* Under the map the sheet is wide and low: its parts stand side by side. */
.side-by-side {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0 2.25rem;
  font-size: 0.95rem;
}

.side-by-side > div > section:first-child h3 {
  margin-top: 0.4rem;
}
</style>
