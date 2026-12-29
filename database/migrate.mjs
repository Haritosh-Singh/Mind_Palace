import pg from 'pg'
import { readFile, readdir } from 'node:fs/promises'

if (!process.env.MIGRATION_DATABASE_URL) throw new Error('Set MIGRATION_DATABASE_URL for the schema owner.')
const client = new pg.Client({ connectionString: process.env.MIGRATION_DATABASE_URL })
await client.connect()
try {
  await client.query('BEGIN')
  await client.query("SELECT pg_advisory_xact_lock(hashtext('keypalace:migrations'))")
  await client.query(
    'CREATE TABLE IF NOT EXISTS public.keypalace_migrations (version text primary key, applied_at timestamptz default now())',
  )
  const dir = new URL('./migrations/', import.meta.url)
  for (const file of (await readdir(dir)).filter((name) => name.endsWith('.sql')).sort()) {
    const applied = await client.query('SELECT version FROM public.keypalace_migrations WHERE version=$1', [
      file,
    ])
    if (applied.rowCount) continue
    await client.query(await readFile(new URL(file, dir), 'utf8'))
    await client.query('INSERT INTO public.keypalace_migrations(version) VALUES ($1)', [file])
    console.log('Applied', file)
  }
  await client.query('COMMIT')
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
