/**
 * Port: where the site reads the prompt library written by the build
 * (prompts.json). A loading failure is thrown; the « Prompts » page then says
 * so and offers to try again.
 */
import type { PromptsDocument } from '../promptsDocument.ts'

export interface PromptsSource {
  loadPrompts(): Promise<PromptsDocument>
}
