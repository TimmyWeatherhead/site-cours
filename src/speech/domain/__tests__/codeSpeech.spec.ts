import { describe, expect, it } from 'vitest'
import wordsJson from '../../../../config/reading-aloud.json'
import { codeSpeech } from '../codeSpeech.ts'
import { readSpokenWords } from '../spokenWords.ts'

const { words } = readSpokenWords(wordsJson)
const say = (code: string) => codeSpeech(code, words.code)

describe('codeSpeech', () => {
  it('says a call on an object as a teacher says it', () => {
    expect(say('chat.se_deplacer()')).toBe('chat point se deplacer')
    expect(say('super().__init__()')).toBe('super point init')
  })

  it('says a special method without its underscores, a private name with its underscore', () => {
    expect(say('__init__')).toBe('init')
    expect(say('_attribut')).toBe('underscore attribut')
    expect(say('__attribut')).toBe('double underscore attribut')
    expect(say('obj._Classe__attribut')).toBe(
      'obj point underscore Classe double underscore attribut',
    )
  })

  it('says an assignment, a call with its arguments and starred parameters', () => {
    expect(say('self.total = 5')).toBe('self point total égale 5')
    expect(say('chat = Animal("Félix", "Chat")')).toBe('chat égale Animal avec Félix, Chat')
    expect(say('object.__new__(cls, *args, **kwargs)')).toBe(
      'object point new avec cls, args, kwargs',
    )
  })
})
