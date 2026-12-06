<script setup lang="ts">
/**
 * The floating player, at the bottom of the screen while a course is read
 * (choice A + B of 6 December 2026): the progress bar to drag, pause,
 * previous and next piece, voice, speed, and stop.
 */
import { useReadAloud } from './useReadAloud.ts'
import SeekBar from './SeekBar.vue'
import VoiceMenu from './VoiceMenu.vue'
import { GENDER_BUTTONS, speedText } from './voiceLabels.ts'
import './speech.css'

const reading = useReadAloud()
const { state, loading, choice } = reading

function chooseSpeed(event: Event) {
  const speed = Number((event.target as HTMLSelectElement).value)
  if (choice.value) reading.choose(choice.value.voice, speed)
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="state.status !== 'idle' && choice"
      class="listen-dock"
      role="region"
      aria-label="Lecture à voix haute"
    >
      <SeekBar class="dock-seek" />
      <div class="dock-controls">
        <button
          type="button"
          class="dock-play"
          :aria-label="state.status === 'playing' ? 'Pause' : 'Reprendre'"
          :disabled="loading"
          @click="state.status === 'playing' ? reading.pause() : reading.resume()"
        >
          <span aria-hidden="true">{{ state.status === 'playing' ? '❚❚' : '▶' }}</span>
        </button>
        <button
          type="button"
          class="listen-button"
          aria-label="Passage précédent"
          @click="reading.previous()"
        >
          <span aria-hidden="true">◀◀</span>
        </button>
        <button
          type="button"
          class="listen-button"
          aria-label="Passage suivant"
          @click="reading.next()"
        >
          <span aria-hidden="true">▶▶</span>
        </button>
        <VoiceMenu placement="above">
          <span aria-hidden="true">{{ GENDER_BUTTONS[choice.voice.gender].icon }}</span>
          {{ choice.voice.label }} ▾
        </VoiceMenu>
        <label>
          <span class="visually-hidden">Vitesse</span>
          <select class="listen-select" :value="choice.speed" @change="chooseSpeed">
            <option v-for="speed in reading.catalog.speeds" :key="speed" :value="speed">
              {{ speedText(speed) }}
            </option>
          </select>
        </label>
        <button
          type="button"
          class="listen-button"
          aria-label="Arrêter la lecture"
          @click="reading.stop()"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.listen-dock {
  position: fixed;
  bottom: max(1rem, env(safe-area-inset-bottom));
  left: 50%;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  width: min(34rem, calc(100vw - 1rem));
  padding: 0.55rem 0.7rem 0.5rem;
  transform: translateX(-50%);
  border: 1px solid var(--color-border);
  border-radius: 1.1rem;
  background: color-mix(in srgb, var(--color-surface) 80%, transparent);
  box-shadow: 0 8px 30px rgb(0 0 0 / 0.35);
  backdrop-filter: blur(16px);
  font-family: var(--font-code);
  font-size: 0.8rem;
}

.dock-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
}

.dock-play {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.3rem;
  height: 2.3rem;
  border: 0;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-accent), var(--color-violet));
  color: #fff;
  font-size: 0.9rem;
  cursor: pointer;
}
</style>
