<script setup lang="ts">
/**
 * Footer of every page, a small site map (« Plan du site », chosen on
 * 2026-12-03): the subjects with how many courses each holds, the pages to
 * browse, the sources and the licence, then the credits of the courses (V16)
 * as written in the root index.md. Without the catalog, the subjects and the
 * credits are left out; the rest still shows. The link to the legal notice
 * (9) closes the footer, after who made the site (MakerCredit).
 */
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { SOURCE_LINKS } from '../../app/footer/sourceLinks.ts'
import MakerCredit from '../../app/maker/MakerCredit.vue'
import { browseCatalog } from '../application/browseCatalog.ts'
import type { CatalogDocument } from '../application/contentDocuments.ts'
import {
  LEGAL_ROUTE,
  REVIEW_ROUTE,
  SAVED_DATA_ANCHOR,
  SUBJECT_ROUTE,
  TIPS_ANCHOR,
} from '../application/contentPaths.ts'
import { MAIN_ENTRIES } from '../../navigation/domain/mainNav.ts'
import { PAGES_UNDER_THE_PLAN } from '../../navigation/domain/menuSections.ts'
import { TIMMY_HOME } from '../../navigation/domain/timmyHome.ts'
import { countCourses } from '../application/filterCatalog.ts'
import { licenceUrl } from '../domain/licenceUrl.ts'
import { useContentRepository } from './contentRepository.ts'

/** Every page of the site stays within reach of every other one (asked by Timmy on 2026-12-27). */
const browseLinks = [
  ...MAIN_ENTRIES,
  ...PAGES_UNDER_THE_PLAN,
  { route: { path: '/', hash: `#${TIPS_ANCHOR}` }, label: 'Tips' },
]

const catalog = ref<CatalogDocument | null>(null)

browseCatalog(useContentRepository()).then(
  (result) => {
    if (result.status === 'found') catalog.value = result.catalog
  },
  () => {},
)

const subjects = computed(() =>
  (catalog.value?.subjects ?? []).map((subject) => ({
    id: subject.id,
    name: subject.name,
    count: countCourses(subject),
  })),
)
// A catalog written before these fields existed has no such keys.
const author = computed(() => catalog.value?.author?.trim() || null)
const licence = computed(() => catalog.value?.licence?.trim() || null)
const licenceLink = computed(() => (licence.value ? licenceUrl(licence.value) : null))
const year = computed(() => catalog.value?.generatedAt.slice(0, 4) ?? null)

/** The first name light, the rest bold, as in the header. */
const authorParts = computed(() => {
  const name = author.value ?? ''
  const space = name.indexOf(' ')
  return space < 0
    ? { first: '', last: name }
    : { first: name.slice(0, space), last: name.slice(space + 1) }
})
</script>

<template>
  <div class="footer-map">
    <nav v-if="subjects.length" aria-labelledby="footer-subjects">
      <h2 id="footer-subjects" class="footer-title">Matières</h2>
      <ul>
        <li v-for="subject in subjects" :key="subject.id">
          <RouterLink :to="`${SUBJECT_ROUTE}/${subject.id}`">{{ subject.name }}</RouterLink>
          <span class="count">{{ subject.count }}<span class="unit"> cours</span></span>
        </li>
      </ul>
    </nav>
    <nav aria-labelledby="footer-browse">
      <h2 id="footer-browse" class="footer-title">Parcourir</h2>
      <ul>
        <li v-for="link in browseLinks" :key="link.label">
          <RouterLink :to="link.route">{{ link.label }}</RouterLink>
        </li>
        <li>
          <a :href="TIMMY_HOME">Accueil de Timmy</a>
        </li>
      </ul>
    </nav>
    <nav aria-labelledby="footer-sources">
      <h2 id="footer-sources" class="footer-title">Sources</h2>
      <ul>
        <li v-for="link in SOURCE_LINKS" :key="link.href">
          <a :href="link.href" class="external">{{ link.label }}</a>
        </li>
        <li v-if="licence && licenceLink">
          <a :href="licenceLink" class="external">Licence {{ licence }}</a>
        </li>
      </ul>
    </nav>
  </div>
  <div class="footer-credits">
    <p v-if="author" class="credits">
      Cours écrits par
      <span class="author"
        ><template v-if="authorParts.first"
          ><span class="first">{{ authorParts.first }}</span
          >{{ ' ' }}</template
        ><span class="last">{{ authorParts.last }}</span></span
      >
    </p>
    <p v-else-if="licence" class="credits">Cours sous licence {{ licence }}</p>
    <MakerCredit class="maker" />
    <p class="kept">
      Progression, notes et favoris restent sur cet appareil :
      <RouterLink :to="{ path: REVIEW_ROUTE, hash: `#${SAVED_DATA_ANCHOR}` }" class="kept-link"
        >mes données</RouterLink
      >
    </p>
    <p class="licence">
      <RouterLink :to="LEGAL_ROUTE" class="legal">Mentions légales</RouterLink
      ><template v-if="licence"> · {{ licence }}</template
      ><template v-if="licence && year"> · {{ year }}</template>
    </p>
  </div>
</template>

<style scoped>
.footer-map {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1.5rem 2rem;
  padding-top: 2rem;
  /* The gradient thread of the author's name, fading out at both ends. */
  background: linear-gradient(
      90deg,
      transparent,
      var(--color-accent),
      var(--color-violet),
      transparent
    )
    top / 100% 1px no-repeat;
}

.footer-title {
  margin: 0 0 0.6rem;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

ul {
  display: grid;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.9rem;
}

a {
  color: var(--color-muted);
  text-decoration: none;
}

a:hover {
  color: var(--color-accent);
  text-decoration: underline;
}

/* Leaves the site: an arrow, read out by screen readers as « (autre site) ». */
.external::after {
  content: ' ↗' / ' (autre site)';
}

.count {
  margin-left: 0.4rem;
  padding: 0 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: 1rem;
  color: var(--color-muted);
  font-size: 0.7rem;
}

/* « 5 » on screen, « 5 cours » for screen readers. */
.unit {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.footer-credits {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-top: 2rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  font-size: 0.78rem;
}

.footer-credits p {
  margin: 0;
}

/* On a line of its own, above the credits. */
.footer-credits .kept {
  flex-basis: 100%;
  font-size: 0.85rem;
}

.kept-link {
  color: var(--color-text);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

/* On the right, even when no credits come before it. */
.licence {
  margin-left: auto;
}

.maker {
  align-self: center;
}

/* The name as in the header: spaced capitals with the aurora gradient. */
.author {
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-weight: 300;
  color: transparent;
  background: linear-gradient(
    100deg,
    var(--color-text) 20%,
    var(--color-accent) 60%,
    var(--color-violet)
  );
  -webkit-background-clip: text;
  background-clip: text;
}

.last {
  font-weight: 700;
}

@media (forced-colors: active) {
  .footer-map {
    border-top: 1px solid CanvasText;
    background: none;
  }

  .author {
    background: none;
    color: CanvasText;
  }
}
</style>
