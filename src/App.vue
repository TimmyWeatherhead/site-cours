<script setup lang="ts">
/**
 * Frame of the site: header (all courses, search, catalog menu, display settings),
 * catalog side bar (V01), the current page and the credits of the courses (V16). The animated cube opens and
 * closes the side bar: shown at first on wide screens, hidden at first on small ones, where it also closes
 * once a page is chosen. The header always stays on one line.
 */
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import DisplaySettings from './app/display/DisplaySettings.vue'
import SiteLogo from './app/header/SiteLogo.vue'
import HeaderTabName from './app/header/HeaderTabName.vue'
import CatalogSidebar from './catalog/ui/CatalogSidebar.vue'
import SiteName from './app/header/SiteName.vue'
import SiteFooter from './catalog/ui/SiteFooter.vue'
import SiteUpdates from './updates/ui/SiteUpdates.vue'
import MarginDecor from './decor/ui/MarginDecor.vue'
import { REVIEW_ROUTE, SEARCH_ROUTE } from './catalog/application/contentPaths.ts'
import { useDueCount } from './app/training/exerciseMarks.ts'
import { shouldTuckHeader } from './app/header/headerTucking.ts'

/**
 * The header stays at the top while the page scrolls; its height, shared as
 * --header-height, keeps the sections reached by an anchor and the sticky
 * columns below it. It changes with the text size and the window width.
 */
const header = useTemplateRef<HTMLElement>('header')
function shareHeaderHeight() {
  const height = header.value?.offsetHeight ?? 0
  document.documentElement.style.setProperty('--header-height', `${height}px`)
}
/** Width from which the side bar shows and the header always stays (as in the style). */
const WIDE_SCREEN = '(min-width: 64rem)'
const tucked = ref(false)
/* The reading bar of a course (CoursePage.vue) follows the header to the top edge. */
watch(tucked, (value) => document.documentElement.classList.toggle('header-tucked', value))
let previousY = 0
let previousHeaderHeight = 0
function followScroll() {
  const y = window.scrollY
  const headerHeight = header.value?.offsetHeight ?? 0
  /* When the header grows or shrinks (its second line unfolded on a smartphone),
     the browser shifts the page to keep the text in place: that shift is not the
     reader scrolling, so it must not slide the header away. */
  const headerResized = headerHeight !== previousHeaderHeight
  previousHeaderHeight = headerHeight
  if (!headerResized) {
    tucked.value = shouldTuckHeader({
      wide: isWide(),
      headerHeight,
      tucked: tucked.value,
      previousY,
      y,
    })
  }
  previousY = y
}

let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  shareHeaderHeight()
  previousY = window.scrollY
  previousHeaderHeight = header.value?.offsetHeight ?? 0
  window.addEventListener('scroll', followScroll, { passive: true })
  window.addEventListener('resize', shareHeaderHeight)
  if (typeof ResizeObserver !== 'undefined' && header.value) {
    resizeObserver = new ResizeObserver(shareHeaderHeight)
    resizeObserver.observe(header.value)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', followScroll)
  document.documentElement.classList.remove('header-tucked')
  window.removeEventListener('resize', shareHeaderHeight)
  resizeObserver?.disconnect()
})

function isWide(): boolean {
  return window.matchMedia?.(WIDE_SCREEN).matches ?? true
}
const menuOpen = ref(isWide())
/**
 * Smartphones: the header shows the cube, the name of the site, « ~/Cours » and a
 * button that unfolds a second line with the search, « Réviser », the theme
 * and the text size (asked by Timmy on 2026-12-04). Wider, the second line
 * is part of the first and the button is gone.
 */
const toolsOpen = ref(false)
/** Whether the side bar sits beside the page (wide screens) or in a drawer (small ones). */
const wide = ref(isWide())
const menuButton = useTemplateRef<HTMLButtonElement>('menuButton')
/** On small screens the drawer closes with the Escape key, and the focus goes back to the cube. */
function closeDrawerOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || wide.value || !menuOpen.value) return
  menuOpen.value = false
  menuButton.value?.focus()
}
onMounted(() => document.addEventListener('keydown', closeDrawerOnEscape))
/** While the drawer is open on a small screen, the page behind it does not scroll. */
watch(
  () => menuOpen.value && !wide.value,
  (locked) => document.documentElement.classList.toggle('menu-locked', locked),
  { immediate: true },
)
onBeforeUnmount(() => document.documentElement.classList.remove('menu-locked'))
onBeforeUnmount(() => document.removeEventListener('keydown', closeDrawerOnEscape))
/**
 * The cube turns green, like the « ~/ », once pressed: the side bar is then the other way
 * from how the page shows it at first. A second press, or a course chosen on a small
 * screen, gives the cube back its colours.
 */
const toggled = computed(() => menuOpen.value !== isWide())
const route = useRoute()
const router = useRouter()

/**
 * The « Réviser » button goes both ways: from a page A it opens « Réviser »;
 * on « Réviser », the same button leads back to A (the home page when
 * « Réviser » was opened first). Going back through the history when A is the
 * previous entry also gives A back its scroll position.
 */
const onReview = computed(() => route.path === REVIEW_ROUTE)
const pageBeforeReview = ref('/')
/** Exercises to do today, shown on the button (use case R2). */
const { dueCount, refresh: refreshDueCount } = useDueCount()
watch(() => route.path, refreshDueCount)
const reviewLabel = computed(() => {
  if (onReview.value) return 'Revenir à la page précédente'
  if (dueCount.value === 0) return 'Réviser'
  return `Réviser : ${dueCount.value} ${dueCount.value > 1 ? 'exercices' : 'exercice'} à refaire aujourd'hui`
})
watch(
  () => route.fullPath,
  (fullPath) => {
    if (route.path !== REVIEW_ROUTE) pageBeforeReview.value = fullPath
  },
  { immediate: true },
)
const reviewTarget = computed(() => (onReview.value ? pageBeforeReview.value : REVIEW_ROUTE))
function followReview(event: MouseEvent, navigate: (event?: MouseEvent) => unknown) {
  if (onReview.value && window.history.state?.back === pageBeforeReview.value) {
    event.preventDefault()
    router.back()
    return
  }
  void navigate(event)
}
watch(
  () => route.fullPath,
  () => {
    if (!isWide()) menuOpen.value = false
    toolsOpen.value = false
  },
)
/** Crossing the wide-screen width starts again from that width's own way. */
const wideScreen = window.matchMedia?.(WIDE_SCREEN)
function followScreenWidth() {
  wide.value = isWide()
  menuOpen.value = isWide()
}
onMounted(() => wideScreen?.addEventListener('change', followScreenWidth))
onBeforeUnmount(() => wideScreen?.removeEventListener('change', followScreenWidth))
watch(menuOpen, (open) => {
  if (open) tucked.value = false
})
</script>

<template>
  <div class="site-backdrop" aria-hidden="true"></div>
  <a class="skip-link" href="#contenu">Aller au contenu</a>
  <header ref="header" class="site-header" :class="{ tucked }" @focusin="tucked = false">
    <button
      type="button"
      ref="menuButton"
      class="menu-button"
      :class="{ toggled }"
      aria-controls="catalogue"
      :aria-expanded="menuOpen"
      aria-label="Menu des cours"
      @click="menuOpen = !menuOpen"
    >
      <SiteLogo />
    </button>
    <HeaderTabName />
    <button
      type="button"
      class="tools-button"
      aria-controls="outils"
      :aria-expanded="toolsOpen"
      aria-label="Outils : recherche, réviser, thème et taille du texte"
      title="Outils"
      @click="toolsOpen = !toolsOpen"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" class="tools-icon">
        <path d="m6 9 6 6 6-6" />
      </svg>
      <!-- On a phone, « Réviser » is folded in the tools: they carry its number until opened. -->
      <span v-if="dueCount > 0 && !toolsOpen" class="due-count" aria-hidden="true">{{
        dueCount
      }}</span>
    </button>
    <div id="outils" class="header-tools" :class="{ open: toolsOpen }">
      <RouterLink :to="SEARCH_ROUTE" class="search-link" aria-label="Recherche" title="Recherche">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" class="search-icon">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 5 5" />
        </svg>
      </RouterLink>
      <RouterLink v-slot="{ href, navigate }" :to="reviewTarget" custom>
        <a
          :href="href"
          class="search-link review-link"
          :class="{ 'on-review': onReview }"
          :aria-label="reviewLabel"
          :title="reviewLabel"
          @click="followReview($event, navigate)"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" class="search-icon">
            <path d="m5 12.5 4.5 4.5L19 7" />
          </svg>
          <span v-if="dueCount > 0" class="due-count" aria-hidden="true">{{ dueCount }}</span>
        </a>
      </RouterLink>
      <DisplaySettings />
    </div>
    <SiteName />
  </header>
  <div class="site-body" :class="{ 'without-sidebar': !menuOpen }">
    <aside id="catalogue" class="site-sidebar" :class="{ open: menuOpen }">
      <CatalogSidebar :due-count="dueCount" />
    </aside>
    <!-- Small screens: the page darkens behind the drawer, and a tap on it closes the drawer. -->
    <div
      v-if="menuOpen && !wide"
      class="drawer-backdrop"
      aria-hidden="true"
      @click="menuOpen = false"
    ></div>
    <div id="contenu" class="site-content" tabindex="-1">
      <RouterView />
      <footer class="site-footer">
        <SiteFooter />
      </footer>
    </div>
  </div>
  <SiteUpdates />
  <MarginDecor />
</template>

<style scoped>
/* Glow and grid behind the top of the page; they fade out before the text gets long. */
.site-backdrop {
  position: absolute;
  inset: 0 0 auto;
  z-index: -1;
  height: 36rem;
  pointer-events: none;
  background:
    radial-gradient(32rem 18rem at 80% -4rem, var(--color-glow-accent), transparent 70%),
    radial-gradient(26rem 16rem at 15% 0, var(--color-glow-violet), transparent 70%),
    linear-gradient(var(--color-grid) 1px, transparent 1px) 0 0 / 100% 2.5rem,
    linear-gradient(90deg, var(--color-grid) 1px, transparent 1px) 0 0 / 2.5rem 100%;
  mask-image: linear-gradient(#000 0, #000 14rem, transparent 100%);
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 10;
  /* Frosted glass: the text passing under the header melts into a haze. */
  background: color-mix(in srgb, var(--color-background) 72%, transparent);
  backdrop-filter: blur(16px);
  display: flex;
  flex-wrap: nowrap;
  gap: 0.75rem;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--color-border);
  /* Same motion as the reading bar of a course (CoursePage.vue). */
  transition: transform var(--header-motion);
}

/* Small screens: slid out of sight while the reader scrolls down. */
.site-header.tucked {
  transform: translateY(-100%);
}

@media (prefers-reduced-motion: reduce) {
  .site-header {
    transition: none;
  }
}

.site-header :deep(.display-settings) {
  margin-inline-start: auto;
}

.search-link {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 1px solid color-mix(in srgb, var(--color-accent) 45%, transparent);
  border-radius: 0.6rem;
  background: color-mix(in srgb, var(--color-surface) 70%, transparent);
  color: var(--color-accent);
  text-decoration: none;
  box-shadow: 0 0 1rem color-mix(in srgb, var(--color-accent) 30%, transparent);
}

.search-link:hover,
.search-link[aria-current='page'],
.review-link.on-review {
  border-color: var(--color-accent);
  box-shadow: 0 0 1.25rem color-mix(in srgb, var(--color-accent) 50%, transparent);
}

/* « Réviser » (3): the same button, in the green of « $ réviser ». */
.review-link {
  --color-accent: var(--color-green);
}

/* Number of exercises to do today, on the corner of the button. */
.review-link,
.tools-button {
  position: relative;
}

.due-count {
  position: absolute;
  top: -0.4rem;
  right: -0.4rem;
  box-sizing: border-box;
  min-width: 1.2rem;
  padding: 0 0.3rem;
  border-radius: 0.6rem;
  background: var(--color-green);
  color: var(--color-background);
  font: 700 0.72rem/1.2rem var(--font-code);
  text-align: center;
}

.search-icon {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.25;
  stroke-linecap: round;
}

/* The cube: 32 px, in a 44 px target easy to reach with a finger, set apart from « ~/Tous les cours ». */
.menu-button {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-inline: -0.375rem 0.25rem;
  padding: 0;
  border: none;
  border-radius: 0.6rem;
  background: none;
  cursor: pointer;
  /* No grey or blue square behind the cube when tapped on a phone. */
  -webkit-tap-highlight-color: transparent;
}

.menu-button.toggled :deep(.from),
.menu-button.toggled :deep(.to) {
  stop-color: var(--color-green);
}

.menu-button :deep(svg) {
  width: 2rem;
  height: 2rem;
}

.menu-button:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.site-sidebar {
  padding: 0 1rem 1rem;
}

/* Small screens: a drawer that slides in from the left, under the header, over the darkened page. */
@media (max-width: 63.99rem) {
  .site-sidebar {
    position: fixed;
    top: var(--header-height, 0px);
    bottom: 0;
    left: 0;
    z-index: 9;
    box-sizing: border-box;
    width: min(20rem, 85vw);
    padding-bottom: 1.5rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-inline-end: 1px solid var(--color-border);
    background: var(--color-background);
    box-shadow: 0.5rem 0 2rem rgb(0 0 0 / 35%);
    transform: translateX(-100%);
    visibility: hidden;
    transition:
      transform 0.25s ease,
      visibility 0.25s;
  }

  .site-sidebar.open {
    transform: none;
    visibility: visible;
  }

  .drawer-backdrop {
    position: fixed;
    inset: var(--header-height, 0px) 0 0;
    z-index: 8;
    background: rgb(0 0 0 / 45%);
  }
}

/* Smartphones: the drawer takes the whole width. */
@media (max-width: 39.99rem) {
  .site-sidebar {
    width: 100%;
    border-inline-end: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-sidebar {
    transition: none;
  }
}

.site-content {
  min-width: 0;
}

.site-content:focus {
  outline: none;
}

/* Visible only when reached with the keyboard (2-7). */
.skip-link {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
  z-index: 10;
  padding: 0.5rem 1rem;
  background: var(--color-surface);
  transform: translateY(-200%);
}

.skip-link:focus {
  transform: none;
}

.site-footer {
  max-width: 66rem;
  margin: 3rem auto 0;
  padding: 0 1rem 1.5rem;
}

/* Smartphones: a little less room around each item, so that it all stays on one line from 360 px. */
@media (max-width: 29.99rem) {
  .site-header {
    gap: 0.5rem;
    padding-inline: 0.625rem;
  }

  .search-link {
    width: 2.25rem;
    height: 2.25rem;
  }
}

/* The unfolding button, and the tools inside the header line, wider than a smartphone. */
.tools-button {
  display: none;
}

.header-tools {
  display: contents;
}

/*
 * Smartphones: two lines. The first holds the cube, the name of the site,
 * « ~/Cours » and the unfolding button; the second, shown on demand, the
 * search, « Réviser », the theme and the text size.
 */
@media (max-width: 39.99rem) {
  .site-header {
    flex-wrap: wrap;
    row-gap: 0.6rem;
  }

  .menu-button {
    order: 1;
  }

  .site-header :deep(.site-name) {
    order: 2;
    flex: 0 1 auto;
  }

  .site-header :deep(.home-link) {
    order: 3;
  }

  .tools-button {
    order: 4;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--color-border);
    border-radius: 0.6rem;
    background: color-mix(in srgb, var(--color-surface) 70%, transparent);
    color: var(--color-text);
    cursor: pointer;
  }

  .tools-button[aria-expanded='true'] {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .tools-icon {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.25;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: transform 0.2s ease;
  }

  .tools-button[aria-expanded='true'] .tools-icon {
    transform: rotate(180deg);
  }

  .header-tools {
    order: 5;
    display: none;
    flex-basis: 100%;
    gap: 0.6rem;
    align-items: center;
    padding-top: 0.6rem;
    border-top: 1px solid var(--color-border);
  }

  .header-tools.open {
    display: flex;
  }
}

@media (max-width: 39.99rem) and (prefers-reduced-motion: reduce) {
  .tools-icon {
    transition: none;
  }
}

/* Wide screens: the side bar stays beside the page, unless the cube hid it. */
@media (min-width: 64rem) {
  .site-body {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
  }

  .site-body.without-sidebar {
    grid-template-columns: minmax(0, 1fr);
  }

  .site-sidebar {
    display: none;
  }

  .site-sidebar.open {
    display: block;
    position: sticky;
    top: var(--header-height, 0px);
    align-self: start;
    max-height: calc(100vh - var(--header-height, 0px));
    overflow-y: auto;
    border-bottom: none;
    border-inline-end: 1px solid var(--color-border);
  }
}
</style>
