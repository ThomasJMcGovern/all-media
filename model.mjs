// Each image has its own identity, even when two belong to the same project.
export const prints = [
  ['grid-imp-of-the-perverse', 960, 641, 'Imp of the Perverse', 'The jacket rack', 'Hand-dyed jackets hanging in a row', 'imp-of-the-perverse'],
  ['grid-talk-to-tj', 960, 504, 'Talk to TJ', 'Voice portfolio', 'A line drawing of TJ between two sound waves', 'talk-to-tj'],
  ['grid-synergetic-educational-advocacy', 960, 540, 'Synergetic', 'Educational advocacy in two languages', 'The English desktop and Spanish mobile websites', 'synergetic-educational-advocacy'],
  ['imp-dye', 320, 418, 'Imp of the Perverse', 'In the dye room', 'Gloved hands working over a dye bucket', 'imp-of-the-perverse'],
  ['am-shoe', 320, 180, 'Amelia McGovern', 'Footwear design', 'A green and navy trail shoe on a dark backdrop', 'amelia-mcgovern'],
  ['grid-valleypaa', 960, 541, 'ValleyPAA', 'Community calendar', 'The orange, black and cream ValleyPAA homepage', 'valleypaa'],
  ['imp-detail', 320, 439, 'Imp of the Perverse', 'The finishing touch', 'A hand adjusting a pink pocket square', 'imp-of-the-perverse'],
  ['grid-amelia-mcgovern', 960, 541, 'Amelia McGovern', 'Industrial design portfolio', 'Amelia’s name over a collage of prints', 'amelia-mcgovern'],
].map(([id, width, height, title, detail, alt, slug]) => ({
  id, width, height, title, detail, alt, slug,
}))

export const wrap = index => (index % prints.length + prints.length) % prints.length

export function update(state, event) {
  switch (event.type) {
    case 'view': return { ...state, view: event.view }
    case 'step': return { ...state, index: wrap(state.index + event.delta) }
    case 'select': return { ...state, index: wrap(event.index) }
    default: return state
  }
}

export const columns = (width, height) => width < height * 1.05 ? 2 : 4

export function keyStep(key, view, width, height) {
  const row = view === 'grid' ? columns(width, height) : 1
  return { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -row, ArrowDown: row }[key]
}

// A trackpad can send dozens of momentum events after the fingers lift.
export function wheelStep(burst, delta, time) {
  if (time - burst.time > 155) burst = { total: 0, locked: false }
  const total = burst.total + delta
  const step = !burst.locked && Math.abs(total) >= 30 ? Math.sign(total) : 0
  return { time, total, locked: burst.locked || step !== 0, step }
}

export function swipeStep(dx, dy, width) {
  if (Math.abs(dy) > Math.abs(dx)) return 0
  return Math.abs(dx) >= Math.min(58, width * .09) ? -Math.sign(dx) : 0
}

// Coordinates are fractions of the stage. The fourth offset passes behind
// the selected print on its way between the upper and lower arcs.
//                 x     y    maxW  maxH  depth   roll  yaw
const wide = [
  [    0,    0, .50,  .91,     0,   -2,   0],
  [ .343, -.066, .26, .52,  -140,    9, -12],
  [ .285, -.305, .224, .33,  -390,   -7,  -8],
  [-.362,  .24, .154, .35,  -435,   10,   8],
  [    0,    0, .12,  .15,  -620,    0,   0],
  [ .328,  .23, .191, .34,  -445,    6,  -5],
  [-.245, -.23, .195, .43,  -345,  -13,   8],
  [-.327,  .01, .264, .54,  -165,   -7,  12],
]
const tall = [
  [    0,    0, .844, .62,    0,  -2,   0],
  [ .24,  -.28, .42, .27,  -125,  10, -13],
  [ .018, -.31, .35, .22,  -480,  -4,  -7],
  [-.25,  -.253,.34, .31,  -235,  -9,   6],
  [    0,    0, .16, .12,  -615,   0,   0],
  [ .232,  .28, .38, .26,  -235,  -7,  -9],
  [-.018,  .29, .30, .29,  -460,   5,   8],
  [-.24,   .25, .40, .24,  -120,   9,  11],
]

function gridSlot(index, width, height) {
  const cols = columns(width, height)
  const rows = prints.length / cols
  const x = (index % cols + .5) / cols - .5
  const y = (Math.floor(index / cols) + .5) / rows - .5
  return [x * .95, y * .965, .83 / cols, .80 / rows, 0, 0, 0]
}

export function layout({ view, index }, width, height) {
  const floatSlots = width < height * 1.25 ? tall : wide
  return prints.map((print, i) => {
    const offset = wrap(i - index)
    const [x, y, maxW, maxH, z, roll, yaw] = view === 'grid'
      ? gridSlot(i, width, height)
      : floatSlots[offset]
    const scale = Math.min(width * maxW / print.width, height * maxH / print.height, 1.3)
    return {
      x: x * width, y: y * height, z, roll, yaw, scale,
      hidden: view === 'float' && offset === prints.length / 2,
    }
  })
}

// Cancel foreshortening from the stage’s 1000px perspective for the
// specified end positions, while letting the path between them stay 3D.
export function transform(slot, drag = 0, entering = false) {
  const { x, y, z, roll, yaw, scale } = slot
  const depth = entering ? z - 1550 : z
  const distance = 1 - depth / 1000
  const spread = entering ? .15 : 1
  const dx = (x * spread + drag * (1 + z / 850)) * distance
  const dy = y * spread * distance
  const size = scale * distance * (entering ? .42 : 1)
  return [
    'translate(-50%, -50%)',
    `translate3d(${dx}px, ${dy}px, ${depth}px)`,
    `rotateY(${yaw + drag / 10}deg)`,
    `rotateZ(${roll + (entering ? -25 : 0)}deg)`,
    `scale(${size})`,
  ].join(' ')
}
