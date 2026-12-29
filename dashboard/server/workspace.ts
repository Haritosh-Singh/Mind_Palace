import { z } from 'zod'
import { ApiError, lockAccount, type Sql } from './db.ts'
import { entitlements, requirePremium } from './access.ts'
import { canCreateRoom } from '../../src/services/entitlements.ts'
import { difficulties, levels, ratings, type Palace, type Room } from '../../src/types.ts'
import { keyByCode } from '../../src/data/keyLayout.ts'
import { masteryAfter, schedule } from '../../src/utils/review.ts'

const name = z.string().trim().min(1).max(60)
const code = z.string().refine((value) => keyByCode.has(value))
const info = z.strictObject({ name, subject: name, description: z.string().max(500) })
const timestamp = z.number().int().min(0).max(8640000000000000)
const review = z
  .strictObject({
    result: z.enum(ratings),
    reviewedAt: timestamp,
    nextReviewAt: timestamp,
    interval: z
      .number()
      .int()
      .positive()
      .max(365 * 86400000),
    repetitions: z.number().int().nonnegative(),
  })
  .refine((r) => r.nextReviewAt === r.reviewedAt + r.interval)
const content = z.strictObject({
  title: z.string().trim().min(1).max(120),
  subject: name,
  formula: z.string().trim().min(1).max(5000),
  explanation: z.string().max(10000),
  shortNote: z.string().max(2000),
  mnemonic: z.string().max(2000),
  image: z
    .string()
    .max(2700000)
    .regex(/^$|^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z\d+/]+={0,2}$/),
  tags: z
    .array(z.string().trim().min(1).max(500))
    .max(500)
    .refine((tags) => tags.join(',').length <= 500),
  difficulty: z.enum(difficulties),
  mastery: z.enum(levels),
})
const importedRoom = content.extend({
  id: z.string().max(100),
  code,
  createdAt: timestamp,
  updatedAt: timestamp,
  history: z.array(review),
})
const importedPalace = info.extend({
  id: z.string().max(100),
  createdAt: timestamp,
  updatedAt: timestamp,
  rooms: z.record(code, importedRoom),
})
const imports = z
  .strictObject({ sources: z.array(importedPalace).min(1), duplicate: z.boolean() })
  .refine(({ sources, duplicate }) =>
    sources.every(
      (p) =>
        (duplicate || (p.createdAt > 0 && p.updatedAt > 0)) &&
        Object.entries(p.rooms).every(
          ([key, r]) => r.code === key && (duplicate || (r.createdAt > 0 && r.updatedAt > 0)),
        ),
    ),
  )
const ms = (value: Date | string) => new Date(value).getTime()

export async function listPalaces(sql: Sql, user: string): Promise<Palace[]> {
  const { rows } = await sql.query(
    `SELECT p.*, coalesce(jsonb_object_agg(r.code,
    r.room_data || jsonb_build_object('id',r.room_id,'code',r.code,'title',r.room_name))
    FILTER (WHERE r.room_id IS NOT NULL),'{}') AS rooms FROM palaces p
    LEFT JOIN rooms r ON r.palace_id=p.palace_id AND r.user_id=p.user_id
    WHERE p.user_id=$1 GROUP BY p.palace_id ORDER BY p.created_at,p.palace_name`,
    [user],
  )
  return rows.map((p) => ({
    id: p.palace_id,
    name: p.palace_name,
    description: p.description,
    subject: p.palace_data.subject,
    createdAt: ms(p.created_at),
    updatedAt: ms(p.updated_at),
    rooms: p.rooms,
  }))
}

function found(count: number | null) {
  if (!count) throw new ApiError(404, 'Room or palace not found.')
}

async function capacity(sql: Sql, user: string, count: number) {
  if (!canCreateRoom(await entitlements(sql, user), count)) {
    throw new ApiError(403, 'This would exceed your room limit across all palaces.')
  }
}

async function insertRoom(sql: Sql, user: string, palace: string, room: Omit<Room, 'id'>) {
  const { code, title, ...data } = room
  const added = await sql.query(
    `INSERT INTO rooms(user_id,palace_id,code,room_name,room_data)
    SELECT $1, palace_id, $3, $4, $5 FROM palaces WHERE user_id=$1 AND palace_id=$2 RETURNING room_id`,
    [user, palace, code, title, data],
  )
  found(added.rowCount)
  return added.rows[0].room_id as string
}

export async function mutate(sql: Sql, user: string, method: string, path: string, body: unknown) {
  await lockAccount(sql, user)
  const [resource, rawId] = path.split('/')
  const now = Date.now()
  if (resource === 'palaces' && method === 'POST' && !rawId) {
    const batch = body && typeof body === 'object' && 'sources' in body ? imports.parse(body) : null
    const sources = batch?.sources ?? [{ ...info.parse(body), rooms: {}, createdAt: now }]
    await capacity(
      sql,
      user,
      sources.reduce((sum, p) => sum + Object.keys(p.rooms).length, 0),
    )
    const names = new Set(
      (await sql.query('SELECT lower(palace_name) AS name FROM palaces WHERE user_id=$1', [user])).rows.map(
        (r) => r.name,
      ),
    )
    const ids: string[] = []
    for (const p of sources) {
      let title = p.name
      let n = 1
      while (batch && names.has(title.toLowerCase())) {
        const suffix = n === 1 ? ' (copy)' : ' (copy ' + n + ')'
        title = p.name.slice(0, 60 - suffix.length) + suffix
        n++
      }
      names.add(title.toLowerCase())
      const result = await sql.query(
        `INSERT INTO palaces(user_id,palace_name,description,palace_data,created_at)
        VALUES($1,$2,$3,$4,$5) RETURNING palace_id`,
        [user, title, p.description, { subject: p.subject }, new Date(batch?.duplicate ? now : p.createdAt)],
      )
      const id = result.rows[0].palace_id
      ids.push(id)
      for (const room of Object.values<Room>(p.rooms)) {
        await insertRoom(
          sql,
          user,
          id,
          batch?.duplicate
            ? {
                ...room,
                history: [],
                mastery: 'Learning',
                createdAt: now,
                updatedAt: now,
              }
            : room,
        )
      }
    }
    return { ids }
  }
  if (resource === 'rooms' && method === 'POST' && !rawId) {
    const data = z.strictObject({ palaceId: z.uuid(), code, content }).parse(body)
    await capacity(sql, user, 1)
    const id = await insertRoom(sql, user, data.palaceId, {
      ...data.content,
      code: data.code,
      history: [],
      createdAt: now,
      updatedAt: now,
    })
    return { id }
  }
  const id = z.uuid().parse(rawId)
  if (resource === 'palaces' && method === 'PATCH') {
    const data = info.parse(body)
    found(
      (
        await sql.query(
          `UPDATE palaces SET palace_name=$3,description=$4,palace_data=$5,updated_at=now()
      WHERE user_id=$1 AND palace_id=$2`,
          [user, id, data.name, data.description, { subject: data.subject }],
        )
      ).rowCount,
    )
  } else if (resource === 'palaces' && method === 'DELETE') {
    const count = await sql.query('SELECT count(*)::int AS total FROM palaces WHERE user_id=$1', [user])
    if (count.rows[0].total <= 1) throw new ApiError(409, 'Keep at least one palace.')
    found((await sql.query('DELETE FROM palaces WHERE user_id=$1 AND palace_id=$2', [user, id])).rowCount)
  } else if (resource === 'rooms' && method === 'DELETE') {
    found((await sql.query('DELETE FROM rooms WHERE user_id=$1 AND room_id=$2', [user, id])).rowCount)
  } else if (resource === 'rooms' && method === 'PATCH') {
    const result = await sql.query('SELECT room_data,room_name FROM rooms WHERE user_id=$1 AND room_id=$2', [
      user,
      id,
    ])
    found(result.rowCount)
    const room: Room = result.rows[0].room_data
    let title = result.rows[0].room_name
    if (body && typeof body === 'object' && 'rating' in body) {
      const { rating } = z.strictObject({ rating: z.enum(ratings) }).parse(body)
      const event = schedule(room.history.at(-1), rating, now)
      room.history.push(event)
      room.mastery = masteryAfter(event)
    } else {
      const data = content.parse(body)
      title = data.title
      Object.assign(room, data)
    }
    room.updatedAt = now
    await sql.query(
      'UPDATE rooms SET room_name=$3,room_data=$4,updated_at=now() WHERE user_id=$1 AND room_id=$2',
      [user, id, title, room],
    )
  } else throw new ApiError(404, 'Unknown workspace action.')
  return { ok: true }
}

const tables = { quiz: 'quiz_progress', reviews: 'repetition_progress', walkthrough: 'walkthrough_progress' }
export async function progress(sql: Sql, user: string, mode: string, body?: unknown) {
  await requirePremium(sql, user)
  const table = tables[z.enum(['quiz', 'reviews', 'walkthrough']).parse(mode)]
  if (body === undefined)
    return (await sql.query('SELECT palace_id,progress FROM ' + table + ' WHERE user_id=$1', [user])).rows
  const data = z
    .strictObject({
      palaceId: z.uuid(),
      position: z.number().int().min(0).max(104),
      codes: z.array(code).max(104).optional(),
      results: z.array(z.enum(ratings)).max(104).optional(),
    })
    .parse(body)
  if (mode === 'walkthrough' && data.position >= 104) throw new ApiError(400, 'Invalid walkthrough position.')
  if (
    mode !== 'walkthrough' &&
    (!data.codes ||
      !data.results ||
      data.results.length !== data.position ||
      data.position > data.codes.length ||
      new Set(data.codes).size !== data.codes.length)
  )
    throw new ApiError(400, 'Invalid study session.')
  await sql.query(
    'INSERT INTO ' +
      table +
      ` (user_id,palace_id,progress) VALUES ($1,$2,$3)
    ON CONFLICT(user_id,palace_id) DO UPDATE SET progress=excluded.progress,updated_at=now()`,
    [user, data.palaceId, data],
  )
  return { ok: true }
}
