import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import jsQR from 'jsqr'
const folder = mkdtempSync(join(tmpdir(), 'wings-test-'))
const url = 'http://127.0.0.1:54129'
const env = {
  ...process.env,
  PORT: '54129',
  HOST: '127.0.0.1',
  PUBLIC_BASE_URL: url,
  ADMIN_PASSWORD: randomUUID(),
  WINGS_DATA: folder,
  DATABASE_URL: '',
  NODE_ENV: 'test',
}
const child = spawn(process.execPath, ['server/app.mjs'], { env, stdio: ['ignore', 'pipe', 'inherit'] })
let browser
try {
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(() => {
      throw Error('Startup failed')
    }),
  ])
  browser = await chromium.launch({ channel: 'chrome' })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await context.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(6000)
  const button = (name) => p.getByRole('button', { name, exact: true })
  await p.goto(url)
  await p.locator('.wVisual img').waitFor()
  await p.waitForTimeout(1400)
  assert.equal(await p.locator('.wText h1').evaluate((el) => getComputedStyle(el).opacity), '1')
  await p.screenshot({ path: '../wings-desktop.png' })
  await p.waitForFunction(() => document.querySelector('.wVideo video')?.currentTime > 0)
  await button('Next slide').click()
  await p.locator('.wVisual img[src="/flight.png"]').waitFor()
  await p.waitForTimeout(900)
  await button('Previous slide').click()
  await p.locator('.wVideo canvas').waitFor()
  await p.waitForTimeout(900)
  await button('Pause video').click()
  await p.waitForFunction(() => document.querySelector('.wVideo video').paused)
  console.log('Incoming sing-along, slide navigation and pause passed')
  await button('Play school music').click()
  await p.waitForFunction(() => document.querySelector('audio').currentTime > 0)
  await p.locator('.movieGrid button').first().click()
  await p.waitForFunction(
    () => document.querySelector('dialog video')?.currentTime > 0 && document.querySelector('audio').paused,
  )
  await button('Close viewer').click()
  await p.waitForFunction(() => !document.querySelector('audio').paused)
  await button('Pause school music').click()
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.locator('.bar .btn').click()
  const publicQR = p.locator('#events .eventQR img')
  await publicQR.evaluate(img => img.decode())
  assert.equal(await p.locator('#events form').count(), 0)
  const publicPixels = await sharp(await publicQR.screenshot()).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const scanned = jsQR(new Uint8ClampedArray(publicPixels.data), publicPixels.info.width, publicPixels.info.height)
  assert.ok(scanned, 'Homepage QR must be scannable at its displayed size')
  await p.waitForTimeout(800)
  await p.screenshot({ path: '../wings-event.png' })
  for (const width of [320, 390, 768, 1024, 1366]) {
    await p.setViewportSize({ width, height: 850 })
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
  }
  await button('Choose design').click()
  await p.locator('aside a').first().click()
  await p.locator('.theme0').waitFor()
  console.log('Home, media, layout and legacy design passed')
  const api = async (path, data, code = 200) => {
    const res = await context.request.fetch(url + '/api/' + path, {
      headers: { Origin: url },
      method: data ? 'POST' : 'GET',
      data: data || undefined,
    })
    const json = await res.json()
    assert.equal(res.status(), code, json.error)
    return json
  }
  await api('admin/data', null, 401)
  await p.goto(url + '/admin')
  await p.fill('[name=password]', env.ADMIN_PASSWORD)
  await button('Sign in').click()
  await button('QR Codes').click()
  await p.locator('.cards img').waitFor()
  const info = await api('admin/data')
  const e = info.events[0]
  await button('Events').click()
  await button('Edit event').click()
  await p.fill('[name=capacity]', '30')
  await p.setInputFiles('[name=poster]', 'public/wings/story0.jpg')
  await button('Save changes').click()
  await p.locator('.cards img').waitFor()
  assert.equal((await api('admin/data')).events[0].capacity, 30)
  const img = await context.request.get(url + '/api/admin/qr/' + e.id)
  const pixels = await sharp(await img.body())
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  assert.equal(jsQR(new Uint8ClampedArray(pixels.data), 900, 900).data, e.url)
  console.log('Login, QR decoding passed')
  assert.equal(scanned.data, e.url)
  await p.goto(scanned.data)
  await p.locator('.entry form,form.entry').waitFor()
  await button('Teacher').click()
  await button('+ Add Another Student').click()
  assert.equal(await p.locator('[name^=child]').count(), 2)
  await button('Remove').last().click()
  await button('Parent / Guardian').click()
  await p.setViewportSize({ width: 390, height: 844 })
  await p.screenshot({ path: '../wings-qr.png' })
  const fill = (key, val) => p.fill('[name=' + key + ']', val)
  for (const [key, val] of Object.entries({
    child0: 'Sample',
    grade0: 'KG',
    school0: 'A',
    adult: 'Parent',
    mobile: '9999999999',
    email: 'test@example.org',
  }))
    await fill(key, val)
  await p.check('.entry input[type=checkbox]')
  await button('Submit Registration').click()
  await p.locator('.pass img').waitFor()
  const testPass = await p.locator('.pass img').getAttribute('src')
  const group = (n, school) => ({
    kids: Array.from({ length: n }, (_, i) => ({ name: 'Student ' + i, grade: 'KG', school })),
    adult: 'Example',
    mobile: '9876543210',
    email: 'teacher@example.org',
    consent: true,
    teacher: n === 10,
    request: randomUUID(),
    token: e.token,
  })
  await api('register/1', { ...group(1, 'Missing QR'), token: undefined }, 400)
  for (const [count, school] of [
    [10, 'B'],
    [2, 'C'],
  ]) {
    await api('visit/' + e.token, {})
    const body = group(count, school)
    const saved = await api('register/1', body)
    assert.equal(saved.length, count)
    assert.deepEqual(await api('register/1', body), saved)
    await api('register/1', { ...body, request: randomUUID() }, 409)
  }
  const {
    events: [stats],
    people,
  } = await api('admin/data')
  assert.deepEqual([stats.registered, stats.submissions, stats.scans, stats.converted], [13, 3, 3, 3])
  const { pass, id } = people[0]
  await api('admin/attendance', { event: 1, pass })
  await api('admin/attendance', { event: 1, pass }, 409)
  await api('admin/events', { ...e, id: undefined, title: 'Second', capacity: 1 })
  await api('admin/attendance', { event: 2, pass }, 400)
  const second = (await api('admin/data')).events[1]
  assert.notEqual(e.token, second.token)
  const results = await Promise.all(
    ['X', 'Y'].map((s) =>
      context.request.post(url + '/api/register/2', {
        headers: { Origin: url },
        data: { ...group(1, s), token: second.token },
      }),
    ),
  )
  assert.deepEqual(results.map((r) => r.status()).sort(), [200, 400])
  await api('admin/events', { ...e, qr: false })
  await api('events/1/qr.png', null, 404)
  await api('visit/' + e.token, {}, 404)
  await api('register/1', group(1, 'D'), 400)
  await api('admin/person/' + id, { ...people[0], grade: '2' })
  await api('admin/person/' + id, { cancel: true })
  await api('admin/attendance', { event: 1, pass }, 400)
  await p.goto(url + '/admin/attendance')
  await p.getByLabel('Event', { exact: true }).selectOption('1')
  await p.evaluate((src) => {
    navigator.mediaDevices.getUserMedia = async () => {
      const img = new Image()
      img.src = src
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 540
      const ctx = canvas.getContext('2d')
      setInterval(() => ctx.drawImage(img, 0, 0), 120)
      return canvas.captureStream(8)
    }
  }, testPass)
  await button('Scan passes').click()
  await p.getByText('Sample checked in', { exact: false }).waitFor()
  await button('Stop camera').click()
  console.log('Mobile scanner decoded simulated camera stream')
  console.log(
    '3 submissions, 13 participants, duplicate, check-in, cancellation, QR disable and capacity passed',
  )
  await p.goto(url + '/admin/registrations')
  const download = p.waitForEvent('download')
  await button('Export Excel').click()
  const file = await download
  assert(readFileSync(await file.path()).length > 1000)
  await button('Logout').click()
  await button('Sign in').waitFor()
  await api('admin/data', null, 401)
  assert.deepEqual(errors, [])
  console.log('Excel export and logout passed')
} finally {
  await browser?.close()
  if (child.exitCode === null) {
    child.kill()
    await once(child, 'exit')
  }
  rmSync(folder, { recursive: true, force: true, maxRetries: 3 })
}
