/** How the page gets the map and the ticks: the composition root (main.ts) provides both. */
import type { InjectionKey } from 'vue'
import type { ProjectMapSource } from '../application/ports/projectMapSource.ts'
import type { ProjectProgressStore } from '../application/ports/projectProgressStore.ts'

export const projectMapSourceKey: InjectionKey<ProjectMapSource> = Symbol('projectMapSource')
export const projectProgressStoreKey: InjectionKey<ProjectProgressStore> =
  Symbol('projectProgressStore')
