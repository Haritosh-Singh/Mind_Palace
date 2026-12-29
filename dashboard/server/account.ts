import { createServerAdmin } from '@aws-amplifygen3/auth-js/server'
import { z } from 'zod'
import { ApiError, lockAccount, type Sql } from './db.ts'
import type { Identity } from './auth.ts'
import { entitlements } from './access.ts'
import { listPalaces } from './workspace.ts'
import { history } from './payments.ts'

const settings = z.strictObject({
  name: z.string().trim().min(1).max(100).optional(),
  avatar: z
    .url({ protocol: /^https$/ })
    .max(2048)
    .nullable()
    .optional(),
  theme: z.enum(['dark', 'light', 'system']).optional(),
  preferences: z
    .strictObject({
      physical: z.boolean().optional(),
      collapsed: z.boolean().optional(),
      analytics: z.boolean().optional(),
      active: z.uuid().optional(),
    })
    .optional(),
  preferredProvider: z.enum(['openai', 'anthropic', 'gemini']).optional(),
})

export async function workspace(sql: Sql, user: Identity) {
  const {
    rows: [profile],
  } = await sql.query(
    `SELECT user_id AS id,full_name AS name,email,avatar_url AS avatar,
     theme,preferences,preferred_ai_provider AS "preferredProvider"
     FROM profiles JOIN user_settings USING(user_id) WHERE user_id=$1`,
    [user.id],
  )
  const access = await entitlements(sql, user.id)
  const positions: Record<string, number> = {}
  const sessions: Record<string, unknown> = {}
  if (access.plan === 'premium') {
    const rows = await sql.query(
      `SELECT palace_id, 'walkthrough' AS mode,progress FROM walkthrough_progress WHERE user_id=$1
      UNION ALL SELECT palace_id,'quiz',progress FROM quiz_progress WHERE user_id=$1
      UNION ALL SELECT palace_id,'reviews',progress FROM repetition_progress WHERE user_id=$1`,
      [user.id],
    )
    for (const row of rows.rows) {
      if (row.mode === 'walkthrough') positions[row.palace_id] = row.progress.position
      else sessions[row.mode + '/' + row.palace_id] = row.progress
    }
  }
  return { profile, access, positions, sessions, palaces: await listPalaces(sql, user.id) }
}

export async function update(sql: Sql, user: Identity, body: unknown) {
  const changes = settings.parse(body)
  const { preferences } = changes
  if (preferences?.active) {
    const owned = await sql.query('SELECT 1 FROM palaces WHERE user_id=$1 AND palace_id=$2', [
      user.id,
      preferences.active,
    ])
    if (!owned.rowCount) throw new ApiError(404, 'Palace unavailable.')
  }
  await sql.query(
    `UPDATE profiles SET full_name=coalesce($2,full_name),
    avatar_url=CASE WHEN $3 THEN $4 ELSE avatar_url END,updated_at=now() WHERE user_id=$1`,
    [user.id, changes.name, 'avatar' in changes, changes.avatar],
  )
  await sql.query(
    `UPDATE user_settings SET preferences=preferences || $2::jsonb,
    theme=coalesce($3,theme),preferred_ai_provider=coalesce($4,preferred_ai_provider),updated_at=now()
    WHERE user_id=$1`,
    [user.id, preferences || {}, changes.theme, changes.preferredProvider],
  )
  return { ok: true }
}

export async function exportData(sql: Sql, user: Identity) {
  const data = await workspace(sql, user)
  const extra: Record<string, unknown> = {}
  for (const table of [
    'quiz_progress',
    'repetition_progress',
    'walkthrough_progress',
    'ai_usage',
    'audit_logs',
  ]) {
    extra[table] = (await sql.query('SELECT * FROM ' + table + ' WHERE user_id=$1', [user.id])).rows
  }
  return Response.json(
    {
      app: 'KeyPalace',
      version: 1,
      exportedAt: Date.now(),
      ...data,
      ...extra,
      payments: await history(sql, user.id),
    },
    {
      headers: { 'Content-Disposition': 'attachment; filename="keypalace-account.json"' },
    },
  )
}

export async function removeAccount(sql: Sql, user: Identity, body: unknown) {
  const { confirm } = z.strictObject({ confirm: z.email() }).parse(body)
  if (confirm !== user.email) throw new ApiError(400, 'Email address does not match.')
  await lockAccount(sql, user.id)
  const admin = createServerAdmin({ baseUrl: process.env.AMPLIFY_BACKEND_URL!.replace(/\/$/, '') + '/auth' })
  const result = await admin.deleteUser({ userId: user.id })
  if (result.error || !result.data.success)
    throw new ApiError(503, 'Account deletion unavailable. Contact support.')
  await sql.query('DELETE FROM profiles WHERE user_id=$1', [user.id])
  return { ok: true }
}
