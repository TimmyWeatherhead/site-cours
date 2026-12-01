<script setup lang="ts">
/**
 * Frame of the site: header (all courses, search, catalog menu, display settings),
 * catalog side bar (V01), the current page and the credits of the courses (V16). On small screens the side bar
 * is hidden behind the « Menu » button and closes once a page is chosen.
 */
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import DisplaySettings from './app/display/DisplaySettings.vue'
import CatalogSidebar from './catalog/ui/CatalogSidebar.vue'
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
    wide: window.matchMedia?.(WIDE_SCREEN).matches ?? true,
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

const menuOpen = ref(false)
const route = useRoute()
watch(
  () => route.fullPath,
  () => (menuOpen.value = false),
)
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
      aria-controls="catalogue"
      :aria-expanded="menuOpen"
      @click="menuOpen = !menuOpen"
    >
      Menu
    </button>
    <span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span>
    <RouterLink to="/" class="home-link"
      ><span aria-hidden="true">~/</span>Tous les cours</RouterLink
    >
    <RouterLink :to="SEARCH_ROUTE" class="search-link">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" class="search-icon">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5 5" />
      </svg>
      Recherche
    </RouterLink>
    <DisplaySettings />
  </header>
  <div class="site-body">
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
  flex-wrap: wrap;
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

.window-dots {
  display: inline-flex;
  gap: 0.35rem;
}

/* On a phone, the room goes to the search button. */
@media (max-width: 40rem) {
  .window-dots {
    display: none;
  }
}

.window-dots i {
  width: 0.7rem;
  height: 0.7rem;
  border-radius: 50%;
  background: var(--color-pink);
}

.window-dots i:nth-child(2) {
  background: var(--color-yellow);
}

.window-dots i:nth-child(3) {
  background: var(--color-green);
}

.home-link {
  color: var(--color-text);
  font-weight: 700;
  text-decoration: none;
}

.home-link:hover {
  color: var(--color-accent);
}

.home-link span {
  color: var(--color-green);
  font-family: var(--font-code);
  font-weight: 500;
}

.site-header :deep(.display-settings) {
  margin-inline-start: auto;
}

.search-link {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  padding: 0.25rem 0.75rem;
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

.menu-button {
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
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

/* Wide screens: the side bar stays beside the page and the menu button goes. */
@media (min-width: 64rem) {
  .menu-button {
    display: none;
  }

  .site-body {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
  }

  .site-sidebar {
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
