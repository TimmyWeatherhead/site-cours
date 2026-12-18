/**
 * Starts the limit of the copies on the whole site, with the settings of
 * config/protection.json and the author and licence of the root index.md of
 * the courses. Until the catalog is read, the source names the page alone.
 */
import protectionJson from '../../../config/protection.json'
import type { ContentRepository } from '../../catalog/application/ports/contentRepository.ts'
import type { CopySource } from '../domain/copyLimit.ts'
import { readProtectionSettings } from '../domain/protectionSettings.ts'
import { guardCopies } from './copyGuard.ts'
import { createCopyNotice } from './copyNotice.ts'

interface Credits {
  author?: string
  licence?: string
}

export function startCopyProtection(target: Document, repository: ContentRepository): () => void {
  const { settings } = readProtectionSettings(protectionJson)
  const credits: Credits = {}
  repository.loadCatalog().then(
    ({ author, licence }) => {
      if (author) credits.author = author.trim()
      if (licence) credits.licence = licence.trim()
    },
    () => {},
  )
  return guardCopies(target, {
    maxWords: settings.maxCopiedWords,
    credits: () => pageSource(target, credits),
    announce: createCopyNotice(target),
  })
}

/**
 * The page being read: its main title (else the tab title) and the address
 * shown by the browser. The canonical link of the head is not used: it stays
 * that of the first page opened when the visitor goes from course to course.
 */
function pageSource(target: Document, credits: Credits): CopySource {
  const { origin, pathname } = target.location
  const heading = target.querySelector('main h1')?.textContent?.trim()
  return { title: heading || target.title, url: `${origin}${pathname}`, ...credits }
}
