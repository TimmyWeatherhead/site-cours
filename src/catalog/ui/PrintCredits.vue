<script setup lang="ts">
/**
 * The credits of a printed course (asked by Timmy on 2026-12-04, « A + B »):
 * a box at the end of the course, shown on paper only, and the footer of
 * every printed page (title, author, licence, page number, site address).
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { openDemonstrations } from './demonstrations.ts'
import { openSolutions } from './solutions.ts'
import MakerCredit from '../../app/maker/MakerCredit.vue'
import { licenceMeaning, pageMarginRules } from '../../app/print/printCredits.ts'
import { usePrintMargins } from '../../app/print/usePrintMargins.ts'
import { browseCatalog } from '../application/browseCatalog.ts'
import { licenceUrl } from '../domain/licenceUrl.ts'
import { useContentRepository } from './contentRepository.ts'

const props = defineProps<{
  title: string
  /** ISO 8601 date of the last change of the course, when known. */
  updatedAt?: string | null
}>()

const author = ref<string | null>(null)
const licence = ref<string | null>(null)
browseCatalog(useContentRepository()).then(
  (result) => {
    if (result.status !== 'found') return
    author.value = result.catalog.author?.trim() || null
    licence.value = result.catalog.licence?.trim() || null
  },
  () => {},
)

const SITE_BASE = import.meta.env.BASE_URL
const site = `${window.location.host}${SITE_BASE.replace(/\/$/, '')}`
/** The address of this course, without the part after « # ». */
const address = ref(`${window.location.origin}${window.location.pathname}`)

const longDate = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const versionDate = computed(() => {
  const day = props.updatedAt?.slice(0, 10)
  return day && !Number.isNaN(Date.parse(day))
    ? new Intl.DateTimeFormat('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(day))
    : null
})
const printedOn = ref(longDate.format(new Date()))
function beforePrint() {
  // A diagram waits until it is near the screen: on paper, all of them are needed.
  document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((image) => {
    image.loading = 'eager'
  })
  openDemonstrations(document)
  openSolutions(document)
  printedOn.value = longDate.format(new Date())
  address.value = `${window.location.origin}${window.location.pathname}`
}
onMounted(() => window.addEventListener('beforeprint', beforePrint))
onBeforeUnmount(() => window.removeEventListener('beforeprint', beforePrint))

const licenceLink = computed(() => (licence.value ? licenceUrl(licence.value) : null))
const meaning = computed(() => (licence.value ? licenceMeaning(licence.value) : null))

usePrintMargins(
  computed(() =>
    pageMarginRules({ title: props.title, author: author.value, licence: licence.value, site }),
  ),
)
</script>

<template>
  <aside class="print-credits" aria-hidden="true">
    <p class="print-credits-title">{{ title }}</p>
    <p v-if="author || licence">
      <template v-if="author"
        >Auteur : <strong>{{ author }}</strong></template
      >
      <template v-if="author && licence"> · </template>
      <template v-if="licence"
        >Licence <strong>{{ licence }}</strong><template v-if="licenceLink">
          ({{ licenceLink }})</template
        ></template
      ><template v-if="meaning"> : {{ meaning }}</template>
    </p>
    <p>
      <template v-if="versionDate">Version du {{ versionDate }} · </template>imprimé le
      {{ printedOn }}
    </p>
    <p>Version en ligne, à jour : {{ address }}</p>
    <MakerCredit />
  </aside>
</template>

<style scoped>
.print-credits {
  display: none;
}

@media print {
  .print-credits {
    display: block;
    margin-top: 2rem;
    padding: 0.8rem 1rem;
    border: 1px solid var(--color-border);
    border-radius: 6px;
    font-size: 9.5pt;
    color: var(--color-muted);
    break-inside: avoid;
  }

  .print-credits p {
    margin: 0.15rem 0;
    word-break: break-word;
  }

  .print-credits-title {
    color: var(--color-text);
    font-weight: 700;
  }
}
</style>
