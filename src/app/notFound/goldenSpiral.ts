/**
 * Geometry of the golden spiral: squares whose sides follow the Fibonacci
 * sequence, each laid against the rectangle the previous ones make, turning
 * the same way; a quarter circle in each square joins them into one curve.
 */
export interface Point {
  x: number
  y: number
}

export interface Square extends Point {
  size: number
}

export interface Arc {
  from: Point
  to: Point
  center: Point
  radius: number
  /** SVG sweep flag: 1 turns clockwise on screen. */
  sweep: 0 | 1
}

export interface GoldenSpiral {
  squares: Square[]
  arcs: Arc[]
  box: Square & { width: number; height: number }
  /** Point the spiral winds into, around which the figure can turn. */
  eye: Point
  /** The whole curve, as the `d` of an SVG path. */
  path: string
}

interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

/** Places each new square to the right, below, to the left, then above. */
function nextSquare(box: Box, turn: number): Square {
  const width = box.right - box.left
  const height = box.bottom - box.top
  switch (turn % 4) {
    case 0:
      return { x: box.right, y: box.top, size: height }
    case 1:
      return { x: box.left, y: box.bottom, size: width }
    case 2:
      return { x: box.left - height, y: box.top, size: height }
    default:
      return { x: box.left, y: box.top - width, size: width }
  }
}

function corners(square: Square): Point[] {
  const { x, y, size } = square
  return [
    { x, y },
    { x: x + size, y },
    { x: x + size, y: y + size },
    { x, y: y + size },
  ]
}

const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y

/** Quarter circle across `square` from the corner `from` to the opposite one. */
function arcFrom(square: Square, from: Point, center: Point): Arc {
  const to = { x: 2 * square.x + square.size - from.x, y: 2 * square.y + square.size - from.y }
  const cross = (from.x - center.x) * (to.y - center.y) - (from.y - center.y) * (to.x - center.x)
  return { from, to, center, radius: square.size, sweep: cross > 0 ? 1 : 0 }
}

/** The two corners of `square` on the edge of the rectangle laid before it. */
function sharedCorners(square: Square, box: Box): Point[] {
  return corners(square).filter(
    (corner) =>
      corner.x >= box.left &&
      corner.x <= box.right &&
      corner.y >= box.top &&
      corner.y <= box.bottom,
  )
}

function lineCross(a: Point, b: Point, c: Point, d: Point): Point | undefined {
  const denominator = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x)
  if (denominator === 0) return undefined
  const t = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / denominator
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
}

/**
 * The eye is where a diagonal of the whole rectangle crosses, nearly at a
 * right angle, a diagonal of the rectangle left without the largest square.
 * Two such pairs exist; the eye is the crossing that lies in the smallest
 * squares, where the curve winds in.
 */
function findEye(whole: Box, inner: Box, core: Point): Point {
  const diagonals = (box: Box): [Point, Point][] => [
    [
      { x: box.left, y: box.top },
      { x: box.right, y: box.bottom },
    ],
    [
      { x: box.right, y: box.top },
      { x: box.left, y: box.bottom },
    ],
  ]
  let best: { point: Point; distance: number } | undefined
  for (const [a, b] of diagonals(whole)) {
    for (const [c, d] of diagonals(inner)) {
      const point = lineCross(a, b, c, d)
      const distance = point ? Math.hypot(point.x - core.x, point.y - core.y) : Infinity
      if (point && (!best || distance < best.distance)) best = { point, distance }
    }
  }
  return best?.point ?? core
}

export function goldenSpiral(count: number): GoldenSpiral {
  const squares: Square[] = [{ x: 0, y: 0, size: 1 }]
  const boxes: Box[] = [{ left: 0, top: 0, right: 1, bottom: 1 }]
  for (let turn = 0; squares.length < count; turn += 1) {
    const box = boxes[boxes.length - 1]!
    const square = nextSquare(box, turn)
    squares.push(square)
    boxes.push({
      left: Math.min(box.left, square.x),
      top: Math.min(box.top, square.y),
      right: Math.max(box.right, square.x + square.size),
      bottom: Math.max(box.bottom, square.y + square.size),
    })
  }

  // Each arc is centred on a corner of the edge its square shares with the
  // rectangle before it, and starts at the other corner of that edge: the one
  // whose opposite corner lies on the edge the next square will share.
  const opposite = (square: Square, point: Point) => ({
    x: 2 * square.x + square.size - point.x,
    y: 2 * square.y + square.size - point.y,
  })
  const shared = squares.map((square, index) =>
    index === 0 ? [] : sharedCorners(square, boxes[index - 1]!),
  )
  const arcs: Arc[] = []
  for (let index = 1; index < squares.length; index += 1) {
    const square = squares[index]!
    const next = shared[index + 1]
    const from = next
      ? shared[index]!.find((corner) =>
          next.some((point) => same(point, opposite(square, corner))),
        )!
      : (arcs[arcs.length - 1]?.to ?? shared[index]![0]!)
    const center = shared[index]!.find((corner) => !same(corner, from))!
    arcs.push(arcFrom(square, from, center))
  }
  // The smallest square ends where the second one starts, turning the same way.
  const first = squares[0]!
  const end = arcs[0]?.from ?? { x: 1, y: 1 }
  const firstFrom = opposite(first, end)
  const firstCenter = corners(first).find(
    (corner) =>
      !same(corner, end) &&
      !same(corner, firstFrom) &&
      arcFrom(first, firstFrom, corner).sweep === (arcs[0]?.sweep ?? 1),
  )!
  arcs.unshift(arcFrom(first, firstFrom, firstCenter))

  const whole = boxes[boxes.length - 1]!
  const inner = boxes[boxes.length - 2] ?? whole
  const path = [
    `M${arcs[0]!.from.x} ${arcs[0]!.from.y}`,
    ...arcs.map((arc) => `A${arc.radius} ${arc.radius} 0 0 ${arc.sweep} ${arc.to.x} ${arc.to.y}`),
  ].join(' ')
  return {
    squares,
    arcs,
    box: {
      x: whole.left,
      y: whole.top,
      size: Math.max(whole.right - whole.left, whole.bottom - whole.top),
      width: whole.right - whole.left,
      height: whole.bottom - whole.top,
    },
    // The two smallest squares meet around (1, 0.5).
    eye: findEye(whole, inner, { x: 1, y: 0.5 }),
    path,
  }
}
