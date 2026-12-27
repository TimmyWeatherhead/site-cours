import { createApp } from 'vue'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import '@fontsource/silkscreen/400.css'
import '@fontsource/rock-salt/latin-400.css'
import 'katex/dist/katex.min.css'
import './app/styles/base.css'
import './app/styles/syntax.css'
import './app/styles/print.css'
import './app/printing/printing.css'
import './reading/ui/readingLevels.css'
import './reading/ui/readingChoice.css'
import './sources/ui/officialSources.css'
import './protection/ui/copyNotice.css'
import App from './App.vue'
import { animateFavicon } from './app/favicon/animateFavicon.ts'
import { createCourseSearch } from './catalog/application/searchCourses.ts'
import { contentRepositoryKey } from './catalog/ui/contentRepository.ts'
import { courseSearchKey, type CourseSearch } from './catalog/ui/courseSearch.ts'
import { createHttpContentRepository } from './catalog/infrastructure/http/httpContentRepository.ts'
import { listenForInstall, startOffline } from './app/offline/offline.ts'
import { readingGuideSourceKey } from './reading/ui/readingGuideSource.ts'
import { careerGuideSourceKey } from './careers/ui/careerGuideSource.ts'
import type { ProjectMapSource } from './projectMap/application/ports/projectMapSource.ts'
import { browserProjectProgressStore } from './projectMap/infrastructure/browserProjectProgressStore.ts'
import {
  projectMapSourceKey,
  projectProgressStoreKey,
} from './projectMap/ui/projectMapDependencies.ts'
import { CONTENT_FOLDER } from './catalog/application/contentDocuments.ts'
import { createHttpExerciseIndexSource } from './exercises/infrastructure/httpExerciseIndexSource.ts'
import { browserTrainingStore } from './exercises/infrastructure/browserTrainingStore.ts'
import { exerciseIndexSourceKey, trainingStoreKey } from './app/training/trainingDependencies.ts'
import router from './router/index.ts'
import { pageIsReady, softenArrival, softenPageChanges } from './router/softPageChange.ts'
import { lockPrinting } from './app/printing/printingLock.ts'
import { startCopyProtection } from './protection/ui/startCopyProtection.ts'

const app = createApp(App)
const content = createHttpContentRepository(import.meta.env.BASE_URL)

// The search engine is downloaded at the first search only.
let search: Promise<CourseSearch> | undefined
const courseSearch: CourseSearch = async (query, filters) => {
  // A failed download is forgotten, so that « Réessayer » downloads it again.
  search ??= import('./catalog/infrastructure/search/miniSearchTextSearch.ts').then(
    ({ createMiniSearchTextSearch }) =>
      createCourseSearch({
        repository: content,
        source: content,
        createTextSearch: createMiniSearchTextSearch,
      }),
    (error: unknown) => {
      search = undefined
      throw error
    },
  )
  return (await search)(query, filters)
}

// The map of a project is downloaded when its page is opened.
const projectMapSource: ProjectMapSource = {
  loadProjectMap: async () =>
    (await import('./projectMap/infrastructure/projectMapFile.ts')).projectMap,
}

const ready = () => pageIsReady(document)
softenPageChanges(router, document, ready)
softenArrival(
  window,
  () =>
    document
      .getAnimations()
      .filter(({ effect }) =>
        (effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition'),
      ),
  ready,
)

app.use(router)
app.provide(contentRepositoryKey, content)
app.provide(courseSearchKey, courseSearch)
app.provide(readingGuideSourceKey, content)
app.provide(careerGuideSourceKey, content)
app.provide(
  exerciseIndexSourceKey,
  createHttpExerciseIndexSource(`${import.meta.env.BASE_URL}${CONTENT_FOLDER}/`),
)
app.provide(
  trainingStoreKey,
  browserTrainingStore(
    () => window.localStorage,
    () => window.sessionStorage,
  ),
)
app.provide(projectMapSourceKey, projectMapSource)
app.provide(
  projectProgressStoreKey,
  browserProjectProgressStore(() => window.localStorage),
)

app.mount('#app')
lockPrinting(window)
startCopyProtection(document, content)

const tabIcon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
if (tabIcon) animateFavicon(tabIcon, import.meta.env.BASE_URL)

// Offline reading (point 5): the service worker exists only in the built site.
listenForInstall()
if (import.meta.env.PROD) {
  window.addEventListener(
    'load',
    async () => {
      if (!(await startOffline(import.meta.env.BASE_URL))) return
      // Every page and the search engine are loaded once now, so they are kept for offline use.
      for (const route of router.getRoutes()) {
        const component = route.components?.default
        if (typeof component === 'function') void (component as () => Promise<unknown>)()
      }
      void import('./catalog/infrastructure/search/miniSearchTextSearch.ts')
      void projectMapSource.loadProjectMap()
    },
    { once: true },
  )
}
