<script setup lang="ts">
/** The decision that closes a phase: the question, who answers it and the documents that prove it. */
import { computed } from 'vue'
import type { PhaseView } from '../application/projectView.ts'
import DocumentLinks from './DocumentLinks.vue'
import SheetFrame from './SheetFrame.vue'

const props = defineProps<{
  phase: PhaseView
  decider: string
  done: ReadonlySet<string>
  docked: boolean
}>()
const emit = defineEmits<{ close: []; open: [id: string] }>()

const evidence = computed(() =>
  props.phase.gate.evidence.map(({ document, number }) => ({
    id: document.id,
    title: document.title,
    number,
  })),
)
const doneCount = computed(() => evidence.value.filter(({ id }) => props.done.has(id)).length)
</script>

<template>
  <SheetFrame
    :subject="phase.id"
    :title="phase.gate.name"
    :place="`Jalon de sortie · ${phase.name}`"
    colour="var(--color-yellow)"
    :docked="docked"
    @close="emit('close')"
  >
    <p class="question">{{ phase.gate.question }}</p>
    <p>
      Décide : <strong>{{ decider }}</strong>
    </p>
    <template v-if="evidence.length > 0">
      <h3>Preuves attendues : {{ doneCount }} sur {{ evidence.length }}</h3>
      <DocumentLinks :documents="evidence" @open="emit('open', $event)" />
    </template>
  </SheetFrame>
</template>

<style scoped>
.question {
  font-size: 1.1rem;
}

p {
  margin: 0.4rem 0;
}

h3 {
  margin: 0.9rem 0 0.2rem;
  font-size: 1rem;
}
</style>
