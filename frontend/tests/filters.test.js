import { test } from 'node:test'
import assert from 'node:assert/strict'
import { availability, schedule, filterWorkshops } from '../src/filters.js'

const items = [
  { title: 'Making Music', category: 'Music', room: 'Studio B', host: 'An Le', capacity: 2, confirmed: 1 },
  { title: 'Charting', category: 'Data', room: 'Lab', host: 'Lan Ho', capacity: 1, confirmed: 1,
    status: 'WAITLISTED', position: 2 },
  { title: 'Harmony', category: 'Music', room: 'Studio A', host: 'Lan Ho', capacity: 3, confirmed: 1,
    status: 'CONFIRMED' }
]

test('search combines words across title, location and host', () => {
  assert.deepEqual(filterWorkshops(items, { query: '  stuDio  LAN harmony ' }), [items[2]])
})

test('category, personal booking and availability filters compose', () => {
  assert.deepEqual(filterWorkshops(items, { mine: true }), items.slice(1))
  assert.deepEqual(filterWorkshops(items, { category: 'Music', mine: true, openOnly: true }), [items[2]])
  assert.deepEqual(filterWorkshops(items, { category: 'Data', openOnly: true }), [])
})

test('a personal status takes precedence over general availability', () => {
  assert.deepEqual(items.map(availability), ['1 seat left', 'Waitlist #2', 'Seat confirmed'])
  assert.equal(availability({ ...items[1], status: null }), 'Waitlist only')
  assert.equal(availability({ ...items[2], status: null }), '2 seats left')
})

test('calendar shows the local date and time in Vietnam across a year boundary', () => {
  assert.deepEqual(schedule({ startsAt: '2026-12-31T18:30:00Z', minutes: 90 }),
    { day: '1', month: 'Jan', date: 'Friday, January 1', time: '01:30 – 03:00' })
})
