<script setup lang="ts">
/**
 * The plan of the page « Cours » (use case N1): one coloured cell per subject,
 * all the larger as it holds more courses. The cells glide to their new place
 * when another school year is chosen (N2).
 */
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import type { SubjectDocument } from '../../catalog/application/contentDocuments.ts'
import { countCourses } from '../../catalog/application/filterCatalog.ts'
import { drawCoursePlan, type PlanFrame } from '../../catalog/domain/coursePlan.ts'

const props = defineProps<{
  subjects: readonly SubjectDocument[]
  addressOf: (subjectId: string) => RouteLocationRaw
}>()

/** A phone, until the plan is measured. */
const frame = ref<PlanFrame>({ width: 360, height: 480 })
const plan = useTemplateRef<HTMLElement>('plan')
function measure() {
  const { clientWidth: width = 0, clientHeight: height = 0 } = plan.value ?? {}
  if (width > 0 && height > 0) frame.value = { width, height }
}
let observer: ResizeObserver | undefined
onMounted(() => {
  measure()
  if (typeof ResizeObserver === 'undefined' || !plan.value) return
  observer = new ResizeObserver(measure)
  observer.observe(plan.value)
})
onBeforeUnmount(() => observer?.disconnect())

/** Only another school year moves the cells: the page opens with the plan already in place. */
const gliding = ref(false)
watch(
  () => props.subjects,
  () => (gliding.value = true),
)

const share = (value: number) => `${value * 100}%`
const cells = computed(() =>
  drawCoursePlan(
    props.subjects.map((subject) => ({
      id: subject.id,
      name: subject.name,
      courseCount: countCourses(subject),
    })),
    frame.value,
  ).map(({ subject, left, top, width, height }) => ({
    subject,
    place: { left: share(left), top: share(top), width: share(width), height: share(height) },
  })),
)
</script>

<template>
  <ul ref="plan" class="course-plan" :class="{ gliding }" aria-label="Matières">
    <li
      v-for="{ subject, place } in cells"
      :key="subject.id"
      class="cell"
      :style="place"
      :data-subject="subject.id"
    >
      <RouterLink :to="addressOf(subject.id)">
        <span class="cell-name">{{ subject.name }}</span>
        <span class="cell-count"
          >{{ subject.courseCount }}<span class="visually-hidden"> cours</span></span
        >
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped>
.course-plan {
  position: relative;
  height: clamp(20rem, calc(100svh - 21rem), 36rem);
  margin: 0 -3px 0 0;
  padding: 0;
  list-style: none;
}

.cell {
  position: absolute;
  box-sizing: border-box;
  padding: 0 3px 3px 0;
  container-type: size;
}

.gliding .cell {
  transition:
    left 0.35s,
    top 0.35s,
    width 0.35s,
    height 0.35s;
}

.cell a {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: min(0.75rem, 9cqb) min(0.875rem, 7cqi);
  overflow: hidden;
  background: var(--tint);
  color: var(--color-background);
  text-decoration: none;
}

.cell a:hover .cell-name {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.cell a:focus-visible {
  outline: 3px solid var(--color-background);
  outline-offset: -7px;
}

.cell-name {
  font-size: clamp(12px, min(10cqi, 20cqb), 1.3125rem);
  font-weight: 650;
  line-height: 1.2;
}

.cell-count {
  position: relative;
  font-size: clamp(15px, min(16cqi, 28cqb), 2.875rem);
  font-weight: 300;
  line-height: 1;
}

@container (max-height: 76px) {
  .cell a {
    flex-direction: row;
    gap: 4px;
    align-items: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .gliding .cell {
    transition: none;
  }
}
</style>
