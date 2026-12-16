import assert from 'node:assert/strict'
import test from 'node:test'
import { keys, units } from '../src/data/keyLayout.ts'
import {
  accuracy,
  day,
  masteryAfter,
  prioritize,
  reviewGroup,
  schedule,
  startOfDay,
  streak,
} from '../src/utils/review.ts'
import { backup, parseBackup } from '../src/utils/exportImport.ts'

const now = new Date(2026, 3, 5, 12).getTime()

test('104 distinct physical keys stay within bounds and do not overlap', () => {
  assert.equal(keys.length, 104)
  assert.equal(new Set(keys.map((k) => k.code)).size, 104)
  assert.equal(keys.filter((k) => k.section === 'Numeric keypad').length, 17)
  for (const a of keys) {
    assert.ok(a.x >= 0 && a.x + a.width <= units + 0.001 && a.y >= 0 && a.y + a.height <= 6.351)
    for (const b of keys) {
      if (a === b) continue
      assert.ok(
        a.x + a.width <= b.x + 0.001 ||
          b.x + b.width <= a.x + 0.001 ||
          a.y + a.height <= b.y + 0.001 ||
          b.y + b.height <= a.y + 0.001,
        a.code + ' overlaps ' + b.code,
      )
    }
  }
})

test('remembered doubles intervals, difficult adds 20%, forgot resets to ten minutes', () => {
  let review
  for (const n of [1, 2, 3]) {
    review = schedule(review, 'Remembered', now + n * day)
    assert.equal(review.interval, 2 ** (n - 1) * day)
    assert.equal(review.repetitions, n)
  }
  assert.equal(masteryAfter(review), 'Mastered')
  const hard = schedule(review, 'Difficult', now + 4 * day)
  assert.equal(hard.interval, Math.round(1.2 * review.interval))
  assert.equal(hard.repetitions, 0)
  const forgot = schedule(hard, 'Forgot', now + 5 * day)
  assert.equal(forgot.nextReviewAt, forgot.reviewedAt + 600000)
  assert.equal(masteryAfter(forgot), 'Needs practice')
  assert.equal(accuracy([review, hard, forgot]), '33%')
  assert.deepEqual(forgot, schedule(hard, 'Forgot', now + 5 * day))
})

test('queues respect local midnight and prioritize due lapses ahead of fresh cards', () => {
  const room = (code, result, time) => ({
    code,
    createdAt: time,
    history: result ? [schedule(undefined, result, time)] : [],
  })
  const fresh = room('KeyQ', null, now)
  const old = room('KeyB', 'Forgot', now - day)
  const future = room('KeyA', 'Remembered', now)
  const difficult = room('KeyC', 'Difficult', now - day)
  assert.equal(reviewGroup(fresh, now), 'Due today')
  assert.equal(reviewGroup(old, now), 'Overdue')
  assert.equal(reviewGroup(future, now), 'Upcoming')
  assert.deepEqual(prioritize([fresh, future, difficult, old], now), [old, difficult, fresh, future])
  assert.equal(
    streak(
      [0, -1, -1, -3].map((offset) => ({ reviewedAt: startOfDay(now, offset) })),
      now,
    ),
    2,
  )
  assert.equal(streak([], now), 0)
})

test('valid exports round-trip and invalid keys, malformed reviews and remote images are refused', () => {
  const room = {
    code: 'KeyQ',
    id: 'q',
    title: 'Quadratic',
    formula: 'ax² + bx + c = 0',
    subject: 'Maths',
    explanation: '',
    shortNote: '',
    mnemonic: '',
    tags: ['algebra'],
    image: '',
    difficulty: 'Hard',
    mastery: 'Learning',
    createdAt: now,
    updatedAt: now,
    history: [schedule(undefined, 'Remembered', now)],
  }
  const p = {
    id: 'test',
    name: 'Study',
    subject: 'Maths',
    description: '',
    createdAt: now,
    updatedAt: now,
    rooms: { KeyQ: room },
  }
  assert.deepEqual(parseBackup(backup([p])), [p])
  assert.throws(() => parseBackup('missing'), /Invalid JSON/)
  assert.throws(() => parseBackup('{}'), /version 1/)
  for (const rooms of [
    { KeyX: room },
    { KeyQ: { ...room, image: 'https://example.com' } },
    { KeyQ: { ...room, history: [{}] } },
  ]) {
    assert.throws(() => parseBackup(backup([{ ...p, rooms }])), /Invalid key/)
  }
})
