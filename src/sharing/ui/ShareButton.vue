<script setup lang="ts">
/**
 * Shares the open page: an icon without text, beside what it shares (solution
 * B, chosen by Timmy on 2026-12-28). A phone opens its own share sheet; a
 * computer unfolds four icons: copy the link, LinkedIn, WhatsApp and e-mail.
 */
import { inject, onBeforeUnmount, onMounted, ref, shallowRef, useId, useTemplateRef } from 'vue'
import {
  sharedPage,
  shareLinks,
  type ShareLink,
  type SharingService,
} from '../domain/sharedPage.ts'
import { browserSharingDevice } from '../infrastructure/browserSharingDevice.ts'
import { SHARING_DEVICE } from './sharingDeviceKey.ts'

const { label = 'Partager cette page' } = defineProps<{ label?: string }>()

const ICONS: Readonly<Record<SharingService, string>> = {
  linkedin:
    'M6 3.5h12A2.5 2.5 0 0 1 20.5 6v12a2.5 2.5 0 0 1-2.5 2.500H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.500zM8 10.800v5.700M8 7.700v.01M11.8 16.500v-5.700M11.8 13.300c0-1.6 1-2.5 2.3-2.500s2.1.9 2.1 2.500v3.2',
  whatsapp:
    'M4 20l1.2-4A8 8 0 1 1 8.3 19zM9.2 8.600c-.5 2.8 3 6.5 6 6.200l.8-1.6-2-1.1-.9.8c-1-.4-1.7-1.2-2.1-2.100l.8-.9-1-1.900z',
  email:
    'M5 5.500h14A1.5 1.5 0 0 1 20.5 7v10a1.5 1.5 0 0 1-1.5 1.500H5A1.5 1.5 0 0 1 3.5 17V7A1.5 1.5 0 0 1 5 5.500zM4 7l8 6 8-6',
}
const COPY_ICONS = {
  idle: 'M10 14a4.5 4.5 0 0 0 6.4 0l3-3A4.5 4.5 0 0 0 13 4.600l-1.2 1.200M14 10a4.5 4.5 0 0 0-6.4 0l-3 3A4.5 4.5 0 0 0 11 19.400l1.2-1.2',
  copied: 'M5 12.500l4.5 4.500L19 7.5',
  failed: 'M6.5 6.500l11 11M17.5 6.500l-11 11',
} as const
const COPY_MESSAGES = { idle: '', copied: 'Lien copié', failed: 'Copie impossible' } as const

const device = inject(SHARING_DEVICE, browserSharingDevice)
const panelId = useId()
const root = useTemplateRef<HTMLElement>('root')
const button = useTemplateRef<HTMLButtonElement>('button')
const open = ref(false)
const copyState = ref<keyof typeof COPY_ICONS>('idle')
const links = shallowRef<readonly ShareLink[]>([])

const openPage = () => sharedPage(document.title, location.href)

async function share() {
  if (open.value) {
    open.value = false
    return
  }
  const page = openPage()
  if (device.hasShareSheet()) {
    try {
      await device.openShareSheet(page)
      return
    } catch {
      // The choices of the site replace the sheet that did not open.
    }
  }
  links.value = shareLinks(page)
  copyState.value = 'idle'
  open.value = true
}

async function copyAddress() {
  try {
    await device.copy(openPage().address)
    copyState.value = 'copied'
  } catch {
    copyState.value = 'failed'
  }
}

function closeOnPressElsewhere(event: Event) {
  if (!root.value?.contains(event.target as Node)) open.value = false
}
function closeOnEscape() {
  if (!open.value) return
  open.value = false
  button.value?.focus()
}
function closeWhenFocusLeaves(event: FocusEvent) {
  if (event.relatedTarget && !root.value?.contains(event.relatedTarget as Node)) open.value = false
}
onMounted(() => document.addEventListener('pointerdown', closeOnPressElsewhere))
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeOnPressElsewhere))
</script>

<template>
  <div ref="root" class="share" @keydown.esc="closeOnEscape" @focusout="closeWhenFocusLeaves">
    <button
      ref="button"
      type="button"
      class="share-button"
      :aria-label="label"
      :title="label"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click="share"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="18" cy="5" r="2.6" />
        <circle cx="6" cy="12" r="2.6" />
        <circle cx="18" cy="19" r="2.6" />
        <path d="M8.3 10.700l7.4-4.300M8.3 13.300l7.4 4.3" />
      </svg>
    </button>
    <div v-show="open" :id="panelId" class="share-panel" role="group" :aria-label="label">
      <button
        type="button"
        class="share-choice copy-choice"
        :class="copyState"
        aria-label="Copier le lien"
        :title="COPY_MESSAGES[copyState] || 'Copier le lien'"
        @click="copyAddress"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24"><path :d="COPY_ICONS[copyState]" /></svg>
      </button>
      <a
        v-for="link in links"
        :key="link.service"
        class="share-choice"
        :href="link.href"
        :target="link.service === 'email' ? undefined : '_blank'"
        rel="noopener noreferrer"
        :aria-label="link.label"
        :title="link.label"
        @click="open = false"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24"><path :d="ICONS[link.service]" /></svg>
      </a>
    </div>
    <span class="visually-hidden share-status" aria-live="polite">{{
      COPY_MESSAGES[copyState]
    }}</span>
  </div>
</template>

<style scoped>
.share {
  position: relative;
  flex: none;
}

/* On a band of colour, the icon takes the colour of its text. */
.share-button {
  display: grid;
  place-items: center;
  width: var(--share-size, 2.75rem);
  height: var(--share-size, 2.75rem);
  padding: 0;
  border: 1px solid var(--share-border, var(--color-border));
  border-radius: 0.6rem;
  background: none;
  color: inherit;
  cursor: pointer;
}

.share-button:hover,
.share-button[aria-expanded='true'] {
  border-color: currentColor;
}

svg {
  width: 1.25rem;
  height: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.share-panel {
  position: absolute;
  z-index: 5;
  top: calc(100% + 0.375rem);
  right: 0;
  display: flex;
  padding: 0.25rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-text);
}

.share-choice {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 0;
  border-radius: 0.4rem;
  background: none;
  color: inherit;
  cursor: pointer;
}

.share-choice:hover {
  background: var(--color-background);
}

.share-choice svg {
  width: 1.5rem;
  height: 1.5rem;
}

.share-panel .share-choice:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
}

.copied {
  color: var(--color-green);
}

.failed {
  color: var(--color-pink);
}

@media print {
  .share {
    display: none;
  }
}
</style>
