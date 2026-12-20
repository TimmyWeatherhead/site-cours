<script setup lang="ts">
/**
 * Page of one course (visitor reads a course): where it sits, its title,
 * its summary, its table of contents and its rendered content.
 */
import FavoriteButton from '../../favorites/ui/FavoriteButton.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { chapterAddress, COURSE_ROUTE, subjectAddress } from '../application/contentPaths.ts'
import {
  openCourse,
  type CourseVersion,
  type LevelNames,
  type OpenCourseResult,
} from '../application/openCourse.ts'
import { useContentRepository } from './contentRepository.ts'
import { courseRouteOf, prepareCourseHtml } from './courseHtml.ts'
import { currentSection } from './currentSection.ts'
import { setPageTitle } from './pageTitle.ts'
import ErrorNotice from '../../app/errors/ErrorNotice.vue'
import { searchAddress } from './searchAddress.ts'
import { addCopyButtons } from './copyableCode.ts'
import { bindSolutionsToggle } from './solutions.ts'
import { addHeadingLinks } from './headingLinks.ts'
import { addDiagramCards, addImageEnlargers } from './diagramCards.ts'
import {
  addLatexCopyButtons,
  applyMathStyles,
  fitWideFormulas,
  refitWhenFontsLoad,
} from './mathBlocks.ts'
import { addRunButtons } from './runnableCode.ts'
import { pythonNotLoadedYet, sharedPythonRunner } from '../../app/python/runPython.ts'
import { letKeyboardScrollCode, letKeyboardScrollTables } from './scrollableCode.ts'
import { useReadingProgress } from '../../app/progress/useReadingProgress.ts'
import PrintCredits from './PrintCredits.vue'
import MakerCredit from '../../app/maker/MakerCredit.vue'
import ReadingLevel from '../../reading/ui/ReadingLevel.vue'
import { showLevelText } from '../../reading/ui/levelText.ts'
import { findGrade } from '../../reading/domain/grades.ts'
import CalculationDetail from '../../reading/ui/CalculationDetail.vue'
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

let lastRequest = 0
async function load(id: string) {
  const request = ++lastRequest
  state.value = { status: 'loading' }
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

/** Reading time, date of the last change (7B) and reference, when the build gave them. */
const facts = computed(() => {
  if (state.value.status !== 'found') return []
  const { updatedAt } = state.value.document
  // At the pace of the year chosen by the reader (reading levels), else as built.
  const readingMinutes =
    guide.value === undefined || readerGradeId.value === null
      ? state.value.document.readingMinutes
      : (atReaderPace(guide.value, paceGradeId(guide.value, state.value.summary.id))[
          state.value.summary.id
        ]?.minutes ?? state.value.document.readingMinutes)
  const list: { icon: string; text: string; datetime?: string }[] = []
  if (readingMinutes) list.push({ icon: '◷', text: `≈ ${readingMinutes} min de lecture` })
  const day = updatedAt?.slice(0, 10)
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
  addCopyButtons(article.value)
  addDiagramCards(article.value)
  addImageEnlargers(article.value)
  addRunButtons(
    article.value,
    () => (code) =>
      sharedPythonRunner(SITE_BASE).run(
        code,
        state.value.status === 'found' ? state.value.summary.id : '',
      ),
    pythonNotLoadedYet,
  )
  addHeadingLinks(article.value)
  bindSolutionsToggle(article.value)
  applyMathStyles(article.value)
  addLatexCopyButtons(article.value)
  fitWideFormulas(article.value)
  letKeyboardScrollCode(article.value)
  letKeyboardScrollTables(article.value)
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

/** Width from which the table of contents stays unfolded beside the text (see the styles). */
const WIDE_TOC = '(min-width: 75rem)'
const wideToc = window.matchMedia?.(WIDE_TOC)
/** The table of contents is folded under « Sommaire » when the screen is too small for it. */
const tocOpen = ref(wideToc?.matches ?? true)
function followScreenWidth() {
  tocOpen.value = wideToc?.matches ?? true
}
function rememberToc(event: Event) {
  tocOpen.value = (event.target as HTMLDetailsElement).open
}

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
  wideToc?.addEventListener('change', followScreenWidth)
  stopRefitting = refitWhenFontsLoad(() => article.value && fitWideFormulas(article.value))
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', followReading)
  window.removeEventListener('scroll', followScrollDepth)
  window.removeEventListener('scroll', followProgress)
  wideToc?.removeEventListener('change', followScreenWidth)
  articleObserver?.disconnect()
  stopRefitting()
  setPageTitle()
})

/** Opens a linked course inside the site, unless the visitor asked for a new tab or window. */
function followCourseLink(event: MouseEvent) {
  if (article.value && event.target instanceof Element) toggleTermFrom(article.value, event.target)
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
    return
  }
  const link = (event.target as Element | null)?.closest('a')
  const target = courseRouteOf(link?.getAttribute('href') ?? '', SITE_BASE)
  if (target === undefined) return
  event.preventDefault()
  void router.push(target)
}
</script>

<template>
  <main class="course-page">
    <div
      v-if="state.status === 'found'"
      class="reading-bar"
      aria-hidden="true"
      :style="{ '--reading': pagePercent / 100 }"
    ></div>
    <p v-if="state.status === 'loading'" aria-live="polite">Chargement du cours…</p>

    <div v-else-if="state.status === 'found'" class="course-layout">
      <header class="course-head">
        <nav aria-label="Fil d'Ariane" class="breadcrumb">
          <RouterLink :to="subjectAddress(state.subject.id)">{{ state.subject.name }}</RouterLink>
          ›
          <RouterLink :to="chapterAddress(state.subject.id, state.chapter.id)">{{
            state.chapter.name
          }}</RouterLink>
          ›
          <span aria-current="page">{{ state.summary.title }}</span>
        </nav>
        <h1 class="aurora-title">{{ state.summary.title }}</h1>
        <p v-if="state.summary.summary" class="summary">{{ state.summary.summary }}</p>
        <p v-if="state.level" class="course-level">Niveau : {{ levelText(state.level) }}</p>
        <ReadingLevel
          v-if="guide && offersReadingLevels"
          :guide="guide"
          :course-id="state.summary.id"
        />
        <CalculationDetail v-if="offersCalculationDetail" />
        <MakerCredit class="course-maker" />
        <ul v-if="facts.length > 0" class="course-facts">
          <li v-for="fact in facts" :key="fact.icon">
            <span class="fact-icon" aria-hidden="true">{{ fact.icon }}</span>
            <time v-if="fact.datetime" :datetime="fact.datetime">{{ fact.text }}</time>
            <template v-else>{{ fact.text }}</template>
          </li>
        </ul>
        <div class="review-bar" role="group" aria-label="Réviser ce cours">
          <span class="review-prompt" aria-hidden="true">$ réviser</span>
          <button
            type="button"
            class="review-button"
            :class="{ done: courseRead }"
            :aria-label="courseRead ? 'Lu. Marquer comme non lu' : undefined"
            @click="toggleRead"
          >
            {{ courseRead ? '✓ Lu' : '✓ Marquer comme lu' }}
          </button>
          <FavoriteButton :course-id="state.summary.id" :title="state.summary.title" />
          <button v-if="canPrint" type="button" class="review-button" @click="printCourse">
            <span aria-hidden="true">⎙ </span>Imprimer / PDF
          </button>
          <span class="review-percent">lu à {{ readPercent }} %</span>
        </div>
        <template v-if="canListen">
          <ListenBar :key="state.summary.id" :article="article" />
          <ListenDock />
        </template>
        <ul v-if="state.summary.tags.length > 0" aria-label="Étiquettes" class="tags">
          <li v-for="tag in state.summary.tags" :key="tag">
            <RouterLink :to="searchAddress('', { tag })">{{ tag }}</RouterLink>
          </li>
        </ul>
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

      <nav v-if="state.document.toc.length > 0" aria-label="Sommaire" class="toc">
        <details :open="tocOpen" @toggle="rememberToc">
          <summary>Sommaire</summary>
          <ul>
            <li
              v-for="entry in state.document.toc"
              :key="entry.anchor"
              :style="{ marginInlineStart: `${entry.depth - 1}em` }"
            >
              <a
                :href="`#${entry.anchor}`"
                :aria-current="entry.anchor === activeAnchor ? 'location' : undefined"
                >{{ entry.number }} {{ entry.text }}</a
              >
            </li>
          </ul>
        </details>
      </nav>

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

<style scoped>
.course-page {
  max-width: 48rem;
  margin: 0 auto;
  padding: 1rem;
}

.toc a {
  display: block;
  padding: 0.125rem 0.5rem;
  border-inline-start: 2px solid var(--color-border);
  color: var(--color-muted);
  text-decoration: none;
}

.toc a[aria-current='location'] {
  border-inline-start-color: var(--color-accent);
  color: var(--color-accent);
  font-weight: 700;
}

.toc summary {
  cursor: pointer;
  font-weight: 600;
}

.toc summary:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

/* Wide screens: the table of contents stays beside the text while it scrolls. */
@media (min-width: 75rem) {
  .course-page {
    max-width: 66rem;
  }

  /* Side bar hidden by the cube: the page takes its 17rem on the left, so that
     the table of contents keeps its place and both margins stay equal. */
  :global(.without-sidebar .course-page) {
    max-width: 83rem;
  }

  .course-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 14rem;
    grid-template-areas:
      'head toc'
      'body toc';
    column-gap: 2rem;
  }

  .course-head {
    grid-area: head;
  }

  .course-body {
    grid-area: body;
  }

  .toc {
    grid-area: toc;
    position: sticky;
    top: var(--header-height, 0px);
    align-self: start;
    max-height: calc(100vh - var(--header-height, 0px));
    overflow-y: auto;
    padding: 1rem 0;
    font-size: 0.875rem;
  }

  /* There is room for it here: it stays unfolded, without its « Sommaire » switch. */
  .toc summary {
    display: none;
  }
}

/* Stays at the bottom right of the text column while the reader scrolls. */
.back-to-top {
  position: sticky;
  bottom: 1rem;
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

/* A long address or bit of code breaks inside the text rather than widen the page. */
.course-content {
  overflow-wrap: break-word;
  line-height: 1.8;
}

/* Air between list items and paragraphs, so lines holding formulas
   (fractions, exponents) do not touch the next ones. */
.course-content :deep(li) {
  margin-block: 0.45em;
}

.course-content :deep(li > p) {
  margin-block: 0.45em;
}

/* Detail of the calculations (`:::: calcul`): one step per line, the level of
   this calculation and its « − détail » / « + détail » buttons above them. */
.course-content :deep(.calculation) {
  margin-block: 1em;
  padding: 0.6rem 1rem 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
}

.course-content :deep(.calculation-tools) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
}

.course-content :deep(.calculation-level) {
  margin-inline-end: auto;
  color: var(--color-green);
  font: 500 0.8rem var(--font-code);
}

.course-content :deep(.calculation-tools button) {
  min-height: 2.75rem;
  padding: 0 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-background);
  color: var(--color-text);
  font: 500 0.8rem var(--font-code);
  cursor: pointer;
}

.course-content :deep(.calculation-tools button:last-child) {
  border-color: var(--color-accent);
}

.course-content :deep(.calculation-tools button:disabled) {
  opacity: 0.45;
  cursor: default;
}

.course-content :deep(.calculation > ul) {
  margin: 0.25rem 0 0;
  padding-inline-start: 0.25rem;
  list-style: none;
}

/* Inside a calculation, a formula is a line of the calculation, not a card:
   no frame. The top right holds « − détail » / « + détail », so its
   « Copier LaTeX » goes under it, at the bottom right (blockTools), on the
   same right edge as those buttons. */
.course-content :deep(.calculation .math-block) {
  margin: 0.25rem 0;
  padding: 0.25rem 0;
  border: 0;
  background: transparent;
}

/* On a phone, the level of the calculation on its own line, the two buttons side by side. */
@media (max-width: 40rem) {
  .course-content :deep(.calculation-level) {
    flex-basis: 100%;
  }
}

@media print {
  .course-content :deep(.calculation-tools button) {
    display: none;
  }
}

/* Step-by-step demonstration (`::: demonstration`): the calculation written
   out as on a squared exercise book, closed until the reader opens it. */
.course-content :deep(details.demonstration) {
  margin-block: 1em;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-violet);
  border-radius: 0.5rem;
  background-color: var(--color-surface);
}

.course-content :deep(details.demonstration[open]) {
  padding: 0 1rem 0.5rem;
  background-image:
    linear-gradient(var(--color-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--color-grid) 1px, transparent 1px);
  background-size: 0.9rem 0.9rem;
}

.course-content :deep(details.demonstration > summary) {
  padding: 0.5rem 0.9rem;
  color: var(--color-violet);
  font: 500 0.9rem var(--font-code);
  cursor: pointer;
}

.course-content :deep(details.demonstration[open] > summary) {
  margin-inline: -1rem;
  border-bottom: 1px dashed var(--color-border);
}

.course-content :deep(details.demonstration > summary)::before {
  content: '✎ ' / '';
}

/* Solution of an exercise (`**Solution**`, markdownItSolution.ts): folded
   like a part of code in an editor, « ▸ solution · 14 lignes repliées »
   on an aurora dotted line; open, a dotted violet guide runs along it. */
.course-content :deep(details.solution) {
  margin-block: 1em;
}

.course-content :deep(details.solution > summary) {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.35rem 0.6rem;
  border-radius: 0.4rem;
  background-color: color-mix(in srgb, var(--color-surface) 70%, transparent);
  color: var(--color-muted);
  font: 500 0.85rem var(--font-code);
  list-style: none;
  cursor: pointer;
}

.course-content :deep(details.solution > summary::-webkit-details-marker) {
  display: none;
}

.course-content :deep(details.solution > summary:hover) {
  background-color: var(--color-surface);
}

.course-content :deep(details.solution[open] > summary) {
  margin-left: -2rem;
  background-color: transparent;
}

.course-content :deep(.solution-gutter) {
  width: 1ch;
  color: var(--color-accent);
}

.course-content :deep(.solution-gutter)::before {
  content: '▸';
}

.course-content :deep(details.solution[open] .solution-gutter)::before {
  content: '▾';
}

.course-content :deep(.solution-name) {
  color: var(--color-violet);
}

.course-content :deep(.solution-folded),
.course-content :deep(.solution-unfolded) {
  white-space: nowrap;
}

.course-content :deep(.solution-unfolded),
.course-content :deep(details.solution[open] .solution-folded) {
  display: none;
}

.course-content :deep(details.solution[open] .solution-unfolded) {
  display: inline;
}

.course-content :deep(.solution-dash) {
  flex: 1;
  border-top: 2px dotted;
  border-image: linear-gradient(90deg, var(--color-accent), var(--color-violet), transparent) 1;
}

.course-content :deep(details.solution[open]) {
  padding-left: 2rem;
  background: repeating-linear-gradient(var(--color-violet) 0 4px, transparent 4px 8px) no-repeat
    0.95rem 2.2rem / 1px calc(100% - 2.2rem);
}

/* « solutions : masquées / visibles » under the section of the exercises:
   pills in the « code » font, the pressed one lit in the accent colour. */
.course-content :deep(.solutions-toggle) {
  display: inline-flex;
  margin: 0.2em 0 0.8em;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  overflow: hidden;
  font: 500 0.8rem var(--font-code);
}

.course-content :deep(.solutions-toggle span) {
  padding: 0.25rem 0.75rem;
  color: var(--color-muted);
}

.course-content :deep(.solutions-toggle button) {
  padding: 0.25rem 0.85rem;
  border: 0;
  background: none;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.course-content :deep(.solutions-toggle button[aria-pressed='true']) {
  background-color: color-mix(in srgb, var(--color-accent) 22%, transparent);
  color: var(--color-accent);
}

.course-content :deep(.solutions-toggle button:focus-visible) {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
}

@media print {
  .course-content :deep(.solution-gutter),
  .course-content :deep(.solution-unfolded),
  .course-content :deep(.solution-dash),
  .course-content :deep(.solutions-toggle) {
    display: none;
  }
}

/* Text adapted to the level (`::: niveau <year>`): a passage written for
   several years shows the one of the reader, with the year it is written for. */
.course-content :deep(.level-text-adapted) {
  padding-left: 0.8rem;
  border-left: 2px dotted var(--color-cyan);
}

.course-content :deep(.level-text-adapted)::before {
  content: 'Texte pour ' attr(data-grade);
  display: block;
  color: var(--color-cyan);
  font: 500 0.75rem var(--font-code);
}

/* Easy-to-read text (`::: facile`) for readers recognised by the MDPH:
   closed until opened, then larger, airier and never in italics, as the
   easy-to-read guides ask (dyslexia, illiteracy). */
.course-content :deep(details.easy-read) {
  margin-block: 1em;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-green);
  border-radius: 0.5rem;
  background-color: var(--color-surface);
}

.course-content :deep(details.easy-read[open]) {
  padding: 0 1rem 0.5rem;
  font-size: 1.08em;
  font-style: normal;
  line-height: 1.9;
  letter-spacing: 0.02em;
  word-spacing: 0.08em;
  text-align: start;
}

.course-content :deep(details.easy-read em) {
  font-style: normal;
}

.course-content :deep(details.easy-read > summary) {
  padding: 0.5rem 0.9rem;
  color: var(--color-green);
  font: 500 0.9rem var(--font-code);
  cursor: pointer;
}

.course-content :deep(details.easy-read[open] > summary) {
  margin-inline: -1rem;
  border-bottom: 1px dashed var(--color-border);
}

.course-content :deep(details.easy-read > summary)::before {
  content: 'Aa ' / '';
}

.breadcrumb,
.summary {
  color: var(--color-muted);
}

/* Terminal touches: the path as a command, « ## » before sections, #tags.
   The « / '' » alt text keeps these decorations away from screen readers. */
.breadcrumb {
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.breadcrumb::before {
  content: '$ cd ' / '';
  color: var(--color-green);
}

/* Each step leads to its place, written like the rest of the command line. */
.breadcrumb a {
  color: inherit;
  text-decoration: none;
}

.breadcrumb a:hover {
  color: var(--color-accent);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.course-content :deep(h2) {
  letter-spacing: -0.02em;
}

.course-content :deep(h2)::before {
  content: '## ' / '';
  color: var(--color-violet);
  font-family: var(--font-code);
  font-weight: 400;
}

.course-level {
  margin: 0.25rem 0;
}

.course-maker {
  /* Room above, whatever list or fact comes before it. */
  margin: 0.6rem 0 0.5rem;
}

.review-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0.9rem 0 0;
  padding: 0.6rem 0.7rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
  font-family: var(--font-code);
  font-size: 0.8rem;
}

.review-prompt {
  margin-right: 0.25rem;
  color: var(--color-green);
}

.review-button {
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

.review-button:hover,
.review-button:focus-visible {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.review-button.done {
  border-color: var(--color-green);
  color: var(--color-green);
}

.review-percent {
  margin-left: auto;
  color: var(--color-muted);
}

/* How far down the text the reader is, under the fixed header (point 3). */
.reading-bar {
  position: fixed;
  top: var(--header-height, 0px);
  left: 0;
  right: 0;
  z-index: 5;
  height: 3px;
  background: linear-gradient(90deg, var(--color-accent), var(--color-violet));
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

.course-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.5rem 0 0;
  padding: 0;
  list-style: none;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.78rem;
}

.course-facts li {
  padding: 0.125rem 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--color-surface) 70%, transparent);
}

.fact-icon {
  margin-right: 0.35rem;
  color: var(--color-cyan);
  font-weight: 600;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
  padding: 0;
}

.tags a {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  border: 1px solid color-mix(in srgb, var(--color-cyan) 45%, transparent);
  border-radius: 0.4rem;
  background: var(--color-surface);
  color: var(--color-cyan);
  font-family: var(--font-code);
  font-size: 0.8rem;
  text-decoration: none;
}

.tags a::before {
  content: '#' / '';
  opacity: 0.7;
}

.tags a:hover {
  border-color: var(--color-cyan);
  box-shadow: 0 0 0.75rem color-mix(in srgb, var(--color-cyan) 35%, transparent);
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

.toc ul {
  list-style: none;
  padding: 0;
}
</style>
