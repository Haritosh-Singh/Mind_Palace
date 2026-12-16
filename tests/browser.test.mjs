import assert from 'node:assert/strict'
import { test, before, after } from 'node:test'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

let server, browser, url
before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
  url = server.resolvedUrls.local[0]
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
})
after(async () => {
  await browser?.close()
  await server?.close()
})

async function visit(t, path = '', viewport = { width: 1280, height: 850 }) {
  const page = await browser.newPage({ viewport })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('dialog', (dialog) => dialog.accept())
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.setDefaultTimeout(6000)
  await page.goto(url + '?page=' + path)
  await page.locator('main').waitFor()
  const click = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).click()
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor()
  const key = (code) => page.locator('[data-code="' + code + '"]')
  const closed = () => page.locator('dialog').waitFor({ state: 'detached' })
  const go = async (path) => {
    await page.goto(url + '?page=' + path)
  }
  return { page, click, see, key, closed, go }
}

test('trainer links and legacy bookmarks resolve without route hashes', async (t) => {
  const { page, see } = await visit(t)
  assert.equal(await page.locator('a[href^="#/"]').count(), 0)
  await page.getByRole('link', { name: 'Keyboard Trainer', exact: true }).click()
  await see('Saved rooms')
  assert.equal(page.url(), url + '?page=trainer')
  await page.goBack()
  await page.locator('nav a.active[title="Dashboard"]').waitFor()
  await page.evaluate(() => { location.hash = '/trainer' })
  await see('Saved rooms')
  assert.equal(page.url(), url + '?page=trainer')
  await page.goto(url + '#/trainer')
  await see('Saved rooms')
  assert.equal(page.url(), url + '?page=trainer')
})

test('each of 104 clickable keys opens its own room', async (t) => {
  const { page, key, closed } = await visit(t)
  const codes = await page.locator('.cap').evaluateAll((list) => list.map((item) => item.dataset.code))
  assert.equal(new Set(codes).size, 104)
  for (const code of codes) {
    await key(code).click()
    await page.locator('dialog[open]').waitFor()
    assert.equal(await key(code).getAttribute('aria-pressed'), 'true')
    await page.keyboard.press('Escape')
    await closed()
  }
})

test('physical input, room CRUD, image, reload, subject isolation and shortcuts', async (t) => {
  const { page, click, see, key, closed, go } = await visit(t, 'trainer')
  const keyboard = page.keyboard
  const title = page.getByLabel('Title', { exact: true })
  await keyboard.down('Control')
  await keyboard.press('a')
  assert.equal(await key('ControlLeft').evaluate((el) => el.classList.contains('pressed')), true)
  await keyboard.up('Control')
  assert.equal(await page.locator('dialog').count(), 0)
  await keyboard.press('w')
  await title.fill('Testing W')
  await keyboard.type(' test')
  assert.equal(await title.inputValue(), 'Testing W test')
  await page.getByLabel('Formula or concept').fill('Hello')
  await page.locator('dialog input[type=file]').setInputFiles('public/icons/icon-192.png')
  await page.locator('.thumb').waitFor()
  await click('Save changes')
  await closed()
  await page.reload()
  await key('KeyW').click()
  await see('Hello')
  await page.locator('dialog img').waitFor()
  await click('Edit room')
  await title.fill('Updated')
  await click('Save changes')
  await closed()
  await page.getByLabel('Active palace').selectOption({ label: 'Physics' })
  await key('KeyW').click()
  assert.equal(await title.inputValue(), '')
  await click('Close')
  await keyboard.press('Control+k')
  await page.getByPlaceholder('Search keys, concepts or tags').fill('Updated')
  await page.locator('dialog .list-item').click()
  await see('Updated')
  await click('Delete')
  await closed()
  await key('KeyW').focus()
  await keyboard.press('ArrowRight')
  assert.equal(await page.locator(':focus').getAttribute('data-code'), 'KeyE')
  await go('settings')
  await page.getByRole('switch', { name: 'Physical keyboard interaction' }).click()
  await page.reload()
  await go('trainer')
  await key('KeyW').waitFor()
  await keyboard.press('w')
  assert.equal(await page.locator('dialog').count(), 0)
})

test('palaces can be created, renamed, copied, selected and deleted', async (t) => {
  const { page, click, see } = await visit(t, 'palaces')
  const current = page.locator('article.current')
  await click('New palace')
  await page.getByLabel('Palace name').fill('My test')
  await click('Create palace')
  await current.getByText('My test', { exact: true }).first().waitFor()
  await current.getByLabel('Edit palace').click()
  await page.getByLabel('Palace name').fill('Renamed')
  await click('Save changes')
  await see('Renamed')
  await current.getByLabel('Duplicate palace').click()
  await current.getByText('Renamed (copy)').waitFor()
  await current.getByLabel('Delete palace').click()
  await page.getByText('Renamed (copy)').waitFor({ state: 'detached' })
  await page.locator('article').filter({ hasText: 'Renamed' }).getByText('Switch palace').click()
  await current.getByText('Renamed').waitFor()
})

test('quiz scoring, recall, review queues, progress and walkthrough resume', async (t) => {
  const { page, click, see, go } = await visit(t, 'quiz')
  const selected = () => page.locator('.cap.selected').getAttribute('data-code')
  await page.getByLabel('Difficulty').selectOption('Hard')
  await page.getByLabel('Quiz length').selectOption('3')
  await click('Start quiz')
  const found = []
  for (const result of ['Remembered', 'Forgot', 'Difficult']) {
    await see('Reveal answer')
    found.push(await selected())
    assert.equal(await page.locator('.details').count(), 0)
    await click('Reveal answer')
    await page.locator('.formula').waitFor()
    await click(result)
  }
  await see('33%')
  assert.equal(new Set(found).size, 3)
  await page.reload()
  await go('progress')
  await see('33%')
  await see('1 day streak')
  await go('recall')
  await click(/Start practice/)
  await click('Reveal answer')
  await click('Forgot')
  await see('Reveal answer')
  await click('End session')
  await go('reviews')
  await click(/Review now · 14/)
  await click('Reveal answer')
  await click('Difficult')
  await see('Reveal answer')
  await click('End session')
  await go('walkthrough')
  await click('Next')
  assert.equal(await selected(), 'F1')
  await page.reload()
  assert.equal(await selected(), 'F1')
  await click(/Resume/)
  await page.locator('[data-code="F2"].selected').waitFor({ timeout: 8000 })
  await click('Pause walkthrough')
  assert.equal(await selected(), 'F2')
  await page.locator('[data-code="KeyQ"]').click()
  assert.equal(await selected(), 'KeyQ')
  await see('Quadratic formula')
  await page.keyboard.press('s')
  assert.equal(await selected(), 'KeyS')
})

test('validated backup import, duplicate IDs, export and printing', async (t) => {
  const { page, click, see, go, closed, key } = await visit(t)
  await key('KeyQ').click()
  await click('Remembered')
  await closed()
  await go('settings')
  async function download(name) {
    const pending = page.waitForEvent('download')
    await click(name)
    const file = await pending
    return JSON.parse(await readFile(await file.path(), 'utf8'))
  }
  const one = await download('Export palace')
  assert.equal(one.palaces.length, 1)
  assert.equal(one.palaces[0].rooms.KeyQ.history[0].result, 'Remembered')
  const upload = (contents) =>
    page.locator('[type=file]').setInputFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(contents),
    })
  await upload('{')
  await page.getByRole('alert').waitFor()
  await upload(JSON.stringify(one))
  await click('Import palace')
  await closed()
  await see('Mathematics (copy)')
  const all = await download('Export all')
  assert.equal(all.palaces.length, 9)
  assert.equal(new Set(all.palaces.map((p) => p.id)).size, 9)
  const copy = all.palaces.find((p) => p.name === 'Mathematics (copy)')
  assert.notEqual(copy.rooms.KeyQ.id, one.palaces[0].rooms.KeyQ.id)
  assert.deepEqual(copy.rooms.KeyQ.history, one.palaces[0].rooms.KeyQ.history)
  const pdf = await page.pdf({ format: 'A4', printBackground: true, path: process.env.PDF_OUTPUT })
  assert.ok(pdf.length > 10000)
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  assert.equal(await page.locator('.sheet article').count(), 18)
  assert.equal(await page.locator('.sheet .cap').count(), 104)
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
})

test('offline reload preserves rooms, app shell and dark mode', async (t) => {
  const { page, key, click, closed, see, go } = await visit(t, 'settings')
  await see('The app is cached for offline use on this device.')
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await page.context().setOffline(true)
  await page.reload()
  await go('')
  await click('Toggle theme')
  await key('KeyW').click()
  await page.getByLabel('Title', { exact: true }).fill('Offline note')
  await page.getByLabel('Formula or concept').fill('Saved locally')
  await click('Save changes')
  await closed()
  await page.reload()
  await key('KeyW').click()
  await see('Offline note')
  assert.equal(await page.locator('html').getAttribute('class'), 'dark')
})

test('phone and tablet have no page overflow, last key and menu accessible', async (t) => {
  const { page, go, key, click, closed } = await visit(t, '', { width: 390, height: 844 })
  for (const width of [320, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    for (const path of [
      '',
      'trainer',
      'recall',
      'quiz',
      'walkthrough',
      'reviews',
      'progress',
      'palaces',
      'settings',
    ]) {
      await go(path)
      await page.waitForFunction(
        (path) => document.querySelector('nav a.active')?.getAttribute('href') === '?page=' + path,
        path,
      )
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        path + ' at ' + width,
      )
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await click('Open menu')
  await page.keyboard.press('Escape')
  await closed()
  await click('Open menu')
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await key('NumpadDecimal').click()
  await page.getByLabel('Title', { exact: true }).fill('Decimal')
  await page.getByLabel('Formula or concept').fill('One tenth')
  await click('Save changes')
  await closed()
  await key('NumpadDecimal').click()
  await page.getByText('One tenth').waitFor()
})

test('three successful recalls earn mastery and a forgotten answer resets it', async (t) => {
  const { page, click, closed, key, go } = await visit(t, 'progress')
  const mastered = page.locator('.stat').filter({ hasText: 'Mastered keys' }).locator('strong')
  const initialCount = Number(await mastered.innerText())
  await go('')
  await click('Expand keyboard')
  await page.keyboard.press('Escape')
  await page.getByLabel('Expand keyboard').waitFor()
  for (let i = 0; i < 3; i++) {
    await key('KeyQ').click()
    await click('Remembered')
    await closed()
  }
  await page.locator('[data-code="KeyQ"].green').waitFor()
  await go('progress')
  assert.equal(Number(await mastered.innerText()), initialCount + 1)
  await key('KeyQ').click()
  await click('Forgot')
  await closed()
  await page.locator('[data-code="KeyQ"].red').waitFor()
})

async function landing(t, settings = {}) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, ...settings })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.setDefaultTimeout(8000)
  await page.goto(url)
  await page.locator('.kp-demo .kp-letter').first().waitFor()
  return page
}

test('landing keyboard pairs physical and virtual keys without stealing shortcuts or typed input', async t => {
  const page = await landing(t)
  const status = page.locator('.kp-tooltip')
  assert.equal(await page.locator('.kp-demo .kp-cap').count(), 104)
  await page.locator('.kp-demo').hover()
  await page.locator('.kp-demo [data-code="KeyA"]').click()
  assert.match(await status.innerText(), /Area of a circle/)
  await page.keyboard.press('Control+a')
  await page.evaluate(() => {
    const input = document.createElement('input')
    document.body.prepend(input)
    input.focus()
  })
  await page.keyboard.type('quiet')
  assert.equal(await page.locator('input').inputValue(), 'quiet')
  assert.match(await status.innerText(), /Area of a circle/)
  await page.locator('input').evaluate(input => input.remove())
  await page.keyboard.press('q')
  await page.locator('.kp-tooltip').getByText('Quadratic formula', { exact: false }).first().waitFor()
  assert.match(await status.textContent(), /√\(b² − 4ac\)/)
  await page.locator('.kp-demo [data-code="KeyQ"]').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator(':focus').getAttribute('data-code'), 'KeyW')
  await page.getByRole('button', { name: 'Pause animations' }).click()
  await page.locator('.kp-summary').waitFor()
  await page.getByRole('button', { name: 'Enable animations' }).click()
  await page.locator('.kp-sticky').waitFor()
})

test('the five story stages work in both directions and the examples respond to input', async t => {
  const page = await landing(t)
  await page.locator('.kp-actions a[href="#demo"]').click()
  for (const step of [0, 1, 2, 3, 4, 3, 2, 1, 0]) {
    await page.locator('.kp-track').evaluate((el, n) => {
      const start = scrollY + el.getBoundingClientRect().top
      scrollTo(0, start + (el.offsetHeight - innerHeight) * (n + .55) / 5)
    }, step)
    await page.locator('.kp-sticky[data-step="' + step + '"]').waitFor()
    if (step === 3) {
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.kp-memory')).opacity > .95)
    }
  }
  await page.locator('#kp-menu a[href="#how-it-works"]').click()
  await page.locator('.kp-pick').getByText('E', { exact: true }).click()
  await page.locator('.kp-recall').click()
  assert.match(await page.locator('.kp-recall').textContent(), /iπ/)
  await page.getByText('Active recall', { exact: true }).click()
  assert.equal(await page.locator('.kp-science details[open]').count(), 2)
  await page.locator('.kp-mini').getByText('A', { exact: true }).click()
  assert.match(await page.locator('.kp-mini small').innerText(), /Area of a circle/)
  await page.getByRole('button', { name: 'Next key' }).click()
  assert.match(await page.locator('.kp-revision').innerText(), /Ready for revision/)
  await page.locator('.kp-sync').scrollIntoViewIfNeeded()
  await page.keyboard.press('p')
  await page.locator('.kp-sync kbd').getByText('P', { exact: true }).waitFor()
  await page.locator('#kp-menu a[href="#heatmap"]').click()
  const heatmap = page.locator('.kp-heat')
  await heatmap.locator('[data-code="KeyE"]').hover()
  await page.locator('.kp-readout').getByText('Review due').waitFor()
  await heatmap.locator('[data-code="KeyQ"]').focus()
  await page.keyboard.press('ArrowDown')
  await page.locator('.kp-readout').getByText('Mastered').waitFor()
  await page.locator('.kp-close a').click()
  await page.locator('nav a.active[title="Dashboard"]').waitFor()
})

test('compact and reduced-motion landing pages expose a static demo and touch navigation', async t => {
  const page = await landing(t, { hasTouch: true, reducedMotion: 'reduce' })
  await page.locator('.kp-summary').waitFor()
  assert.equal(await page.locator('.kp-summary li').count(), 5)
  assert.equal(await page.locator('.kp-track').count(), 0)
  assert.equal(await page.locator('.kp-demo .kp-float').evaluate(el => getComputedStyle(el).animationName), 'none')
  await page.getByRole('button', { name: 'Enable animations' }).tap()
  await page.locator('.kp-track').waitFor()
  assert.equal(await page.locator('.kp-demo .kp-float').evaluate(el => getComputedStyle(el).animationName), 'kp-float')
  await page.reload()
  await page.locator('.kp-track').waitFor()
  await page.getByRole('button', { name: 'Pause animations' }).tap()
  await page.locator('.kp-summary').waitFor()
  await page.reload()
  await page.getByRole('link', { name: 'Play animated demo' }).tap()
  await page.locator('.kp-track').waitFor()
  await page.locator('.kp-track').evaluate(el => {
    const start = scrollY + el.getBoundingClientRect().top
    scrollTo(0, start + (el.offsetHeight - innerHeight) * .75)
  })
  await page.locator('.kp-sticky[data-step="3"]').waitFor()
  await page.waitForFunction(() =>
    getComputedStyle(document.querySelector('.kp-memory')).opacity > .95 &&
    getComputedStyle(document.querySelector('.kp-camera')).transform !== 'none')
  await page.getByRole('button', { name: 'Pause animations' }).tap()
  await page.locator('.kp-summary').waitFor()
  for (const width of [1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.ok(await page.locator('#hero-title').evaluate(el => el.scrollWidth <= el.clientWidth))
  }
  assert.equal(await page.locator('.kp-demo .kp-cap:visible').count(), 26)
  await page.locator('.kp-demo [data-code="KeyD"]').tap()
  assert.match(await page.locator('.kp-tooltip').innerText(), /Derivative power rule/)
  await page.locator('#kp-toggle').tap()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#kp-toggle').getAttribute('aria-expanded'), 'false')
  await page.locator('#kp-toggle').tap()
  await page.locator('#kp-menu a[href="#heatmap"]').tap()
  await page.locator('.kp-heat [data-code="KeyA"]').tap()
  assert.match(await page.locator('.kp-readout').innerText(), /Mastered/)
  await page.locator('.kp-open').tap()
  await page.locator('[data-code="KeyA"].cap').waitFor()
})
