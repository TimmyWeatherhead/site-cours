<script setup lang="ts">
/**
 * Frame of the site (use case N5): the header, with the name of the site and
 * the display settings, the four entries of the site, in the header of a
 * computer and at the bottom of a smaller screen, the current page and the
 * credits of the courses (V16). The pages of the courses also have the catalog
 * side bar (V01): beside the text on wide screens, in a drawer on small ones,
 * where it closes once a page is chosen.
 */
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import DisplaySettings from './app/display/DisplaySettings.vue'
import CatalogSidebar from './catalog/ui/CatalogSidebar.vue'
import SiteName from './app/header/SiteName.vue'
import SiteFooter from './catalog/ui/SiteFooter.vue'
import MainNav from './navigation/ui/MainNav.vue'
import SiteUpdates from './updates/ui/SiteUpdates.vue'
import MarginDecor from './decor/ui/MarginDecor.vue'
import { COURSE_ROUTE } from './catalog/application/contentPaths.ts'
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
  /* When the header grows or shrinks (a text size chosen in it),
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
const route = useRoute()
/** The side bar is for the pages of the courses only (chosen by Timmy on 2026-12-27). */
const onCourse = computed(() => route.path.startsWith(`${COURSE_ROUTE}/`))
const menuOpen = ref(isWide())
const menuShown = computed(() => onCourse.value && menuOpen.value)
/** Whether the side bar sits beside the page (wide screens) or in a drawer (small ones). */
const wide = ref(isWide())
const menuButton = useTemplateRef<HTMLButtonElement>('menuButton')
/** On small screens the drawer closes with the Escape key, and the focus goes back to its button. */
function closeDrawerOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || wide.value || !menuShown.value) return
  menuOpen.value = false
  menuButton.value?.focus()
}
onMounted(() => document.addEventListener('keydown', closeDrawerOnEscape))
/** While the drawer is open on a small screen, the page behind it does not scroll. */
watch(
  () => menuShown.value && !wide.value,
  (locked) => document.documentElement.classList.toggle('menu-locked', locked),
  { immediate: true },
)
onBeforeUnmount(() => document.documentElement.classList.remove('menu-locked'))
onBeforeUnmount(() => document.removeEventListener('keydown', closeDrawerOnEscape))
/** Exercises to do again today, shown on « Réviser » (use case R2). */
const { dueCount, refresh: refreshDueCount } = useDueCount()
watch(() => route.path, refreshDueCount)
watch(
  () => route.fullPath,
  () => {
    if (!isWide()) menuOpen.value = false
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
  <a class="skip-link" href="#contenu">Aller au contenu</a>
  <header ref="header" class="site-header" :class="{ tucked }" @focusin="tucked = false">
    <button
      v-if="onCourse"
      ref="menuButton"
      type="button"
      class="menu-button"
      aria-controls="catalogue"
      :aria-expanded="menuOpen"
      aria-label="Menu des cours"
      title="Menu des cours"
      @click="menuOpen = !menuOpen"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
        <path d="M4 6h16M4 12h16M4 18h10" />
      </svg>
    </button>
    <SiteName />
    <MainNav v-if="wide" :due-count="dueCount" />
    <DisplaySettings />
  </header>
  <div class="site-body" :class="{ 'without-sidebar': !menuShown }">
    <aside v-if="onCourse" id="catalogue" class="site-sidebar" :class="{ open: menuOpen }">
      <CatalogSidebar />
    </aside>
    <!-- Small screens: the page darkens behind the drawer, and a tap on it closes the drawer. -->
    <div
      v-if="menuShown && !wide"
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
  <MainNav v-if="!wide" bar :due-count="dueCount" :tucked="tucked" @focusin="tucked = false" />
  <SiteUpdates />
  <MarginDecor />
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--color-background);
  display: flex;
  flex-wrap: nowrap;
  gap: 1.375rem;
  align-items: center;
  min-height: 3.75rem;
  box-sizing: border-box;
  /* The name and the entries stay above the column of the pages, as on Timmy's home page. */
  padding: 0.375rem calc(max(1rem, 2.4vw) + max(0px, (100% - var(--page-width)) / 2));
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

.site-header :deep(.site-name) {
  margin-inline-end: auto;
}

.menu-button {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-inline: -0.5rem -0.625rem;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-text);
  cursor: pointer;
}

.menu-button svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.site-sidebar {
  padding: 0 1rem 1rem;
  background: var(--color-background);
}

/* Small screens: a drawer that slides in from the left, under the header, over the darkened page. */
@media (max-width: 63.99rem) {
  .site-sidebar {
    position: fixed;
    top: var(--header-height, 0px);
    bottom: var(--bottom-bar);
    left: 0;
    z-index: 9;
    box-sizing: border-box;
    width: min(20rem, 85vw);
    padding-bottom: 1.5rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-inline-end: 1px solid var(--color-border);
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
    inset: var(--header-height, 0px) 0 var(--bottom-bar);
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

/* The footer waits for its page, instead of showing alone at the top for an instant. */
.site-content:not(:has(> main)) .site-footer {
  visibility: hidden;
}

.site-footer {
  max-width: 66rem;
  margin: 3rem auto 0;
  padding: 0 1rem calc(1.5rem + var(--bottom-bar));
}

/* Smartphones: a little less room around each item, so that it all stays on one line from 360 px. */
@media (max-width: 29.99rem) {
  .site-header {
    gap: 0.75rem;
  }
}

/* Room beside the column: the button of the menu sits there and does not push the name. */
@media (min-width: 87.5rem) {
  .menu-button {
    position: absolute;
    left: 1rem;
    margin-inline: 0;
  }
}

/* Wide screens: the side bar stays beside the page, unless its button hid it. */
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
    /* Over the coloured path of the course, which crosses the page (CoursePage.vue). */
    z-index: 1;
    top: var(--header-height, 0px);
    align-self: start;
    max-height: calc(100vh - var(--header-height, 0px));
    overflow-y: auto;
    border-bottom: none;
    border-inline-end: 1px solid var(--color-border);
  }
}
</style>
