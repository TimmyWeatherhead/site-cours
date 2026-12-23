/** Colour of each group of actors, from the palette of the site: the one of the bars and of the legend. */
const GROUP_COLOURS: Readonly<Record<string, string>> = {
  owner: 'var(--color-accent)',
  lead: 'var(--color-violet)',
  support: 'var(--color-green)',
  external: 'var(--color-orange)',
}
const OTHER_GROUP = 'var(--color-muted)'

export function groupColour(group: string | undefined): string {
  return (group && GROUP_COLOURS[group]) || OTHER_GROUP
}
