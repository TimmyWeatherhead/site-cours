import { afterEach, describe, expect, it, vi } from 'vitest'

// The module keeps the site's name once read: each test loads it afresh.
async function freshSetPageTitle() {
  vi.resetModules()
  return (await import('../pageTitle.ts')).setPageTitle
}

afterEach(() => {
  document.head.innerHTML = ''
  document.title = ''
})

describe('setPageTitle', () => {
  it('follows the page title with the name of the site', async () => {
    document.title = 'Cours'
    const setPageTitle = await freshSetPageTitle()

    setPageTitle('UML')
    expect(document.title).toBe('UML · Cours')
    setPageTitle()
    expect(document.title).toBe('Cours')
  })

  it('reads the name of the site from a pre-generated page, whose title is already the page’s', async () => {
    document.head.innerHTML = '<meta property="og:site_name" content="Cours">'
    document.title = 'UML · Cours'
    const setPageTitle = await freshSetPageTitle()

    setPageTitle('Python')
    expect(document.title).toBe('Python · Cours')
  })
})
