/**
 * Solutions of the exercises are folded on screen; a printed page or a PDF
 * cannot be clicked, so they are all opened before printing.
 */
import { solutionsState, type SolutionsState } from '../domain/solutionFold.ts'

const SOLUTION_SELECTOR = 'details.solution'
const CHOICE_SELECTOR = '.solutions-toggle'
const BUTTON_SELECTOR = 'button[data-solutions]'

export function openSolutions(root: ParentNode): void {
  root.querySelectorAll<HTMLDetailsElement>(SOLUTION_SELECTOR).forEach((details) => {
    details.open = true
  })
}

/**
 * The « solutions : masquées / visibles » choice written by the build
 * (markdownItSolution.ts) folds or opens every solution of the page; its
 * buttons follow the solutions the reader opens one by one. Calling it
 * again on the same page binds nothing more.
 */
export function bindSolutionsToggle(root: HTMLElement): void {
  const choices = [...root.querySelectorAll<HTMLElement>(CHOICE_SELECTOR)].filter(
    (choice) => choice.dataset.bound === undefined,
  )
  if (choices.length === 0) return
  const solutions = () => [...root.querySelectorAll<HTMLDetailsElement>(SOLUTION_SELECTOR)]
  const buttons = () => [...root.querySelectorAll<HTMLButtonElement>(BUTTON_SELECTOR)]
  const show = (state: SolutionsState) => {
    for (const button of buttons()) {
      button.setAttribute('aria-pressed', String(button.dataset.solutions === state))
    }
  }
  const follow = () => {
    const all = solutions()
    show(solutionsState(all.filter((details) => details.open).length, all.length))
  }
  for (const choice of choices) {
    choice.dataset.bound = ''
    for (const button of choice.querySelectorAll<HTMLButtonElement>(BUTTON_SELECTOR)) {
      button.addEventListener('click', () => {
        const open = button.dataset.solutions === 'shown'
        for (const details of solutions()) details.open = open
        follow()
      })
    }
  }
  for (const details of solutions()) details.addEventListener('toggle', follow)
}
