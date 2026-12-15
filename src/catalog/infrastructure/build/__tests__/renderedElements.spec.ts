import { describe, expect, it } from 'vitest'
import { COURSE_FIELDS } from '../../../domain/course.ts'
import { FOLDER_FIELDS } from '../../../domain/folderMetadata.ts'
import { SOLUTION_LABELS } from '../../../domain/solutionRules.ts'
import {
  DEEP_SECTION_PREFIX,
  PREREQUISITES_LABEL,
} from '../../../../reading/domain/readingRules.ts'
import { ZONE_MARKER_OPENING } from '../../../../reading/domain/levelText.ts'
import { PROGRAMME_LABEL } from '../../../../sources/domain/officialSourceRules.ts'
import { CALCULATION_KEYWORD } from '../markdownItCalculation.ts'
import { DEMONSTRATION_KEYWORD } from '../markdownItDemonstration.ts'
import { EASY_READ_KEYWORD } from '../markdownItEasyRead.ts'
import { LEVEL_TEXT_KEYWORD } from '../markdownItLevelText.ts'
import { MATH_FENCE } from '../markdownItMath.ts'
import { MERMAID_FENCE } from '../markdownItMermaid.ts'
import { RUN_FLAG } from '../markdownItRenderer.ts'
import { RENDERED_ELEMENTS } from '../renderedElements.ts'

describe('elements of a course that the rendering knows', () => {
  it('names every block, fence, marker and field the renderer reads', () => {
    const expected = [
      `::: ${DEMONSTRATION_KEYWORD}`,
      `::: ${EASY_READ_KEYWORD}`,
      `::: ${LEVEL_TEXT_KEYWORD}`,
      `:::: ${CALCULATION_KEYWORD}`,
      `\`\`\`${MATH_FENCE}`,
      `\`\`\`${MERMAID_FENCE}`,
      `\`\`\`python ${RUN_FLAG}`,
      ZONE_MARKER_OPENING.trim(),
      `**${PROGRAMME_LABEL}**`,
      `**${PREREQUISITES_LABEL}**`,
      DEEP_SECTION_PREFIX,
      ...SOLUTION_LABELS.map((label) => `**${label}**`),
      ...COURSE_FIELDS,
      ...FOLDER_FIELDS,
    ]
    expect([...RENDERED_ELEMENTS].sort()).toEqual([...new Set(expected)].sort())
  })
})
