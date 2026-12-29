import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

export const storage = path.resolve(process.env.WINGS_DATA || '../.wings-local')
fs.mkdirSync(storage, { recursive: true, mode: 0o700 })
const pool = process.env.DATABASE_URL ? new pg.Pool({ connectionString: process.env.DATABASE_URL }) : null
if (!pool && process.env.NODE_ENV === 'production') throw Error('Set DATABASE_URL for production')
const local = pool ? null : new (await import('@electric-sql/pglite')).PGlite(path.join(storage, 'postgres'))
export const query = async (sql, args = [], db = pool || local) => (await db.query(sql, args)).rows
export async function transaction(fn) {
  const run = (db) => fn((sql, args) => query(sql, args, db))
  if (local) return local.transaction(run)
  const db = await pool.connect()
  try {
    await db.query('BEGIN')
    const result = await run(db)
    await db.query('COMMIT')
    return result
  } catch (e) {
    await db.query('ROLLBACK')
    throw e
  } finally {
    db.release()
  }
}
const schema = fs.readFileSync(new URL('schema.sql', import.meta.url), 'utf8')
if (pool) await pool.query(schema)
else await local.exec(schema)
