<script setup lang="ts">
/** First the domain, then the kind of project; and what this kind changes on the map. */
import { computed, ref, watch } from 'vue'
import { differenceWithGeneral } from '../application/projectComparison.ts'
import type { ProjectView } from '../application/projectView.ts'
import { projectDomain, type DocumentMap, type ProjectDocument } from '../domain/documentMap.ts'
import DocumentLinks from './DocumentLinks.vue'
import DomainIcon from './DomainIcon.vue'

const props = defineProps<{ map: DocumentMap; view: ProjectView }>()
const emit = defineEmits<{ choose: [type: string | undefined]; open: [id: string] }>()

const REMOVED_SHOWN = 8

const domainId = ref(projectDomain(props.map, props.view.type?.id)?.id)
watch(
  () => props.view.type?.id,
  (type) => {
    if (type) domainId.value = projectDomain(props.map, type)?.id
  },
)
const domain = computed(() => props.map.domains.find(({ id }) => id === domainId.value))

function chooseDomain(id: string) {
  const closing = domainId.value === id
  domainId.value = closing ? undefined : id
  // The kind of another domain no longer fits.
  if (props.view.type) emit('choose', undefined)
}
function backToGeneral() {
  domainId.value = undefined
  emit('choose', undefined)
}

const numberOf = computed(
  () => new Map(props.map.documents.map((document, index) => [document.id, index + 1])),
)
const named = (documents: readonly ProjectDocument[]) =>
  documents.map(({ id, title }) => ({ id, title, number: numberOf.value.get(id) ?? 0 }))
const difference = computed(() => differenceWithGeneral(props.map, props.view.traits))
const decisive = computed(() =>
  named(props.view.lines.filter((line) => line.decisive).map((line) => line.document)),
)
const removed = computed(() => {
  const titles = difference.value.removed.map((document) => document.title)
  const others = titles.length - REMOVED_SHOWN
  return `${titles.slice(0, REMOVED_SHOWN).join(' · ')}${others > 0 ? ` · et ${others} autres` : ''}`
})
</script>

<template>
  <section class="picker" aria-labelledby="picker-title">
    <div class="picker-head">
      <h2 id="picker-title">Quel type de projet ?</h2>
      <button v-if="domain || view.type" type="button" class="general" @click="backToGeneral">
        Revenir à la carte générale
      </button>
    </div>
    <p class="hint">
      Choisis un domaine, puis un type : les lignes, les documents et les jalons s'adaptent.
    </p>
    <div class="domains">
      <button
        v-for="item in map.domains"
        :key="item.id"
        type="button"
        class="domain"
        :aria-pressed="item.id === domainId"
        @click="chooseDomain(item.id)"
      >
        <DomainIcon :domain="item.id" />
        <span
          ><strong>{{ item.name }}</strong
          ><small>{{ item.aim }}</small></span
        >
      </button>
    </div>

    <div v-if="domain" class="scope">
      <div class="types" role="group" :aria-label="`Types de projet : ${domain.name}`">
        <button
          v-for="type in domain.types"
          :key="type.id"
          type="button"
          :aria-pressed="type.id === view.type?.id"
          @click="emit('choose', type.id === view.type?.id ? undefined : type.id)"
        >
          {{ type.name }}
        </button>
      </div>
      <p v-if="!view.type" class="hint">Touche un type pour voir sa carte.</p>
      <div v-else class="about">
        <div>
          <h3>{{ view.type.name }}</h3>
          <p>{{ view.type.scope }}</p>
          <p><strong class="watch">À surveiller.</strong> {{ view.type.watch }}</p>
        </div>
        <div>
          <h4><span class="star">★</span> Documents décisifs, à soigner en premier</h4>
          <DocumentLinks :documents="decisive" @open="emit('open', $event)" />
        </div>
        <div>
          <h4>Propres à ce type : {{ difference.added.length }}</h4>
          <DocumentLinks :documents="named(difference.added)" @open="emit('open', $event)" />
        </div>
        <div>
          <h4>Retirés de la carte générale : {{ difference.removed.length }}</h4>
          <p class="hint">{{ removed || 'Aucun.' }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.picker-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 1.25rem;
}

h2 {
  margin: 0.5rem 0;
  font-size: 1.35rem;
}

h3,
h4 {
  margin: 0 0 0.25rem;
}

h4 {
  font-size: 0.92rem;
}

p {
  margin: 0 0 0.5rem;
}

.hint {
  color: var(--color-muted);
  font-size: 0.9rem;
}

.general {
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-accent);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.domains {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}

.domain,
.types button {
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.domain {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 3.5rem;
  padding: 0.45rem 0.55rem;
  font-size: 0.85rem;
  line-height: 1.25;
}

.domain > span {
  min-width: 0;
  overflow-wrap: break-word;
  hyphens: auto;
}

.domain svg {
  color: var(--color-violet);
}

.domain strong,
.domain small {
  display: block;
}

.domain small {
  color: var(--color-muted);
  font-size: 0.8rem;
}

.domain:hover,
.types button:hover {
  border-color: var(--color-violet);
}

.domain[aria-pressed='true'] :is(svg, small) {
  color: var(--color-background);
}

:is(.domain, .types button)[aria-pressed='true'] {
  color: var(--color-background);
  border-color: var(--color-accent);
  background: var(--color-accent);
}

.scope {
  margin-top: 0.75rem;
  padding: 0.9rem;
  border-radius: 0.6rem;
  background: linear-gradient(100deg, var(--color-glow-accent), var(--color-glow-violet));
}

.types {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.types button {
  min-height: 2.75rem;
  padding: 0.4rem 0.9rem;
  font-size: 0.92rem;
  font-weight: 600;
}

.about {
  display: grid;
  gap: 0.75rem 1.75rem;
  font-size: 0.92rem;
}

.watch {
  color: var(--color-orange);
}

.star {
  color: var(--color-yellow);
}

@media (min-width: 40rem) {
  .domain {
    gap: 0.7rem;
    padding: 0.5rem 0.75rem;
    font-size: 0.95rem;
  }

  .about {
    grid-template-columns: 1fr 1fr;
  }
}

@media (min-width: 64rem) {
  .domains {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 80rem) {
  .domains {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .about {
    grid-template-columns: 1.5fr 1fr 1fr 1fr;
  }
}
</style>
