import { describe, expect, it } from 'vitest'
import { DEFAULT_SITE_CONFIG, parseSiteConfig, readSiteConfig, siteLinks } from '../siteConfig.ts'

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

  it('reads the reading aloud switch, reading aloud allowed by default', () => {
    expect(DEFAULT_SITE_CONFIG.readingAloud).toBe(true)
    expect(readSiteConfig('{"readingAloud": false}')).toEqual({
      config: { ...DEFAULT_SITE_CONFIG, readingAloud: false },
      problems: [],
    })
    expect(readSiteConfig('{"readingAloud": 0}').problems).toEqual([
      '« readingAloud » doit valoir true ou false, pas 0',
    ])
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

  it('reads the careers switch, the « Métiers » page published by default', () => {
    expect(DEFAULT_SITE_CONFIG.careers).toBe(true)
    expect(readSiteConfig('{"careers": false}')).toEqual({
      config: { ...DEFAULT_SITE_CONFIG, careers: false },
      problems: [],
    })
    expect(readSiteConfig('{"careers": "non"}').problems).toEqual([
      '« careers » doit valoir true ou false, pas "non"',
    ])
  })

  it('names an unknown setting, a typing mistake for instance', () => {
    expect(readSiteConfig('{"maintenace": true}').problems).toEqual([
      'réglage inconnu « maintenace » (réglages connus : maintenance, printing, readingAloud, careers, reading, identity, updates)',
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

  it('reads who made the site and where its repositories are', () => {
    const identity = {
      siteName: 'Timmy Weatherhead',
      maker: 'Marklhor',
      githubOwner: 'TimmyWeatherhead',
      coursesRepository: 'Cours',
      siteRepository: 'site-cours',
      contactEmail: 'contact@exemple.fr',
    }
    expect(parseSiteConfig({ identity })).toEqual({
      config: { ...DEFAULT_SITE_CONFIG, identity },
      problems: [],
    })
  })

  it('refuses a name that GitHub would not accept, an empty maker or a wrong address', () => {
    const { problems } = parseSiteConfig({
      identity: {
        siteName: '',
        maker: ' ',
        githubOwner: 'Timmy Weatherhead',
        coursesRepository: 'Cours/x',
        contactEmail: 'contact@exemple',
      },
    })
    expect(problems).toEqual([
      '« identity.siteName » doit être un nom non vide, pas ""',
      '« identity.maker » doit être un nom non vide, pas " "',
      '« identity.githubOwner » doit être un compte GitHub (lettres, chiffres, tirets), pas "Timmy Weatherhead"',
      '« identity.coursesRepository » doit être un nom de dépôt GitHub, pas "Cours/x"',
      '« identity.contactEmail » doit être une adresse e-mail, pas "contact@exemple"',
    ])
  })

  it('names the site apart from its maker: the header shows the site, the credits the maker', () => {
    expect(DEFAULT_SITE_CONFIG.identity.siteName).toBe('Timmy Weatherhead')
    expect(DEFAULT_SITE_CONFIG.identity.maker).toBe('Marklhor')
  })

  it('reads the settings of « Nouveautés », whole numbers from 1', () => {
    expect(
      parseSiteConfig({ updates: { checkEveryMinutes: 15, maxLines: 5 } }).config.updates,
    ).toEqual({ checkEveryMinutes: 15, maxLines: 5 })
    expect(parseSiteConfig({ updates: { checkEveryMinutes: 0, maxLines: 2.5 } }).problems).toEqual([
      '« updates.checkEveryMinutes » doit être un nombre entier à partir de 1, pas 0',
      '« updates.maxLines » doit être un nombre entier à partir de 1, pas 2.5',
    ])
  })
})

describe('siteLinks', () => {
  it('leads to the repository of the site, never to the one of the courses', () => {
    expect(siteLinks(DEFAULT_SITE_CONFIG.identity)).toEqual({
      site: 'https://github.com/TimmyWeatherhead/site-cours',
      contact: 'mailto:marklhor.info@proton.me',
    })
  })
})
