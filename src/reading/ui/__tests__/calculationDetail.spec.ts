import { beforeEach, describe, expect, it } from 'vitest'
import {
  DETAIL_STORAGE_KEY,
  addDetailButtons,
  readDetailRank,
  saveDetailRank,
  showDetail,
} from '../calculationDetail.ts'

function memory(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
    values,
  }
}

const calculation = (n: number) =>
  `<div class="calculation" role="group" aria-label="Calcul ${n}"><ul>` +
  '<li data-detail="4">règle</li><li data-detail="3">u</li>' +
  '<li data-detail="2">remplacer</li><li data-detail="1">résultat</li></ul></div>'

function article(count = 2): HTMLElement {
  const root = document.createElement('article')
  root.innerHTML = Array.from({ length: count }, (_, n) => calculation(n + 1)).join('<p>texte</p>')
  return root
}

const shown = (box: Element) =>
  Array.from(box.querySelectorAll('li'))
    .filter((step) => !step.hidden)
    .map((step) => step.textContent)

const boxes = (root: HTMLElement) => Array.from(root.querySelectorAll('.calculation'))

const button = (box: Element, label: string) =>
  Array.from(box.querySelectorAll('button')).find(
    (b) => b.textContent === label,
  ) as HTMLButtonElement

describe('detail level kept in the browser', () => {
  it('keeps the level chosen by the visitor', () => {
    const storage = memory()
    saveDetailRank(storage, 2)
    expect(storage.values.get(DETAIL_STORAGE_KEY)).toBe('2')
    expect(readDetailRank(storage)).toBe(2)
  })

  it('falls back to the detailed calculations for an unknown or missing level', () => {
    expect(readDetailRank(memory({ [DETAIL_STORAGE_KEY]: '7' }))).toBe(3)
    expect(readDetailRank(memory())).toBe(3)
  })

  it('reads the default when the storage refuses', () => {
    const refusing = {
      getItem: () => {
        throw new Error('refusé')
      },
      setItem: () => {
        throw new Error('refusé')
      },
      removeItem: () => {
        throw new Error('refusé')
      },
    }
    expect(readDetailRank(refusing)).toBe(3)
    expect(() => saveDetailRank(refusing, 1)).not.toThrow()
  })
})

describe('detail of the calculations in a course', () => {
  let root: HTMLElement
  beforeEach(() => {
    root = article()
    addDetailButtons(root)
  })

  it('shows in every calculation the steps up to the chosen level', () => {
    showDetail(root, 2)
    for (const box of boxes(root)) expect(shown(box)).toEqual(['remplacer', 'résultat'])
    showDetail(root, 4)
    for (const box of boxes(root)) expect(shown(box)).toHaveLength(4)
  })

  it('says next to each calculation the level it is shown at', () => {
    showDetail(root, 1)
    expect(boxes(root)[0]?.querySelector('.calculation-level')?.textContent).toBe(
      'ce calcul : Résultat seul',
    )
  })

  it('gives more or less detail to one calculation only', () => {
    showDetail(root, 2)
    const [first, second] = boxes(root)
    button(first!, '+ détail').click()
    expect(shown(first!)).toEqual(['u', 'remplacer', 'résultat'])
    expect(shown(second!)).toEqual(['remplacer', 'résultat'])
    expect(first!.querySelector('.calculation-level')?.textContent).toBe('ce calcul : Détaillé')
    button(first!, '− détail').click()
    button(first!, '− détail').click()
    expect(shown(first!)).toEqual(['résultat'])
  })

  it('disables the buttons at the ends of the scale', () => {
    showDetail(root, 4)
    const box = boxes(root)[0]!
    expect(button(box, '+ détail').disabled).toBe(true)
    expect(button(box, '− détail').disabled).toBe(false)
    showDetail(root, 1)
    expect(button(box, '− détail').disabled).toBe(true)
  })

  it('names the buttons for screen readers', () => {
    const box = boxes(root)[0]!
    expect(button(box, '+ détail').getAttribute('aria-label')).toBe('Plus de détail pour ce calcul')
    expect(button(box, '− détail').getAttribute('aria-label')).toBe(
      'Moins de détail pour ce calcul',
    )
  })

  it('puts every calculation back at the chosen level when the list changes', () => {
    showDetail(root, 2)
    button(boxes(root)[0]!, '+ détail').click()
    showDetail(root, 1)
    for (const box of boxes(root)) expect(shown(box)).toEqual(['résultat'])
  })

  it('adds the buttons only once', () => {
    addDetailButtons(root)
    expect(boxes(root)[0]?.querySelectorAll('button')).toHaveLength(2)
  })
})
