import { test } from 'node:test'
import assert from 'node:assert/strict'
import { identity } from '../dashboard/server/auth.ts'

test('Gen 3 checks the server session on each request and rejects unverified or expired users', async (t) => {
  process.env.AMPLIFY_BACKEND_URL = 'http://localhost:3001'
  process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY = 'test-public'
  const user = { id: 'verified-id', name: 'Example', email: 'example@example.org', emailVerified: false }
  const request = new Request('http://localhost:3000/api/me', {
    headers: { cookie: 'amplifygen3.session_token=example; unrelated=private', 'x-workspace': 'other' },
  })
  let active = true
  const transport = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(String(url), 'http://localhost:3001/auth/get-session')
    const headers = new Headers(init.headers)
    assert.equal(headers.get('cookie'), 'amplifygen3.session_token=example')
    assert.equal(headers.get('apikey'), 'test-public')
    return Response.json(active ? { user, session: { id: 'example' } } : null)
  })
  assert.equal(await identity(request), null)
  user.emailVerified = true
  assert.equal((await identity(request)).id, user.id)
  active = false
  assert.equal(await identity(request), null)
  assert.equal(transport.mock.callCount(), 3)
})

test('Gen 3 client uses registration, verification, login, recovery, Google and sign-out endpoints', async (t) => {
  process.env.AMPLIFY_BACKEND_URL = 'http://localhost:3001'
  process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY = 'test-public'
  const { authClient } = await import('../dashboard/components/auth-client.ts')
  const callbackURL = 'http://localhost:3000/dashboard'
  const email = 'form@example.org'
  const password = crypto.randomUUID()
  let verified = false
  const events = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { origin, pathname } = new URL(url)
    assert.equal(origin, 'http://localhost:3001')
    const user = { id:'one', name:'Learner', email, emailVerified:verified }
    if (pathname === '/auth/get-session') return Response.json(verified ? { user, session:{id:'test'} } : null)
    if (pathname === '/auth/token') return Response.json({ token:'test-only' })
    events.push(pathname)
    assert.equal(init.method,'POST')
    return Response.json({ user, success:true, status:true, url:'https://accounts.google.com/' })
  })
  const client = authClient()
  assert.equal((await client.signUp.email({name:'Learner',email,password,callbackURL})).error,null)
  assert.equal((await client.resendVerificationEmail({email,callbackURL})).error,null)
  verified = true
  assert.equal((await client.signIn.email({email,password})).error,null)
  assert.equal((await client.requestPasswordReset({email,redirectTo:'http://localhost:3000/reset-password'})).error,null)
  assert.equal((await client.resetPassword({token:'test',newPassword:crypto.randomUUID()})).error,null)
  assert.equal((await client.signIn.social({provider:'google',callbackURL})).data.url,'https://accounts.google.com/')
  assert.equal((await client.signOut()).error,null)
  assert.deepEqual(events, [
    '/auth/sign-up/email','/auth/send-verification-email','/auth/sign-in/email',
    '/auth/request-password-reset','/auth/reset-password','/auth/sign-in/social','/auth/sign-out',
  ])
})
