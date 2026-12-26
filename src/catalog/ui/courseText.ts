/**
 * What the text of a course gets once it is on the page: buttons to copy, to
 * enlarge a drawing, to run Python, to link to a title; formulas laid out and
 * fitted; wide blocks scrolled with the keyboard. Shared by the page of a
 * course and by an exercise of a training session. Calling it again on the
 * same text (the window changed size) adds nothing twice.
 */
import { pythonNotLoadedYet, sharedPythonRunner } from '../../app/python/runPython.ts'
import { addCopyButtons } from './copyableCode.ts'
import { addDiagramCards, addImageEnlargers } from './diagramCards.ts'
import { addHeadingLinks } from './headingLinks.ts'
import { addLatexCopyButtons, applyMathStyles, fitWideFormulas } from './mathBlocks.ts'
import { addRunButtons } from './runnableCode.ts'
import { letKeyboardScrollCode, letKeyboardScrollTables } from './scrollableCode.ts'

export interface CourseTextContext {
  /** Base URL of the site, ending with `/`. */
  readonly siteBase: string
  /** Course the text comes from, asked when its Python is run. */
  readonly courseId: () => string
}

export function enhanceCourseText(
  text: HTMLElement,
  { siteBase, courseId }: CourseTextContext,
): void {
  addCopyButtons(text)
  addDiagramCards(text)
  addImageEnlargers(text)
  addRunButtons(
    text,
    () => (code) => sharedPythonRunner(siteBase).run(code, courseId()),
    pythonNotLoadedYet,
  )
  addHeadingLinks(text)
  applyMathStyles(text)
  addLatexCopyButtons(text)
  fitWideFormulas(text)
  letKeyboardScrollCode(text)
  letKeyboardScrollTables(text)
}
