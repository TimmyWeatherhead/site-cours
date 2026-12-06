<script setup lang="ts">
/**
 * Star of a course: adds it to the favorites, or takes it back. Written out
 * in the `$ réviser` bar of the course (« ☆ Favori » / « ★ En favori »), the
 * star alone on a course card (`compact`), named for screen readers.
 */
import { computed } from 'vue'
import { useFavorites } from './useFavorites.ts'

const props = withDefaults(defineProps<{ courseId: string; title: string; compact?: boolean }>(), {
  compact: false,
})

const favorites = useFavorites()
const starred = computed(() => favorites.isFavorite(props.courseId))
const label = computed(() =>
  starred.value
    ? `Retirer « ${props.title} » des favoris`
    : `Ajouter « ${props.title} » aux favoris`,
)
const text = computed(() => {
  const star = starred.value ? '★' : '☆'
  if (props.compact) return star
  return starred.value ? `${star} En favori` : `${star} Favori`
})
</script>

<template>
  <button
    type="button"
    class="favorite-button"
    :class="{ starred, compact }"
    :aria-pressed="starred"
    :aria-label="compact ? label : undefined"
    :title="label"
    @click.stop.prevent="favorites.toggle(courseId)"
  >
    {{ text }}
  </button>
</template>

<style scoped>
.favorite-button {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  background: var(--color-background);
  color: var(--color-text);
  font: 500 0.8rem var(--font-code);
  cursor: pointer;
}

.favorite-button:hover,
.favorite-button:focus-visible {
  border-color: var(--color-yellow);
  color: var(--color-yellow);
}

.favorite-button.starred {
  border-color: var(--color-yellow);
  color: var(--color-yellow);
}

/* On a card: the star alone, square, above the link that covers the card. */
.favorite-button.compact {
  position: relative;
  z-index: 1;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  font-size: 1rem;
  line-height: 1;
}

.favorite-button.compact:not(.starred) {
  color: var(--color-muted);
}

.favorite-button.compact:not(.starred):hover,
.favorite-button.compact:not(.starred):focus-visible {
  color: var(--color-yellow);
}
</style>
