import { useState } from 'react'
import { api, useAccount } from '../services/account'
import { notify } from '../store/palaceStore'
import type { Palace, Rating, Room } from '../types'

let saving = Promise.resolve()
export function useStudySession(palace: Palace, mode: 'quiz' | 'reviews') {
  const key = mode + '/' + palace.id
  const [session, setSession] = useState(() => {
    const saved = useAccount.getState().account?.sessions[key]
    const queue = saved?.codes.map((code) => palace.rooms[code]) ?? []
    return saved && queue.every(Boolean) ? { queue, resume: saved.results } : { queue: [], resume: [] }
  })
  function persist(rooms: Room[], results: Rating[]) {
    const account = useAccount.getState().account
    if (!account) return
    const progress = { codes: rooms.map((room) => room.code), results }
    useAccount.setState({ account: { ...account, sessions: { ...account.sessions, [key]: progress } } })
    saving = saving
      .then(async () => {
        await api('progress/' + mode, 'PATCH', { palaceId: palace.id, position: results.length, ...progress })
      })
      .catch(() => notify('Session position could not sync.'))
  }
  return {
    ...session,
    save: (results: Rating[]) => persist(session.queue, results),
    setQueue: (queue: Room[]) => {
      setSession({ queue, resume: [] })
      persist(queue, [])
    },
  }
}
