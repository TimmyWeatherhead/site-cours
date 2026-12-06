import { describe, expect, it } from 'vitest'
import wordsJson from '../../../../config/reading-aloud.json'
import { readSpokenWords } from '../spokenWords.ts'
import { tableSpeech } from '../tableSpeech.ts'

const { words } = readSpokenWords(wordsJson)

describe('tableSpeech', () => {
  it('says the size, the caption and the columns before the lines', () => {
    const spoken = tableSpeech(
      {
        caption: 'Matériaux',
        headers: ['Matériau', 'Masse volumique', 'Module'],
        rows: [
          ['Acier', '7 850', '210'],
          ['Aluminium', '2 700', '70'],
        ],
      },
      words.table,
    )
    expect(spoken.intro).toBe(
      'Tableau de 2 lignes et 3 colonnes. Matériaux. Colonnes : Matériau, Masse volumique, Module.',
    )
    expect(spoken.rows).toEqual([
      'Ligne 1, Acier : Masse volumique : 7 850, Module : 210.',
      'Ligne 2, Aluminium : Masse volumique : 2 700, Module : 70.',
    ])
  })

  it('says an empty cell, and a table of one line', () => {
    const spoken = tableSpeech({ headers: ['x', 'f(x)'], rows: [['0', '']] }, words.table)
    expect(spoken.intro).toBe("Tableau d'une ligne et 2 colonnes. Colonnes : x, f(x).")
    expect(spoken.rows).toEqual(['Ligne 1, 0 : f(x) : vide.'])
  })

  it('lists the values of a table without heading line', () => {
    const spoken = tableSpeech({ rows: [['a', 'b']] }, words.table)
    expect(spoken.rows).toEqual(['Ligne 1 : a, b.'])
  })
})
