import { NextResponse } from 'next/server'
import type { SessionCookie } from '@aws-amplifygen3/auth-js/server'
import { ZodError } from 'zod'
import { reportFailure } from '../../../server/monitoring'
import { identity } from '../../../server/auth'
import { ApiError, initialize, transaction } from '../../../server/db'
import { workspace, update, exportData, removeAccount } from '../../../server/account'
import { entitlements } from '../../../server/access'
import { listPalaces, mutate, progress } from '../../../server/workspace'
import { generate } from '../../../server/ai'
import { createOrder, verifyPayment, webhook, history, reconcile, receipt } from '../../../server/payments'

export const runtime = 'nodejs'
const limit = 4 * 1024 * 1024
async function readBody(request: Request) {
  const reader = request.body?.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  if (reader)
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > limit) {
        await reader.cancel()
        throw new ApiError(413, 'Request exceeds 4 MiB. Try importing a smaller selection.')
      }
      chunks.push(value)
    }
  return Buffer.concat(chunks)
}

async function handle(request: Request, cookies: SessionCookie[]) {
  const url = new URL(request.url)
  const { method, headers } = request
  const path = url.pathname.slice('/api/'.length)
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  const origin = process.env.APP_ORIGIN || (local ? url.origin : '')
  const secure = url.protocol === 'https:' || headers.get('x-forwarded-proto') === 'https'
  if (!origin || ((!secure || !origin.startsWith('https://')) && (!local || path === 'ai/generate')))
    throw new ApiError(400, 'A secure connection is required.')
  if (method === 'POST' && path === 'payments/webhook') {
    await webhook(await readBody(request), headers)
    return { ok: true }
  }
  if (
    method !== 'GET' &&
    (headers.get('origin') !== origin || headers.get('content-type')?.split(';')[0] !== 'application/json')
  ) {
    throw new ApiError(400, 'Invalid request origin or content type.')
  }
  const user = await identity(request, (values) => cookies.push(...values))
  const account = headers.get('x-workspace')
  if (!user || (account && account !== user.id)) throw new ApiError(401, 'Sign in again.')
  const raw = method === 'GET' ? null : await readBody(request)
  const body = raw?.length ? JSON.parse(raw.toString('utf8')) : {}
  // Commit rate-limit accounting even when the following operation fails validation.
  await transaction(user.id, (sql) => initialize(sql, user))
  if (method === 'POST' && path === 'ai/generate') return generate(user, body, request.signal)
  return transaction(user.id, async (sql) => {
    if (path === 'me') {
      if (method === 'GET') return workspace(sql, user)
      if (method === 'PATCH') return update(sql, user, body)
      if (method === 'DELETE') return removeAccount(sql, user, body)
    }
    if (method === 'GET') {
      if (path === 'export') return exportData(sql, user)
      if (path === 'usage' || path === 'entitlements') return entitlements(sql, user.id)
      if (path === 'palaces') return listPalaces(sql, user.id)
      if (path === 'billing/history') return history(sql, user.id)
      if (path === 'billing/status') return reconcile(sql, user.id)
      if (path.startsWith('billing/receipt/'))
        return receipt(sql, user.id, path.slice('billing/receipt/'.length))
    }
    if (method === 'POST') {
      if (path === 'diagnostics') {
        const consent = await sql.query(
          "SELECT 1 FROM user_settings WHERE user_id=$1 AND preferences->'analytics'='true'::jsonb",
          [user.id],
        )
        if (consent.rowCount) console.warn('keypalace.browser.failure')
        return { ok: true }
      }
      if (path === 'payments/create-order') return createOrder(sql, user.id, body)
      if (path === 'payments/verify') return verifyPayment(sql, user.id, body)
    }
    if (path.startsWith('progress/') && ['GET', 'PATCH'].includes(method))
      return progress(sql, user.id, path.slice('progress/'.length), method === 'GET' ? undefined : body)
    if (/^(rooms|palaces)(\/[^/]+)?$/.test(path) && method !== 'GET')
      return mutate(sql, user.id, method, path, body)
    throw new ApiError(404, 'Unknown endpoint.')
  })
}

async function route(request: Request) {
  const cookies: SessionCookie[] = []
  try {
    const result = await handle(request, cookies)
    const response =
      result instanceof Response
        ? new NextResponse(result.body, { headers: result.headers })
        : NextResponse.json(result)
    response.headers.set('Cache-Control', 'private, no-store')
    for (const cookie of cookies) response.cookies.set(cookie.name, cookie.value, cookie.options)
    return response
  } catch (error) {
    let failure: ApiError
    if (error instanceof ApiError) failure = error
    else if (error instanceof ZodError || error instanceof SyntaxError)
      failure = new ApiError(400, 'Invalid request data.')
    else if (error instanceof Error && 'code' in error && ['23503', '23505'].includes(String(error.code)))
      failure = new ApiError(409, 'Record changed or already exists. Refresh your workspace.')
    else {
      failure = new ApiError(503, 'Service temporarily unavailable. Please retry.')
    }
    if (failure.status >= 500) await reportFailure(request.method)
    return NextResponse.json(
      { error: failure.message },
      { status: failure.status, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export { route as GET, route as POST, route as PATCH, route as DELETE }
