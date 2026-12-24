<script setup lang="ts">
/** What an AI assistant can do, phase by phase: one bar per phase, explained below. */
import { computed } from 'vue'
import type { DocumentLine, ProjectView } from '../application/projectView.ts'
import type { AssistantTask } from '../domain/documentMap.ts'

const props = defineProps<{ view: ProjectView }>()

const TASKS: readonly { id: AssistantTask; name: string; done: string; text: string }[] = [
  {
    id: 'draft',
    name: 'Rédiger',
    done: 'rédigés',
    text: "L'IA écrit une première version à partir des documents déjà validés. Tu relis et tu signes.",
  },
  {
    id: 'prepare',
    name: 'Préparer',
    done: 'préparés',
    text: "L'IA prépare la trame et les questions. Les faits viennent du terrain : mesure, visite, essai, réunion.",
  },
  {
    id: 'check',
    name: 'Contrôler',
    done: 'contrôlés',
    text: "Le document vient d'une autre entreprise. L'IA le compare aux exigences et liste les écarts.",
  },
]

const count = (lines: readonly DocumentLine[], task: AssistantTask) =>
  lines.filter((line) => line.document.assistant === task).length
const longest = computed(() => Math.max(1, ...props.view.phases.map((phase) => phase.all.length)))
const label = (lines: readonly DocumentLine[]) =>
  TASKS.map((task) => `${count(lines, task.id)} ${task.done}`).join(', ')
</script>

<template>
  <div>
    <p>
      Sur {{ view.lines.length }} documents, l'IA peut en rédiger
      <strong>{{ count(view.lines, 'draft') }}</strong>. Elle prépare la trame de
      {{ count(view.lines, 'prepare') }} autres, et contrôle les
      {{ count(view.lines, 'check') }} qui viennent d'une autre entreprise.
    </p>
    <dl class="bars">
      <template v-for="phase in view.phases" :key="phase.id">
        <dt>{{ phase.name }}</dt>
        <dd>
          <div
            class="bar"
            role="img"
            :aria-label="label(phase.all)"
            :style="{ width: `${(100 * phase.all.length) / longest}%` }"
          >
            <template v-for="task in TASKS" :key="task.id">
              <span
                v-if="count(phase.all, task.id) > 0"
                :class="task.id"
                :style="{ flexGrow: count(phase.all, task.id) }"
                >{{ count(phase.all, task.id) }}</span
              >
            </template>
          </div>
        </dd>
      </template>
    </dl>
    <ul class="tasks">
      <li v-for="task in TASKS" :key="task.id">
        <h3>
          <span class="tally" :class="task.id">{{ count(view.lines, task.id) }}</span>
          {{ task.name }}
        </h3>
        <p>{{ task.text }}</p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.bars {
  display: grid;
  gap: 0.25rem 0.75rem;
  align-items: center;
  max-width: 62rem;
  margin: 1rem 0;
  font-size: 0.92rem;
}

.bars dt {
  font-weight: 600;
}

.bars dd {
  margin: 0 0 0.35rem;
}

.bar {
  display: flex;
  height: 1.9rem;
  border-radius: 0.25rem;
  overflow: hidden;
}

.bar span {
  display: grid;
  flex-basis: 0;
  place-items: center;
}

.bar span,
.tally {
  color: var(--color-background);
  font-weight: 800;
}

.draft {
  background: var(--color-accent);
}

.prepare {
  background: var(--color-violet);
}

.check {
  background: var(--color-orange);
}

.tasks {
  display: grid;
  gap: 0.75rem 2rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tasks h3 {
  margin: 0 0 0.25rem;
  font-size: 1.05rem;
}

.tasks p {
  margin: 0;
}

.tally {
  display: inline-grid;
  place-items: center;
  min-width: 1.7rem;
  height: 1.6rem;
  padding: 0 0.2rem;
  border-radius: 0.25rem;
  font-size: 0.9rem;
}

@media (min-width: 40rem) {
  .bars {
    grid-template-columns: 13rem 1fr;
  }

  .bars dd {
    margin: 0;
  }

  .tasks {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
