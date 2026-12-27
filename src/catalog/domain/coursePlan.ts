/**
 * The plan of the courses, as on Timmy's home page (coursePlan.js of the
 * repository TimmyWeatherhead.github.io, use case N1): one cell per subject, the
 * largest first, whose area is exactly proportional to its number of courses.
 * The subjects are laid in bands, columns or rows, chosen for the frame the
 * screen leaves to the plan, so that every name keeps enough room.
 */
export interface PlannedSubject {
  readonly id: string
  readonly name: string
  readonly courseCount: number
}

/** Size of the plan on the screen, in CSS pixels. */
export interface PlanFrame {
  readonly width: number
  readonly height: number
}

/** Position and size of a subject as shares of the frame, from 0 to 1. */
export interface PlanCell {
  readonly subject: PlannedSubject
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

type Direction = 'columns' | 'rows'
type Band = readonly PlannedSubject[]
interface Cut {
  readonly cost: number
  readonly bands: readonly Band[]
}

/** What a cell needs to show its name and its number, in CSS pixels. */
export const ROOM_FOR_A_NAME: PlanFrame = { width: 125, height: 36 }

/** A name without enough room weighs far more than an elongated cell. */
const LACK_OF_ROOM_WEIGHT = 100

export function drawCoursePlan(
  subjects: readonly PlannedSubject[],
  frame: PlanFrame,
): readonly PlanCell[] {
  const ranked = subjects
    .filter((subject) => subject.courseCount > 0)
    .sort((a, b) => b.courseCount - a.courseCount)
  const total = totalCourses(ranked)
  const columns = bestBands(ranked, total, frame, 'columns')
  const rows = bestBands(ranked, total, frame, 'rows')
  const direction: Direction = columns.cost < rows.cost ? 'columns' : 'rows'
  const cells: PlanCell[] = []
  let start = 0
  for (const band of (direction === 'columns' ? columns : rows).bands) {
    const thickness = totalCourses(band) / total
    cells.push(...cellsOfBand(band, start, thickness, direction))
    start += thickness
  }
  return cells
}

function totalCourses(subjects: readonly PlannedSubject[]): number {
  return subjects.reduce((total, subject) => total + subject.courseCount, 0)
}

/** Lays the subjects of a band one after the other, across its thickness. */
function cellsOfBand(
  band: Band,
  start: number,
  thickness: number,
  direction: Direction,
): readonly PlanCell[] {
  const bandTotal = totalCourses(band)
  let along = 0
  return band.map((subject) => {
    const length = subject.courseCount / bandTotal
    const cell =
      direction === 'columns'
        ? { subject, left: start, top: along, width: thickness, height: length }
        : { subject, left: along, top: start, width: length, height: thickness }
    along += length
    return cell
  })
}

/**
 * Best way to cut the ranked subjects into bands. `best[end]` is the best cut
 * of the first `end` subjects: the cost of a band does not depend on the others.
 */
function bestBands(ranked: Band, total: number, frame: PlanFrame, direction: Direction): Cut {
  const best: Cut[] = [{ cost: 0, bands: [] }]
  for (let end = 1; end <= ranked.length; end += 1) {
    const cuts = best.map((before, from) => {
      const band = ranked.slice(from, end)
      return {
        cost: before.cost + costOfBand(band, total, frame, direction),
        bands: [...before.bands, band],
      }
    })
    best.push(cuts.reduce((least, cut) => (cut.cost < least.cost ? cut : least)))
  }
  return best[ranked.length]!
}

function costOfBand(band: Band, total: number, frame: PlanFrame, direction: Direction): number {
  return cellsOfBand(band, 0, totalCourses(band) / total, direction).reduce((cost, cell) => {
    const width = cell.width * frame.width
    const height = cell.height * frame.height
    const elongation = Math.max(width / height, height / width)
    const lackOfRoom =
      Math.max(0, ROOM_FOR_A_NAME.width / width - 1) +
      Math.max(0, ROOM_FOR_A_NAME.height / height - 1)
    return cost + elongation + LACK_OF_ROOM_WEIGHT * lackOfRoom
  }, 0)
}
