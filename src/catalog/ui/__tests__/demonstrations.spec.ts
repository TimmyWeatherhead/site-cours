import { describe, expect, it } from 'vitest'
import { openDemonstrations } from '../demonstrations.ts'

describe('openDemonstrations', () => {
  it('opens every step-by-step demonstration, so paper shows them all', () => {
    document.body.innerHTML =
      '<details class="demonstration"><summary>a</summary>x</details>' +
      '<details class="demonstration" open><summary>b</summary>y</details>' +
      '<details class="other"><summary>c</summary>z</details>'
    openDemonstrations(document)
    const opened = Array.from(document.querySelectorAll('details')).map((item) => item.open)
    expect(opened).toEqual([true, true, false])
  })
})
