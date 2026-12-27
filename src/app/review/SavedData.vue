<script setup lang="ts">
/**
 * « Mes données » on the « Réviser » page: what the site keeps, and where, that
 * is in this browser only (savedData.ts). The footer of every page leads here
 * (`/reviser#mes-donnees`). The slot holds the way to forget the progress.
 */
import { computed, nextTick, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { SAVED_DATA_ANCHOR } from '../../catalog/application/contentPaths.ts'
import type { CatalogDocument } from '../../catalog/application/contentDocuments.ts'
import { useVisitorGrade } from '../../catalog/ui/visitorGrade.ts'
import { useFavorites } from '../../favorites/ui/useFavorites.ts'
import { useReadingProgress } from '../progress/useReadingProgress.ts'
import { useExerciseMarks } from '../training/exerciseMarks.ts'
import { savedDataLines } from './savedData.ts'

const props = defineProps<{ catalog: CatalogDocument }>()

const { progress } = useReadingProgress()
const { marks } = useExerciseMarks()
const { count: favorites } = useFavorites()
const { gradeId } = useVisitorGrade()

const lines = computed(() =>
  savedDataLines({
    courses: Object.keys(progress.value.courses).length,
    exercises: Object.keys(marks.value).length,
    favorites: favorites.value,
    grade: props.catalog.grades?.find(({ id }) => id === gradeId.value)?.name,
  }),
)
const site = window.location.host

const route = useRoute()
onMounted(async () => {
  if (route?.hash !== `#${SAVED_DATA_ANCHOR}`) return
  await nextTick()
  document.getElementById(SAVED_DATA_ANCHOR)?.scrollIntoView()
})
</script>

<template>
  <section :id="SAVED_DATA_ANCHOR" class="saved-data" aria-labelledby="review-kept">
    <h2 id="review-kept">Mes données</h2>
    <p>
      Tout est enregistré sur cet appareil, dans ce navigateur : le stockage local de {{ site }}.
      Rien n'est envoyé, il n'y a pas de compte.
    </p>
    <dl>
      <div v-for="line in lines" :key="line.label">
        <dt>{{ line.label }}</dt>
        <dd>{{ line.value }}</dd>
      </div>
    </dl>
    <p>
      Un autre appareil ou un autre navigateur a ses propres données. Effacer les données de
      navigation du site les supprime, et la navigation privée ne les garde pas.
    </p>
    <slot />
  </section>
</template>

<style scoped>
.saved-data {
  margin-top: 1rem;
  padding: 1rem 1.2rem;
  border-inline-start: 6px solid var(--color-green);
  background: var(--color-surface);
  scroll-margin-top: calc(var(--header-height, 0px) + 1rem);
}

h2 {
  margin: 0 0 0.5rem;
  font-size: 1.05rem;
}

p {
  max-width: 65ch;
  margin: 0.5rem 0;
  font-size: 0.92rem;
}

dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem 1.5rem;
  margin: 1rem 0;
}

dt {
  color: var(--color-muted);
  font-size: 0.85rem;
}

dd {
  margin: 0;
  font-weight: 650;
}
</style>
