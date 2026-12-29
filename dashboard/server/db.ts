import { Pool, type PoolClient } from 'pg'
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager'
import { z } from 'zod'
import type { Identity } from './auth.ts'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const config = z.object({
  DATABASE_URL: z.string().min(1),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
})
let secret: z.infer<typeof config> | undefined
let pool: Pool | undefined

export async function secrets() {
  if (secret) return secret
  const id = process.env.KEYPALACE_SECRET_ARN
  if (id) {
    const result = await new SecretsManagerClient({}).send(new GetSecretValueCommand({ SecretId: id }))
    secret = config.parse(JSON.parse(result.SecretString || '{}'))
  } else {
    const value = config.safeParse(process.env)
    if (!value.success) throw new ApiError(503, 'Cloud storage is not configured.')
    secret = value.data
  }
  return secret
}

export type Sql = Pick<PoolClient, 'query'>

export async function transaction<T>(userId: string, work: (sql: Sql) => Promise<T>): Promise<T> {
  const { DATABASE_URL } = await secrets()
  const url = new URL(DATABASE_URL)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    url.searchParams.get('sslmode') !== 'verify-full'
  ) {
    throw new ApiError(503, 'Secure database configuration required.')
  }
  pool ??= new Pool({ connectionString: DATABASE_URL, max: 4, connectionTimeoutMillis: 5000 })
  const db = await pool.connect()
  try {
    await db.query('BEGIN')
    await db.query('SET LOCAL ROLE keypalace_app')
    await db.query('SET LOCAL search_path TO keypalace, pg_catalog')
    await db.query("SELECT set_config('keypalace.user_id',$1,true)", [userId])
    const result = await work(db)
    await db.query('COMMIT')
    return result
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally {
    db.release()
  }
}

export async function initialize(sql: Sql, user: Identity) {
  const added = await sql.query(
    'INSERT INTO profiles(user_id,full_name,email,avatar_url) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
    [user.id, user.name, user.email, user.image],
  )
  if (added.rowCount) {
    await sql.query('INSERT INTO user_settings(user_id) VALUES ($1)', [user.id])
    await sql.query('INSERT INTO entitlements(user_id) VALUES ($1)', [user.id])
    await sql.query(
      "INSERT INTO palaces(user_id,palace_name,palace_data) VALUES ($1,'General Knowledge',$2)",
      [user.id, { subject: 'General Knowledge' }],
    )
  }
  const rate = await sql.query(
    `INSERT INTO rate_limits(user_id,bucket,hits) VALUES ($1,date_trunc('minute',now()),1)
    ON CONFLICT(user_id) DO UPDATE SET bucket=excluded.bucket,
    hits=CASE WHEN rate_limits.bucket=excluded.bucket THEN rate_limits.hits+1 ELSE 1 END RETURNING hits`,
    [user.id],
  )
  if (rate.rows[0].hits > 120) throw new ApiError(429, 'Too many requests. Try again in a minute.')
}
export async function lockAccount(sql: Sql, userId: string) {
  const result = await sql.query('SELECT user_id FROM profiles WHERE user_id=$1 FOR UPDATE', [userId])
  if (!result.rowCount) throw new ApiError(401, 'Sign in again.')
}
