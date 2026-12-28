/**
 * The page a visitor shares (asked by Timmy on 2026-12-28) and the addresses
 * that share it on LinkedIn, on WhatsApp or by e-mail. They are plain links:
 * the other sites receive nothing until one of them is pressed.
 */
export interface SharedPage {
  readonly title: string
  readonly address: string
}

export type SharingService = 'linkedin' | 'whatsapp' | 'email'

export interface ShareLink {
  readonly service: SharingService
  readonly label: string
  readonly href: string
}

/** The choices of the page (`?type=…`) are shared, not the place where it is read (`#…`). */
export function sharedPage(title: string, href: string): SharedPage {
  const address = new URL(href)
  address.hash = ''
  return { title, address: address.href }
}

export function shareLinks({ title, address }: SharedPage): readonly ShareLink[] {
  const written = encodeURIComponent
  return [
    {
      service: 'linkedin',
      label: 'Partager sur LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${written(address)}`,
    },
    {
      service: 'whatsapp',
      label: 'Partager sur WhatsApp',
      href: `https://wa.me/?text=${written(`${title}\n${address}`)}`,
    },
    {
      service: 'email',
      label: 'Partager par e-mail',
      href: `mailto:?subject=${written(title)}&body=${written(address)}`,
    },
  ]
}
