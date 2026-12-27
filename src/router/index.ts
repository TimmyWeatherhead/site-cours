import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import {
  CAREERS_ROUTE,
  COURSE_ROUTE,
  GRADE_ROUTE,
  PATHS_ROUTE,
  PROJECT_MAP_ROUTE,
  LEGAL_ROUTE,
  REVIEW_ROUTE,
  SEARCH_ROUTE,
  SUBJECT_ROUTE,
  TRAINING_ROUTE,
} from '../catalog/application/contentPaths.ts'
import { SITE_SETTINGS } from '../config/application/siteSettings.ts'
import { searchFromAddress } from '../catalog/ui/searchAddress.ts'
import { waitUntilReachable } from './savedScroll.ts'

/** The « Métiers » page, which the admin may switch off (config/site.json). */
const CAREERS_PAGE: RouteRecordRaw = {
  path: CAREERS_ROUTE,
  name: 'careers',
  component: () => import('../careers/ui/CareersPage.vue'),
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // A new page starts at the top; a section (#anchor) is reached by the course page once loaded;
  // going back returns to the saved position once the page has loaded enough text to reach it.
  scrollBehavior: async (to, from, savedPosition) => {
    if (savedPosition) {
      await waitUntilReachable(savedPosition.top)
      return savedPosition
    }
    // A choice kept in the address of the same page leaves the visitor where they are.
    if (to.meta.keepsScroll && to.path === from.path) return false
    return to.hash === '' ? { top: 0 } : false
  },
  routes: [
    { path: '/', name: 'home', component: () => import('../app/courses/CoursesPage.vue') },
    {
      path: PATHS_ROUTE,
      name: 'paths',
      component: () => import('../catalog/ui/PathsPage.vue'),
    },
    ...(SITE_SETTINGS.careers ? [CAREERS_PAGE] : []),
    {
      path: PROJECT_MAP_ROUTE,
      name: 'project-map',
      component: () => import('../projectMap/ui/ProjectMapPage.vue'),
      meta: { keepsScroll: true },
    },
    {
      path: `${SUBJECT_ROUTE}/:subject`,
      name: 'subject',
      component: () => import('../app/subject/SubjectPage.vue'),
      props: true,
      meta: { keepsScroll: true },
    },
    {
      path: `${GRADE_ROUTE}/:grade`,
      name: 'grade',
      component: () => import('../app/courses/CoursesPage.vue'),
      props: true,
    },
    {
      path: SEARCH_ROUTE,
      name: 'search',
      component: () => import('../catalog/ui/SearchPage.vue'),
      props: (route) => searchFromAddress(route.query),
    },
    {
      path: REVIEW_ROUTE,
      name: 'review',
      component: () => import('../app/review/ReviewPage.vue'),
    },
    {
      path: TRAINING_ROUTE,
      name: 'training',
      component: () => import('../app/training/TrainingPage.vue'),
    },
    {
      path: LEGAL_ROUTE,
      name: 'legal',
      component: () => import('../app/legal/LegalPage.vue'),
    },
    {
      // The id holds slashes: /cours/informatique/python/poo.
      path: `${COURSE_ROUTE}/:id(.*)`,
      name: 'course',
      component: () => import('../catalog/ui/CoursePage.vue'),
      props: true,
    },
    {
      // Any other address: GitHub Pages serves the app there too (404.html).
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../app/errors/NotFoundPage.vue'),
      props: (route) => ({ path: route.path }),
    },
  ],
})

export default router
