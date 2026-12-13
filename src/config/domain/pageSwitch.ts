/**
 * A feature the admin switches off for the whole published site
 * (config/site.json): tools/apply-site-config.ts marks the `<html>` tag of
 * every built page, then the code of the browser and the styles read the
 * mark. Used by printing and by the reading aloud.
 */

export const SWITCHED_OFF = 'off'

const HTML_TAG = /<html(?=[\s>])([^>]*)>/i

/** The page `html`, its `<html>` tag marked with `attribute`="off" (once). */
export function switchOff(html: string, attribute: string): string {
  return html.replace(HTML_TAG, (tag: string, attributes: string) =>
    attributes.includes(`${attribute}=`)
      ? tag
      : `<html${attributes} ${attribute}="${SWITCHED_OFF}">`,
  )
}

/** Whether the published page says the feature named by `attribute` is off. */
export function isSwitchedOff(
  attribute: string,
  root: HTMLElement = document.documentElement,
): boolean {
  return root.getAttribute(attribute) === SWITCHED_OFF
}
