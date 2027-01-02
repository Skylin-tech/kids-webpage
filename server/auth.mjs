import {
  randomBytes,
  createCipheriv,
  createDecipheriv,
  createHash,
  timingSafeEqual,
  scrypt,
} from 'node:crypto'
import { promisify } from 'node:util'
import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { query, storage } from './db.mjs'

const derive = (password, salt) =>
  promisify(scrypt)(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 ** 2 })
const digest = (value) => createHash('sha256').update(value).digest('hex')
const email = z.string().trim().toLowerCase().email().max(254)
const password = z.string().min(1).max(256)

async function account() {
  const production = process.env.NODE_ENV === 'production'
  const secret = (name) => {
    const file = path.join(storage, name)
    if (production) throw Error('Missing production admin credentials or key')
    if (!fs.existsSync(file))
      fs.writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' })
    return fs.readFileSync(file, 'utf8').trim()
  }
  const key = Buffer.from(
    z
      .string()
      .regex(/^[a-f0-9]{64}$/i)
      .parse(process.env.ADMIN_KEY || secret('key.txt')),
    'hex',
  )
  if (!(await query('select id from staff_account')).length) {
    const address = email.parse(process.env.ADMIN_EMAIL || (!production && 'admin@glittering.local'))
    const pass = password.min(12).parse(process.env.ADMIN_PASSWORD || secret('admin.txt'))
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key, iv)
    const encrypted = Buffer.concat([iv, cipher.update(address), cipher.final(), cipher.getAuthTag()])
    const salt = randomBytes(16)
    await query('insert into staff_account values(1,$1,$2,$3) on conflict do nothing', [
      encrypted,
      salt,
      await derive(pass, salt),
    ])
  }
  const [row] = await query('select * from staff_account where id=1')
  const data = Buffer.from(row.email_cipher)
  const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12))
  decipher.setAuthTag(data.subarray(-16))
  const address = Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]).toString()
  return async (body) => {
    const input = z.object({ email, password }).parse(body)
    const hash = await derive(input.password, row.salt)
    return timingSafeEqual(hash, row.password_hash) && input.email === address
  }
}

export async function installAuth({ api, admin, limit, fail, secure }) {
  const valid = await account()
  const options = { httpOnly: true, secure, sameSite: 'strict', path: '/api' }
  const read = (req, name) =>
    digest(
      req.headers.cookie
        ?.split(/; */)
        .find((c) => c.startsWith(name + '='))
        ?.slice(name.length + 1) || '',
    )
  async function issue(req, res, rotate) {
    const access = randomBytes(32).toString('hex')
    const refresh = randomBytes(32).toString('hex')
    const values = [digest(access), digest(refresh)]
    // A single conditional update consumes the previous refresh token exactly once.
    const [session] = rotate
      ? await query(
          `update staff_sessions set access_digest=$1,refresh_digest=$2,
          access_until=least(now()+interval '15 minutes',absolute_until),
          refresh_until=least(now()+interval '168 hours',absolute_until)
          where refresh_digest=$3 and refresh_until>now() and absolute_until>now()
          returning extract(epoch from absolute_until-now())*1000 as remaining`,
          [...values, read(req, 'refresh_token')],
        )
      : await query(
          `insert into staff_sessions(access_digest,refresh_digest,staff_id,access_until,refresh_until,absolute_until)
          values($1,$2,1,now()+interval '15 minutes',now()+interval '168 hours',now()+interval '720 hours')
          returning extract(epoch from absolute_until-now())*1000 as remaining`,
          values,
        )
    if (!session) fail('Sign in to continue', 401)
    res
      .cookie('access_token', access, { ...options, maxAge: Math.min(900000, session.remaining) })
      .cookie('refresh_token', refresh, { ...options, maxAge: Math.min(604800000, session.remaining) })
      .json(true)
  }
  api.post('/login', limit(10), async (req, res) => {
    if (!(await valid(req.body))) fail('Incorrect email or password', 401)
    await query('delete from staff_sessions where refresh_until<=now() or absolute_until<=now()')
    await issue(req, res, false)
  })
  api.post('/refresh', async (req, res) => issue(req, res, true))
  api.use('/admin', admin)
  admin.post('/logout', async (req, res) => {
    await query('delete from staff_sessions where access_digest=$1 or refresh_digest=$2', [
      read(req, 'access_token'),
      read(req, 'refresh_token'),
    ])
    res.clearCookie('access_token', options).clearCookie('refresh_token', options).json(true)
  })
  admin.use(async (req, res, next) => {
    const rows = await query(
      'select 1 from staff_sessions where access_digest=$1 and access_until>now() and absolute_until>now()',
      [read(req, 'access_token')],
    )
    if (!rows.length) fail('Sign in to continue', 401)
    next()
  })
  admin.get('/session', (req, res) => res.json(true))
}
