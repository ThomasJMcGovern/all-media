import { prints, update, keyStep, swipeStep, wheelStep, layout, transform } from './model.mjs'

const stage = document.querySelector('#stage')
const gallery = document.querySelector('#gallery')
const modes = document.querySelectorAll('[data-mode]')
const link = document.querySelector('#case-link')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const number = n => String(n).padStart(2, '0')

let state = { index: 0, view: 'float' }
let drag = null
let opening = 0
let wheel = { time: -Infinity }
let slots = []

const cards = prints.map((print, i) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'print'
  button.style.width = print.width + 'px'
  button.style.height = print.height + 'px'
  const image = new Image(print.width, print.height)
  image.alt = print.alt
  image.draggable = false
  image.src = './assets/' + print.id + '.webp'
  button.append(image)
  button.addEventListener('click', () => {
    if (i === state.index && state.view === 'float') {
      link.click()
    } else {
      choose({ type: 'select', index: i }, true)
      if (state.view === 'grid') choose({ type: 'view', view: 'float' }, true)
    }
  })
  stage.append(button)
  return button
})

const strip = document.querySelector('#thumbnails')
const thumbnails = prints.map((print, i) => {
  const thumb = document.createElement('button')
  thumb.type = 'button'
  thumb.setAttribute('aria-label', 'Select ' + number(i + 1) + ', ' + print.detail)
  const image = new Image()
  image.src = cards[i].firstElementChild.src
  image.alt = ''
  image.draggable = false
  thumb.append(image)
  thumb.addEventListener('click', () => choose({ type: 'select', index: i }))
  strip.append(thumb)
  return thumb
})

function paint(offset = 0, entering = false) {
  cards.forEach((card, i) => {
    const slot = slots[i]
    card.style.transform = transform(slot, offset, entering)
    card.style.opacity = slot.hidden ? 0 : 1
    card.style.zIndex = 1000 + slot.z
    card.style.pointerEvents = slot.hidden ? 'none' : ''
  })
}

function render(entering = false) {
  gallery.dataset.view = state.view
  modes.forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === state.view))
  const print = prints[state.index]
  document.querySelector('#count').textContent = number(state.index + 1) + ' / ' + number(prints.length)
  document.querySelector('#project').textContent = print.title
  document.querySelector('#detail').textContent = print.detail
  document.querySelector('#instructions').textContent = state.view === 'grid'
    ? 'Select an image to bring it forward'
    : 'Drag, scroll or use the arrow keys'
  link.href = 'https://teejmcgovern.com/work/' + print.slug
  link.setAttribute('aria-label', 'View project for ' + print.title)
  slots = layout(state, stage.clientWidth, stage.clientHeight)
  cards.forEach((card, i) => {
    const selected = state.index === i
    thumbnails[i].setAttribute('aria-current', selected)
    // Keep a visible paper edge even on small, scaled-down images.
    const edge = state.view === 'grid' ? 3 : selected ? Math.min(9, stage.clientWidth / 75) : 3
    card.style.setProperty('--edge', edge / slots[i].scale + 'px')
    const label = prints[i].title + ', ' + prints[i].detail
    card.tabIndex = selected ? 0 : -1
    card.setAttribute('aria-current', selected)
    card.setAttribute('aria-label', selected && state.view === 'float'
      ? 'View project for ' + label
      : 'Show ' + label)
    card.setAttribute('aria-hidden', slots[i].hidden)
  })
  paint(0, entering)
}

// No timeout commits a stale selection. Gestures take precedence over
// the entrance and all transitions continue from the current visual state.
function interrupt() {
  cancelAnimationFrame(opening)
  stage.classList.remove('opening')
}

function choose(event, focus = false) {
  interrupt()
  if (drag) releaseDrag()
  state = update(state, event)
  render()
  if (focus) cards[state.index].focus({ preventScroll: true })
}

modes.forEach(button => button.addEventListener('click', () => choose({ type: 'view', view: button.dataset.mode })))
document.querySelector('#previous').onclick = () => choose({ type: 'step', delta: -1 })
document.querySelector('#next').onclick = () => choose({ type: 'step', delta: 1 })

window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const delta = keyStep(event.key, state.view, stage.clientWidth, stage.clientHeight)
  if (!delta) return
  event.preventDefault()
  choose({ type: 'step', delta }, true)
})

stage.addEventListener('wheel', event => {
  if (state.view !== 'float' || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  const size = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
  wheel = wheelStep(wheel, delta * size, event.timeStamp)
  if (wheel.step) choose({ type: 'step', delta: wheel.step }, stage.contains(document.activeElement))
}, { passive: false })

// Pointer capture starts only after a horizontal gesture. Until then,
// native taps, button focus and vertical page movement stay available.
stage.addEventListener('pointerdown', event => {
  if (state.view !== 'float' || event.button !== 0 || !event.isPrimary) return
  interrupt()
  paint()
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false }
})
stage.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return
  const dx = event.clientX - drag.x
  const dy = event.clientY - drag.y
  if (!drag.active && Math.abs(dx) > Math.max(7, Math.abs(dy))) {
    stage.setPointerCapture(drag.id)
    stage.classList.add('dragging')
    drag.active = true
  }
  if (drag.active && !reduced.matches) paint(Math.max(-100, Math.min(100, dx * .58)))
})

function releaseDrag() {
  const id = drag.id
  drag = null
  stage.classList.remove('dragging')
  if (stage.hasPointerCapture(id)) stage.releasePointerCapture(id)
}

stage.addEventListener('pointerup', event => {
  if (drag?.id !== event.pointerId) return
  const delta = swipeStep(event.clientX - drag.x, event.clientY - drag.y, stage.clientWidth)
  releaseDrag()
  if (delta) choose({ type: 'step', delta }, stage.contains(document.activeElement))
  else paint()
})
function cancelDrag(event) {
  if (event.pointerId === drag?.id) {
    releaseDrag()
    paint()
  }
}
stage.addEventListener('pointercancel', cancelDrag)
stage.addEventListener('lostpointercapture', cancelDrag)

function start() {
  if (reduced.matches) return render()
  render(true)
  stage.classList.add('opening')
  opening = requestAnimationFrame(() => {
    opening = requestAnimationFrame(() => paint())
  })
}

window.addEventListener('resize', () => {
  stage.classList.add('resizing')
  choose({ type: 'view', view: state.view })
  requestAnimationFrame(() => stage.classList.remove('resizing'))
})
reduced.addEventListener('change', () => choose({ type: 'view', view: state.view }))
start()
