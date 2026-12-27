<script setup lang="ts">
/**
 * Page of one course (visitor reads a course): where it sits, its title,
 * its summary, its table of contents and its rendered content.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  BASES_QUERY,
  chapterAddress,
  COURSE_ROUTE,
  subjectAddress,
  TRAINING_ROUTE,
} from '../application/contentPaths.ts'
import {
  openCourse,
  type CourseVersion,
  type LevelNames,
  type OpenCourseResult,
} from '../application/openCourse.ts'
import { useContentRepository } from './contentRepository.ts'
import { courseRouteOfClick, prepareCourseHtml } from './courseHtml.ts'
import { currentSection } from './currentSection.ts'
import CourseToc from './CourseToc.vue'
import { chapterTitle } from '../domain/menuTitles.ts'
import { tocFitsBeside } from '../domain/tocLayout.ts'
import { makeTocPlace } from './tocPlace.ts'
import { setPageTitle } from './pageTitle.ts'
import ErrorNotice from '../../app/errors/ErrorNotice.vue'
import { enhanceCourseText } from './courseText.ts'
import { fitWideFormulas, refitWhenFontsLoad } from './mathBlocks.ts'
import { bindSolutionsToggle } from './solutions.ts'
import { useReadingProgress } from '../../app/progress/useReadingProgress.ts'
import PrintCredits from './PrintCredits.vue'
import CourseTools, { type CourseFact } from './CourseTools.vue'
import { showLevelText } from '../../reading/ui/levelText.ts'
import { findGrade } from '../../reading/domain/grades.ts'
import {
  addDetailButtons,
  hasCalculations,
  showDetail,
  useDetailRank,
} from '../../reading/ui/calculationDetail.ts'
import ListenBar from '../../speech/ui/ListenBar.vue'
import { addEasyReadButtons } from '../../speech/ui/easyReadButtons.ts'
import { useReadAloud } from '../../speech/ui/useReadAloud.ts'
import ListenDock from '../../speech/ui/ListenDock.vue'
import {
  atReaderPace,
  hasReadingLevels,
  readingChoices,
  type ReadingGuideDocument,
} from '../../reading/application/readingGuide.ts'
import { useReadingGuideSource } from '../../reading/ui/readingGuideSource.ts'
import { useReaderGrade } from '../../reading/ui/readerGrade.ts'
import {
  describeTerms,
  explainTerms,
  toggleTermFrom,
  type DescribedTerm,
} from '../../reading/ui/explainTerms.ts'
import WordCloud from '../../reading/ui/WordCloud.vue'
import { isLesson } from '../domain/pageKind.ts'
import { foldDeepSections } from '../../reading/ui/deepSections.ts'
import { printingAllowed } from '../../app/printing/printingLock.ts'
import { readingAloudAllowed } from '../../speech/application/readingAloudSwitch.ts'

const props = defineProps<{
  /** Course id from the URL, e.g. `informatique/python/poo`. */
  id: string
}>()

const SITE_BASE = import.meta.env.BASE_URL
const repository = useContentRepository()
const route = useRoute()
const router = useRouter()
type PageState = OpenCourseResult | { status: 'loading' } | { status: 'error' }
const state = ref<PageState>({ status: 'loading' })
/** Place of the table of contents in the text of the course (tocPlace.ts). */
const tocPlace = shallowRef<HTMLElement | undefined>()

let lastRequest = 0
async function load(id: string) {
  const request = ++lastRequest
  state.value = { status: 'loading' }
  tocPlace.value = undefined
  let result: PageState
  try {
    result = await openCourse(repository, id)
  } catch {
    result = { status: 'error' }
  }
  // A newer id may have been asked while this one was loading.
  if (request !== lastRequest) return
  state.value = result
  setPageTitle(
    result.status === 'found'
      ? result.summary.title
      : result.status === 'not-found'
        ? 'Cours introuvable'
        : undefined,
  )
  if (result.status === 'found') {
    await scrollToAnchor()
    followReading()
    followProgress()
  }
}
watch(() => props.id, load, { immediate: true })

const article = ref<HTMLElement | null>(null)

const courseLink = (id: string) => `${COURSE_ROUTE}/${id}`

/** « Avancé » for a single level, « Débutant à Avancé » for a range. */
const levelText = (level: LevelNames) =>
  level.from === level.to ? level.from : `${level.from} à ${level.to}`

/** A version is named by its level, or by its title when it has none. */
const versionText = (version: CourseVersion) =>
  version.level ? levelText(version.level) : version.course.title

/** « 1 déc. 2026 », in the time zone of the date as written. */
const shortDate = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/**
 * Year whose pace times the course: for a course read at several years, the
 * year it is read at (« Lire au niveau »), else the year chosen by the reader.
 */
function paceGradeId(current: ReadingGuideDocument, courseId: string): string | undefined {
  const reader = readerGradeId.value ?? undefined
  if (!hasReadingLevels(current, courseId)) return reader
  const choices = readingChoices(current, courseId, reader)
  return (choices.reader ?? choices.course)?.id
}

/** At the pace of the year chosen by the reader (reading levels), else as built. */
const readingMinutes = computed(() => {
  if (state.value.status !== 'found') return undefined
  const { id } = state.value.summary
  const built = state.value.document.readingMinutes
  if (guide.value === undefined || readerGradeId.value === null) return built
  return atReaderPace(guide.value, paceGradeId(guide.value, id))[id]?.minutes ?? built
})

/** Date of the last change (7B) and reference, when the build gave them. */
const facts = computed(() => {
  if (state.value.status !== 'found') return []
  const list: CourseFact[] = []
  const day = state.value.document.updatedAt?.slice(0, 10)
  if (day && !Number.isNaN(Date.parse(day))) {
    list.push({
      icon: '↻',
      text: `mis à jour le ${shortDate.format(new Date(day))}`,
      datetime: day,
    })
  }
  const { reference } = state.value.summary
  if (reference) list.push({ icon: '#', text: `ID : ${reference}` })
  return list
})

const html = computed(() =>
  state.value.status === 'found' ? prepareCourseHtml(state.value.document.html, SITE_BASE) : '',
)

/**
 * Each section title gets its chain-link button (8B), each code block its « Copier » button
 * and a Python block marked to run its « Exécuter » button (6); one still too wide for the page
 * (a word longer than a line) can be scrolled with the keyboard (2-7).
 */
/** The admin may publish the site with reading aloud off (config/site.json): nothing to listen to then. */
const canListen = readingAloudAllowed()
function checkCodeBlocks() {
  if (!article.value) return
  enhanceCourseText(article.value, {
    siteBase: SITE_BASE,
    courseId: () => (state.value.status === 'found' ? state.value.summary.id : ''),
  })
  bindSolutionsToggle(article.value)
  if (canListen) addEasyReadButtons(article.value, (box) => useReadAloud().listenAside(box))
}
watch(html, checkCodeBlocks, { flush: 'post' })

/**
 * Reading levels (B + C): the guide gives the school years and the glossary;
 * a reader in a year before the course gets its new words explained and its
 * deep sections folded. Without guide, the course is read at its own level.
 */
const guideSource = useReadingGuideSource()
const guide = ref<ReadingGuideDocument | undefined>()
guideSource?.loadReadingGuide().then(
  (document) => (guide.value = document),
  () => (guide.value = undefined),
)
const { grade: readerGradeId } = useReaderGrade()
/**
 * Year the course is read at, among the years « Lire au niveau » offers for it
 * (its own year and the two before it); none for its own year.
 */
const readerRank = computed(() =>
  guide.value === undefined || state.value.status !== 'found'
    ? undefined
    : readingChoices(guide.value, state.value.summary.id, readerGradeId.value ?? undefined).reader
        ?.rank,
)
/** « Lire au niveau » is offered only for a course written for a later year than the first. */
const offersReadingLevels = computed(
  () =>
    guide.value !== undefined &&
    state.value.status === 'found' &&
    hasReadingLevels(guide.value, state.value.summary.id),
)
/** « Ai-je les bases ? » (use case B1): only for a course that says what to read before it. */
const basesTest = computed(() => {
  if (state.value.status !== 'found') return undefined
  const { id } = state.value.summary
  const before = guide.value?.courses[id]?.prerequisites.filter((other) => other !== id) ?? []
  return before.length > 0 ? { path: TRAINING_ROUTE, query: { [BASES_QUERY]: id } } : undefined
})
/** Year of the course, when the guide knows it. */
const courseYear = computed(() =>
  guide.value === undefined || state.value.status !== 'found'
    ? undefined
    : readingChoices(guide.value, state.value.summary.id, undefined).course?.name,
)
/** The words of the course defined by a standard, for the cloud at its end. */
const cloudWords = ref<DescribedTerm[]>([])
/** Only a real course ends with its words: not a page of a path, nor a tip sheet. */
const lesson = computed(() => state.value.status === 'found' && isLesson(state.value.chapter.id))
function adaptToReader() {
  if (!article.value || state.value.status !== 'found') return
  const current = guide.value
  const courseRank = current?.courses[state.value.summary.id]?.gradeRank ?? undefined
  // A course without easier years is always read at its own level.
  const rank = offersReadingLevels.value ? readerRank.value : undefined
  const options = {
    glossary: current?.glossary ?? [],
    scale: { grades: current?.grades ?? [] },
    readerRank: rank,
    courseRank,
  }
  cloudWords.value = describeTerms(explainTerms(article.value, options), options)
  foldDeepSections(
    article.value,
    rank !== undefined && courseRank !== undefined && rank < courseRank,
  )
  // Text adapted to the level: the passage written for the reader's year,
  // else for the course's own year.
  showLevelText(
    article.value,
    (name) => findGrade(options.scale, name)?.rank,
    readerRank.value ?? courseRank,
  )
}
watch([html, guide, readerRank], adaptToReader, { flush: 'post' })

/** Detail of the calculations (choice B): the list sets them all, each one its own buttons. */
const { rank: detailRank } = useDetailRank()
const offersCalculationDetail = computed(() => hasCalculations(html.value))
function showCalculations() {
  if (!article.value) return
  addDetailButtons(article.value)
  showDetail(article.value, detailRank.value)
}
watch([html, detailRank], showCalculations, { flush: 'post' })
// The article changes size with the window and with the text size. It only
// exists once the course has arrived, after the page is mounted: it is
// followed from the moment it appears.
let articleObserver: ResizeObserver | undefined
watch(article, (element) => {
  articleObserver?.disconnect()
  articleObserver = undefined
  if (!element || typeof ResizeObserver === 'undefined') return
  articleObserver = new ResizeObserver(checkCodeBlocks)
  articleObserver.observe(element)
})
/** Formulas are measured again once the KaTeX fonts have arrived. */
let stopRefitting = () => {}

/** A link to a section of a course (`/cours/<id>#acteurs`) lands on that section. */
async function scrollToAnchor() {
  if (route.hash === '') return
  await nextTick()
  const anchor = decodeURIComponent(route.hash.slice(1))
  const sections = article.value?.querySelectorAll<HTMLElement>('[id]') ?? []
  Array.from(sections)
    .find((section) => section.id === anchor)
    ?.scrollIntoView()
}

/** Distance below the fixed header at which a section counts as being read. */
const READING_LINE = 96

/** Height of the fixed header, shared by the frame of the site (App.vue). */
function headerHeight(): number {
  return parseFloat(document.documentElement.style.getPropertyValue('--header-height')) || 0
}
const activeAnchor = ref<string | undefined>()

watch(
  html,
  () => {
    tocPlace.value = article.value ? makeTocPlace(article.value) : undefined
  },
  { flush: 'post' },
)

/** On a page wide enough, the table of contents stays unfolded beside the text (use case N6). */
const tocBeside = ref(false)
let pageObserver: ResizeObserver | undefined
function followPageWidth() {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const width = document.getElementById('contenu')?.clientWidth ?? 0
  tocBeside.value = tocFitsBeside(width / rem)
}
const tocShownBeside = computed(
  () => tocBeside.value && state.value.status === 'found' && state.value.document.toc.length > 0,
)
onMounted(() => {
  followPageWidth()
  const content = document.getElementById('contenu')
  if (!content || typeof ResizeObserver === 'undefined') return
  pageObserver = new ResizeObserver(followPageWidth)
  pageObserver.observe(content)
})
onBeforeUnmount(() => pageObserver?.disconnect())

/** Highlights in the table of contents the section being read (V03). */
function followReading() {
  if (state.value.status !== 'found') return
  const sections = Array.from(article.value?.querySelectorAll<HTMLElement>('[id]') ?? [])
  const headingById = new Map(sections.map((section) => [section.id, section]))
  const headings = state.value.document.toc.flatMap((entry) => {
    const heading = headingById.get(entry.anchor)
    return heading ? [{ anchor: entry.anchor, top: heading.getBoundingClientRect().top }] : []
  })
  activeAnchor.value = currentSection(headings, headerHeight() + READING_LINE)
}

/**
 * Reading progress (point 3): how far down the text the reader is, shown by
 * the thin bar under the header, and kept with the section being read.
 */
const reading = useReadingProgress()
const pagePercent = ref(0)
const savedProgress = computed(() =>
  state.value.status === 'found'
    ? reading.progress.value.courses[state.value.summary.id]
    : undefined,
)
const courseRead = computed(() => savedProgress.value?.read ?? false)
const readPercent = computed(() => (courseRead.value ? 100 : (savedProgress.value?.percent ?? 0)))
function followProgress() {
  if (state.value.status !== 'found' || !article.value) return
  const box = article.value.getBoundingClientRect()
  if (box.height <= 0) return
  const percent = ((window.innerHeight - box.top) / box.height) * 100
  pagePercent.value = Math.min(100, Math.max(0, percent))
  const entry = state.value.document.toc.find(
    (candidate) => candidate.anchor === activeAnchor.value,
  )
  reading.record(state.value.summary.id, {
    percent,
    section: entry ? { anchor: entry.anchor, title: `${entry.number} ${entry.text}` } : null,
  })
}
/** The admin may publish the site with printing off (config/site.json): no button then. */
const canPrint = printingAllowed()
/** Print, or « Enregistrer au format PDF » in the print window of the browser (point 4). */
function printCourse() {
  window.print()
}
function toggleRead() {
  if (state.value.status === 'found') reading.setRead(state.value.summary.id, !courseRead.value)
}

/**
 * Once the reader is a screen down, a button takes them back to the top of the page.
 * It shows only while they scroll up, as the header does: while they read, going down,
 * it stays hidden, so it never covers the text they are reading.
 */
const showBackToTop = ref(false)
let lastScrollY = 0
function followScrollDepth() {
  const top = window.scrollY
  if (top <= window.innerHeight) showBackToTop.value = false
  else if (top < lastScrollY - 4) showBackToTop.value = true
  else if (top > lastScrollY + 4) showBackToTop.value = false
  lastScrollY = top
}
function backToTop() {
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' })
  // A keyboard reader goes on from the top too, not from the bottom of the page.
  document.getElementById('contenu')?.focus({ preventScroll: true })
}

onMounted(() => {
  window.addEventListener('scroll', followReading, { passive: true })
  window.addEventListener('scroll', followScrollDepth, { passive: true })
  window.addEventListener('scroll', followProgress, { passive: true })
  stopRefitting = refitWhenFontsLoad(() => article.value && fitWideFormulas(article.value))
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', followReading)
  window.removeEventListener('scroll', followScrollDepth)
  window.removeEventListener('scroll', followProgress)
  articleObserver?.disconnect()
  stopRefitting()
  setPageTitle()
})

/** Opens a linked course inside the site, unless the visitor asked for a new tab or window. */
function followCourseLink(event: MouseEvent) {
  if (article.value && event.target instanceof Element) toggleTermFrom(article.value, event.target)
  const target = courseRouteOfClick(event, SITE_BASE)
  if (target === undefined) return
  event.preventDefault()
  void router.push(target)
}
</script>

<template>
  <main
    class="course-page"
    :class="{ 'toc-beside': tocShownBeside }"
    :data-subject="state.status === 'found' ? state.subject.id : undefined"
  >
    <div
      v-if="state.status === 'found'"
      class="reading-bar"
      aria-hidden="true"
      :style="{ '--reading': pagePercent / 100 }"
    ></div>
    <p v-if="state.status === 'loading'" class="loading" aria-live="polite">Chargement du cours…</p>

    <div v-else-if="state.status === 'found'" class="course-layout">
      <header class="course-head">
        <nav aria-label="Fil d'Ariane" class="breadcrumb">
          <RouterLink :to="subjectAddress(state.subject.id)">{{
            state.subject.name
          }}</RouterLink><span class="step" aria-hidden="true">/</span
          ><RouterLink :to="chapterAddress(state.subject.id, state.chapter.id)">{{
            chapterTitle(state.chapter.name).name
          }}</RouterLink>
        </nav>
        <h1 class="page-title">{{ state.summary.title }}</h1>
        <p v-if="state.summary.summary" class="summary">{{ state.summary.summary }}</p>
        <p v-if="basesTest" class="bases">
          <RouterLink :to="basesTest">Ai-je les bases ?</RouterLink>
        </p>
        <CourseTools
          :key="state.summary.id"
          :course-id="state.summary.id"
          :title="state.summary.title"
          :guide="offersReadingLevels ? guide : undefined"
          :year="courseYear"
          :level="state.level ? levelText(state.level) : undefined"
          :minutes="readingMinutes"
          :percent="readPercent"
          :read="courseRead"
          :calculations="offersCalculationDetail"
          :printable="canPrint"
          :facts="facts"
          :tags="state.summary.tags"
          @toggle-read="toggleRead"
          @print="printCourse"
        />
        <template v-if="canListen">
          <ListenBar :key="state.summary.id" :article="article" />
          <ListenDock />
        </template>
        <nav v-if="state.versions.length > 0" aria-label="Versions de ce cours" class="versions">
          <ul>
            <li v-for="version in state.versions" :key="version.course.id">
              <span v-if="version.course.id === state.summary.id" aria-current="page">{{
                versionText(version)
              }}</span>
              <RouterLink v-else :to="courseLink(version.course.id)">{{
                versionText(version)
              }}</RouterLink>
            </li>
          </ul>
        </nav>
      </header>

      <!-- Beside the text when there is room; else in the text, under the « Programme officiel »,
           or above it for a course that names none. -->
      <aside v-if="tocShownBeside" class="toc-column">
        <CourseToc :entries="state.document.toc" :active-anchor="activeAnchor" unfolded />
      </aside>
      <Teleport v-else-if="state.document.toc.length > 0" :to="tocPlace" :disabled="!tocPlace">
        <CourseToc :entries="state.document.toc" :active-anchor="activeAnchor" />
      </Teleport>
      <div class="course-body">
        <!-- Built from Markdown with raw HTML disabled (html: false): no author HTML gets here. -->
        <!-- eslint-disable-next-line vue/no-v-html -->
        <article
          ref="article"
          class="course-content"
          @click="followCourseLink"
          v-html="html"
        ></article>

        <WordCloud v-if="lesson && cloudWords.length > 0" :words="cloudWords" />

        <PrintCredits :title="state.summary.title" :updated-at="state.document.updatedAt" />

        <nav
          v-if="
            state.neighbours.previous || state.neighbours.next || state.neighbours.others.length > 0
          "
          aria-label="Pour aller plus loin"
          class="neighbours"
        >
          <h2>Pour aller plus loin</h2>
          <ul v-if="state.neighbours.previous || state.neighbours.next">
            <li v-if="state.neighbours.previous">
              <RouterLink :to="courseLink(state.neighbours.previous.id)">
                Cours précédent : {{ state.neighbours.previous.title }}
              </RouterLink>
            </li>
            <li v-if="state.neighbours.next">
              <RouterLink :to="courseLink(state.neighbours.next.id)">
                Cours suivant : {{ state.neighbours.next.title }}
              </RouterLink>
            </li>
          </ul>
          <template v-if="state.neighbours.others.length > 0">
            <h3>Dans le même chapitre</h3>
            <ul>
              <li v-for="course in state.neighbours.others" :key="course.id">
                <RouterLink :to="courseLink(course.id)">{{ course.title }}</RouterLink>
              </li>
            </ul>
          </template>
        </nav>

        <button
          v-if="showBackToTop"
          type="button"
          class="back-to-top"
          aria-label="Remonter en haut de la page"
          title="Remonter en haut de la page"
          @click="backToTop"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
            <path d="M12 19V5m-6 6 6-6 6 6" />
          </svg>
        </button>
      </div>
    </div>

    <template v-else-if="state.status === 'not-found'">
      <ErrorNotice
        kind="not-found"
        :path="`${COURSE_ROUTE}/${id}`"
        title="Cours introuvable"
        message="Ce cours n'existe pas ou n'est plus publié."
      />
    </template>

    <ErrorNotice
      v-else-if="state.status === 'unsupported-format'"
      kind="updated"
      title="Site mis à jour"
      message="Le site a été mis à jour : recharge la page."
    />

    <ErrorNotice
      v-else
      kind="network"
      title="Chargement impossible"
      message="Le cours n'a pas pu être chargé. Vérifie ta connexion puis réessaie."
      @retry="load(id)"
    />
  </main>
</template>

<style scoped src="./courseContent.css"></style>
<style scoped>
.course-page {
  max-width: 48rem;
  margin: 0 auto;
  padding: 1rem;
}

/* Wide screens: a wider column of text, wider still when the cube hides the
   side bar; centred, so both margins stay equal. */
@media (min-width: 75rem) {
  .course-page {
    max-width: 50rem;
  }

  :global(.without-sidebar .course-page) {
    max-width: 67rem;
  }
}

/* The text and, on its right, the table of contents, which stays in sight. */
.course-page.toc-beside {
  max-width: 70rem;
}

:global(.without-sidebar .course-page.toc-beside) {
  max-width: 84rem;
}

.toc-beside .course-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 16rem;
  column-gap: 2.5rem;
}

.toc-beside .course-head,
.toc-beside .course-body {
  grid-column: 1;
  min-width: 0;
}

.toc-column {
  grid-row: 1 / span 2;
  grid-column: 2;
  /* Starts under the coloured path of the course, which crosses the page. */
  padding-top: 4rem;
}

/* Stays at the bottom right of the text column while the reader scrolls. */
.back-to-top {
  position: sticky;
  bottom: calc(1rem + var(--bottom-bar));
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-block-start: 1rem;
  margin-inline-start: auto;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--color-accent) 45%, transparent);
  border-radius: 0.6rem;
  background: color-mix(in srgb, var(--color-surface) 85%, transparent);
  backdrop-filter: blur(8px);
  color: var(--color-accent);
  cursor: pointer;
  box-shadow: 0 0 1rem color-mix(in srgb, var(--color-accent) 30%, transparent);
}

.back-to-top:hover {
  border-color: var(--color-accent);
  box-shadow: 0 0 1.25rem color-mix(in srgb, var(--color-accent) 50%, transparent);
}

.back-to-top:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.back-to-top svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.25;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* The sentence that opens the course stands out from the line of tools under it. */
.summary {
  margin-block: 1rem;
  padding-inline-start: 0.9rem;
  border-inline-start: 6px solid var(--tint);
  font-size: 1.08rem;
}

.bases a {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.4rem 1rem;
  border: 1px solid var(--color-green);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-green);
  font-weight: 600;
  text-decoration: none;
}

.bases a:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

@media print {
  .bases {
    display: none;
  }
}

/*
 * Where the course is, across the page in the colour of its subject (use case
 * N6), like the top of the page of the subject. The path keeps the « ~/ » of a
 * terminal; the « / '' » alt text keeps it away from screen readers.
 */
.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin: -1rem 0 1.25rem;
  background: var(--tint);
  box-shadow: 0 0 0 100vmax var(--tint);
  clip-path: inset(0 -100vmax);
  color: var(--color-background);
  font-family: var(--font-code);
  font-size: 0.875rem;
  font-weight: 600;
}

.breadcrumb::before {
  content: '~/' / '';
}

/* Each step leads to its place, written like the rest of the path. */
.breadcrumb a {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: inherit;
  text-decoration: none;
}

.breadcrumb a:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.breadcrumb a:focus-visible {
  outline-color: var(--color-background);
  outline-offset: -4px;
}

.course-content :deep(h2) {
  letter-spacing: -0.02em;
}

/* How far down the text the reader is, under the fixed header (point 3). */
.reading-bar {
  position: fixed;
  top: var(--header-height, 0px);
  left: 0;
  right: 0;
  z-index: 5;
  height: 3px;
  background: var(--tint);
  transform: scaleX(var(--reading, 0));
  transform-origin: left;
  pointer-events: none;
  /* Only the slide is animated (translate), not the progress (transform). */
  transition: translate var(--header-motion);
}

/* Small screens: when the header slides away, the bar slides with it, at the
   same pace, to the top edge of the screen instead of hanging over the text. */
:global(html.header-tucked .reading-bar) {
  translate: 0 calc(-1 * var(--header-height, 0px));
}

@media (prefers-reduced-motion: reduce) {
  .reading-bar {
    transition: none;
  }
}

.versions ul {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  list-style: none;
  padding: 0;
}

.versions a,
.versions [aria-current='page'] {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
}

.versions [aria-current='page'] {
  border-color: var(--color-accent);
  color: var(--color-accent);
  font-weight: 600;
}

.neighbours {
  margin-top: 3rem;
  border-top: 1px solid var(--color-border);
}
</style>
