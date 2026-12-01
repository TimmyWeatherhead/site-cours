import { createRouter, createWebHistory } from 'vue-router'
import { COURSE_ROUTE } from '../catalog/application/contentPaths.ts'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: () => import('../catalog/ui/HomePage.vue') },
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
