/** Helpers of the style tests: theme tokens read from a stylesheet, and WCAG contrast. */

/** Custom properties declared in the block `:root[data-theme='<theme>'] {...}`. */
export function themeVariables(css: string, theme: string): Map<string, string> {
  const block = new RegExp(`:root\\[data-theme='${theme}'\\]\\s*\\{([^}]*)\\}`).exec(css)
  const variables = new Map<string, string>()
  for (const [, name = '', value = ''] of (block?.[1] ?? '').matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    variables.set(name, value.trim())
  }
  return variables
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}

/**
 * Colours of a theme across several stylesheets, with each `var(--name)`
 * replaced by the value it names (the last stylesheet wins on a clash).
 */
export function resolvedThemeColours(
  sheets: readonly string[],
  theme: string,
): Map<string, string> {
  const variables = new Map<string, string>()
  for (const css of sheets)
    for (const [name, value] of themeVariables(css, theme)) variables.set(name, value)
  const resolve = (value: string, depth = 0): string => {
    const reference = /^var\((--[\w-]+)\)$/.exec(value)?.[1]
    return reference && depth < 10 ? resolve(variables.get(reference) ?? '', depth + 1) : value
  }
  return new Map([...variables].map(([name, value]) => [name, resolve(value)]))
}
