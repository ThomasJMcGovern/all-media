import { test } from 'node:test'
import assert from 'node:assert/strict'
import { prints, wrap, update, layout, transform, keyStep, swipeStep, wheelStep } from '../model.mjs'
import { readFileSync } from 'node:fs'

const start = { index: 0, view: 'float' }
const screens = [[320, 242], [390, 590], [768, 820], [900, 530], [1440, 760], [850, 220]]

test('every print has a distinct ID and a local WebP', () => {
  assert.equal(prints.length, new Set(prints.map(p => p.id)).size)
  for (const { id } of prints) {
    const bytes = readFileSync(new URL('../assets/' + id + '.webp', import.meta.url))
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  }
})

test('a view change keeps the exact print, including alternate shots of a project', () => {
  for (let index = 0; index < prints.length; index++) {
    const state = update(start, { type: 'select', index })
    const grid = update(state, { type: 'view', view: 'grid' })
    assert.equal(grid.index, index)
    assert.deepEqual(update(grid, { type: 'view', view: 'float' }), state)
  }
})

test('rapid navigation wraps in both directions, including across multiple cycles', () => {
  assert.equal(wrap(-1), prints.length - 1)
  assert.equal(wrap(2 * prints.length + 2), 2)
  let state = start
  for (const delta of [-3, 10, 2, -1]) state = update(state, { type: 'step', delta })
  assert.equal(state.index, wrap(8))
  assert.equal(start.index, 0)
})

test('horizontal swipes work in either direction and taps or vertical movement stay put', () => {
  assert.equal(swipeStep(-61, 16, 900), 1)
  assert.equal(swipeStep(42, 12, 390), -1)
  assert.equal(swipeStep(2, 4, 390), 0)
  assert.equal(swipeStep(-81, 150, 390), 0)
})

test('a burst of trackpad momentum produces only one step before the next gesture', () => {
  let burst = { time: -Infinity }
  const sequence = [[13, 0], [22, 10], [57, 35], [11, 72], [-55, 350]]
  assert.deepEqual(sequence.map(([delta, time]) => {
    burst = wheelStep(burst, delta, time)
    return burst.step
  }), [0, 1, 0, 0, -1])
})

test('up and down arrows use the actual column count in grid view', () => {
  assert.equal(keyStep('ArrowUp', 'grid', 375, 560), -2)
  assert.equal(keyStep('ArrowDown', 'grid', 1024, 545), 4)
  assert.equal(keyStep('ArrowUp', 'float', 1024, 545), -1)
  assert.equal(keyStep('Enter', 'grid', 375, 560), undefined)
})

test('selected image stays visible and centered in float mode on every screen', () => {
  for (const [w, h] of screens) {
    for (let index = 0; index < prints.length; index++) {
      const slots = layout({ ...start, index }, w, h)
      const chosen = slots[index]
      assert.deepEqual([chosen.x, chosen.y, chosen.z, chosen.hidden], [0, 0, 0, false])
      assert.equal(slots.filter(s => s.hidden).length, 1)
      assert.ok(prints[index].width * chosen.scale < w)
      assert.ok(prints[index].height * chosen.scale < h)
      assert.notEqual(transform(chosen, 0, true), transform(chosen))
      assert.doesNotMatch(transform(chosen), /NaN|Infinity/)
    }
  }
})

test('grid gives each print a unique position within the viewport', () => {
  for (const [w, h] of screens) {
    const slots = layout({ view: 'grid', index: 3 }, w, h)
    assert.equal(new Set(slots.map(s => [s.x, s.y].join(','))).size, prints.length)
    slots.forEach((slot, i) => {
      assert.equal(slot.hidden, false)
      assert.ok(2 * Math.abs(slot.x) + prints[i].width * slot.scale < w)
      assert.ok(2 * Math.abs(slot.y) + prints[i].height * slot.scale < h)
    })
  }
})

test('a thumbnail can jump between two photos from one project without leaving the grid', () => {
  const grid = update(start, { type: 'view', view: 'grid' })
  const other = prints.findIndex((p, i) => i > 0 && p.slug === prints[0].slug)
  assert.ok(other > 0)
  const selected = update(grid, { type: 'select', index: other })
  assert.deepEqual(selected, { index: other, view: 'grid' })
  assert.equal(update(selected, { type: 'view', view: 'float' }).index, other)
})
