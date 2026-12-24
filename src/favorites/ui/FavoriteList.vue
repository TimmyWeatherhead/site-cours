<script setup lang="ts">
/**
 * The favorite courses, last starred first. On the « Réviser » page
 * (`review`): a card that also tells how to star a course while there is
 * none, each course with its subject and its star to take it back. In the
 * side bar (`sidebar`): a short list above the subjects, only when there is
 * at least one favorite.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { COURSE_ROUTE } from '../../catalog/application/contentPaths.ts'
import { favoriteCourseList, type CatalogSubjects } from '../application/favoriteCourseList.ts'
import FavoriteButton from './FavoriteButton.vue'
import { useFavorites } from './useFavorites.ts'

const props = defineProps<{ catalog: CatalogSubjects; variant: 'review' | 'sidebar' }>()

const favorites = useFavorites()
const lines = computed(() => {
  // Read so that the list follows each star given or taken back.
  void favorites.favorites.value
  return favoriteCourseList(props.catalog, favorites.publishedIds)
})
</script>

<template>
  <section v-if="variant === 'review'" class="review-card" aria-labelledby="review-favorites">
    <h2 id="review-favorites" class="section-mark">Favoris</h2>
    <p v-if="lines.length === 0" class="note">
      Touche ☆ Favori sous le titre d'un cours, ou ☆ sur sa carte : il t'attendra ici.
    </p>
    <ul v-else>
      <li v-for="line in lines" :key="line.id" class="line">
        <RouterLink :to="`${COURSE_ROUTE}/${line.id}`" class="course-link"
          ><span class="mark favorite" aria-hidden="true">★</span>{{ line.title
          }}<span class="meta"
            ><span class="visually-hidden">, </span>{{ line.subject }}</span
          ></RouterLink
        >
        <FavoriteButton :course-id="line.id" :title="line.title" compact />
      </li>
    </ul>
  </section>

  <ul v-else-if="lines.length > 0" class="sidebar-favorites" aria-label="Favoris">
    <li class="sidebar-favorites-title" aria-hidden="true"><span class="star">★</span> favoris</li>
    <li v-for="line in lines" :key="line.id">
      <RouterLink :to="`${COURSE_ROUTE}/${line.id}`" :title="line.title">{{
        line.title
      }}</RouterLink>
    </li>
  </ul>
</template>

<style scoped>
/* The card follows the other cards of the « Réviser » page (ReviewPage.vue). */
.review-card {
  padding: 1rem 1.2rem;
  border: 1px solid var(--color-border);
  border-radius: 0.9rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
}

.review-card h2 {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
}

.review-card ul {
  display: grid;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  font-size: 0.92rem;
  list-style: none;
}

.line {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.course-link {
  flex: 1;
  /* The star hangs in the margin: a title on two lines stays aligned. */
  padding-left: 1.2rem;
  color: var(--color-text);
  text-decoration: none;
}

.course-link:hover {
  color: var(--color-accent);
}

.mark {
  display: inline-block;
  width: 1.2rem;
  margin-left: -1.2rem;
  font-family: var(--font-code);
  font-size: 0.8rem;
}

.meta {
  display: block;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.78rem;
}

.note {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.mark.favorite,
.star {
  color: var(--color-yellow);
}

.sidebar-favorites {
  margin: 0.9rem 0 0;
  padding: 0 0 0.625rem;
  border-bottom: 1px solid var(--color-border);
  list-style: none;
}

.sidebar-favorites-title {
  margin-bottom: 0.25rem;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.sidebar-favorites a {
  display: block;
  padding: 0.2rem 0 0.2rem 1.4rem;
  overflow: hidden;
  color: var(--color-text);
  font-size: 0.9rem;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-favorites a:hover,
.sidebar-favorites a.router-link-active {
  color: var(--color-accent);
}
</style>
