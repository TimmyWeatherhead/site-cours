<script setup lang="ts">
/**
 * The maintenance page (config/site.json, "maintenance": true): an animated
 * scene of the course themes over an aurora, and public domain music played
 * by the browser from the score and drawn on the pitch spiral. A menu offers
 * Bach, Satie and Debussy in turn (the default), or one of the 15 pieces.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { createMusicPlayer, type AudioContextLike } from '../application/musicPlayer.ts'
import { silentNotes } from '../application/silentNotes.ts'
import { ROTATION_COMPOSERS, TRAIL_SECONDS } from '../domain/maintenanceRules.ts'
import { ROTATION_CHOICE, musicMenu, nextScoreId } from '../domain/playlist.ts'
import { noteSequence, scoreLength, type SourcedScore, type Tuning } from '../domain/score.ts'
import scores from '../domain/scores.json'
import { createMotifs, drawScene, readPalette } from './maintenanceScene.ts'

const props = defineProps<{
  /** Creates the sound card; replaced in tests. */
  createContext?: () => AudioContextLike
}>()

const allScores = scores.scores as unknown as readonly SourcedScore[]
const byId = new Map(allScores.map((score) => [score.id, score]))
const rotation: readonly string[] = scores.rotation
const tuning = scores.tuning as Tuning
const menu = musicMenu(allScores)
const rotationLabel = `${ROTATION_COMPOSERS.join(', ')} en rotation`

const choice = ref(ROTATION_CHOICE)
const scoreOf = (id: string): SourcedScore => byId.get(id) ?? (allScores[0] as SourcedScore)
const player = createMusicPlayer({
  createContext: props.createContext ?? (() => new AudioContext()),
  tuning,
  next: (previousId) => scoreOf(nextScoreId(choice.value, previousId, rotation)),
})
const playing = ref(false)
/** The piece heard, or followed silently on the spiral before « Écouter ». */
const currentId = ref(nextScoreId(choice.value, undefined, rotation))
const current = computed(() => scoreOf(currentId.value))
const silent = computed(() => {
  const notes = noteSequence(current.value)
  return { notes, length: scoreLength(current.value) }
})
const canvas = ref<HTMLCanvasElement>()
const motifs = createMotifs()
let frame = 0
let opened = 0

const buttonLabel = computed(() => (playing.value ? '❚❚ Arrêter la musique' : '▶ Écouter'))

function followPlayer(): void {
  currentId.value = player.current?.id ?? nextScoreId(choice.value, undefined, rotation)
}

function toggleMusic(): void {
  if (player.playing) player.stop()
  else player.start()
  playing.value = player.playing
  followPlayer()
}

watch(choice, () => {
  if (player.playing) {
    player.stop()
    player.start()
  }
  opened = performance.now()
  followPlayer()
})

function draw(now: number): void {
  frame = requestAnimationFrame(draw)
  const element = canvas.value
  const context = element?.getContext('2d')
  if (element === undefined || context === null || context === undefined) return
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const width = element.clientWidth
  const height = element.clientHeight
  if (element.width !== Math.round(width * ratio)) element.width = Math.round(width * ratio)
  if (element.height !== Math.round(height * ratio)) element.height = Math.round(height * ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  player.keepPlaying()
  if (player.playing) followPlayer()
  const time = (now - opened) / 1000
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  drawScene(context, {
    width,
    height,
    time,
    heard: player.playing
      ? player.heardNotes()
      : silentNotes(silent.value.notes, silent.value.length, time, TRAIL_SECONDS),
    playing: player.playing,
    palette: readPalette(document.documentElement),
    motifs,
    still,
  })
}

onMounted(() => {
  opened = performance.now()
  frame = requestAnimationFrame(draw)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  player.stop()
})
</script>

<template>
  <main class="maintenance">
    <canvas ref="canvas" class="maintenance-scene" aria-hidden="true"></canvas>
    <section class="maintenance-card" aria-labelledby="maintenance-title">
      <p class="maintenance-prompt" aria-hidden="true">
        <span class="prompt-sign">$</span> git commit -m "maintenance"<span class="caret">▌</span>
      </p>
      <h1 id="maintenance-title">Le site se refait une beauté</h1>
      <p>Les cours reviennent très vite. Merci de ta patience.</p>
      <div class="maintenance-music">
        <label for="maintenance-choice">Musique</label>
        <select id="maintenance-choice" v-model="choice">
          <option :value="ROTATION_CHOICE">{{ rotationLabel }}</option>
          <optgroup v-for="group in menu" :key="group.composer" :label="group.composer">
            <option v-for="piece in group.pieces" :key="piece.id" :value="piece.id">
              {{ piece.title }}
            </option>
          </optgroup>
        </select>
        <button type="button" class="maintenance-play" :aria-pressed="playing" @click="toggleMusic">
          {{ buttonLabel }}
        </button>
      </div>
      <p class="maintenance-piece" aria-live="polite">
        <strong>{{ current.title }}</strong> · {{ current.composer }}, joué par ton navigateur
        depuis la
        <a :href="current.source.url" rel="noopener" target="_blank"
          >partition du Mutopia Project</a
        >
        (gravure {{ current.source.typesetter }}, {{ current.source.license }}).
      </p>
      <p class="maintenance-legend">
        Chaque note est un point de la spirale : l'angle donne son nom (do en haut), la distance au
        centre double à chaque octave, comme sa fréquence.
      </p>
    </section>
  </main>
</template>

<style scoped>
.maintenance {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: end;
  justify-items: center;
  padding: 1rem 1rem 1.5rem;
  overflow: hidden;
  background: var(--color-background);
  color: var(--color-text);
}

.maintenance-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.maintenance-card {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  max-width: 30rem;
  padding: 1.25rem 1.5rem;
  border: 1px solid var(--color-border);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
  backdrop-filter: blur(10px);
  text-align: center;
}

h1 {
  margin: 0.5rem 0;
  font-size: clamp(1.5rem, 4vw, 2.3rem);
  background: linear-gradient(90deg, var(--color-text), var(--color-accent), var(--color-violet));
  background-clip: text;
  color: transparent;
}

.maintenance-prompt,
.maintenance-piece,
.maintenance-legend {
  margin: 0.4rem 0;
  font-family: 'JetBrains Mono Variable', monospace;
  font-size: 0.85rem;
  color: var(--color-muted);
}

.prompt-sign {
  color: var(--color-green);
}

.caret {
  animation: blink 1.1s steps(1) infinite;
}

.maintenance-music {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.5rem 0.75rem;
  margin: 0.75rem 0 0.25rem;
}

.maintenance-music label {
  font-family: 'JetBrains Mono Variable', monospace;
  font-size: 0.85rem;
  color: var(--color-muted);
}

.maintenance-music select {
  flex: 1 1 12rem;
  min-width: 0;
  max-width: 100%;
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: 0.6rem;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 0.9rem;
}

.maintenance-music select:focus-visible {
  outline: 2px solid var(--color-violet);
  outline-offset: 2px;
}

.maintenance-piece a {
  color: var(--color-accent);
}

.maintenance-play {
  margin: 0;
  padding: 0.6rem 1.25rem;
  border: 1px solid var(--color-accent);
  border-radius: 999px;
  background: transparent;
  color: var(--color-accent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.maintenance-play[aria-pressed='true'] {
  background: var(--color-accent);
  color: var(--color-background);
}

.maintenance-play:focus-visible {
  outline: 2px solid var(--color-violet);
  outline-offset: 3px;
}

/* Narrow screens: a short card under the spiral; the legend is for wide screens. */
@media (max-width: 39.99rem) {
  .maintenance-legend {
    display: none;
  }

  .maintenance-piece {
    font-size: 0.75rem;
  }
}

/* Wide screens: the text on the left, the spiral on the right (maintenanceScene.ts). */
@media (min-width: 40rem) {
  .maintenance {
    align-items: center;
    justify-items: start;
    padding-left: 6vw;
  }

  .maintenance-card {
    max-width: min(30rem, 42vw);
    text-align: left;
  }

  .maintenance-music {
    justify-content: start;
  }
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .caret {
    animation: none;
  }
}
</style>
