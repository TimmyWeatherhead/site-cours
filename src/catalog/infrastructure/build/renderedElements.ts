/**
 * Every element of a course that the rendering of the site reads, written
 * as a course writes it: the `:::` blocks, the fences, the markers in bold,
 * the hidden marker of a level zone, the prefix of a folded section and the
 * fields of the front matter. The structure guide of the Cours repository
 * must cite each of them (src/catalog/domain/structureGuide.ts).
 */
import { COURSE_FIELDS } from '../../domain/course.ts'
import { FOLDER_FIELDS } from '../../domain/folderMetadata.ts'
import { SOLUTION_LABELS } from '../../domain/solutionRules.ts'
import { DEEP_SECTION_PREFIX, PREREQUISITES_LABEL } from '../../../reading/domain/readingRules.ts'
import { ZONE_MARKER_OPENING } from '../../../reading/domain/levelText.ts'
import { PROGRAMME_LABEL } from '../../../sources/domain/officialSourceRules.ts'
import { CALCULATION_KEYWORD } from './markdownItCalculation.ts'
import { DEMONSTRATION_KEYWORD } from './markdownItDemonstration.ts'
import { EASY_READ_KEYWORD } from './markdownItEasyRead.ts'
import { LEVEL_TEXT_KEYWORD } from './markdownItLevelText.ts'
import { MATH_FENCE } from './markdownItMath.ts'
import { MERMAID_FENCE } from './markdownItMermaid.ts'
import { RUN_FLAG } from './markdownItRenderer.ts'

const BLOCK = ':::'
const CALCULATION_BLOCK = '::::'
const FENCE = '```'
const PYTHON = 'python'
const bold = (label: string) => `**${label}**`

export const RENDERED_ELEMENTS: readonly string[] = [
  ...new Set([
    `${BLOCK} ${DEMONSTRATION_KEYWORD}`,
    `${BLOCK} ${EASY_READ_KEYWORD}`,
    `${BLOCK} ${LEVEL_TEXT_KEYWORD}`,
    `${CALCULATION_BLOCK} ${CALCULATION_KEYWORD}`,
    `${FENCE}${MATH_FENCE}`,
    `${FENCE}${MERMAID_FENCE}`,
    `${FENCE}${PYTHON} ${RUN_FLAG}`,
    ZONE_MARKER_OPENING.trim(),
    bold(PROGRAMME_LABEL),
    bold(PREREQUISITES_LABEL),
    DEEP_SECTION_PREFIX,
    ...SOLUTION_LABELS.map(bold),
    ...COURSE_FIELDS,
    ...FOLDER_FIELDS,
  ]),
]
