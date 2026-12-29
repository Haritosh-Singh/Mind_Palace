import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import { initialize } from '../dashboard/server/db.ts'
import { mutate, listPalaces, progress } from '../dashboard/server/workspace.ts'
import { entitlements, reserveAI, finishAI } from '../dashboard/server/access.ts'
import assert from 'node:assert/strict'
import { test, before, after } from 'node:test'

const db = new PGlite()
const users = ['one', 'two']
async function run(id, work) {
  return db.transaction(async (tx) => {
    await tx.exec('SET LOCAL ROLE keypalace_app; SET LOCAL search_path TO keypalace,pg_catalog')
    await tx.query("SELECT set_config('keypalace.user_id',$1,true)", [id])
    const sql = {
      query: async (...args) => {
        const result = await tx.query(...args)
        return { ...result, rowCount: result.affectedRows || result.rows.length }
      },
    }
    return work(sql)
  })
}
before(async () => {
  const ddl = await readFile('database/migrations/001_workspace.sql', 'utf8')
  await db.exec('BEGIN;' + ddl + 'COMMIT;')
  for (const id of users)
    await run(id, (sql) => initialize(sql, { id, name: id, email: id + '@example.org' }))
})
after(async () => db.close())
const content = {
  title: 'A',
  subject: 'Test',
  formula: 'A',
  mastery: 'Learning',
  difficulty: 'Easy',
  explanation: '',
  shortNote: '',
  mnemonic: '',
  tags: [],
  image: '',
}
test('Free capacity is account-wide, including copies, with isolated edits and recovery after deletion', async () => {
  const palaceId = (await run('one', (sql) => listPalaces(sql, 'one')))[0].id
  const create = (code) =>
    run('one', (sql) => mutate(sql, 'one', 'POST', 'rooms', { code, palaceId, content }))
  const results = await Promise.allSettled([...'ABCDEFGHIJK'].map((c) => create('Key' + c)))
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 10)
  const sources = await run('one', (sql) => listPalaces(sql, 'one'))
  const room = Object.values(sources[0].rooms)[0]
  await assert.rejects(
    run('one', (sql) => mutate(sql, 'one', 'POST', 'palaces', { sources, duplicate: true })),
    /limit/,
  )
  await assert.rejects(
    run('one', (sql) => mutate(sql, 'one', 'POST', 'palaces', { sources, duplicate: false })),
    /limit/,
  )
  await assert.rejects(
    run('two', (sql) => mutate(sql, 'two', 'DELETE', 'rooms/' + room.id)),
    /not found/,
  )
  assert.deepEqual(await run('two', (sql) => listPalaces(sql, 'one')), [])
  await run('one', (sql) => mutate(sql, 'one', 'PATCH', 'rooms/' + room.id, content))
  await run('one', (sql) => mutate(sql, 'one', 'DELETE', 'rooms/' + room.id))
  await create('KeyZ')
  assert.equal((await run('one', (sql) => entitlements(sql, 'one'))).rooms, 10)
  await assert.rejects(
    run('one', (sql) => progress(sql, 'one', 'quiz')),
    /Premium/,
  )
  await assert.rejects(
    run('one', (sql) => sql.query('UPDATE plans SET price_paise=0')),
    /permission denied/,
  )
})
test('AI reserves once, releases on error, enforces rolling seven days and rejects duplicate IDs', async () => {
  const reserve = (id) => run('one', (sql) => reserveAI(sql, 'one', id, 'openai'))
  const id = crypto.randomUUID()
  await reserve(id)
  await assert.rejects(reserve(crypto.randomUUID()), /progress/)
  await run('one', (sql) => finishAI(sql, 'one', id, false))
  await assert.rejects(reserve(id), /already/)
  const next = crypto.randomUUID()
  await reserve(next)
  await run('one', (sql) => finishAI(sql, 'one', next, true))
  await assert.rejects(reserve(crypto.randomUUID()), /available/)
  await run('one', (sql) => sql.query("UPDATE ai_usage SET completed_at=now()-interval '7 days'"))
  await reserve(crypto.randomUUID())
})

import { createHmac } from 'node:crypto'
import {
  checkSignature,
  settle,
  history,
  receipt,
  createOrder,
  verifyPayment,
  reconcile,
} from '../dashboard/server/payments.ts'
import { update, workspace, exportData } from '../dashboard/server/account.ts'

test('Raw webhook bytes and checkout signatures reject altered messages', () => {
  const secret = crypto.randomUUID()
  for (const message of ['order_example|pay_example', Buffer.from('{"event": "payment.captured"}')]) {
    const mac = createHmac('sha256', secret).update(message).digest('hex')
    checkSignature(message, mac, secret)
    assert.throws(() => checkSignature(message + ' ', mac, secret), /signature/)
    assert.throws(() => checkSignature(message, null, secret), /signature/)
    assert.throws(() => checkSignature(message, 'invalid', secret), /signature/)
  }
})

test('Checkout retry, verification, atomic capture, webhook replay, refund and account isolation', async (t) => {
  process.env.DATABASE_URL = 'postgres://localhost/testing'
  process.env.RAZORPAY_KEY_ID = 'rzp_test_fixture'
  const secret = (process.env.RAZORPAY_KEY_SECRET = crypto.randomUUID())
  const owner = 'two'
  const order = { id: 'order_sample', amount: 29900, currency: 'INR', status: 'created' }
  const payment = {
    order_id: order.id,
    id: 'pay_1',
    amount: order.amount,
    currency: 'INR',
    status: 'authorized',
    captured: false,
  }
  let orders = 0
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.endsWith('/orders')) {
      orders++
      assert.equal(JSON.parse(init.body).amount, 29900)
      return Response.json(order)
    }
    if (url.endsWith('/orders/order_sample/payments')) return Response.json({ items: [payment] })
    assert.ok(url.endsWith('/payments/pay_1'))
    return Response.json(payment)
  })
  const purchase = (body = {}) => run(owner, (sql) => createOrder(sql, owner, body))
  const status = () => run(owner, (sql) => entitlements(sql, owner))
  const apply = (payload, event) => run(owner, (sql) => settle(sql, owner, payload, event))
  await assert.rejects(purchase({ amount: 1 }))
  const first = await purchase()
  assert.deepEqual(await purchase(), first, 'closing and reopening reuses an unpaid order')
  assert.equal(orders, 1)
  const signed = {
    razorpay_payment_id: payment.id,
    razorpay_order_id: order.id,
    razorpay_signature: createHmac('sha256', secret)
      .update(order.id + '|' + payment.id)
      .digest('hex'),
  }
  await assert.rejects(
    run('one', (sql) => verifyPayment(sql, 'one', signed)),
    /not found/,
  )
  await assert.rejects(
    run(owner, (sql) => verifyPayment(sql, owner, { ...signed, razorpay_signature: 'bad' })),
    /signature/,
  )
  assert.equal((await run(owner, (sql) => verifyPayment(sql, owner, signed))).active, false)
  await apply({ ...payment, status: 'failed', id: 'pay_failed' })
  assert.equal((await status()).plan, 'free')
  assert.deepEqual(await purchase(), first)
  payment.status = 'captured'
  payment.captured = true
  await assert.rejects(apply({ ...payment, amount: 1 }), /match/)
  await assert.rejects(apply({ ...payment, currency: 'USD' }))
  assert.equal((await status()).plan, 'free')
  assert.equal((await run(owner, (sql) => reconcile(sql, owner))).plan, 'premium')
  assert.equal((await run(owner, (sql) => verifyPayment(sql, owner, signed))).active, true)
  const event = { id: 'event_1', type: 'payment.captured' }
  await apply(payment, event)
  await apply(payment, event)
  await apply({ ...payment, status: 'failed', id: 'pay_earlier' })
  await assert.rejects(purchase(), /already active/)
  const rows = await run(owner, (sql) => history(sql, owner))
  assert.equal(rows.length, 1)
  assert.equal(rows[0].status, 'captured')
  const { invoice_id } = rows[0]
  await assert.rejects(
    run('one', (sql) => receipt(sql, 'one', invoice_id)),
    /not found/,
  )
  assert.match(await (await run(owner, (sql) => receipt(sql, owner, invoice_id))).text(), /299.00/)
  await run(owner, (sql) => initialize(sql, { id: owner, name: owner, email: owner + '@example.org' }))
  assert.equal((await status()).limit, null)
  const palaceId = (await run(owner, (sql) => listPalaces(sql, owner)))[0].id
  for (const mode of ['quiz', 'reviews', 'walkthrough']) {
    await run(owner, (sql) =>
      progress(sql, owner, mode, { palaceId, position: 1, codes: ['KeyA'], results: ['Remembered'] }),
    )
    assert.equal((await run(owner, (sql) => progress(sql, owner, mode)))[0].progress.position, 1)
  }
  const user = { id: owner }
  await run(owner, (sql) =>
    update(sql, user, { theme: 'dark', preferences: { active: palaceId, physical: false } }),
  )
  await assert.rejects(run(owner, (sql) => update(sql, user, { plan: 'premium' })))
  assert.equal((await run(owner, (sql) => workspace(sql, user))).profile.theme, 'dark')
  const data = await (await run(owner, (sql) => exportData(sql, user))).json()
  assert.equal(data.sessions['quiz/' + palaceId].position, 1)
  assert.equal(data.positions[palaceId], 1)
  assert.equal(data.palaces.length, 1)
  await apply(payment, { id: 'event_2', type: 'payment.dispute.created' })
  await apply(payment, { id: 'event_3', type: 'order.paid' })
  assert.equal((await status()).plan, 'free')
  await apply(
    { ...payment, status: 'refunded', amount_refunded: 29900 },
    { id: 'event_4', type: 'refund.processed' },
  )
  await apply(payment, { id: 'event_5', type: 'payment.captured' })
  assert.equal((await run(owner, (sql) => history(sql, owner)))[0].status, 'refunded')
  assert.equal((await status()).plan, 'free')
  await run(owner, (sql) => sql.query('DELETE FROM profiles WHERE user_id=$1', [owner]))
  assert.equal((await run(owner, (sql) => history(sql, owner))).length, 0)
})
