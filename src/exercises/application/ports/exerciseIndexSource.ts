/** Port: where the site reads the list of the exercises (exercises.json). */
import type { ExerciseIndexDocument } from '../exerciseIndex.ts'

export interface ExerciseIndexSource {
  /** A loading failure (network, missing file) is thrown. */
  loadExerciseIndex(): Promise<ExerciseIndexDocument>
}
