/**
 * Where the sources of the site live, shown in the « Sources » column of the
 * footer. The deployment (deploy.yml) reads the courses from the Cours
 * repository of the same owner as the site.
 */
export const SOURCE_LINKS = [
  { label: 'Les cours sur GitHub', href: 'https://github.com/TimmyWeatherhead/Cours' },
  { label: 'Le code du site', href: 'https://github.com/TimmyWeatherhead/site-cours' },
] as const

/** Where to write to the author (9): the issues of the course repository. */
export const CONTACT_LINK = 'https://github.com/TimmyWeatherhead/Cours/issues'
