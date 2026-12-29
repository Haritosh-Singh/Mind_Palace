import { ApiError, lockAccount, type Sql } from './db.ts'
import { canUseAI, isPremium, type Access } from '../../src/services/entitlements.ts'

export async function pricing(sql: Sql) {
  const result = await sql.query(`SELECT price_paise, feature_limits, active FROM plans
    WHERE plan_id='premium'`)
  if (!result.rowCount) throw new ApiError(503, 'Premium purchases are currently unavailable.')
  const row = result.rows[0]
  return { price: Number(row.price_paise), standardPrice: Number(row.feature_limits.standardPrice), salesOpen: Boolean(row.active) }
}

export async function entitlements(sql: Sql, userId: string): Promise<Access> {
  const {
    rows: [row],
  } = await sql.query(
    `SELECT
    EXISTS(SELECT 1 FROM entitlements e JOIN payments p USING(user_id,payment_id)
      WHERE e.user_id=$1 AND e.plan='premium' AND e.status='active' AND p.status='captured'
      AND (e.expires_at IS NULL OR e.expires_at>now())) AS premium,
    (SELECT count(*)::int FROM rooms WHERE user_id=$1) AS rooms,
    (SELECT max(completed_at) FROM ai_usage WHERE user_id=$1 AND status='completed') AS last_ai,
    EXISTS(SELECT 1 FROM ai_usage WHERE user_id=$1 AND status='reserved'
      AND used_at > now()-interval '5 minutes') AS generating,
    feature_limits FROM plans WHERE plan_id='free'`,
    [userId],
  )
  return {
    plan: row.premium ? 'premium' : 'free',
    rooms: row.rooms,
    limit: row.premium ? null : row.feature_limits.rooms,
    nextAI:
      row.premium || !row.last_ai
        ? null
        : new Date(row.last_ai).getTime() + row.feature_limits.aiDays * 86400000,
    generating: row.generating,
    ...(await pricing(sql)),
  }
}

export async function requirePremium(sql: Sql, userId: string) {
  if (!isPremium(await entitlements(sql, userId)))
    throw new ApiError(403, 'Premium required for this study mode.')
}

export async function reserveAI(sql: Sql, userId: string, requestId: string, provider: string) {
  await lockAccount(sql, userId)
  await sql.query(
    `UPDATE ai_usage SET status='failed' WHERE user_id=$1 AND status='reserved'
    AND used_at <= now()-interval '5 minutes'`,
    [userId],
  )
  const access = await entitlements(sql, userId)
  const { rows } = await sql.query('SELECT now() AS server_time')
  if (!canUseAI(access, new Date(rows[0].server_time).getTime())) {
    throw new ApiError(
      access.generating ? 409 : 403,
      access.generating
        ? 'Another generation is in progress.'
        : 'Your next free generation is not available yet.',
    )
  }
  const reserved = await sql.query(
    `INSERT INTO ai_usage(user_id,request_id,provider,status)
    VALUES ($1,$2,$3,'reserved') ON CONFLICT DO NOTHING`,
    [userId, requestId, provider],
  )
  if (!reserved.rowCount) throw new ApiError(409, 'This generation has already been requested.')
}

export async function finishAI(sql: Sql, userId: string, requestId: string, success: boolean) {
  const result = await sql.query(
    `UPDATE ai_usage SET status=$3,completed_at=now()
    WHERE user_id=$1 AND request_id=$2 AND status='reserved'`,
    [userId, requestId, success ? 'completed' : 'failed'],
  )
  if (!result.rowCount) throw new ApiError(409, 'Generation has expired.')
}
