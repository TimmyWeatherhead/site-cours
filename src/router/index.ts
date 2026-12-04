import { createRouter, createWebHistory } from 'vue-router'
import {
  COURSE_ROUTE,
  LEGAL_ROUTE,
  REVIEW_ROUTE,
  SEARCH_ROUTE,
  SUBJECT_ROUTE,
} from '../catalog/application/contentPaths.ts'
import { searchFromAddress } from '../catalog/ui/searchAddress.ts'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // A new page starts at the top; a section (#anchor) is reached by the course page once loaded.
  scrollBehavior: (to, _from, savedPosition) =>
    savedPosition ?? (to.hash === '' ? { top: 0 } : false),
  routes: [
    { path: '/', name: 'home', component: () => import('../catalog/ui/HomePage.vue') },
    {
      path: `${SUBJECT_ROUTE}/:subject`,
      name: 'subject',
      component: () => import('../catalog/ui/HomePage.vue'),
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
