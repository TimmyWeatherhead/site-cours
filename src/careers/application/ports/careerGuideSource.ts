/**
 * Port: where the site reads the career guide written by the build
 * (careers.json). A loading failure is thrown; the « Métiers » tab then says
 * so and offers to try again.
 */
import type { CareerGuideDocument } from '../careerGuide.ts'

export interface CareerGuideSource {
  loadCareerGuide(): Promise<CareerGuideDocument>
}
