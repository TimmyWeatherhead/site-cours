<script setup lang="ts">
/**
 * Frame of the site: header (all courses, search, catalog menu, display settings),
 * catalog side bar (V01), the current page and the credits of the courses (V16). The animated cube opens and
 * closes the side bar: shown at first on wide screens, hidden at first on small ones, where it also closes
 * once a page is chosen. The header always stays on one line.
 */
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import DisplaySettings from './app/display/DisplaySettings.vue'
import SiteLogo from './app/header/SiteLogo.vue'
import CatalogSidebar from './catalog/ui/CatalogSidebar.vue'
import SiteAuthor from './catalog/ui/SiteAuthor.vue'
import SiteCredits from './catalog/ui/SiteCredits.vue'
import { SEARCH_ROUTE } from './catalog/application/contentPaths.ts'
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
let previousY = 0
function followScroll() {
  const y = window.scrollY
  tucked.value = shouldTuckHeader({
    wide: isWide(),
    headerHeight: header.value?.offsetHeight ?? 0,
    tucked: tucked.value,
    previousY,
    y,
  })
  previousY = y
}

let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  shareHeaderHeight()
  previousY = window.scrollY
  window.addEventListener('scroll', followScroll, { passive: true })
  window.addEventListener('resize', shareHeaderHeight)
  if (typeof ResizeObserver !== 'undefined' && header.value) {
    resizeObserver = new ResizeObserver(shareHeaderHeight)
    resizeObserver.observe(header.value)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', followScroll)
  window.removeEventListener('resize', shareHeaderHeight)
  resizeObserver?.disconnect()
})

function isWide(): boolean {
  return window.matchMedia?.(WIDE_SCREEN).matches ?? true
}
const menuOpen = ref(isWide())
/** The cube turns green while it is pressed (finger, mouse, Space or Enter), like the « ~/ ». */
const pressed = ref(false)
function pressWithKey(event: KeyboardEvent, down: boolean) {
  if (event.key === ' ' || event.key === 'Enter') pressed.value = down
}
const route = useRoute()
watch(
  () => route.fullPath,
  () => {
    if (!isWide()) menuOpen.value = false
  },
)
/** Crossing the wide-screen width starts again from that width's own way. */
const wideScreen = window.matchMedia?.(WIDE_SCREEN)
function followScreenWidth() {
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
      class="menu-button"
      :class="{ pressed }"
      aria-controls="catalogue"
      :aria-expanded="menuOpen"
      aria-label="Menu des cours"
      @click="menuOpen = !menuOpen"
      @pointerdown="pressed = true"
      @pointerup="pressed = false"
      @pointerleave="pressed = false"
      @pointercancel="pressed = false"
      @keydown="pressWithKey($event, true)"
      @keyup="pressWithKey($event, false)"
      @blur="pressed = false"
    >
      <SiteLogo />
    </button>
    <RouterLink to="/" class="home-link"
      ><span class="prompt" aria-hidden="true">~/</span
      ><span class="words-long">Tous les cours</span
      ><span class="words-short">Cours</span></RouterLink
    >
    <RouterLink :to="SEARCH_ROUTE" class="search-link" aria-label="Recherche" title="Recherche">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" class="search-icon">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5 5" />
      </svg>
    </RouterLink>
    <SiteAuthor />
    <DisplaySettings />
  </header>
  <div class="site-body" :class="{ 'without-sidebar': !menuOpen }">
    <aside id="catalogue" class="site-sidebar" :class="{ open: menuOpen }">
      <CatalogSidebar />
    </aside>
    <div id="contenu" class="site-content" tabindex="-1">
      <RouterView />
      <footer class="site-footer">
        <SiteCredits />
      </footer>
    </div>
  </div>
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
  transition: transform 0.25s ease;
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

.home-link {
  display: inline-flex;
  align-items: center;
  color: var(--color-text);
  font-weight: 700;
  text-decoration: none;
}

.home-link:hover {
  color: var(--color-accent);
}

.home-link {
  min-width: 0;
  white-space: nowrap;
}

.home-link .prompt {
  color: var(--color-green);
  font-family: var(--font-code);
  font-weight: 500;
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
.search-link[aria-current='page'] {
  border-color: var(--color-accent);
  box-shadow: 0 0 1.25rem color-mix(in srgb, var(--color-accent) 50%, transparent);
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
}

.menu-button.pressed :deep(.from),
.menu-button.pressed :deep(.to) {
  stop-color: var(--color-green);
}

.menu-button.pressed :deep(.site-logo) {
  filter: drop-shadow(0 0 0.35rem color-mix(in srgb, var(--color-green) 55%, transparent));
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
  display: none;
  padding: 0 1rem 1rem;
  border-bottom: 1px solid var(--color-border);
}

.site-sidebar.open {
  display: block;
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
  margin: 2rem auto 0;
  padding: 1rem;
  border-top: 1px solid var(--color-border);
}

.words-short {
  display: none;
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

/* Narrower than the narrowest common smartphone (360 px): « ~/Cours ». */
@media (max-width: 22.49rem) {
  .words-long {
    display: none;
  }

  .words-short {
    display: inline;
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

  .site-sidebar.open {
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
