<script setup lang="ts">
/**
 * The sheet that tells more about the map. It rises from the bottom, over the
 * page on a phone; docked under the map on a wide screen, it leaves the map
 * in sight and in use.
 */
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

const props = defineProps<{
  /** What the sheet is about: another subject is read from its top. */
  subject: string
  title: string
  place: string
  colour: string
  docked: boolean
}>()
const emit = defineEmits<{ close: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const heading = useTemplateRef<HTMLHeadingElement>('heading')

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}
onMounted(() => {
  if (props.docked) {
    dialog.value?.setAttribute('open', '')
    // Only a modal dialog listens to the Escape key by itself.
    document.addEventListener('keydown', closeOnEscape)
  } else dialog.value?.showModal()
  heading.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => document.removeEventListener('keydown', closeOnEscape))
watch(
  () => props.subject,
  async () => {
    await nextTick()
    dialog.value?.scrollTo?.({ top: 0 })
    heading.value?.focus({ preventScroll: true })
  },
)

function closeFromBackdrop(event: MouseEvent) {
  if (!props.docked && event.target === dialog.value) emit('close')
}
</script>

<template>
  <dialog
    ref="dialog"
    class="document-sheet"
    :class="{ docked }"
    aria-labelledby="document-sheet-title"
    :style="{ '--group-colour': colour }"
    @cancel.prevent="emit('close')"
    @click="closeFromBackdrop"
  >
    <div class="sheet-body">
      <header class="sheet-head">
        <p class="sheet-place">{{ place }}</p>
        <slot name="nav"></slot>
        <button type="button" class="close" aria-label="Fermer" @click="emit('close')">✕</button>
      </header>
      <h2 id="document-sheet-title" ref="heading" tabindex="-1">{{ title }}</h2>
      <slot></slot>
    </div>
  </dialog>
</template>

<style scoped>
.document-sheet {
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  max-height: 88dvh;
  margin: auto 0 0;
  padding: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--color-border);
  border-top: 4px solid var(--group-colour);
  border-radius: 1rem 1rem 0 0;
  background: var(--color-surface);
  color: var(--color-text);
  animation: rise 0.25s ease-out;
}

.document-sheet::backdrop {
  background: rgb(0 0 0 / 0.55);
}

@keyframes rise {
  from {
    transform: translateY(2rem);
    opacity: 0;
  }
}

.sheet-body {
  padding: 0.5rem 1rem calc(1rem + env(safe-area-inset-bottom));
}

.sheet-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.sheet-place {
  flex: 1;
  margin: 0;
  color: var(--color-muted);
  font-family: var(--font-code);
  font-size: 0.8rem;
}

.close {
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  margin-right: -0.6rem;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--color-muted);
  font-size: 1.1rem;
  cursor: pointer;
}

.close:hover {
  color: var(--color-text);
}

h2 {
  margin: 0;
  font-size: 1.3rem;
  line-height: 1.3;
}

h2:focus {
  outline: none;
}

@media (min-width: 40rem) {
  .document-sheet:not(.docked) {
    width: min(38rem, 100% - 2rem);
    margin: auto;
    border-radius: 1rem;
  }

  .sheet-body {
    padding: 0.75rem 1.5rem 1.25rem;
  }
}

.docked {
  position: fixed;
  inset: auto 0 0;
  margin: 0;
  z-index: 20;
  max-height: 44dvh;
  box-shadow: 0 -0.75rem 2.5rem rgb(0 0 0 / 0.35);
}

.docked .sheet-body {
  max-width: 82rem;
  margin: 0 auto;
}

@media (prefers-reduced-motion: reduce) {
  .document-sheet {
    animation: none;
  }
}
</style>
