import ContestDates from './ContestDates'
import React, { useEffect, useRef, useState } from 'react'
import { LayoutDashboard, CalendarDays, Users, QrCode, ScanLine, LogOut, Plus, Download } from 'lucide-react'
import { request, number, dateTime, contestSchedule } from './api'
import './admin.css'
const menu = [
  ['Dashboard', LayoutDashboard],
  ['Events', CalendarDays],
  ['Registrations', Users],
  ['QR Codes', QrCode],
  ['Attendance', ScanLine],
]
const empty = {
  title: '',
  description: '',
  venue: 'Glittering Play School',
  starts: null,
  deadline: null,
  capacity: null,
  published: false,
  enabled: true,
  qr: true,
  passes: true,
  poster: '',
}
const flags = {
  published: 'Publish on website',
  enabled: 'Accept registrations',
  qr: 'Enable registration QR',
  passes: 'Enable attendance passes',
}
const personFields = {
  name: 'Child name',
  grade: 'Age / class',
  school: 'School',
  adult: 'Parent or teacher',
  mobile: 'Mobile',
  email: 'Email',
}
const localTime = (v) => (v ? new Date(Date.parse(v) + 19800000).toISOString().slice(0, 16) : '')
function Editor({ record, close, save }) {
  const person = !!record.submission,
    dialog = useRef(),
    [error, warn] = useState(''),
    [busy, wait] = useState(false)
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  async function submit(e) {
    e.preventDefault()
    wait(true)
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget))
      if (!person) {
        data.id = record.id
        data.end_date ||= null
        data.capacity = Number(data.capacity) || null
        for (const key of ['starts', 'deadline'])
          data[key] = data[key] ? new Date(data[key] + ':00+05:30').toISOString() : null
        for (const f in flags) data[f] = !!data[f]
        data.poster = data.poster.size ? await request('admin/poster', data.poster) : record.poster
      }
      await save(person ? 'person/' + record.id : 'events', data)
      close()
    } catch (e) {
      warn(e.message)
      wait(false)
    }
  }
  return (
    <dialog ref={dialog} onCancel={close}>
      <form onSubmit={submit}>
        <h2>{person ? 'Edit registration' : record.id ? 'Edit event' : 'Create contest'}</h2>
        {person ? (
          Object.entries(personFields).map(([key, label]) => (
            <label key={key}>
              {label}
              <input required name={key} defaultValue={record[key]} />
            </label>
          ))
        ) : (
          <>
            <label>
              Contest name
              <input required name="title" defaultValue={record.title} />
            </label>
            <label>
              Description
              <textarea maxLength={4000} name="description" defaultValue={record.description} />
            </label>
            <label>
              Venue
              <input required name="venue" defaultValue={record.venue} />
            </label>
            <ContestDates start={localTime(record.starts)} end={record.end_date} />
            <label>
              Registration deadline (IST)
              <input type="datetime-local" name="deadline" defaultValue={localTime(record.deadline)} />
            </label>
            <label>
              Maximum participants
              <input
                type="number"
                min="1"
                placeholder="Unlimited"
                name="capacity"
                defaultValue={record.capacity || ''}
              />
            </label>
            <label>
              Event poster · up to 6 MB
              <input type="file" accept="image/png,image/jpeg,image/webp" name="poster" />
            </label>
            {Object.entries(flags).map(([key, label]) => (
              <label key={key}>
                <input type="checkbox" name={key} defaultChecked={record[key]} />
                {label}
              </label>
            ))}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="ops">
          <button className="primary" disabled={busy}>
            Save changes
          </button>
          <button type="button" onClick={close}>
            Close
          </button>
        </div>
      </form>
    </dialog>
  )
}
async function shareContest(event, say) {
  try {
    const response = await fetch('/api/admin/qr/' + event.id)
    if (!response.ok) throw Error('Cannot load QR. Refresh and sign in again.')
    const file = new File([await response.blob()], 'contest-' + event.id + '.png', { type: 'image/png' })
    const payload = { title: event.title, text: event.title + ' — Register here', url: event.url }
    if (navigator.canShare?.({ files: [file] })) payload.files = [file]
    await navigator.share(payload)
  } catch (error) {
    if (error.name !== 'AbortError') say('Sharing unavailable. Download the PNG or copy the link.')
  }
}
function Camera({ scan }) {
  const video = useRef(),
    [error, set] = useState('')
  useEffect(() => {
    let controls,
      off = false,
      last = '',
      time = 0
    async function begin() {
      try {
        const { BrowserQRCodeReader } = await import('@zxing/browser')
        if (off) return
        controls = await new BrowserQRCodeReader().decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } } },
          video.current,
          (result) => {
            if (!result || off) return
            const pass = result.getText()
            if (pass === last && Date.now() - time < 4000) return
            last = pass
            time = Date.now()
            scan({ pass })
          },
        )
        if (off) controls.stop()
      } catch {
        set('Allow camera access on HTTPS or localhost, or check in manually.')
      }
    }
    begin()
    return () => {
      off = true
      controls?.stop()
    }
  }, [])
  return (
    <div>
      {error}
      <video muted playsInline ref={video} />
    </div>
  )
}
async function excel(rows) {
  const { default: writeExcelFile } = await import('write-excel-file/browser')
  const headings = [
    'ID',
    'Event',
    ...Object.values(personFields),
    'Registered by',
    'Source',
    'Registered IST',
    'Status',
    'Attendance IST',
  ]
  const data = rows.map((p) =>
    [
      number(p.id),
      p.title,
      ...Object.keys(personFields).map((k) => p[k]),
      p.teacher ? 'Teacher' : 'Parent',
      p.source,
      dateTime(p.consented),
      p.cancelled ? 'Cancelled' : 'Active',
      p.attended ? dateTime(p.attended) : '',
    ].map((value) => ({ value })),
  )
  await writeExcelFile([headings.map((value) => ({ value, fontWeight: 'bold' })), ...data], {
    columns: headings.map(() => ({ width: 24 })),
  }).toFile('registrations.xlsx')
}
export default function Admin() {
  const [page, go] = useState(() =>
    Math.max(
      0,
      menu.findIndex(([s]) => s.toLowerCase().replace(' ', '-') === location.pathname.split('/')[2]),
    ),
  )
  const [data, set] = useState(),
    [logged, login] = useState(),
    [msg, say] = useState(''),
    [record, edit] = useState(),
    [filter, pick] = useState(''),
    [search, find] = useState(''),
    [school, select] = useState(''),
    [camera, start] = useState(false)
  const report = (e) => {
    say(e.message)
    if (e.status === 401) {
      login(false)
      set(null)
      start(false)
      edit(null)
    }
  }
  async function load() {
    const next = await request('admin/data')
    set(next)
    login(true)
  }
  useEffect(() => {
    load().catch(report)
  }, [])
  useEffect(() => {
    if (!logged) return
    const timer = setInterval(() => load().catch(report), 20000)
    return () => clearInterval(timer)
  }, [logged])
  function navigate(i, id = '') {
    go(i)
    pick(String(id))
    find('')
    select('')
    start(false)
    say('')
    history.replaceState(null, '', '/admin' + (i ? '/' + menu[i][0].toLowerCase().replace(' ', '-') : ''))
  }
  async function save(url, body) {
    const result = await request('admin/' + url, body)
    if (url === 'events' && !body.id) {
      navigate(3)
      say(body.published ? 'Contest published' : 'Draft saved. Edit the contest to publish it.')
    } else say(typeof result === 'string' ? result : 'Changes saved')
    await load()
  }
  if (!logged)
    return (
      <div className="dash login">
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await request('login', Object.fromEntries(new FormData(e.currentTarget)))
              say('')
              await load()
            } catch (e) {
              report(e)
            }
          }}
        >
          <img width="68" src="/peacock.svg" alt="" />
          <h1>Glittering Play School</h1>
          <p>Staff sign in</p>
          <label>
            Admin email
            <input type="email" name="email" required autoComplete="username" />
          </label>
          <label>
            Admin password
            <input type="password" name="password" required autoComplete="current-password" />
          </label>
          {msg && msg !== 'Sign in to continue' && <p role="alert">{msg}</p>}
          <button className="primary">Sign in</button>
        </form>
      </div>
    )
  const { events, people } = data
  const event = events.find((e) => String(e.id) === filter)
  const rows = people.filter(
    (p) =>
      (!filter || p.event === +filter) &&
      (!school || p.school === school) &&
      [p.name, p.mobile, p.adult, number(p.id), p.school]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase()),
  )
  const active = people.filter((p) => !p.cancelled)
  const check = (body) => save('attendance', { ...body, event: +filter }).catch(report)
  const total = (key) => events.reduce((s, e) => s + e[key], 0)
  return (
    <div className="dash">
      <div className="rail">
        <h3>Glittering</h3>
        {menu.map(([label, Icon], i) => (
          <button key={i} aria-pressed={page === i} onClick={() => navigate(i)}>
            <Icon size={19} />
            {label}
          </button>
        ))}
        <button
          onClick={async () => {
            try {
              await request('admin/logout', {})
              location.replace('/admin')
            } catch (e) {
              report(e)
            }
          }}
        >
          <LogOut size={19} />
          Logout
        </button>
      </div>
      <main>
        <div className="ops">
          <h1>{menu[page][0]}</h1>
          {(page < 2 || page === 3) && (
            <button className="primary" onClick={() => edit({ ...empty, published: page === 3 })}>
              <Plus size={18} />
              Create contest
            </button>
          )}
        </div>
        {msg && (
          <button className="notice" role="status" onClick={() => say('')}>
            {msg} ×
          </button>
        )}
        {page === 0 && (
          <>
            <div className="metrics">
              {[
                ['Events', events.length],
                ['Submissions', total('submissions')],
                ['Participants', active.length],
                ['QR visits', total('scans')],
                ['Checked in', active.filter((p) => p.attended).length],
              ].map(([label, n]) => (
                <div key={label}>
                  {label}
                  <strong>{n}</strong>
                </div>
              ))}
            </div>
            <h2>All events</h2>
          </>
        )}
        {(page < 2 || page === 3) && (
          <div className="cards">
            {events.map((e) => (
              <article key={e.id}>
                {page === 3 ? (
                  <img src={'/api/admin/qr/' + e.id} alt={e.title + ' QR'} />
                ) : (
                  e.poster && <img alt="" src={e.poster} />
                )}
                <div>
                  <h2>{e.title}</h2>
                  <p>
                    {contestSchedule(e)} · {e.venue}
                  </p>
                  <b>
                    {e.published ? 'Published' : 'Hidden'} ·{' '}
                    {!e.enabled
                      ? 'Registration stopped'
                      : !e.published
                        ? 'Registration enabled'
                        : e.closed || 'Registration open'}{' '}
                    · QR {e.qr ? 'enabled' : 'disabled'}
                  </b>
                  <p>
                    {e.registered}
                    {e.capacity ? '/' + e.capacity : ''} participants · {e.present} present · {e.scans} QR
                    visits · {e.converted} QR submissions
                  </p>
                  <div className="ops">
                    {page === 3 ? (
                      <>
                        {e.qr && !e.closed && navigator.share && (
                          <button className="primary" onClick={() => shareContest(e, say)}>
                            Share QR
                          </button>
                        )}
                        <button onClick={() => edit(e)}>Edit contest</button>
                        <a href={'/api/admin/qr/' + e.id} download={'event-' + e.id + '.png'}>
                          <Download size={16} /> Download QR
                        </a>
                        <button
                          onClick={() =>
                            (navigator.clipboard?.writeText(e.url) ?? Promise.reject())
                              .then(() => say('Copied registration link'))
                              .catch(() => say(e.url))
                          }
                        >
                          Copy link
                        </button>
                        <button onClick={() => save('events/' + e.id + '/qr', { qr: !e.qr }).catch(report)}>
                          {e.qr ? 'Disable' : 'Enable'} QR
                        </button>
                      </>
                    ) : (
                      <button onClick={() => edit(e)}>Edit event</button>
                    )}
                    <button
                      onClick={() =>
                        save('events/' + e.id + '/status', { field: 'published', value: !e.published }).catch(
                          report,
                        )
                      }
                    >
                      {e.published ? 'Hide event' : 'Show event'}
                    </button>
                    <button
                      onClick={() =>
                        save('events/' + e.id + '/status', { field: 'enabled', value: !e.enabled }).catch(
                          report,
                        )
                      }
                    >
                      {e.enabled ? 'Stop registration' : 'Resume registration'}
                    </button>
                    <button onClick={() => navigate(2, e.id)}>Registrations</button>
                    <button onClick={() => navigate(4, e.id)}>Attendance</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {(page === 2 || page === 4) && (
          <>
            <div className="ops">
              <select
                aria-label="Event"
                value={filter}
                onChange={(e) => {
                  pick(e.target.value)
                  start(false)
                  say('')
                }}
              >
                <option value="">{page === 2 ? 'All events' : 'Choose an event'}</option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
              <input
                placeholder="Search name, phone or ID"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
              <select aria-label="School" value={school} onChange={(e) => select(e.target.value)}>
                <option value="">All schools</option>
                {[...new Set(people.map((p) => p.school))].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              {page === 2 ? (
                <button className="primary" onClick={() => excel(rows).catch(report)}>
                  Export Excel
                </button>
              ) : (
                event?.passes && (
                  <button className="primary" onClick={() => start(!camera)}>
                    {camera ? 'Stop camera' : 'Scan passes'}
                  </button>
                )
              )}
            </div>
            {camera && event?.passes && <Camera key={filter} scan={check} />}
            {page === 4 && !event ? (
              <p>Select an event to check in participants.</p>
            ) : (
              <div className="sheet">
                <table>
                  <thead>
                    <tr>
                      {[
                        'ID',
                        'Child',
                        'School',
                        'Event',
                        ...(page === 2 ? ['Contact', 'Registered'] : []),
                        'Attendance',
                        'Actions',
                      ].map((s) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr key={p.id}>
                        <td>{number(p.id)}</td>
                        <td>
                          {p.name}
                          <br />
                          {p.grade}
                        </td>
                        <td>{p.school}</td>
                        <td>{p.title}</td>
                        {page === 2 && (
                          <>
                            <td>
                              {p.adult} ({p.teacher ? 'Teacher' : 'Parent'})<br />
                              {p.mobile}
                              <br />
                              {p.email}
                            </td>
                            <td>{dateTime(p.consented)}</td>
                          </>
                        )}
                        <td>{p.cancelled ? 'Cancelled' : p.attended ? dateTime(p.attended) : 'Pending'}</td>
                        <td>
                          {!p.cancelled &&
                            (page === 2 ? (
                              <>
                                <button onClick={() => edit(p)}>Edit</button>
                                <button
                                  onClick={() =>
                                    confirm('Cancel ' + number(p.id) + '?') &&
                                    save('person/' + p.id, { cancel: true }).catch(report)
                                  }
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              !p.attended && <button onClick={() => check({ id: p.id })}>Check in</button>
                            ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!rows.length && <p>No registrations to show.</p>}
              </div>
            )}
          </>
        )}
        {record && <Editor record={record} close={() => edit(null)} save={save} />}
      </main>
    </div>
  )
}
