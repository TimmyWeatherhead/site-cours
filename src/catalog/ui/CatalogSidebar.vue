<script setup lang="ts">
/**
 * Side bar of the site (V01), one level at a time (chosen by Timmy on
 * 2026-12-24): the subjects, then the chapters of a subject, then the
 * courses of a chapter, with the course being read marked. It opens on the
 * level of the page being read; « ‹ Toutes les matières » leads back up,
 * and the name of the chapter opens the list of the others. A filter above
 * the subjects finds a course by its words. The favorite courses, if any,
 * come first. Beside the page on wide screens, in a drawer opened by the
 * cube on small ones (App.vue).
 */
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import FavoriteList from '../../favorites/ui/FavoriteList.vue'
import { chapterPlace, MENU_TOP, subjectPlace } from '../../navigation/domain/menuPlace.ts'
import { ABOUT_LINKS, SITE_LINKS, TIMMY_HOME_LINK } from '../../navigation/domain/menuSections.ts'
import { revealInMenu } from '../../navigation/ui/revealInMenu.ts'
import { useMenuPlace } from '../../navigation/ui/useMenuPlace.ts'
import { browseCatalog, type BrowseCatalogResult } from '../application/browseCatalog.ts'
import { SUBJECT_ROUTE } from '../application/contentPaths.ts'
import { countCourses, filterSubjects } from '../application/filterCatalog.ts'
import { menuLevel, menuPlaceOfPage } from '../application/sidebarSections.ts'
import { menuChapterName, nextChapterWords } from '../domain/menuTitles.ts'
import { useContentRepository } from './contentRepository.ts'
import LoadError from './LoadError.vue'
import SidebarCourses from './SidebarCourses.vue'
import SidebarTips from './SidebarTips.vue'

type SidebarState = BrowseCatalogResult | { status: 'loading' } | { status: 'error' }
const state = ref<SidebarState>({ status: 'loading' })

const repository = useContentRepository()
function load() {
  state.value = { status: 'loading' }
  browseCatalog(repository).then(
    (result) => (state.value = result),
    () => (state.value = { status: 'error' }),
  )
}
load()

const subjects = computed(() =>
  state.value.status === 'found' ? state.value.catalog.subjects : [],
)

const filter = ref('')
const filtering = computed(() => filter.value.trim() !== '')
const matching = computed(() =>
  filtering.value ? filterSubjects(subjects.value, filter.value) : [],
)

const route = useRoute()
const { place, follow, goTo } = useMenuPlace()
const level = computed(() => menuLevel(subjects.value, place.value))
/** Whether the other chapters are listed under the name of the current one. */
const choosing = ref(false)

const nav = ref<HTMLElement | null>(null)
watch(
  [() => route.path, () => state.value.status],
  async () => {
    if (state.value.status !== 'found') return
    follow(menuPlaceOfPage(subjects.value, route.path))
    choosing.value = false
    // The course being read comes into view inside the menu.
    await nextTick()
    revealInMenu(nav.value?.querySelector('.courses [aria-current="page"]'))
  },
  { immediate: true },
)

/** The button just pressed leaves the menu with its level: the focus goes to the new one. */
async function focusOn(selector: string) {
  await nextTick()
  nav.value?.querySelector<HTMLElement>(selector)?.focus()
}
function openSubject(subjectId: string) {
  goTo(subjectPlace(subjectId))
  void focusOn('.back')
}
function openChapter(subjectId: string, chapterId: string) {
  goTo(chapterPlace(subjectId, chapterId))
  choosing.value = false
  void focusOn('.chapter-choice')
}
function backToSubjects(subjectId: string) {
  goTo(MENU_TOP)
  choosing.value = false
  void focusOn(`[data-subject="${CSS.escape(subjectId)}"]`)
}
</script>

<template>
  <nav ref="nav" aria-label="Catalogue" class="catalog-sidebar">
    <ul class="site-links" aria-label="Pages du site">
      <li v-for="link in SITE_LINKS" :key="link.route">
        <RouterLink
          :to="link.route"
          :aria-current="route.path === link.route ? 'page' : undefined"
          class="site-link"
          ><span class="prompt" aria-hidden="true">~/</span>{{ link.label }}</RouterLink
        >
      </li>
    </ul>

    <p v-if="state.status === 'loading'" class="muted">Chargement du catalogue…</p>

    <template v-else-if="state.status === 'found'">
      <template v-if="level.kind === 'subjects'">
        <input
          v-model="filter"
          type="search"
          class="filter"
          aria-label="Filtrer les cours"
          placeholder="Filtrer les cours…"
          autocomplete="off"
        />

        <template v-if="filtering">
          <section v-for="subject in matching" :key="subject.id" class="match">
            <RouterLink :to="`${SUBJECT_ROUTE}/${subject.id}`" class="subject-title">{{
              subject.name
            }}</RouterLink>
            <template v-for="chapter in subject.chapters" :key="chapter.id">
              <p class="match-chapter">{{ menuChapterName(chapter.name) }}</p>
              <SidebarCourses :courses="chapter.courses" />
            </template>
          </section>
          <p v-if="matching.length === 0" class="no-match muted" role="status">
            Aucun cours ne correspond à « {{ filter.trim() }} ».
          </p>
        </template>

        <template v-else>
          <FavoriteList :catalog="state.catalog" variant="sidebar" />
          <p class="section-heading" aria-hidden="true"><span class="hash">#</span> matières</p>
          <ul class="entries subjects" aria-label="Matières">
            <li v-for="subject in subjects" :key="subject.id">
              <button
                type="button"
                class="entry"
                :data-subject="subject.id"
                :title="subject.name"
                @click="openSubject(subject.id)"
              >
                <span class="chevron" aria-hidden="true"></span>
                <span class="entry-name">{{ subject.name }}</span>
                <span class="count"
                  >{{ countCourses(subject) }}<span class="visually-hidden"> cours</span></span
                >
              </button>
            </li>
          </ul>
        </template>
      </template>

      <template v-else>
        <button type="button" class="back" @click="backToSubjects(level.subject.id)">
          <span aria-hidden="true">‹</span> Toutes les matières
        </button>
        <RouterLink
          :to="`${SUBJECT_ROUTE}/${level.subject.id}`"
          :aria-current="route.path === `${SUBJECT_ROUTE}/${level.subject.id}` ? 'page' : undefined"
          class="subject-title"
          >{{ level.subject.name }}</RouterLink
        >

        <button
          v-if="level.kind === 'courses'"
          type="button"
          class="chapter-choice"
          :aria-expanded="choosing"
          :title="level.chapter.name"
          @click="choosing = !choosing"
        >
          <span class="entry-name">{{ menuChapterName(level.chapter.name) }}</span>
          <span class="chevron" aria-hidden="true"></span>
        </button>

        <ul
          v-if="level.kind === 'chapters' || choosing"
          class="entries chapters"
          :aria-label="`Chapitres, ${level.subject.name}`"
        >
          <li v-for="chapter in level.subject.chapters" :key="chapter.id">
            <button
              type="button"
              class="entry"
              :aria-current="
                level.kind === 'courses' && chapter.id === level.chapter.id ? 'true' : undefined
              "
              :title="chapter.name"
              @click="openChapter(level.subject.id, chapter.id)"
            >
              <span class="chevron" aria-hidden="true"></span>
              <span class="entry-name">{{ menuChapterName(chapter.name) }}</span>
              <span class="count"
                >{{ chapter.courses.length }}<span class="visually-hidden"> cours</span></span
              >
            </button>
          </li>
        </ul>

        <template v-else-if="level.kind === 'courses'">
          <SidebarCourses
            :courses="level.chapter.courses"
            :aria-label="`Cours, ${level.chapter.name}`"
          />
          <button
            v-if="level.next"
            type="button"
            class="next-chapter"
            :title="level.next.name"
            @click="openChapter(level.subject.id, level.next.id)"
          >
            {{ nextChapterWords(level.next.name) }} : {{ menuChapterName(level.next.name) }}
          </button>
        </template>
      </template>
    </template>

    <LoadError
      v-else-if="state.status === 'unsupported-format'"
      kind="updated"
      message="Le site a été mis à jour : recharge la page."
    />

    <LoadError v-else kind="network" message="Le catalogue n'a pas pu être chargé." @retry="load" />

    <div class="menu-end">
      <SidebarTips v-if="!filtering" :subjects="subjects" />
      <ul class="about-links" aria-label="À propos">
        <li>
          <a :href="TIMMY_HOME_LINK.address" class="site-link">{{ TIMMY_HOME_LINK.label }}</a>
        </li>
        <li v-for="link in ABOUT_LINKS" :key="link.route">
          <RouterLink
            :to="link.route"
            :aria-current="route.path === link.route ? 'page' : undefined"
            class="site-link"
            >{{ link.label }}</RouterLink
          >
        </li>
      </ul>
    </div>
  </nav>
</template>

<style scoped>
.catalog-sidebar {
  padding-top: 0.75rem;
}

.catalog-sidebar > ul,
.menu-end > ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

/* The pages of the site, on one line. */
.catalog-sidebar .site-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.7rem;
  margin-bottom: 0.75rem;
  padding-bottom: 0.6rem;
  border-bottom: 1px solid var(--color-border);
}

.site-link {
  color: var(--color-text);
  font-family: var(--font-code);
  font-size: 0.8rem;
  text-decoration: none;
}

.prompt {
  color: var(--color-accent);
}

.site-link:hover,
.site-link[aria-current='page'] {
  color: var(--color-accent);
  text-decoration: underline;
  text-decoration-color: var(--color-violet);
  text-underline-offset: 0.3em;
}

.filter {
  box-sizing: border-box;
  width: 100%;
  padding: 0.4rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 0.9rem;
}

.section-heading {
  margin: 0.9rem 0 0.3rem;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hash {
  color: var(--color-violet);
}

.entries {
  margin: 0;
  padding: 0;
  list-style: none;
}

.entry,
.back,
.chapter-choice,
.next-chapter {
  border: none;
  background: none;
  color: var(--color-text);
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.entry {
  display: flex;
  gap: 0.6rem;
  align-items: center;
  width: 100%;
  padding: 0.35rem 0.5rem;
  border-radius: 0.5rem;
  font-size: 0.92rem;
  line-height: 1.3;
}

.subjects .entry {
  font-weight: 650;
}

.entry[aria-current='true'] {
  color: var(--color-accent);
  font-weight: 600;
}

.entry:hover,
.back:hover,
.chapter-choice:hover,
.next-chapter:hover,
.subject-title:hover {
  color: var(--color-accent);
}

.entry:focus-visible,
.back:focus-visible,
.chapter-choice:focus-visible,
.next-chapter:focus-visible,
.filter:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

/* One line for each entry: a name still too long ends with « … ». */
.entry-name,
.next-chapter {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.entry-name {
  flex: 1;
  min-width: 0;
}

.count {
  position: relative;
  flex: none;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.75rem;
  font-weight: 400;
}

/* A small chevron: right for a level to open, down or up for the list of the chapters. */
.chevron {
  flex: none;
  width: 0.35rem;
  height: 0.35rem;
  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  color: var(--color-muted);
  transform: rotate(-45deg);
}

.chapter-choice .chevron {
  transform: translateY(-0.1rem) rotate(45deg);
}

.chapter-choice[aria-expanded='true'] .chevron {
  transform: translateY(0.1rem) rotate(-135deg);
}

.back {
  display: block;
  padding: 0.3rem 0;
  color: var(--color-accent);
  font-family: var(--font-code);
  font-size: 0.82rem;
}

.subject-title {
  display: block;
  margin: 0.25rem 0 0.5rem;
  color: var(--color-text);
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.3;
  text-decoration: none;
}

.subject-title[aria-current='page'] {
  color: var(--color-accent);
}

.chapter-choice {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  width: 100%;
  margin-bottom: 0.5rem;
  padding: 0.45rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  font-size: 0.92rem;
  font-weight: 600;
}

.next-chapter {
  display: block;
  width: 100%;
  margin-top: 0.5rem;
  padding: 0.6rem 0.5rem 0.35rem;
  border-top: 1px solid var(--color-border);
  color: var(--color-accent);
  font-size: 0.9rem;
}

.match {
  margin-top: 0.9rem;
}

.match-chapter {
  margin: 0.4rem 0 0.1rem;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.75rem;
}

.menu-end {
  margin-top: 0.75rem;
  padding-top: 0.4rem;
  border-top: 1px solid var(--color-border);
}

.about-links {
  padding: 0.35rem 0.5rem;
}

.about-links .site-link {
  color: var(--color-muted);
}

.muted {
  color: var(--color-muted);
}

.no-match {
  margin-top: 1rem;
}
</style>
