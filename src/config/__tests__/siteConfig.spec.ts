import { describe, expect, it } from 'vitest'
import { DEFAULT_SITE_CONFIG, readSiteConfig } from '../siteConfig.ts'

describe('readSiteConfig', () => {
  it('reads the maintenance switch, and ignores the comment', () => {
    expect(readSiteConfig('{"$comment": "réglages", "maintenance": true}')).toEqual({
      config: { ...DEFAULT_SITE_CONFIG, maintenance: true },
      problems: [],
    })
  })

  it('keeps the default value of a missing setting', () => {
    expect(readSiteConfig('{}')).toEqual({ config: DEFAULT_SITE_CONFIG, problems: [] })
    expect(DEFAULT_SITE_CONFIG.maintenance).toBe(false)
  })

  it('refuses a setting of the wrong type rather than guess', () => {
    const { config, problems } = readSiteConfig('{"maintenance": "oui"}')
    expect(config).toEqual(DEFAULT_SITE_CONFIG)
    expect(problems).toEqual(['« maintenance » doit valoir true ou false, pas "oui"'])
  })

  it('reads the printing switch, printing allowed by default', () => {
    expect(DEFAULT_SITE_CONFIG.printing).toBe(true)
    expect(readSiteConfig('{"printing": false}')).toEqual({
      config: { ...DEFAULT_SITE_CONFIG, printing: false },
      problems: [],
    })
    expect(readSiteConfig('{"printing": "non"}').problems).toEqual([
      '« printing » doit valoir true ou false, pas "non"',
    ])
  })

  it('names an unknown setting, a typing mistake for instance', () => {
    expect(readSiteConfig('{"maintenace": true}').problems).toEqual([
      'réglage inconnu « maintenace » (réglages connus : maintenance, printing, reading)',
    ])
  })

  it('reads the paces of reading by school year and the time to think', () => {
    const { config, problems } = readSiteConfig(
      JSON.stringify({
        reading: {
          $comment: 'marge',
          reflectionMargin: 0.5,
          defaultWordsPerMinute: 200,
          wordsPerMinute: { '3ème': 130, 'BAC+3': 200 },
        },
      }),
    )
    expect(problems).toEqual([])
    expect(config.reading).toEqual({
      reflectionMargin: 0.5,
      defaultWordsPerMinute: 200,
      wordsPerMinute: { '3ème': 130, 'BAC+3': 200 },
    })
  })

  it('refuses a pace that is not a number of words, or a margin out of bounds', () => {
    const { problems } = readSiteConfig(
      JSON.stringify({ reading: { reflectionMargin: 5, wordsPerMinute: { '3ème': 'lent' } } }),
    )
    expect(problems).toEqual([
      '« reading.reflectionMargin » doit être un nombre entre 0 et 3, pas 5',
      '« reading.wordsPerMinute.3ème » doit être un nombre de mots par minute, pas "lent"',
    ])
  })

  it('tells when the file is not JSON or not an object', () => {
    expect(readSiteConfig('{maintenance: true}').problems[0]).toMatch(/^fichier JSON illisible/)
    expect(readSiteConfig('[true]').problems).toEqual(['le fichier doit contenir un objet { … }'])
  })
})
