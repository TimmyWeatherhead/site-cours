/**
 * A Python block marked to run (```python run, data-runnable) gets an
 * « ▶ Exécuter » button just before « Copier », in the same row (point 6), and what the program
 * prints shows in a frame under the block. Python is loaded at the first
 * click only. Calling it again on the same page adds nothing.
 */
import type { RunOutcome } from '../../app/python/runPython.ts'
import { toolBar } from '../../blockTools/ui/toolBar.ts'

export type RunCode = (code: string) => Promise<RunOutcome>

const RUN = '▶ Exécuter'
const RUNNING = '… En cours'
const LOADING_NOTE = 'Chargement de Python (une seule fois, environ 13 Mo)…'

export function addRunButtons(root: ParentNode, run: () => RunCode, firstRun: () => boolean): void {
  const blocks = root.querySelectorAll<HTMLElement>('.code-block > pre[data-runnable="python"]')
  for (const [index, block] of blocks.entries()) {
    const frame = block.parentElement!
    if (frame.querySelector('.run-code')) continue
    frame.classList.add('runnable')

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'run-code'
    button.textContent = RUN
    button.setAttribute('aria-label', `Exécuter le programme Python ${index + 1}`)

    const output = document.createElement('div')
    output.className = 'code-output'
    output.hidden = true
    const title = document.createElement('p')
    title.className = 'code-output-title'
    title.textContent = '$ python — sortie'
    const text = document.createElement('pre')
    text.setAttribute('aria-live', 'polite')
    output.append(title, text)

    button.addEventListener('click', async () => {
      button.disabled = true
      button.textContent = RUNNING
      output.hidden = false
      output.classList.remove('failed')
      text.textContent = firstRun() ? LOADING_NOTE : ''
      const outcome = await run()(block.textContent ?? '')
      show(outcome, text, output)
      button.disabled = false
      button.textContent = RUN
    })
    toolBar(frame, 'top').prepend(button)
    frame.after(output)
  }
}

function show(outcome: RunOutcome, text: HTMLElement, output: HTMLElement): void {
  switch (outcome.kind) {
    case 'done':
      text.textContent = outcome.output === '' ? '(rien d’affiché)' : outcome.output
      return
    case 'error':
      output.classList.add('failed')
      text.textContent = [outcome.output, outcome.error].filter((part) => part !== '').join('\n')
      return
    case 'timeout':
      output.classList.add('failed')
      text.textContent = 'Arrêté : le programme tournait depuis plus de 10 secondes.'
      return
    case 'unavailable':
      output.classList.add('failed')
      text.textContent = 'Python n’a pas pu être chargé. Vérifie ta connexion puis réessaie.'
  }
}
