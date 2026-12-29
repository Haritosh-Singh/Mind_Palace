import assert from 'node:assert/strict'
import { test } from 'node:test'
import { transaction, initialize } from '../dashboard/server/db.ts'
import { mutate, listPalaces } from '../dashboard/server/workspace.ts'
import { entitlements, reserveAI } from '../dashboard/server/access.ts'

test('different PostgreSQL connections cannot race a room or generation past its cap', async () => {
  const url = new URL(process.env.DATABASE_URL)
  assert.equal(url.hostname, '127.0.0.1')
  assert.equal(url.pathname, '/keypalace_ci')
  const id = crypto.randomUUID()
  const run = (fn) => transaction(id, fn)
  await run((sql) => initialize(sql, { id, email: 'parallel@example.org', name: 'Test' }))
  const palaceId = (await run((sql) => listPalaces(sql, id)))[0].id
  const content = {
    title: 'Test',
    subject: 'Subject',
    formula: 'A',
    mastery: 'Learning',
    difficulty: 'Easy',
    explanation: '',
    shortNote: '',
    mnemonic: '',
    tags: [],
    image: '',
  }
  const results = await Promise.allSettled(
    [...'ABCDEFGHIJKL'].map((c) =>
      run((sql) => mutate(sql, id, 'POST', 'rooms', { palaceId, code: 'Key' + c, content })),
    ),
  )
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 10)
  for (const failed of results.filter((r) => r.status === 'rejected')) assert.equal(failed.reason.status, 403)
  assert.equal((await run((sql) => entitlements(sql, id))).rooms, 10)
  const attempts = await Promise.allSettled(
    [1, 2, 3, 4].map(() => run((sql) => reserveAI(sql, id, crypto.randomUUID(), 'openai'))),
  )
  assert.equal(attempts.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(attempts.filter((r) => r.status === 'rejected' && r.reason.status === 409).length, 3)
})
