/**
 * How the « Métiers » tab gets the career guide: the composition root
 * (main.ts) provides the HTTP adapter.
 */
import { inject, type InjectionKey } from 'vue'
import type { CareerGuideSource } from '../application/ports/careerGuideSource.ts'

export const careerGuideSourceKey: InjectionKey<CareerGuideSource> = Symbol('careerGuideSource')

export function useCareerGuideSource(): CareerGuideSource | undefined {
  return inject(careerGuideSourceKey, undefined)
}
