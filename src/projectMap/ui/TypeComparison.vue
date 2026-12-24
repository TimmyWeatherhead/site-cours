<script setup lang="ts">
/** Every kind of project, with its number of documents and the ones only it needs. */
import { computed } from 'vue'
import { compareProjects } from '../application/projectComparison.ts'
import type { DocumentMap } from '../domain/documentMap.ts'

const props = defineProps<{ map: DocumentMap }>()
defineEmits<{ choose: [type: string] }>()

const comparison = computed(() => compareProjects(props.map))
const types = computed(() => comparison.value.flatMap((domain) => domain.types))
const largest = computed(() =>
  Math.max(1, ...types.value.map(({ difference }) => difference.total)),
)
</script>

<template>
  <div>
    <p>
      {{ types.length }} types de projet, avec leur nombre de documents et ceux que la carte
      générale n'a pas. Touche un type pour voir sa carte.
    </p>
    <section v-for="item in comparison" :key="item.domain.id">
      <h3>{{ item.domain.name }}</h3>
      <ul>
        <li v-for="{ type, difference } in item.types" :key="type.id">
          <button type="button" @click="$emit('choose', type.id)">{{ type.name }}</button>
          <div class="size">
            <span class="track"
              ><span class="bar" :style="{ width: `${(100 * difference.total) / largest}%` }"></span
            ></span>
            <strong>{{ difference.total }}</strong><span class="sr-only"> documents</span>
          </div>
          <p>
            {{
              difference.added.map((document) => document.title).join(', ') ||
              'Aucun document propre.'
            }}
          </p>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
h3 {
  margin: 1.25rem 0 0;
  padding-bottom: 0.3rem;
  border-bottom: 3px solid;
  border-image: linear-gradient(90deg, var(--color-accent), var(--color-violet), transparent) 1;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: grid;
  gap: 0.25rem 1.4rem;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--color-border);
}

button {
  min-height: 2.5rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-accent);
  font: inherit;
  font-weight: 650;
  text-align: left;
  cursor: pointer;
}

button:hover {
  text-decoration: underline;
}

.size {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  max-width: 14rem;
}

.track {
  flex: 1;
}

.bar {
  display: block;
  height: 0.75rem;
  border-radius: 0.2rem;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
}

li p {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

@media (min-width: 64rem) {
  li {
    grid-template-columns: 17rem 12rem 1fr;
  }
}
</style>
