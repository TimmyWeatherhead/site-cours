<script setup lang="ts">
/** The colours and the signs of the map, under it. */
import type { ActorGroup } from '../domain/documentMap.ts'
import { groupColour } from './groupColours.ts'

defineProps<{ groups: readonly ActorGroup[] }>()
</script>

<template>
  <div class="legend">
    <ul>
      <li v-for="group in groups" :key="group.id">
        <span class="swatch" :style="{ background: groupColour(group.id) }"></span>
        <span
          ><strong>{{ group.name }}</strong> {{ group.role }}</span
        >
      </li>
      <li>
        <span class="star">★</span>
        <span><strong>Document décisif</strong> s'il est raté, le projet l'est aussi</span>
      </li>
      <li>
        <span class="diamond"></span>
        <span><strong>Jalon</strong> la décision qui ouvre la phase suivante</span>
      </li>
      <li>
        <span class="thread"></span>
        <span><strong>Fil principal</strong> du besoin à la mise en service</span>
      </li>
      <li>
        <span class="number draft">8</span>
        <span><strong>Numéro plein</strong> une IA peut rédiger le document</span>
      </li>
      <li>
        <span class="number">8</span>
        <span><strong>Numéro encadré</strong> une IA prépare la trame</span>
      </li>
      <li>
        <span class="number check">8</span>
        <span><strong>Numéro en pointillé</strong> une IA contrôle le document reçu</span>
      </li>
    </ul>
    <p>La couleur est celle de l'équipe qui écrit le document.</p>
  </div>
</template>

<style scoped>
.legend {
  margin: 1rem 0 1.5rem;
  font-size: 0.92rem;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr));
  gap: 0.6rem 1.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: grid;
  grid-template-columns: 1.75rem 1fr;
  gap: 0.6rem;
  align-items: center;
  line-height: 1.35;
}

li > span:first-child {
  justify-self: center;
}

strong {
  display: block;
}

p {
  color: var(--color-muted);
}

.swatch {
  width: 1.4rem;
  height: 1.4rem;
  border-radius: 0.3rem;
}

.star {
  color: var(--color-yellow);
  font-size: 1.2rem;
}

.diamond {
  width: 0.9rem;
  height: 0.9rem;
  background: var(--color-yellow);
  transform: rotate(45deg);
}

.thread {
  width: 100%;
  height: 4px;
  border-radius: 2px;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
}

.number {
  display: grid;
  box-sizing: border-box;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border: 1.5px solid var(--color-text);
  border-radius: 0.25rem;
  font-weight: 800;
}

.number.draft {
  background: var(--color-text);
  color: var(--color-background);
}

.number.check {
  border-width: 2px;
  border-style: dotted;
}
</style>
