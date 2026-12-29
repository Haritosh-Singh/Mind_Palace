import assert from 'node:assert/strict'
import { test, before, after } from 'node:test'
import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { setTimeout as pause } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const url = 'http://localhost:3082'
let server, browser
before(async () => {
  server = spawn(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'start', 'dashboard', '--port', '3082', '--hostname', '127.0.0.1'],
    {
      env: { ...process.env, APP_ORIGIN: url },
      stdio: 'inherit',
      windowsHide: true,
    },
  )
  for (let attempt = 0; attempt < 80; attempt++) {
    if (server.exitCode !== null) throw new Error('Next server stopped')
    if (
      await fetch(url + '/login')
        .then((res) => res.ok)
        .catch(() => false)
    )
      break
    await pause(250)
  }
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
})
after(async () => {
  await browser?.close()
  server?.kill()
})

test('signed-out requests to protected pages, old URLs and private endpoints fail closed', async () => {
  for (const page of [
    'dashboard',
    'my-palaces',
    'ai-palace',
    'generate',
    'keyboard-trainer',
    'settings',
    'billing',
    'quiz',
    'walkthrough',
    'spaced-repetition',
    'recall',
    'progress',
    'study/index.html?page=quiz',
  ]) {
    const result = await fetch(url + '/' + page, { redirect: 'manual', headers: { Cookie: 'expired=1' } })
    assert.ok([307, 308, 302].includes(result.status), page + ' returned ' + result.status)
    assert.equal(new URL(result.headers.get('location'), url).pathname, '/login')
  }
  for (const path of [
    'me',
    'entitlements',
    'usage',
    'palaces',
    'progress/quiz',
    'progress/walkthrough',
    'billing/history',
    'billing/status',
    'export',
  ]) {
    const response = await fetch(url + '/api/' + path)
    assert.equal(response.status, 401, path)
    assert.match(response.headers.get('cache-control'), /no-store/)
  }
  for (const origin of ['https://invalid.example', url]) {
    const response = await fetch(url + '/api/payments/create-order', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: '{}',
    })
    assert.equal(response.status, origin === url ? 401 : 400)
  }
})

test('public pages fit phones and registration validates passwords and Google consent', async (t) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 740 }, colorScheme: 'dark' })
  t.after(() => page.close())
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  for (const path of [
    'login',
    'verify-email',
    'forgot-password',
    'reset-password',
    'terms',
    'refund-policy',
    'delivery',
    'privacy-policy',
    'cancellation',
    'account-deletion',
    'contact',
    'pricing',
    'signup',
  ]) {
    const response = await page.goto(url + '/' + path)
    assert.equal(response.status(), 200, path)
    await page.locator('h1').waitFor()
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      path + ' overflow',
    )
    if (process.env.KP_SCREENSHOTS && ['signup', 'pricing'].includes(path))
      await page.screenshot({ path: 'node_modules/.tmp/' + path + '.png', fullPage: true })
  }
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await page.getByText('Accept the terms and privacy policy to continue.').waitFor()
  await page.locator('[name=name]').fill('Test Account')
  await page.getByLabel('Email').fill('example@example.org')
  await page.locator('input[name=password]').fill('short')
  await page.locator('input[name=confirm]').fill('mismatch')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create account' }).click()
  assert.match(await page.locator('form').getByRole('alert').innerText(), /12 characters/)
  await page.locator('input[name=password]').fill('long-test-value-1')
  await page.getByRole('button', { name: 'Create account' }).click()
  assert.match(await page.locator('form').getByRole('alert').innerText(), /match/)
  await page.getByRole('button', { name: 'Show password' }).click()
  assert.equal(await page.locator('[name=password]').getAttribute('type'), 'text')
  assert.deepEqual(errors, [])
})

// Isolate layout tests from real auth and payments. The server's access controls are checked above.
test('cloud study shell shows Free usage, locks premium modes and renders billing and settings', async (t) => {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, colorScheme: 'dark' })
  t.after(() => page.close())
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const html = await readFile('dashboard/public/study/index.html', 'utf8')
  const account = {
    profile: { id: 'test', theme: 'dark', name: 'Learner', email: 'learner@example.org', preferences: {} },
    access: { plan: 'free', salesOpen: true, rooms: 0, limit: 10, price: 29900, standardPrice: 49900 },
    palaces: [
      {
        id: crypto.randomUUID(),
        name: 'General Knowledge',
        subject: 'General Knowledge',
        description: '',
        rooms: {},
      },
    ],
    positions: {},
    sessions: {},
  }
  await page.route('**/api/**', (route) =>
    route.fulfill({ json: route.request().url().endsWith('/me') ? account : [] }),
  )
  for (const route of [
    'my-palaces',
    'quiz',
    'walkthrough',
    'spaced-repetition',
    'settings',
    'billing',
    'ai-palace',
  ]) {
    await page.route(url + '/' + route, (request) =>
      request.fulfill({ body: html, contentType: 'text/html' }),
    )
    await page.goto(url + '/' + route)
    await page.locator('.shell main').waitFor()
    if (['quiz', 'walkthrough', 'spaced-repetition'].includes(route)) {
      await page.getByRole('dialog', { name: 'Unlock Premium' }).waitFor()
      assert.match(await page.locator('dialog').innerText(), /₹299/)
      await page.keyboard.press('Escape')
      await page.getByText('Start free recall practice').waitFor()
    } else {
      await page.getByText('0 / 10 rooms').waitFor()
    }
    if (process.env.KP_SCREENSHOTS && ['billing', 'my-palaces'].includes(route))
      await page.screenshot({ path: 'node_modules/.tmp/' + route + '.png' })
    assert.ok(
      await page.locator('.rail .side').evaluate((el) => el.scrollWidth <= el.clientWidth),
      route + ' sidebar overflow',
    )
    await page.setViewportSize({ width: 360, height: 800 })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      route + ' mobile overflow',
    )
    await page.setViewportSize({ width: 1366, height: 900 })
  }
  assert.deepEqual(errors, [])
})
