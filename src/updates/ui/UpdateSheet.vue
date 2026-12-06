<script setup lang="ts">
/**
 * The « Nouveautés » sheet of the installed application (choice B): it rises
 * from the bottom of the screen with what a publication brings, as a short
 * `git log`, and the buttons that go with it.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import type { CourseChange } from '../domain/releaseNotes.ts'
import { UPDATE_RULES } from '../domain/updateRules.ts'
import type { UpdateSheet } from './siteUpdates.ts'

const props = defineProps<{ sheet: UpdateSheet }>()
defineEmits<{ update: []; later: []; dismiss: [] }>()

const LABELS = {
  added: { course: 'nouveau cours', path: 'nouveau parcours' },
  updated: { course: 'cours mis à jour', path: 'parcours mis à jour' },
} as const
const SITE_LINE = 'le site lui-même a changé : présentation, réglages ou corrections'

const notes = computed(() =>
  props.sheet.kind === 'update' || props.sheet.kind === 'visit' ? props.sheet.notes : undefined,
)
const lines = computed(() => notes.value?.courses.slice(0, UPDATE_RULES.maxLines) ?? [])
const others = computed(() => (notes.value?.courses.length ?? 0) - lines.value.length)
const label = (change: CourseChange) => LABELS[change.change][change.path ? 'path' : 'course']
</script>

<template>
  <section
    v-if="sheet.kind !== 'hidden'"
    class="update-sheet"
    role="dialog"
    aria-labelledby="update-sheet-title"
  >
    <h2 id="update-sheet-title">Nouveautés</h2>

    <template v-if="sheet.kind === 'failed'">
      <p>
        La mise à jour n'a pas pu se faire : l'appli montre encore l'ancienne version. Pour la
        mettre à jour à la main :
      </p>
      <ul class="update-help">
        <li>
          <b>iPhone ou iPad</b> : ferme complètement l'appli (glisse-la vers le haut dans le
          sélecteur d'applis), puis rouvre-la.
        </li>
        <li><b>Android</b> : ferme l'appli depuis les applis récentes, puis rouvre-la.</li>
        <li><b>Sur ordinateur</b> : ferme la fenêtre de l'appli, puis rouvre-la.</li>
      </ul>
      <div class="update-actions">
        <button type="button" class="primary" @click="$emit('dismiss')">Compris</button>
      </div>
    </template>

    <template v-else-if="notes">
      <p class="update-prompt"><span aria-hidden="true">$ </span>git log --depuis-ta-visite</p>
      <p v-if="sheet.kind === 'update'" class="update-intro">
        Une nouvelle version du site est en ligne :
      </p>
      <p v-else class="update-intro">Ce qui a changé depuis ta dernière visite :</p>
      <ul class="update-lines">
        <li v-for="change in lines" :key="change.id" class="update-line">
          <span class="update-tag" :class="change.change">{{ label(change) }}</span>
          <RouterLink v-if="sheet.kind === 'visit'" :to="`${COURSE_ROUTE}/${change.id}`">{{
            change.title
          }}</RouterLink>
          <span v-else>{{ change.title }}</span>
        </li>
        <li v-if="notes.site" class="update-line">
          <span class="update-tag site">{{ SITE_LINE }}</span>
        </li>
      </ul>
      <p v-if="others > 0" class="update-others">et {{ others }} autres</p>
      <div class="update-actions">
        <template v-if="sheet.kind === 'update'">
          <button type="button" class="primary" @click="$emit('update')">Mettre à jour</button>
          <button type="button" @click="$emit('later')">Plus tard</button>
        </template>
        <button v-else type="button" class="primary" @click="$emit('dismiss')">Compris</button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.update-sheet {
  box-sizing: border-box;
  position: fixed;
  inset-inline: 0;
  bottom: 0;
  z-index: 60;
  width: min(36rem, 100%);
  max-height: 80vh;
  margin-inline: auto;
  padding: 1.25rem max(1.25rem, env(safe-area-inset-left))
    calc(1.25rem + env(safe-area-inset-bottom));
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-bottom: 0;
  border-radius: 1rem 1rem 0 0;
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 -0.75rem 2rem rgb(0 0 0 / 0.3);
  animation: rise 0.3s ease-out;
}

@keyframes rise {
  from {
    transform: translateY(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .update-sheet {
    animation: none;
  }
}

h2 {
  margin: 0 0 0.25rem;
  font-size: 1.35rem;
}

.update-prompt {
  margin: 0;
  color: var(--color-green);
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.update-intro {
  margin: 0.75rem 0 0.5rem;
}

.update-lines,
.update-help {
  margin: 0;
  padding: 0;
  list-style: none;
}

.update-help li {
  margin-top: 0.5rem;
}

.update-line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.625rem;
  padding: 0.375rem 0;
  border-top: 1px solid color-mix(in srgb, var(--color-border) 60%, transparent);
}

.update-tag {
  font-family: var(--font-code);
  font-size: 0.75rem;
  color: var(--color-accent);
}

.update-tag.added {
  color: var(--color-green);
}

.update-tag.site {
  color: var(--color-violet);
}

.update-others {
  margin: 0.375rem 0 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.update-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
  margin-top: 1rem;
}

.update-actions button {
  min-height: 2.75rem;
  padding: 0.5rem 1.25rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: none;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.update-actions button.primary {
  border-color: transparent;
  background: linear-gradient(100deg, var(--color-accent), var(--color-violet));
  color: var(--color-background);
  font-weight: 600;
}

.update-actions button:focus-visible {
  outline: 2px solid var(--color-violet);
  outline-offset: 2px;
}

@media print {
  .update-sheet {
    display: none;
  }
}
</style>
