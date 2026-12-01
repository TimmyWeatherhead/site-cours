/**
 * `{ key: value }` when the value is defined, `{}` otherwise. Spread into an
 * object literal to set an optional property only when it has a value, so that
 * absent fields are really absent (no `key: undefined` in catalog.json).
 */
export function optional<K extends string, V>(key: K, value: V | undefined): { [P in K]?: V } {
  return value === undefined ? {} : ({ [key]: value } as { [P in K]?: V })
}
