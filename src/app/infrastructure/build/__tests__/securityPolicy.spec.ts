import { describe, expect, it } from 'vitest'
import type { IndexHtmlTransformResult, Plugin } from 'vite'
import { CONTENT_SECURITY_POLICY, REFERRER_POLICY, securityPolicy } from '../securityPolicy.ts'

/** The policy as a map: directive → its sources. */
function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter((words) => words[0])
      .map(([name = '', ...sources]) => [name, sources]),
  )
}

describe('content security policy (ANSSI recommendations)', () => {
  const policy = directives(CONTENT_SECURITY_POLICY)

  it('lets the page load only what the site itself serves', () => {
    expect(policy.get('default-src')).toEqual(["'self'"])
    for (const [name, sources] of policy)
      for (const source of sources)
        expect(source, `${name} ${source}`).not.toMatch(
          /^(https?:|data:|\*|'unsafe-inline'|'unsafe-eval')/,
        )
  })

  it('runs no script but the site’s own files, and allows no plugin or foreign base', () => {
    // WebAssembly (Pyodide) may be compiled; JavaScript eval stays refused.
    expect(policy.get('script-src')).toEqual(["'self'", "'wasm-unsafe-eval'"])
    expect(policy.get('object-src')).toEqual(["'none'"])
    expect(policy.get('base-uri')).toEqual(["'self'"])
    expect(policy.get('form-action')).toEqual(["'self'"])
  })

  it('starts workers from the site or from a blob made by the page, which keeps this policy', () => {
    expect(policy.get('worker-src')).toEqual(["'self'", 'blob:'])
  })

  it('tells no other site which page of the course was being read', () => {
    expect(REFERRER_POLICY).toBe('same-origin')
  })
})

describe('securityPolicy plugin', () => {
  it('keeps every asset as a file of the site, since the policy refuses data: addresses', () => {
    const config = securityPolicy().config as () => { build: { assetsInlineLimit: number } }
    expect(config().build.assetsInlineLimit).toBe(0)
  })

  it('writes both policies at the top of the built page, and leaves the dev server alone', () => {
    const plugin: Plugin = securityPolicy()
    expect(plugin.apply).toBe('build')
    const transform = plugin.transformIndexHtml as () => IndexHtmlTransformResult
    expect(transform()).toEqual([
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
      {
        tag: 'meta',
        attrs: { name: 'referrer', content: REFERRER_POLICY },
        injectTo: 'head-prepend',
      },
    ])
  })
})
