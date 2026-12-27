/** Publishes the summaries of the projects with the site: Timmy's home page reads them. */
import type { Plugin } from 'vite'
import { projectSummaries } from '../../application/projectSummaries.ts'
import { projectMap } from '../projectMapFile.ts'

export const PROJECT_SUMMARIES_FILE = 'projets-industriels.json'

export function projectSummariesFile(): Plugin {
  return {
    name: 'project-summaries-file',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: PROJECT_SUMMARIES_FILE,
        source: JSON.stringify(projectSummaries(projectMap)),
      })
    },
  }
}
