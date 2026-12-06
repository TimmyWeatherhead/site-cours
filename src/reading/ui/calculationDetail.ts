/**
 * Detail of the calculations on a course page (choice B of Timmy): the list
 * « Détail des calculs » sets every calculation of the page, kept in the
 * browser from page to page; the « − détail » and « + détail » buttons of a
 * calculation set that one alone, until the list changes again. A printed
 * page shows each calculation as it is on screen.
 */
import { ref, type Ref } from 'vue'
import {
  DEFAULT_DETAIL_RANK,
  detailLevelName,
  isLeastDetailed,
  isMostDetailed,
  isStepShown,
  lessDetail,
  moreDetail,
  parseDetailRank,
} from '../domain/calculationDetail.ts'

export const DETAIL_STORAGE_KEY = 'site-cours.detail-des-calculs'
const CALCULATION_SELECTOR = '.calculation'
const STEP_SELECTOR = ':scope > ul > li, :scope > ol > li'
const TOOLS_CLASS = 'calculation-tools'
const LEVEL_CLASS = 'calculation-level'
const LEVEL_PREFIX = 'ce calcul : '
const LESS = { text: '− détail', label: 'Moins de détail pour ce calcul' }
const MORE = { text: '+ détail', label: 'Plus de détail pour ce calcul' }

/** The part of `localStorage` used here, replaced in tests. */
export type DetailStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function readDetailRank(storage: DetailStorage): number {
  try {
    return parseDetailRank(storage.getItem(DETAIL_STORAGE_KEY)) ?? DEFAULT_DETAIL_RANK
  } catch {
    return DEFAULT_DETAIL_RANK
  }
}

export function saveDetailRank(storage: DetailStorage, rank: number): void {
  try {
    storage.setItem(DETAIL_STORAGE_KEY, String(rank))
  } catch {
    // Storage refused: the choice lasts until the page closes.
  }
}

function browserStorage(): DetailStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

let shared: Ref<number> | undefined

/** The level chosen in the list, shared by the pages; choosing it saves it. */
export function useDetailRank(): { rank: Readonly<Ref<number>>; choose: (rank: number) => void } {
  const storage = browserStorage()
  shared ??= ref(storage ? readDetailRank(storage) : DEFAULT_DETAIL_RANK)
  const rank = shared
  return {
    rank,
    choose(next) {
      rank.value = next
      if (storage) saveDetailRank(storage, next)
    },
  }
}

/** Level of one calculation: its own when its buttons were used, else the page's. */
function rankOf(box: HTMLElement): number {
  return (
    parseDetailRank(box.dataset.localDetail) ??
    parseDetailRank(box.dataset.pageDetail) ??
    DEFAULT_DETAIL_RANK
  )
}

function render(box: HTMLElement): void {
  const rank = rankOf(box)
  box.querySelectorAll<HTMLElement>(STEP_SELECTOR).forEach((step) => {
    step.hidden = !isStepShown(parseDetailRank(step.dataset.detail), rank)
  })
  const level = box.querySelector(`.${LEVEL_CLASS}`)
  if (level) level.textContent = `${LEVEL_PREFIX}${detailLevelName(rank) ?? ''}`
  const [less, more] = Array.from(box.querySelectorAll<HTMLButtonElement>(`.${TOOLS_CLASS} button`))
  if (less) less.disabled = isLeastDetailed(rank)
  if (more) more.disabled = isMostDetailed(rank)
}

function detailButton(box: HTMLElement, words: typeof LESS, change: (rank: number) => number) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = words.text
  button.setAttribute('aria-label', words.label)
  button.addEventListener('click', () => {
    box.dataset.localDetail = String(change(rankOf(box)))
    render(box)
  })
  return button
}

/** Gives each calculation of the article its level and its two buttons (once). */
export function addDetailButtons(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(CALCULATION_SELECTOR).forEach((box) => {
    if (box.querySelector(`.${TOOLS_CLASS}`)) return
    const tools = document.createElement('div')
    tools.className = TOOLS_CLASS
    const level = document.createElement('span')
    level.className = LEVEL_CLASS
    level.setAttribute('aria-live', 'polite')
    tools.append(level, detailButton(box, LESS, lessDetail), detailButton(box, MORE, moreDetail))
    box.prepend(tools)
    render(box)
  })
}

/** Shows every calculation at the level chosen in the list, forgetting their own buttons. */
export function showDetail(root: ParentNode, rank: number): void {
  root.querySelectorAll<HTMLElement>(CALCULATION_SELECTOR).forEach((box) => {
    box.dataset.pageDetail = String(rank)
    delete box.dataset.localDetail
    render(box)
  })
}

/** True when the course has at least one calculation, for the list to be offered. */
export function hasCalculations(html: string): boolean {
  return html.includes('class="calculation"')
}
