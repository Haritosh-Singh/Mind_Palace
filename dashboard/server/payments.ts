import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { ApiError, lockAccount, secrets, transaction, type Sql } from './db.ts'
import { entitlements } from './access.ts'

const orderId = z.string().regex(/^order_[A-Za-z0-9]{1,64}$/)
const paymentId = z.string().regex(/^pay_[A-Za-z0-9]{1,64}$/)
const payment = z.object({
  id: paymentId,
  order_id: orderId,
  amount: z.number().int().positive(),
  currency: z.literal('INR'),
  status: z.enum(['created', 'authorized', 'captured', 'refunded', 'failed']),
  captured: z.boolean().optional(),
  amount_refunded: z.number().int().nonnegative().default(0),
})
type Payment = z.infer<typeof payment>
type Event = { id: string; type: string }

async function keys() {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = await secrets()
  if (!id?.startsWith('rzp_test_') || !secret)
    throw new ApiError(503, 'Test checkout has not been configured.')
  return { id, secret }
}

async function razorpay(path: string, order?: { amount: number; currency: string; receipt: string }) {
  const { id, secret } = await keys()
  const response = await fetch('https://api.razorpay.com/v1/' + path, {
    method: order ? 'POST' : 'GET',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64'),
      'Content-Type': 'application/json',
    },
    body: order ? JSON.stringify(order) : undefined,
  })
  if (!response.ok)
    throw new ApiError(502, 'Razorpay is unavailable. Refresh payment status before retrying.')
  return response.json() as Promise<unknown>
}

export function checkSignature(message: string | Uint8Array, signature: string | null, secret: string) {
  const expected = createHmac('sha256', secret).update(message).digest()
  if (
    !signature ||
    !/^[0-9a-f]{64}$/i.test(signature) ||
    !timingSafeEqual(expected, Buffer.from(signature, 'hex'))
  ) {
    throw new ApiError(400, 'Invalid payment signature.')
  }
}

export async function createOrder(sql: Sql, user: string, body: unknown) {
  z.strictObject({}).parse(body)
  await lockAccount(sql, user)
  const {plan,price,salesOpen}=await entitlements(sql,user)
  if (plan==='premium') throw new ApiError(409, 'Premium is already active.')
  if (!salesOpen) throw new ApiError(503,'New purchases are currently unavailable.')
  const { id: keyId } = await keys()
  const {
    rows: [existing],
  } = await sql.query(
    `SELECT * FROM payments WHERE user_id=$1
    AND status IN ('pending','failed','disputed') ORDER BY created_at DESC LIMIT 1`,
    [user],
  )
  if (existing) {
    if (existing.status === 'disputed' || existing.amount_paise !== price)
      throw new ApiError(409, 'Contact support about your existing order before buying again.')
    await sql.query("UPDATE payments SET status='pending' WHERE payment_id=$1", [existing.payment_id])
    return { keyId, orderId: existing.razorpay_order_id, amount: price, currency: 'INR' }
  }
  const order = z
    .object({
      id: orderId,
      amount: z.literal(price),
      currency: z.literal('INR'),
      status: z.literal('created'),
    })
    .parse(await razorpay('orders', { amount: price, currency: 'INR', receipt: randomUUID() }))
  await sql.query(
    `INSERT INTO payments(user_id,razorpay_order_id,amount_paise,currency,status)
    VALUES($1,$2,$3,'INR','pending')`,
    [user, order.id, price],
  )
  return { keyId, orderId: order.id, amount: price, currency: 'INR' }
}

// All confirmation paths use provider data and the original order under the same account lock.
export async function settle(sql: Sql, user: string, raw: unknown, event?: Event) {
  const paid = payment.parse(raw)
  await lockAccount(sql, user)
  const {
    rows: [order],
  } = await sql.query('SELECT * FROM payments WHERE user_id=$1 AND razorpay_order_id=$2 FOR UPDATE', [
    user,
    paid.order_id,
  ])
  if (!order || order.amount_paise !== paid.amount || order.currency !== paid.currency)
    throw new ApiError(400, 'Payment does not match the order.')
  if (event) {
    const saved = await sql.query(
      `INSERT INTO webhook_events(event_id,user_id,event_type) VALUES($1,$2,$3)
      ON CONFLICT DO NOTHING`,
      [event.id, user, event.type],
    )
    if (!saved.rowCount) return
  }
  if (order.status === 'refunded' || (order.razorpay_payment_id && order.razorpay_payment_id !== paid.id))
    return
  let status: string
  if (paid.status === 'refunded' || paid.amount_refunded > 0 || event?.type === 'refund.processed')
    status = 'refunded'
  else if (event?.type.startsWith('payment.dispute.')) status = 'disputed'
  else if (order.status === 'disputed' || order.status === 'captured') return
  else if (paid.status === 'captured' && paid.captured === true) status = 'captured'
  else if (paid.status === 'failed') status = 'failed'
  else return
  if (order.status === status) return
  const id = order.payment_id
  await sql.query(
    `UPDATE payments SET status=$2,razorpay_payment_id=$3,
    verified_at=CASE WHEN $2='captured' THEN now() ELSE verified_at END WHERE payment_id=$1`,
    [id, status, status === 'failed' ? null : paid.id],
  )
  if (status === 'captured') {
    await sql.query(
      `UPDATE entitlements SET plan='premium',access_type='lifetime',status='active',
      activated_at=now(),expires_at=NULL,payment_id=$2 WHERE user_id=$1`,
      [user, id],
    )
    await sql.query('INSERT INTO invoices(user_id,payment_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [
      user,
      id,
    ])
  } else if (status === 'refunded' || status === 'disputed') {
    await sql.query("UPDATE entitlements SET status='revoked' WHERE user_id=$1 AND payment_id=$2", [user, id])
  }
  await sql.query('INSERT INTO audit_logs(user_id,action) VALUES($1,$2)', [user, 'payment.' + status])
}

async function fetchPayment(id: string): Promise<Payment> {
  const result = payment.parse(await razorpay('payments/' + paymentId.parse(id)))
  if (result.id !== id) throw new ApiError(400, 'Unexpected payment reference.')
  return result
}

export async function verifyPayment(sql: Sql, user: string, body: unknown) {
  const data = z
    .strictObject({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: z.string(),
    })
    .parse(body)
  const {
    rows: [order],
  } = await sql.query('SELECT razorpay_order_id FROM payments WHERE user_id=$1 AND razorpay_order_id=$2', [
    user,
    data.razorpay_order_id,
  ])
  if (!order) throw new ApiError(404, 'Order not found.')
  const { secret } = await keys()
  checkSignature(order.razorpay_order_id + '|' + data.razorpay_payment_id, data.razorpay_signature, secret)
  const paid = await fetchPayment(data.razorpay_payment_id)
  if (paid.order_id !== order.razorpay_order_id) throw new ApiError(400, 'Wrong order.')
  await settle(sql, user, paid)
  return { active: (await entitlements(sql, user)).plan === 'premium' }
}

export async function reconcile(sql: Sql, user: string) {
  const {
    rows: [order],
  } = await sql.query(
    `SELECT razorpay_order_id FROM payments WHERE user_id=$1
    AND status IN ('pending','failed') ORDER BY created_at DESC LIMIT 1`,
    [user],
  )
  if (order) {
    const id = orderId.parse(order.razorpay_order_id)
    const { items } = z
      .object({ items: z.array(payment) })
      .parse(await razorpay('orders/' + id + '/payments'))
    for (const item of items) {
      if (item.order_id !== id) throw new ApiError(400, 'Wrong order.')
      await settle(sql, user, item)
    }
  }
  return entitlements(sql, user)
}

export async function webhook(raw: Uint8Array, headers: Headers) {
  const secret = (await secrets()).RAZORPAY_WEBHOOK_SECRET
  if (!secret) throw new ApiError(503, 'Webhooks unavailable.')
  checkSignature(raw, headers.get('x-razorpay-signature'), secret)
  const id = z.string().min(1).max(128).parse(headers.get('x-razorpay-event-id'))
  const { event: type, payload } = z
    .object({
      event: z.string().max(100),
      payload: z.record(z.string(), z.object({ entity: z.record(z.string(), z.unknown()) })),
    })
    .parse(JSON.parse(new TextDecoder().decode(raw)))
  if (
    !['payment.captured', 'payment.failed', 'order.paid', 'refund.processed'].includes(type) &&
    !type.startsWith('payment.dispute.')
  )
    return
  const ref = paymentId.parse(
    payload.payment?.entity.id ?? payload.refund?.entity.payment_id ?? payload.dispute?.entity.payment_id,
  )
  const paid = await fetchPayment(ref)
  const user = await transaction('', async (sql) => {
    await sql.query("SELECT set_config('keypalace.webhook_order',$1,true)", [paid.order_id])
    const result = await sql.query('SELECT user_id FROM payments WHERE razorpay_order_id=$1', [paid.order_id])
    return result.rows[0]?.user_id as string | undefined
  })
  if (!user) throw new ApiError(404, 'Order not found.')
  await transaction(user, (sql) => settle(sql, user, paid, { id, type }))
}

export async function history(sql: Sql, user: string) {
  return (
    await sql.query(
      `SELECT p.payment_id,p.razorpay_order_id,p.amount_paise,p.status,p.created_at,p.verified_at,i.invoice_id
    FROM payments p LEFT JOIN invoices i USING(user_id,payment_id) WHERE p.user_id=$1 ORDER BY p.created_at DESC`,
      [user],
    )
  ).rows
}

export async function receipt(sql: Sql, user: string, id: string) {
  const {
    rows: [row],
  } = await sql.query(
    `SELECT i.invoice_id,p.razorpay_payment_id,p.amount_paise,p.verified_at,p.status
    FROM invoices i JOIN payments p USING(user_id,payment_id) WHERE i.user_id=$1 AND i.invoice_id=$2`,
    [user, z.uuid().parse(id)],
  )
  if (!row) throw new ApiError(404, 'Receipt not found.')
  return new Response(
    [
      'KeyPalace Premium Lifetime · Test receipt',
      row.invoice_id,
      row.razorpay_payment_id,
      new Date(row.verified_at).toISOString(),
      'INR ' + (row.amount_paise / 100).toFixed(2),
      row.status,
    ].join('\n'),
    {
      headers: {
        'Content-Disposition': 'attachment; filename="keypalace-receipt.txt"',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    },
  )
}
