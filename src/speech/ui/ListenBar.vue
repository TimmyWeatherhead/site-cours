<script setup lang="ts">
/**
 * The bar « $ écouter » under « $ réviser » (choice A of 6 December 2026):
 * starts the reading of the course, chooses a woman's, a man's or another
 * voice and the speed, and shows the voice heard with its licence. While the
 * course is read, the floating player (ListenDock.vue) keeps the controls at
 * hand (choice A + B).
 */
import { computed, onBeforeUnmount } from 'vue'
import { VOICE_GENDERS, type VoiceGender } from '../domain/voice.ts'
import { useReadAloud } from './useReadAloud.ts'
import SeekBar from './SeekBar.vue'
import VoiceMenu from './VoiceMenu.vue'
import { GENDER_BUTTONS, speedText } from './voiceLabels.ts'
import './speech.css'

const props = defineProps<{ article: HTMLElement | null }>()
const reading = useReadAloud()
const { state, loading, failed, downloadShare, choice } = reading

const genders = computed(() =>
  VOICE_GENDERS.filter((gender) => reading.catalog.voices.some((voice) => voice.gender === gender)),
)

const playText = computed(() => {
  if (loading.value)
    return downloadShare.value === undefined
      ? '… Préparation'
      : `… Voix : ${Math.round(downloadShare.value * 100)} %`
  if (state.value.status === 'playing') return '❚❚ Pause'
  if (state.value.status === 'paused') return '▶ Reprendre'
  return '▶ Écouter'
})

function play() {
  if (state.value.status === 'playing') return reading.pause()
  if (state.value.status === 'paused') return reading.resume()
  if (props.article) reading.listen(props.article)
}

function chooseGender(gender: VoiceGender) {
  const current = choice.value
  if (current?.voice.gender === gender) return
  const voice = reading.catalog.voices.find((entry) => entry.gender === gender)
  if (voice) reading.choose(voice, current?.speed ?? 1)
}

function chooseSpeed(event: Event) {
  const speed = Number((event.target as HTMLSelectElement).value)
  if (choice.value) reading.choose(choice.value.voice, speed)
}

onBeforeUnmount(() => reading.stop())
</script>

<template>
  <div v-if="choice" class="listen-bar" role="group" aria-label="Écouter ce cours">
    <span class="listen-prompt" aria-hidden="true">$ écouter</span>
    <button
      type="button"
      class="listen-button"
      :class="{ on: state.status !== 'idle' }"
      :disabled="loading"
      @click="play"
    >
      {{ playText }}
    </button>
    <span class="genders" role="group" aria-label="Voix">
      <template v-for="gender in genders" :key="gender">
        <VoiceMenu v-if="gender === 'autre'" placement="below">
          <span aria-hidden="true">{{ GENDER_BUTTONS.autre.icon }}</span>
          {{ GENDER_BUTTONS.autre.text }} ▾
        </VoiceMenu>
        <button
          v-else
          type="button"
          class="listen-button"
          :aria-pressed="choice.voice.gender === gender"
          @click="chooseGender(gender)"
        >
          <span aria-hidden="true">{{ GENDER_BUTTONS[gender].icon }}</span>
          {{ GENDER_BUTTONS[gender].text }}
        </button>
      </template>
    </span>
    <label class="speed">
      <span class="visually-hidden">Vitesse</span>
      <select class="listen-select" :value="choice.speed" @change="chooseSpeed">
        <option v-for="speed in reading.catalog.speeds" :key="speed" :value="speed">
          {{ speedText(speed) }}
        </option>
      </select>
    </label>
    <span class="voice-credit" :title="reading.credit(choice.voice)">
      {{ choice.voice.label }} · {{ reading.licence(choice.voice) }}
    </span>
    <SeekBar class="listen-seek" />
    <p v-if="failed" class="listen-failed" role="alert">
      La voix n'a pas pu être chargée : vérifie ta connexion puis réessaie.
    </p>
  </div>
</template>

<style scoped>
.listen-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0.6rem 0 0;
  padding: 0.6rem 0.7rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
  font-family: var(--font-code);
  font-size: 0.85rem;
}

.listen-prompt {
  margin-right: 0.25rem;
  color: var(--color-cyan);
}

.genders {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.voice-credit {
  margin-left: auto;
  color: var(--color-muted);
  font-size: 0.75rem;
}

.listen-seek {
  flex-basis: 100%;
}

.listen-failed {
  flex-basis: 100%;
  margin: 0;
  color: var(--color-orange);
  font-size: 0.8rem;
}
</style>
