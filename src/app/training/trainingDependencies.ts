/**
 * How the pages get the list of the exercises and what the browser keeps of
 * the training: the composition root (main.ts) provides both. Without them
 * (tests of other pages), there is no exercise and nothing is kept.
 */
import { inject, type InjectionKey } from 'vue'
import type { ExerciseIndexSource } from '../../exercises/application/ports/exerciseIndexSource.ts'
import type { TrainingStore } from '../../exercises/application/ports/trainingStore.ts'
import { NO_MARKS } from '../../exercises/domain/exerciseMarks.ts'

export const exerciseIndexSourceKey: InjectionKey<ExerciseIndexSource> =
  Symbol('exerciseIndexSource')
export const trainingStoreKey: InjectionKey<TrainingStore> = Symbol('trainingStore')

const NO_STORE: TrainingStore = {
  loadMarks: () => NO_MARKS,
  saveMarks: () => {},
  loadSession: () => undefined,
  saveSession: () => {},
  forget: () => {},
}

export function useExerciseIndexSource(): ExerciseIndexSource | undefined {
  return inject(exerciseIndexSourceKey, undefined)
}

export function useTrainingStore(): TrainingStore {
  return inject(trainingStoreKey, NO_STORE)
}
