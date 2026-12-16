import { difficulties, levels, ratings, type Palace, type Review, type Room } from '../types.ts'
import { keyByCode } from '../data/keyLayout.ts'
import { day } from './review.ts'

export function backup(palaces: Palace[]) {
  return JSON.stringify({ app: 'KeyPalace', version: 1, exportedAt: Date.now(), palaces }, null, 2)
}

export function exportPalaces(palaces: Palace[]) {
  const blob = new Blob([backup(palaces)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download =
    'keypalace-' +
    (palaces.length === 1 ? palaces[0].name : 'all') +
    '-' +
    new Date().toISOString().slice(0, 10) +
    '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function text(v: unknown, limit: number, required = false): v is string {
  return typeof v === 'string' && v.length <= limit && (!required || !!v.trim())
}
function timestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value < 8.64e15
}
function validReview(value: unknown): value is Review {
  return (
    object(value) &&
    ratings.some((r) => r === value.result) &&
    timestamp(value.reviewedAt) &&
    timestamp(value.nextReviewAt) &&
    timestamp(value.interval) &&
    value.interval <= 365 * day &&
    value.nextReviewAt === value.reviewedAt + value.interval &&
    typeof value.repetitions === 'number' &&
    Number.isSafeInteger(value.repetitions) &&
    value.repetitions >= 0
  )
}

function validRoom(value: unknown, code: string): value is Room {
  return (
    object(value) &&
    value.code === code &&
    keyByCode.has(code) &&
    text(value.id, 100, true) &&
    text(value.title, 120, true) &&
    text(value.subject, 60, true) &&
    text(value.formula, 5000, true) &&
    text(value.explanation, 10000) &&
    text(value.shortNote, 2000) &&
    text(value.mnemonic, 2000) &&
    text(value.image, 2_700_000) &&
    (!value.image || /^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z\d+/]+={0,2}$/.test(value.image)) &&
    Array.isArray(value.tags) &&
    value.tags.every((tag) => text(tag, 500, true)) &&
    value.tags.join(',').length <= 500 &&
    levels.some((l) => l === value.mastery) &&
    difficulties.some((d) => d === value.difficulty) &&
    timestamp(value.createdAt) &&
    timestamp(value.updatedAt) &&
    Array.isArray(value.history) &&
    value.history.every(validReview)
  )
}

export function parseBackup(json: string): Palace[] {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    throw new Error('Invalid JSON. Choose a KeyPalace export file.')
  }
  if (
    !object(data) ||
    data.app !== 'KeyPalace' ||
    data.version !== 1 ||
    !timestamp(data.exportedAt) ||
    !Array.isArray(data.palaces) ||
    !data.palaces.length
  )
    throw new Error('Expected a KeyPalace version 1 backup with at least one palace.')
  return data.palaces.map((entry: unknown, index: number) => {
    if (
      !object(entry) ||
      !text(entry.id, 100, true) ||
      !text(entry.name, 60, true) ||
      !text(entry.subject, 60, true) ||
      !text(entry.description, 500) ||
      !timestamp(entry.createdAt) ||
      !timestamp(entry.updatedAt) ||
      !object(entry.rooms)
    )
      throw new Error('Invalid palace or metadata at position ' + (index + 1) + '.')
    const rooms: Palace['rooms'] = {}
    for (const [code, room] of Object.entries(entry.rooms)) {
      if (!validRoom(room, code))
        throw new Error('Invalid key, room or review data for ' + entry.name + ' · ' + code + '.')
      rooms[code] = room
    }
    const { id, name, subject, description, createdAt, updatedAt } = entry
    return { id, name: name.trim(), subject, description, createdAt, updatedAt, rooms }
  })
}
