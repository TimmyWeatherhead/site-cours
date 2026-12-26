import { describe, expect, it } from 'vitest'
import { exerciseName, isExerciseTitle, leansOnTheCourse, readExercise } from '../exerciseText.ts'

const FOLD =
  '<details class="solution"><summary><span class="solution-name">solution</span></summary>'
const course = `
<h2 id="exercices-corriges">Exercices corrigés</h2>
<h3 id="exercice-1">Exercice 1 — Dérivées</h3>
<p><strong>Difficulté : 2/5</strong></p>
<p>Dériver f.</p>
${FOLD}
<p>f' = 2x</p>
<details class="demonstration"><summary>Preuve</summary><p>…</p></details>
</details>
<h3 id="exercice-2">Exercice 2 — Atomes</h3>
<p>Combien de protons ?</p>
<p><strong>Solution.</strong> Six protons.</p>
<p>Et six neutrons.</p>
<h3 id="exercice-3">Exercice 3 — Sans solution</h3>
<p>À toi.</p>
<h2 id="a-retenir">Ce qu'il faut retenir</h2>`

describe('exercise of a course', () => {
  it('knows the title of an exercise from the one of their section', () => {
    expect(isExerciseTitle('Exercice 1 — Dérivées')).toBe(true)
    expect(isExerciseTitle('Exercice 3 (×2) — Division entière')).toBe(true)
    expect(isExerciseTitle('Exercices corrigés')).toBe(false)
  })

  it('names an exercise by the words after its number', () => {
    expect(exerciseName('Exercice 3 (×2) — Division entière')).toBe('Division entière')
    expect(exerciseName('Exercice 4 – km/h en m/s')).toBe('km/h en m/s')
    expect(exerciseName('Exercice 5')).toBe('Exercice 5')
  })

  it('separates the statement, the difficulty and the folded solution', () => {
    const exercise = readExercise(course, 'exercice-1')
    expect(exercise?.difficulty).toBe(2)
    expect(exercise?.statement).toBe('<p>Dériver f.</p>')
    expect(exercise?.solution).toContain("<p>f' = 2x</p>")
    expect(exercise?.solution).toMatch(/<\/details>$/)
    expect(exercise?.solution).not.toContain('class="solution"')
  })

  it('reads a solution written after its label, up to the next title', () => {
    expect(readExercise(course, 'exercice-2')).toEqual({
      statement: '<p>Combien de protons ?</p>',
      solution: '<p>Six protons.</p>\n<p>Et six neutrons.</p>',
      difficulty: null,
    })
  })

  it('finds nothing without a solution, nor for a title the course no longer has', () => {
    expect(readExercise(course, 'exercice-3')).toBeUndefined()
    expect(readExercise(course, 'exercice-9')).toBeUndefined()
  })

  it.each([
    "<p>Avec les données de l'exercice 3, calculer S.</p>",
    '<p><strong>Énoncé.</strong> On reprend la potence.</p>',
    '<p>Reprenez les 1 000 pièces.</p>',
    "<p>Dans le CSV de l'exemple : quel séparateur ?</p>",
    '<p>Choisir une liaison dans le tableau du cours.</p>',
    '<p>Regarder la matrice de la règle 4.</p>',
  ])('sees that a statement leans on the rest of the course: %s', (statement) => {
    expect(leansOnTheCourse(statement)).toBe(true)
  })

  it.each([
    '<p>Une vis reprend 2 kN. Quel diamètre ?</p>',
    '<p>Calculer U.</p><p>Reprendre le calcul avec 240 mm.</p>',
    '<p>On garde trois chiffres significatifs.</p>',
  ])('keeps a statement that can be done alone: %s', (statement) => {
    expect(leansOnTheCourse(statement)).toBe(false)
  })
})
