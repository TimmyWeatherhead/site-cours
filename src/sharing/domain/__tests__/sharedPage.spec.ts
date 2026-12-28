import { describe, expect, it } from 'vitest'
import { sharedPage, shareLinks } from '../sharedPage.ts'

describe('sharedPage', () => {
  it('shares what the page shows, without the place where it is read', () => {
    expect(sharedPage('UML · Site', 'https://site.fr/projet?type=machine#etape-2')).toEqual({
      title: 'UML · Site',
      address: 'https://site.fr/projet?type=machine',
    })
  })
})

describe('shareLinks', () => {
  const page = { title: 'Loi A & B', address: 'https://site.fr/cours/loi?a=1&b=2' }

  it('leads to LinkedIn, WhatsApp and the e-mails with the page written in full', () => {
    const [linkedIn, whatsApp, email] = shareLinks(page)
    expect(linkedIn).toMatchObject({ service: 'linkedin', label: 'Partager sur LinkedIn' })
    expect(new URL(linkedIn!.href).searchParams.get('url')).toBe(page.address)
    expect(new URL(whatsApp!.href).host).toBe('wa.me')
    expect(new URL(whatsApp!.href).searchParams.get('text')).toBe(`${page.title}\n${page.address}`)
    const message = new URL(email!.href)
    expect(message.protocol).toBe('mailto:')
    expect(message.searchParams.get('subject')).toBe(page.title)
    expect(message.searchParams.get('body')).toBe(page.address)
  })

  it('writes the spaces of an e-mail as every mail program reads them', () => {
    expect(shareLinks(page)[2]!.href).not.toContain('+')
  })
})
