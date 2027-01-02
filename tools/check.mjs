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
  ADMIN_EMAIL: 'staff@example.org',
  ADMIN_KEY: randomUUID().replaceAll('-', '') + randomUUID().replaceAll('-', ''),
  WINGS_DATA: folder,
  DATABASE_URL: '',
  NODE_ENV: 'test',
}
let db
const schema = 'test_' + randomUUID().replaceAll('-', '')
if (process.argv.includes('--postgres') || process.env.TEST_POSTGRES === '1') {
  const { default: pg } = await import('pg')
  const connection = new URL(process.env.DATABASE_URL)
  connection.searchParams.set('options', '-c search_path=' + schema)
  env.DATABASE_URL = connection.href
  db = new pg.Client({ connectionString: env.DATABASE_URL })
  await db.connect()
  await db.query('create schema ' + schema)
  assert.equal((await db.query('select current_schema() as name')).rows[0].name, schema)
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
  await publicQR.evaluate((img) => img.decode())
  assert.equal(await p.locator('#events form').count(), 0)
  const publicPixels = await sharp(await publicQR.screenshot())
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const scanned = jsQR(
    new Uint8ClampedArray(publicPixels.data),
    publicPixels.info.width,
    publicPixels.info.height,
  )
  assert.ok(scanned, 'Homepage QR must be scannable at its displayed size')
  await p.waitForTimeout(800)
  await p.screenshot({ path: '../wings-event.png' })
  for (const width of [320, 390, 768, 1024, 1366]) {
    await p.setViewportSize({ width, height: 850 })
    if (width < 650) {
      const details = await p.locator('#events article').boundingBox()
      const qr = await publicQR.boundingBox()
      assert.ok(details.y + details.height <= qr.y, 'Contest details should precede the QR on mobile')
    }
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
  }
  assert.equal(await button('Choose design').count(), 0)
  await p.goto(url + '/?design=Rainbow')
  await p.locator('.theme15 .wVisual img').waitFor()
  assert.equal(await p.locator('aside').count(), 0)
  console.log('Home, media, layout and Wings-only rendering passed')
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
  await api('login', { email: 'wrong@example.org', password: env.ADMIN_PASSWORD }, 401)
  await api('login', { email: env.ADMIN_EMAIL, password: 'wrong' }, 401)
  await p.goto(url + '/admin')
  await p.fill('[name=email]', env.ADMIN_EMAIL)
  await p.fill('[name=password]', env.ADMIN_PASSWORD)
  await button('Sign in').click()
  await button('QR Codes').click()
  await p.locator('.cards img').waitFor()
  if (db) {
    const cookies = await context.cookies(url + '/api/admin/data')
    const access = cookies.find((c) => c.name === 'access_token')
    const refresh = cookies.find((c) => c.name === 'refresh_token')
    for (const c of [access, refresh]) assert.ok(c.httpOnly && c.sameSite === 'Strict')
    assert.ok(Math.abs(access.expires - Date.now() / 1000 - 900) < 15)
    assert.ok(Math.abs(refresh.expires - Date.now() / 1000 - 604800) < 15)
    const session = async () => (await db.query('select * from staff_sessions')).rows[0]
    const original = await session()
    assert.notEqual(original.refresh_digest, refresh.value)
    assert.notEqual(original.access_digest, access.value)
    const account = (await db.query('select * from staff_account')).rows[0]
    assert.ok(!account.email_cipher.includes(env.ADMIN_EMAIL))
    assert.ok(!account.password_hash.includes(env.ADMIN_PASSWORD))
    await db.query("update staff_sessions set access_until=now()-interval '1 minute'")
    await api('admin/data', null, 401)
    await p.reload()
    await p.locator('.cards img').waitFor()
    const rotated = await session()
    assert.notEqual(original.refresh_digest, rotated.refresh_digest)
    assert.deepEqual(original.absolute_until, rotated.absolute_until)
    const replay = await fetch(url + '/api/refresh', {
      method: 'POST',
      headers: { Origin: url, Cookie: 'refresh_token=' + refresh.value },
    })
    assert.equal(replay.status, 401)
    for (const column of ['refresh_until', 'absolute_until']) {
      await db.query('update staff_sessions set ' + column + ' = now()')
      await api('refresh', {}, 401)
      if (column === 'absolute_until') await api('admin/data', null, 401)
      await api('login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })
    }
    console.log('PostgreSQL credentials, cookie lifetimes, automatic rotation, replay and expiry passed')
  }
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
  await p.getByText('Sample checked in', { exact: false }).waitFor({ timeout: 15000 })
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
  await p.setViewportSize({ width: 360, height: 800 })
  await button('QR Codes').click()
  await button('Create contest').click()
  await p.fill('[name=title]', 'Colour Festival')
  await button('Save changes').click()
  const card = p.locator('.cards article').filter({ hasText: 'Colour Festival' })
  await card.waitFor()
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 360)
  const contest = (await api('events')).find((item) => item.title === 'Colour Festival')
  assert.ok(contest.registrationPath.startsWith('/r/'))
  for (const title of ['Dance Competition', 'Singing Competition'])
    await api('admin/events', { ...e, title, id: undefined })
  const guest = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' })
  guest.setDefaultTimeout(10000)
  guest.on('pageerror', (error) => errors.push(error.message))
  await guest.goto(url + '/#events')
  const controls = guest.locator('.contestControls')
  const next = controls.getByRole('button', { name: 'Next' })
  const previous = controls.getByRole('button', { name: 'Previous' })
  await previous.click()
  await guest.locator('.eventPair').filter({ hasText: 'Singing Competition' }).waitFor()
  await next.click()
  for (const width of [1280, 768, 360]) {
    await guest.setViewportSize({ width, height: 800 })
    assert.equal(await guest.locator('.eventPair').count(), 1)
    assert.equal(await guest.evaluate(() => document.documentElement.scrollWidth), width)
  }
  await next.click()
  await next.click()
  const panel = guest.locator('.eventPair').filter({ hasText: contest.title }).locator('.eventQR')
  const qr = panel.locator('img')
  await qr.evaluate((img) => img.decode())
  const { data, info: size } = await sharp(await qr.screenshot())
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const invitation = jsQR(new Uint8ClampedArray(data), size.width, size.height)
  assert.equal(invitation?.data, url + contest.registrationPath)
  assert.equal(await panel.locator('a').getAttribute('href'), contest.registrationPath)
  await guest.goto(invitation.data)
  await guest.locator('.eventPair').filter({ hasText: contest.title }).waitFor()
  for (const [name, value] of Object.entries({
    child0: 'Test Artist',
    grade0: 'KG',
    school0: 'Demo School',
    adult: 'Demo Parent',
    mobile: '9888888888',
    email: 'artist@example.org',
  }))
    await guest.fill('[name=' + name + ']', value)
  await guest.check('.entry input[type=checkbox]')
  await guest.getByRole('button', { name: 'Submit Registration' }).click()
  await guest.locator('.pass img').waitFor()
  await guest.close()
  await card.getByText('Registrations', { exact: true }).click()
  const entry = p.locator('tbody tr').filter({ hasText: 'Test Artist' })
  await entry.waitFor({ timeout: 25000 })
  assert.equal(await p.locator('tbody tr').count(), 1)
  for (const value of [contest.title, 'Demo School', '9888888888', 'artist@example.org'])
    assert.ok((await entry.innerText()).includes(value))
  console.log('New contest, mobile public QR, guest registration and filtered admin record passed')
  await button('QR Codes').click()
  const status = async (action, after) => {
    await card.getByText(action, { exact: true }).click()
    await card.getByText(after, { exact: true }).waitFor()
    return (await api('events')).find((item) => item.id === contest.id)
  }
  const token = contest.registrationPath.split('/').pop()
  const attempt = { ...group(1, 'Stopped'), token }
  assert.equal((await status('Stop registration', 'Resume registration')).closed, 'Registration closed')
  await api('register/' + contest.id, attempt, 400)
  assert.equal(await status('Hide event', 'Show event'), undefined)
  await api('visit/' + token, {}, 404)
  await api('register/' + contest.id, attempt, 404)
  assert.equal((await status('Show event', 'Hide event')).registrationPath, null)
  const resumed = await status('Resume registration', 'Stop registration')
  assert.equal(resumed.registrationPath, contest.registrationPath)
  assert.equal(resumed.registered, 1)
  console.log('One-card navigation, stop, hide, show and resume passed')
  await card.getByText('Edit contest').click()
  await p.fill('[name=description]', 'Bring your colour pencils.')
  await p.fill('[name=capacity]', '24')
  await p.locator('#contest-dates').click()
  await p.locator('.rdp-month').first().waitFor()
  assert.equal(await p.locator('.rdp-month').count(), 1)
  await p.locator('.rdp-button_next').click()
  await p.locator('.rdp-button_previous').click()
  await p.locator('.datePanel').screenshot({path:'../wings-calendar-mobile.png'})
  assert.ok(await p.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await p.setViewportSize({ width: 1080, height: 920 })
  await p.locator('.rdp-month').nth(1).waitFor()
  await p.locator('.rdp-button_next').click()
  await p.locator('.rdp-month').first().locator('.rdp-day_button').nth(19).click()
  await p.locator('.rdp-month').last().locator('.rdp-day_button').nth(8).click()
  await p.locator('.datePanel').screenshot({ path: '../wings-calendar.png' })
  await button('Done').click()
  await p.fill('input[type=time]', '09:30')
  const end = await p.locator('[name=end_date]').inputValue()
  assert.ok(end)
  await button('Save changes').click()
  await p.locator('dialog').waitFor({ state: 'detached' })
  const scheduled = (await api('events')).find((item) => item.id === contest.id)
  assert.equal(scheduled.end_date, end)
  assert.equal(scheduled.starts.slice(11, 16), '04:00')
  await api('admin/events', { ...scheduled, end_date: '2000-01-01' }, 400)
  const viewer = await browser.newPage({ viewport: { width: 360, height: 800 } })
  await viewer.goto(url + '/#events')
  await viewer.getByText('Bring your colour pencils.').waitFor({ timeout: 6000 })
  await viewer.getByText('1 of 24 places filled').waitFor({ timeout: 6000 })
  assert.match(await viewer.locator('.eventPair article').innerText(), /Starts 0?9:30 am IST/i)
  await viewer.close()
  await card.getByText('Edit contest').click()
  await p.locator('#contest-dates').click()
  await p.locator('.rdp-month').first().locator('.rdp-day_button').nth(19).click()
  await button('Done').click()
  await button('Save changes').click()
  await p.locator('dialog').waitFor({ state: 'detached' })
  assert.equal((await api('events')).find((item) => item.id === contest.id).end_date, null)
  console.log('Single day, range, IST, description and public participant count passed')
  await card.getByText('Disable QR').click()
  await card.getByText('Enable QR').waitFor()
  assert.equal((await api('events')).find((item) => item.id === contest.id).registrationPath, null)
  await button('Logout').click()
  await button('Sign in').waitFor()
  await api('admin/data', null, 401)
  await api('refresh', {}, 401)
  if (db) assert.equal((await db.query('select * from staff_sessions')).rowCount, 0)
  assert.deepEqual(errors, [])
  console.log('Excel export and logout passed')
} finally {
  await browser?.close()
  if (child.exitCode === null) {
    child.kill()
    await once(child, 'exit')
  }
  if (db) {
    await db.query('drop schema ' + schema + ' cascade')
    await db.end()
  }
  rmSync(folder, { recursive: true, force: true, maxRetries: 3 })
}
