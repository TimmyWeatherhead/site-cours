import { describe, expect, it } from 'vitest'
import wordsJson from '../../../../config/reading-aloud.json'
import { applyReplacements, plainReplacements } from '../plainSpeech.ts'
import { readSpokenWords } from '../spokenWords.ts'

const { words } = readSpokenWords(wordsJson)
const say = (text: string) => applyReplacements(text, plainReplacements(text, words.plain))

describe('plainReplacements', () => {
  it('says a unit after a number in full words, singular below 2', () => {
    expect(say('τ vaut 39,0 MPa en surface.')).toBe('tau vaut 39,0 mégapascals en surface.')
    expect(say('Un arbre de 1,2 m et un moment de 490,5 N·m.')).toBe(
      'Un arbre de 1,2 mètre et un moment de 490,5 newtons-mètres.',
    )
    expect(say('à 1 450 tr/min')).toBe('à 1450 tours par minute')
    expect(say('251 327 mm⁴')).toBe('251327 millimètres puissance 4')
  })

  it('says a unit standing alone after « en » or in brackets', () => {
    expect(say('contrainte tangentielle (MPa), en °/m')).toBe(
      'contrainte tangentielle (mégapascals), en degrés par mètre',
    )
  })

  it('says a unit standing alone after « de », « à » or « par »', () => {
    expect(say('pour passer de rad/mm à °/m')).toBe(
      'pour passer de radians par millimètre à degrés par mètre',
    )
    expect(say('Convertir rad/mm en °/m')).toBe(
      'Convertir radians par millimètre en degrés par mètre',
    )
  })

  it('says an index written with an underscore as people say it (M_t is « M t »)', () => {
    expect(say('un moment M_t à droite, I_0 et τ_max')).toBe(
      'un moment M t à droite, I 0 et tau max',
    )
  })

  it('says a Greek letter or an integral sign stuck to other signs by its name', () => {
    expect(say('d’épaisseur dρ, aire 2π ρ dρ')).toBe('d’épaisseur d rhô, aire 2 pi rhô d rhô')
    expect(say('a pour aire ∫u dv')).toBe('a pour aire intégrale de u dv')
  })

  it('says the small raised and lowered figures written in a drawing (10⁸, e⁴, R₁)', () => {
    expect(say('de 10² à 10⁸ h, puis 2e⁴ et 10⁻³')).toBe(
      'de 10 puissance 2 à 10 puissance 8 heures, puis 2e puissance 4 et 10 puissance moins 3',
    )
    expect(say('les courbes R₁, R₂ et x² + 1')).toBe('les courbes R 1, R 2 et x au carré plus 1')
  })

  it('leaves out the stars written before a word (*args, **kwargs)', () => {
    expect(say('Les paramètres *args et **kwargs')).toBe('Les paramètres args et kwargs')
  })

  it('keeps a big number whole, and a decimal one as it is', () => {
    expect(say('G égale 80 800 et 3,5')).toBe('G égale 80800 et 3,5')
  })

  it('says the symbols standing alone and leaves out the icons', () => {
    expect(say('τ = G γ ; Fil 1 · Fil 2 → Fil 3 ◇')).toBe(
      'tau égale G gamma ; Fil 1 , Fil 2 donne Fil 3 ',
    )
    expect(say('masquer/protéger, Piège n°3')).toBe('masquer ou protéger, Piège numéro 3')
    expect(say('une aire x² puis y³')).toBe('une aire x au carré puis y au cube')
  })

  it('leaves a letter that is not a unit alone', () => {
    expect(say('le point A et la force N')).toBe('le point A et la force N')
  })
})
