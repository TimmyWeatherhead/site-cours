import { describe, expect, it } from 'vitest'
import wordsJson from '../../../../config/reading-aloud.json'
import { diagramSpeech } from '../diagramSpeech.ts'
import { readSpokenWords } from '../spokenWords.ts'

const { words } = readSpokenWords(wordsJson)
const describeDiagram = (source: string, alt = 'Schéma') =>
  diagramSpeech(source, alt, words.drawing)

describe('diagramSpeech', () => {
  it('describes a flowchart: its boxes, its direction and where each arrow goes', () => {
    const source = [
      'flowchart TB',
      '    M["Résultat x<br/>avec son incertitude"] --> Q{"Où tombe<br/>l\'intervalle ?"}',
      '    Q --> C["Conformité prouvée"]',
      '    Q --> N["Non-conformité prouvée"]',
    ].join('\n')
    expect(describeDiagram(source, '')).toBe(
      'Schéma de 4 cases, de haut en bas. ' +
        "« Résultat x avec son incertitude » mène à « Où tombe l'intervalle ? ». " +
        "« Où tombe l'intervalle ? » mène à « Conformité prouvée » et à « Non-conformité prouvée ».",
    )
  })

  it('says the label of an arrow, the dotted links, and joins boxes written with &', () => {
    const source = [
      'graph LR',
      '  A[Test] -->|oui| B[Fin]',
      '  A -- non --> C[Recommencer]',
      '  D[Aide] -.-> A',
      '  E & F --> B',
    ].join('\n')
    expect(describeDiagram(source, '')).toBe(
      'Schéma de 6 cases, de gauche à droite. ' +
        '« Test » mène, oui, à « Fin ». ' +
        '« Test » mène, non, à « Recommencer ». ' +
        '« Aide » est relié en pointillés à « Test ». ' +
        '« E » mène à « Fin ». « F » mène à « Fin ».',
    )
  })

  it('does not say the title a diagram gets when its author wrote none', () => {
    expect(describeDiagram('flowchart TB\n  A[Un] --> B[Deux]', 'Schéma')).toBe(
      'Schéma de 2 cases, de haut en bas. « Un » mène à « Deux ».',
    )
  })

  it('starts with the title written for the diagram', () => {
    const source = 'flowchart TB\n  accTitle: Les étapes\n  A[Un] --> B[Deux]'
    expect(describeDiagram(source)).toBe(
      'Schéma : Les étapes. Schéma de 2 cases, de haut en bas. « Un » mène à « Deux ».',
    )
  })

  it('says who inherits from whom in a class diagram', () => {
    const source = 'classDiagram\n  Animal <|-- Chien\n  Voiture *-- Roue\n  Classe o-- Eleve'
    expect(describeDiagram(source, '')).toBe(
      'Diagramme de classes : Animal, Chien, Voiture, Roue, Classe, Eleve. ' +
        'Chien hérite de Animal. Voiture est composé de Roue. Classe regroupe Eleve.',
    )
  })

  it('says who sends what to whom in a sequence diagram', () => {
    const source = 'sequenceDiagram\n  participant C as Client\n  C->>S: demande\n  S-->>C: réponse'
    expect(describeDiagram(source, '')).toBe(
      'Client envoie à S : demande. S envoie à Client : réponse.',
    )
  })

  it('describes any other diagram by the text of its image', () => {
    expect(describeDiagram('stateDiagram-v2\n  [*] --> A', 'Les états du moteur')).toBe(
      'Schéma : Les états du moteur.',
    )
  })
})
