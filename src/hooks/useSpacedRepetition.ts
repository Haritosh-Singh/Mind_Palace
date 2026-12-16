import { useEffect, useState } from 'react'
import type { Palace } from '../types'
import { dueAt, prioritize, reviewGroup } from '../utils/review'

export function useClock(palace?: Palace) {
  const [clock, setClock] = useState(Date.now)
  useEffect(() => {
    const tick = () => setClock(Date.now())
    const timer = window.setInterval(tick, 15000)
    window.addEventListener('focus', tick)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', tick)
    }
  }, [])
  return Math.max(clock, palace?.updatedAt ?? 0)
}

export function reviewQueues(palace: Palace, now: number) {
  const all = prioritize(Object.values(palace.rooms), now)
  return {
    ready: all.filter((r) => dueAt(r) <= now),
    groups: {
      'Due today': all.filter((r) => reviewGroup(r, now) === 'Due today'),
      Overdue: all.filter((r) => reviewGroup(r, now) === 'Overdue'),
      Upcoming: all.filter((r) => reviewGroup(r, now) === 'Upcoming'),
      Mastered: all.filter((r) => r.mastery === 'Mastered'),
    },
  }
}
