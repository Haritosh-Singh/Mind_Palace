import type { Mastery, Rating, Review, Room } from '../types.ts'

const minute = 60_000
export const day = 1440 * minute

export function schedule(previous: Review | undefined, result: Rating, now: number): Review {
  const last = previous?.interval ?? 0
  const repetitions = result === 'Remembered' ? (previous?.repetitions ?? 0) + 1 : 0
  let interval = 10 * minute
  if (result === 'Difficult') interval = Math.max(60 * minute, Math.round(last * 1.2))
  if (result === 'Remembered') interval = Math.max(day, last * 2)
  interval = Math.min(interval, day * 365)
  return { result, repetitions, interval, reviewedAt: now, nextReviewAt: now + interval }
}

export function masteryAfter(review: Review): Mastery {
  if (review.result === 'Forgot') return 'Needs practice'
  return review.repetitions >= 3 ? 'Mastered' : 'Learning'
}

export const dueAt = (r: Room) => r.history.at(-1)?.nextReviewAt ?? r.createdAt

export function startOfDay(now: number, offset = 0) {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + offset)
  return d.getTime()
}

export function reviewGroup(room: Room, now: number) {
  if (dueAt(room) < startOfDay(now)) return 'Overdue'
  if (dueAt(room) < startOfDay(now, 1)) return 'Due today'
  return 'Upcoming'
}

export function prioritize(rooms: Room[], now: number) {
  function rank(room: Room) {
    const last = room.history.at(-1)
    if (last?.result === 'Forgot') return 0
    if (last?.result === 'Difficult') return 1
    if (room.mastery === 'Needs practice') return 2
    return last ? 4 : 3
  }
  return [...rooms].sort(
    (a, b) =>
      Number(dueAt(a) > now) - Number(dueAt(b) > now) ||
      rank(a) - rank(b) ||
      dueAt(a) - dueAt(b) ||
      a.code.localeCompare(b.code),
  )
}

export function accuracy(reviews: Pick<Review, 'result'>[]) {
  if (!reviews.length) return '—'
  return (
    Math.round((reviews.filter((r) => r.result === 'Remembered').length * 100) / reviews.length) + '%'
  )
}

export function streak(reviews: Review[], now: number) {
  const dates = new Set(reviews.map((r) => startOfDay(r.reviewedAt)))
  const offset = dates.has(startOfDay(now)) ? 0 : -1
  let count = 0
  while (dates.has(startOfDay(now, offset - count))) count++
  return count
}
