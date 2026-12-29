import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import sharp from 'sharp'
import QR from 'qrcode'
import { query, transaction, storage } from './db.mjs'

const hex = () => randomBytes(24).toString('hex')
const digest = (s) => createHash('sha256').update(s).digest('hex')
const port = Number(process.env.PORT || 5173),
  dev = process.argv.includes('--dev')
const preview = dev && !process.env.PUBLIC_BASE_URL && process.env.QR_PREVIEW_IP
if (preview && !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(preview))
  throw Error('QR_PREVIEW_IP must be a private network address')
const base = new URL(process.env.PUBLIC_BASE_URL || 'http://' + (preview || '127.0.0.1') + ':' + port).origin
if (process.env.NODE_ENV === 'production' && (!base.startsWith('https:') || !process.env.ADMIN_PASSWORD))
  throw Error('Configure HTTPS PUBLIC_BASE_URL and ADMIN_PASSWORD')
const credential = path.join(storage, 'admin.txt')
if (!process.env.ADMIN_PASSWORD && !fs.existsSync(credential))
  fs.writeFileSync(credential, randomBytes(18).toString('base64url'), { mode: 0o600, flag: 'wx' })
const salt = randomBytes(16)
const derive = (p) => promisify(scrypt)(p, salt, 64)
const auth = await derive(process.env.ADMIN_PASSWORD || fs.readFileSync(credential, 'utf8').trim())
await query('delete from sessions where expires<now()')
const posters = path.join(storage, 'posters')
fs.mkdirSync(posters, { recursive: true })
const app = express(),
  api = express.Router(),
  admin = express.Router()
app.disable('x-powered-by')
app.use('/posters', express.static(posters, { index: false }))
const origins = [base, 'http://localhost:' + port, 'http://127.0.0.1:' + port]
app.use('/api', api)
const fail = (message, status = 400) => {
  throw Object.assign(Error(message), { publicStatus: status })
}
api.use(
  (req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
    if (req.method !== 'GET' && !origins.includes(req.headers.origin)) fail('Invalid origin', 403)
    next()
  },
  express.json({ limit: '128kb' }),
)
const limit = (count) =>
  rateLimit({ windowMs: 600000, limit: count, message: { error: 'Please wait before trying again.' } })
const field = z.string().trim().min(1).max(120)
const child = z.object({ name: field, grade: field, school: field })
const adult = z.object({
  adult: field,
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/),
  email: z.email().max(254),
})
const group = adult.extend({
  kids: z.array(child).min(1).max(60),
  teacher: z.boolean(),
  consent: z.literal(true),
  request: z.uuid(),
  token: z.string().min(1).max(100),
})
const date = z.iso.datetime().nullable()
const config = z.object({
  title: field,
  description: z.string().max(4000),
  venue: field,
  starts: date,
  deadline: date,
  capacity: z.number().int().positive().max(1000000).nullable(),
  published: z.boolean(),
  enabled: z.boolean(),
  qr: z.boolean(),
  passes: z.boolean(),
  poster: z.string().regex(/^(\/posters\/[a-f0-9]{48}\.webp)?$/),
})
const id = (v) => z.coerce.number().int().positive().max(2147483647).parse(v)
const summary = `select e.*,count(p.id) filter(where not p.cancelled)::int as registered,count(p.attended) filter(where not p.cancelled)::int as present,count(distinct s.id)::int as submissions,count(distinct s.id) filter(where s.source='QR')::int as converted from events e left join submissions s on s.event=e.id left join participants p on p.submission=s.id`
function status(e) {
  if (!e.published || !e.enabled) return 'Registration closed'
  if ([e.deadline, e.starts].some((d) => d && Date.parse(d) <= Date.now())) return 'Registration closed'
  if (e.capacity && e.registered >= e.capacity) return 'Fully booked'
  return ''
}
const events = async (priv = false) =>
  (
    await query(
      summary + (priv ? '' : ' where e.published') + ' group by e.id order by e.starts nulls last,e.id',
    )
  ).map((e) => {
    const closed = status(e)
    if (priv) return { ...e, closed, url: base + '/r/' + e.token }
    const { token, scans, converted, submissions, present, ...info } = e
    return { ...info, closed }
  })
api.get('/events', async (req, res) => res.json(await events()))
const enquiry = z.object({
  id: z.uuid(),
  parent: field.max(70),
  mobile: adult.shape.mobile,
  kind: z.enum(['Admission', 'Visit']),
  message: z.string().trim().min(1).max(500),
})
api.post('/enquiries', limit(15), async (req, res) => {
  const d = enquiry.safeParse(req.body)
  if (!d.success) fail('Enter your name, a valid 10-digit mobile number and a message.')
  const { id, parent, mobile, kind, message } = d.data
  await query(
    'insert into enquiries(id,parent,mobile,kind,message) values($1,$2,$3,$4,$5) on conflict(id) do nothing',
    [id, parent, mobile, kind, message],
  )
  res.json(true)
})
function sendQR(res, token) {
  return QR.toBuffer(base + '/r/' + token, { width: 900, margin: 4, errorCorrectionLevel: 'M' })
    .then(image => res.type('png').send(image))
}
api.get('/events/:id/qr.png', async (req, res) => {
  const [event] = await query(summary + ' where e.id=$1 and e.published and e.qr group by e.id', [id(req.params.id)])
  if (!event || status(event)) fail('QR registration is unavailable.', 404)
  await sendQR(res, event.token)
})
api.post('/visit/:token', limit(200), async (req, res) => {
  const [e] = await query(
    'update events set scans=scans+1 where token=$1 and qr and published returning id',
    [req.params.token],
  )
  if (!e) fail('This invitation is unavailable. Please contact the school.', 404)
  res.json(e)
})
const participants = `select p.*, s.teacher,s.source,s.consented,s.event,e.title from participants p join submissions s on p.submission=s.id join events e on e.id=s.event`
const normalize = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim()
const same = (a, b) => ['name', 'school', 'grade'].every((key) => normalize(a[key]) === normalize(b[key]))
api.post('/register/:event', limit(40), async (req, res) => {
  const data = group.parse(req.body)
  const result = await transaction(async (q) => {
    const [e] = await q('select * from events where id=$1 for update', [id(req.params.event)])
    if (!e || !e.published) fail('Event unavailable', 404)
    if (!e.qr || data.token !== e.token) fail('QR registration is unavailable.')
    const previous = await q(
      'select id,name,pass from participants where submission=$1 and mobile=$2 and email=$3 and not cancelled',
      [data.request, data.mobile, data.email],
    )
    if (previous.length) return previous
    const [stats] = await q(
      'select count(*)::int as registered from participants p join submissions s on p.submission=s.id where s.event=$1 and not p.cancelled',
      [e.id],
    )
    const closed = status({ ...e, ...stats })
    if (closed) fail(closed)
    if (e.capacity && stats.registered + data.kids.length > e.capacity)
      fail('Only ' + (e.capacity - stats.registered) + ' places available. Please adjust your group.')
    const known = await q(participants + ' where s.event=$1 and p.mobile=$2 and not cancelled', [
      e.id,
      data.mobile,
    ])
    for (const kid of data.kids) {
      if (known.some((other) => same(kid, other)))
        fail(
          kid.name + ' appears to be registered already. Please check your group or contact the school.',
          409,
        )
      known.push(kid)
    }
    await q('insert into submissions(id,event,teacher,source) values($1,$2,$3,$4)', [
      data.request,
      e.id,
      data.teacher,
      'QR',
    ])
    const saved = []
    for (const k of data.kids) {
      const [row] = await q(
        'insert into participants(submission,name,grade,school,adult,mobile,email,pass) values($1,$2,$3,$4,$5,$6,$7,$8) returning id,name,pass',
        [data.request, k.name, k.grade, k.school, data.adult, data.mobile, data.email, hex()],
      )
      saved.push(row)
    }
    return saved
  })
  const [ev] = await query('select passes from events where id=$1', [id(req.params.event)])
  res.json(result.map(({ id, name, pass }) => ({ id, name, pass: ev.passes ? pass : undefined })))
})
const session = (req) => digest(req.headers.cookie?.match(/(?:^|; *)wings=([a-f0-9]{48})/)?.[1] || '')
api.post('/login', limit(10), async (req, res) => {
  const p = z.string().min(1).max(256).parse(req.body.password)
  if (!timingSafeEqual(await derive(p), auth)) fail('Incorrect password', 401)
  const token = hex()
  await query("insert into sessions values($1,now()+interval '8 hours')", [digest(token)])
  res
    .cookie('wings', token, {
      httpOnly: true,
      secure: base.startsWith('https:'),
      sameSite: 'strict',
      maxAge: 28800000,
      path: '/api',
    })
    .json(true)
})
api.use('/admin', admin)
admin.use(async (req, res, next) => {
  if (!(await query('select 1 from sessions where digest=$1 and expires>now()', [session(req)])).length)
    fail('Sign in to continue', 401)
  next()
})
admin.post('/logout', async (req, res) => {
  await query('delete from sessions where digest=$1', [session(req)])
  res.clearCookie('wings', { path: '/api' }).json(true)
})
admin.get('/data', async (req, res) =>
  res.json({
    events: await events(true),
    people: await query(participants + ' order by p.id desc'),
    enquiries: await query('select * from enquiries order by created desc'),
  }),
)
admin.post('/enquiries/:id', async (req, res) => {
  const key = z.uuid().parse(req.params.id)
  const status = z.enum(['New', 'Contacted', 'Closed']).parse(req.body.status)
  const [saved] = await query('update enquiries set status=$1 where id=$2 returning id', [status, key])
  if (!saved) fail('Enquiry not found', 404)
  res.json('Enquiry status updated')
})
admin.post(
  '/poster',
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '6mb' }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body)) fail('Choose JPG, PNG or WebP.')
    const name = hex() + '.webp'
    try {
      const img = sharp(req.body, { limitInputPixels: 25000000 })
      if (!['jpeg', 'png', 'webp'].includes((await img.metadata()).format)) throw Error()
      await img
        .resize(1400, 1400, { fit: 'inside', withoutEnlargement: true })
        .rotate()
        .webp()
        .toFile(path.join(posters, name))
    } catch {
      fail('Invalid poster image. Use JPG, PNG or WebP below 25 megapixels.')
    }
    res.json('/posters/' + name)
  },
)
admin.post('/events', async (req, res) => {
  const e = config.parse(req.body)
  if (e.starts && e.deadline && new Date(e.deadline) > new Date(e.starts))
    fail('Registration must close by the event start.')
  const cols = Object.keys(e),
    args = Object.values(e),
    marks = cols.map((_, i) => '$' + (i + 1))
  await transaction(async (q) => {
    if (req.body.id) {
      const key = id(req.body.id)
      await q('select id from events where id=$1 for update', [key])
      const [stats] = await q(summary + ' where e.id=$1 group by e.id', [key])
      if (!stats) fail('Event unavailable')
      if (e.capacity && e.capacity < stats.registered) fail('Capacity is below the registered count.')
      await q(
        'update events set ' +
          cols.map((k, i) => k + '=' + marks[i]).join(',') +
          ' where id=$' +
          (args.length + 1),
        [...args, key],
      )
    } else
      await q(
        'insert into events (' +
          cols.join(',') +
          ',token) values (' +
          marks.join(',') +
          ',$' +
          (args.length + 1) +
          ')',
        [...args, hex()],
      )
  })
  res.json(true)
})
admin.get('/qr/:id', async (req, res) => {
  const [e] = await query('select token from events where id=$1', [id(req.params.id)])
  if (!e) fail('No event')
  await sendQR(res, e.token)
})
admin.post('/person/:id', async (req, res) => {
  const key = id(req.params.id)
  if (req.body.cancel === true)
    await query('update participants set cancelled=true, attended=null where id=$1', [key])
  else {
    const d = adult.merge(child).parse(req.body)
    await query(
      'update participants set name=$1,grade=$2,school=$3,adult=$4,mobile=$5,email=$6 where id=$7 and not cancelled',
      [d.name, d.grade, d.school, d.adult, d.mobile, d.email, key],
    )
  }
  res.json(true)
})
admin.post('/attendance', async (req, res) => {
  const event = id(req.body.event),
    scan = !!req.body.pass
  const [p] = await query(participants + ' where ' + (scan ? 'p.pass=$1' : 'p.id=$1'), [
    scan ? field.parse(req.body.pass) : id(req.body.id),
  ])
  if (!p) fail('Invalid pass')
  if (p.event !== event) fail('Wrong event')
  if (p.cancelled) fail('Registration cancelled')
  if (scan && !(await query('select 1 from events where id=$1 and passes', [event])).length)
    fail('Pass scanning disabled')
  const [saved] = await query(
    'update participants set attended=now() where id=$1 and not cancelled and attended is null returning attended',
    [p.id],
  )
  if (!saved) fail('Already checked in or cancelled · ' + p.name, 409)
  res.json(p.name + ' checked in')
})
api.use((req, res) => res.status(404).json({ error: 'Unknown endpoint' }))
api.use((err, req, res, next) => {
  const invalid = err instanceof z.ZodError || err.status === 400
  if (!err.publicStatus && !invalid) console.error(err.code || err.name)
  res
    .status(err.publicStatus || (invalid ? 400 : err.status === 413 ? 413 : 500))
    .json({
      error: err.publicStatus
        ? err.message
        : invalid
          ? 'Check required fields, email and mobile number.'
          : err.status === 413
            ? 'File too large'
            : 'Unable to complete request. Please try again.',
    })
})
const server = app.listen(port, process.env.HOST || '127.0.0.1', () => console.log('Wings · ' + base))
// Serve only the built public site and registration APIs to phones. Keep Vite and staff APIs local.
if (preview) {
  const phone = express()
  phone.use('/api', (req, res, next) => {
    if (!/^\/(enquiries|events(\/\d+\/qr\.png)?|visit\/[a-f0-9-]+|register\/\d+)$/.test(req.path)) return res.sendStatus(404)
    next()
  }, api)
  phone.use('/posters', express.static(posters, { index: false }))
  phone.use(express.static('dist'))
  phone.get('/r/:token', (req, res) => res.sendFile(path.resolve('dist/index.html')))
  phone.listen(port, preview, () => console.log('Phone preview · ' + base))
}
if (dev) {
  const vite = await import('vite')
  app.use((await vite.createServer({ server: { middlewareMode: true, hmr: { server } } })).middlewares)
} else {
  app.use(express.static('dist'))
  app.get('/{*path}', (req, res) => res.sendFile(path.resolve('dist/index.html')))
}
