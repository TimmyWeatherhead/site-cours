import { createRouter, createWebHistory } from 'vue-router'
import { COURSE_ROUTE, SEARCH_ROUTE } from '../catalog/application/contentPaths.ts'
import { searchFromAddress } from '../catalog/ui/searchAddress.ts'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // A new page starts at the top; a section (#anchor) is reached by the course page once loaded.
  scrollBehavior: (to, _from, savedPosition) =>
    savedPosition ?? (to.hash === '' ? { top: 0 } : false),
  routes: [
    { path: '/', name: 'home', component: () => import('../catalog/ui/HomePage.vue') },
    {
      path: SEARCH_ROUTE,
      name: 'search',
      component: () => import('../catalog/ui/SearchPage.vue'),
      props: (route) => searchFromAddress(route.query),
    },
    {
      // The id holds slashes: /cours/informatique/python/poo.
      path: `${COURSE_ROUTE}/:id(.*)`,
      name: 'course',
      component: () => import('../catalog/ui/CoursePage.vue'),
      props: true,
    },
  ],
})

export default router
