import { newId } from './id'
import Dexie, { type Table } from 'dexie'
import type { Content, Palace, PalaceInfo, Rating } from '../types'
import { starterPalaces } from '../data/starter'
import { masteryAfter, schedule } from './review'

const db = new Dexie('keypalace')
db.version(1).stores({ palaces: 'id, createdAt' })
const palaces: Table<Palace, string> = db.table('palaces')
db.on('populate', () => palaces.bulkAdd(starterPalaces()))

export async function existingPalaces() {
  return await Dexie.exists('keypalace') ? loadPalaces() : []
}

export async function loadPalaces() {
  const list = await palaces.toArray()
  return list.sort((a, b) => a.createdAt - b.createdAt || a.name.localeCompare(b.name))
}

// Read the current record inside the write transaction to preserve concurrent edits to other keys.
async function change(id: string, update: (palace: Palace) => void) {
  return db.transaction('rw', palaces, async () => {
    const palace = await palaces.get(id)
    if (!palace) throw new Error('This palace no longer exists.')
    update(palace)
    palace.updatedAt = Date.now()
    await palaces.put(palace)
  })
}

export async function createPalace(info: PalaceInfo) {
  const now = Date.now()
  return palaces.add({ ...info, id: newId(), createdAt: now, updatedAt: now, rooms: {} })
}

export const renamePalace = (id: string, info: PalaceInfo) => change(id, (p) => Object.assign(p, info))

export async function removePalace(id: string) {
  await db.transaction('rw', palaces, async () => {
    if ((await palaces.count()) <= 1)
      throw new Error('Create another palace before deleting the last one.')
    await palaces.delete(id)
  })
}

export function addCopies(sources: Palace[], duplicate = false) {
  return db.transaction('rw', palaces, async () => {
    const names = new Set((await palaces.toArray()).map((p) => p.name.toLowerCase()))
    const copies = sources.map((source) => {
      const copy = structuredClone(source)
      copy.id = newId()
      let n = 1
      while (names.has(copy.name.toLowerCase())) {
        const suffix = n === 1 ? ' (copy)' : ' (copy ' + n + ')'
        copy.name = source.name.slice(0, 60 - suffix.length) + suffix
        n++
      }
      names.add(copy.name.toLowerCase())
      if (duplicate) copy.createdAt = copy.updatedAt = Date.now()
      for (const room of Object.values(copy.rooms)) {
        room.id = newId()
        if (duplicate) {
          room.history = []
          room.mastery = 'Learning'
          room.createdAt = room.updatedAt = copy.createdAt
        }
      }
      return copy
    })
    await palaces.bulkAdd(copies)
    return copies
  })
}

export function saveRoom(id: string, code: string, content: Content) {
  return change(id, (p) => {
    const old = p.rooms[code]
    const now = Date.now()
    p.rooms[code] = {
      ...content,
      id: old?.id ?? newId(),
      code,
      history: old?.history ?? [],
      createdAt: old?.createdAt ?? now,
      updatedAt: now,
    }
  })
}

export const removeRoom = (id: string, code: string) =>
  change(id, (p) => {
    delete p.rooms[code]
  })

export function rateRoom(id: string, code: string, result: Rating) {
  return change(id, (p) => {
    const room = p.rooms[code]
    if (!room) throw new Error('This room no longer exists.')
    const review = schedule(room.history.at(-1), result, Date.now())
    room.history.push(review)
    room.mastery = masteryAfter(review)
  })
}
