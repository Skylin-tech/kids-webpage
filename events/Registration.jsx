import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Pencil, Paintbrush, Star, Users } from 'lucide-react'
import { request, requestKey, number, dateTime, contestSchedule, qrToken } from './api'
import QR from 'qrcode'

function Pass({ kid }) {
  const [src, set] = useState('')
  useEffect(() => {
    if (kid.pass) QR.toDataURL(kid.pass, { width: 540 }).then(set)
  }, [kid.pass])
  return (
    <div className="pass">
      <strong>
        {kid.name} · {number(kid.id)}
      </strong>
      {src && (
        <a download={number(kid.id) + '.png'} href={src}>
          <img src={src} alt="Attendance QR" />
          Download attendance QR
        </a>
      )}
    </div>
  )
}
function Input({ label, name, placeholder, type = 'text', ...props }) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required
        placeholder={placeholder || 'Enter ' + label.toLowerCase()}
        maxLength={120}
        pattern={type === 'text' ? '.*\\S.*' : undefined}
        {...props}
      />
    </label>
  )
}
function Register({ event, token, refresh }) {
  const [teacher, switchRole] = useState(false),
    [rows, update] = useState([0]),
    [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [result, finish] = useState(null)
  const key = useRef(null),
    next = useRef(1),
    card = useRef(null)
  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget),
      get = (k) => form.get(k)?.trim()
    wait(true)
    warn('')
    try {
      const kids = rows.map((i) => ({
        name: get('child' + i),
        grade: get('grade' + i),
        school: get(teacher ? 'school' : 'school' + i),
      }))
      key.current ??= requestKey()
      const saved = await request('register/' + event.id, {
        teacher,
        kids,
        adult: get('adult'),
        mobile: get('mobile'),
        email: get('email'),
        consent: get('consent') === 'on',
        request: key.current,
        token,
      })
      finish(saved)
      refresh()
      requestAnimationFrame(() => card.current?.scrollIntoView({ block: 'center' }))
    } catch (err) {
      warn(err.message)
    } finally {
      wait(false)
    }
  }
  if (result)
    return (
      <div className="entry success" ref={card} role="status">
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 31) % 100) + '%',
              animationDelay: (i % 9) * 0.08 + 's',
              background: ['#ffae30', '#9553cd', '#14b59c', '#ff7084'][i % 4],
            }}
          />
        ))}
        <Star fill="#ffd04e" size={48} />
        <h3>Registration successful!</h3>
        <p>{event.title}</p>
        {result.map((k) => (
          <Pass kid={k} key={k.id} />
        ))}
        <button
          onClick={() => {
            key.current = null
            finish(null)
            update([0])
          }}
        >
          Register another participant
        </button>
      </div>
    )
  if (event.closed)
    return (
      <div className="entry">
        <h3>{event.closed}</h3>
        <p>Call 9791846364 for more information.</p>
      </div>
    )
  const contact = (
    <>
      <Input
        label={teacher ? 'Teacher name' : 'Parent / Guardian name'}
        name="adult"
        placeholder={teacher ? 'Enter teacher name' : 'Enter parent / guardian name'}
      />
      {teacher && <Input label="School name" name="school" />}
      <Input
        label="Mobile number"
        name="mobile"
        type="tel"
        pattern="[6-9][0-9]{9}"
        maxLength="10"
        title="Enter a 10-digit Indian mobile number"
        inputMode="numeric"
      />
      <Input label="Email address" name="email" type="email" />
    </>
  )
  return (
    <form className="entry" onSubmit={submit}>
      <h3>Register Your Little Star</h3>
      <p>{event.title} • Open to all schools</p>
      <div className="roles">
        {['Parent / Guardian', 'Teacher'].map((r, i) => (
          <button
            key={r}
            type="button"
            disabled={busy}
            aria-pressed={teacher === !!i}
            onClick={() => switchRole(!!i)}
          >
            {r}
          </button>
        ))}
      </div>
      <fieldset disabled={busy}>
        {teacher && contact}
        {rows.map((i, j) => (
          <div key={i}>
            {rows.length > 1 && (
              <div className="rowLabel">
                {teacher ? 'Student' : 'Child'} {j + 1}
                <button type="button" onClick={() => update(rows.filter((k) => k !== i))}>
                  Remove
                </button>
              </div>
            )}
            <Input label="Child’s full name" name={'child' + i} />
            <Input label="Age / Class" name={'grade' + i} placeholder="Enter age / class" />
            {!teacher && <Input label="Current school name" name={'school' + i} />}
          </div>
        ))}
        {!teacher && contact}
        {rows.length < 60 && (
          <button type="button" className="another" onClick={() => update([...rows, next.current++])}>
            + Add Another {teacher ? 'Student' : 'Child'}
          </button>
        )}
        <label className="consent">
          <input type="checkbox" name="consent" required />
          {teacher
            ? 'I have parental consent to register each student and agree to the participation terms.'
            : 'I agree to the participation terms and parental consent.'}
        </label>
        <details>
          <summary>Participation terms</summary>The school may use these details to organise the event,
          contact the named adult and record attendance. Please provide accurate details and bring your
          registration ID.
        </details>
        {error && <div role="alert">{error}</div>}
        <button className="send">{busy ? 'Registering…' : 'Submit Registration'}</button>
      </fieldset>
    </form>
  )
}
function RegistrationQR({ event }) {
  const [failed, setFailed] = useState(false)
  const unavailable = event.closed || (!event.qr && 'Registration QR unavailable')
  return (
    <div className="eventQR">
      <h3>{unavailable || 'Scan to register'}</h3>
      <p>{event.title} · Open to all schools</p>
      {unavailable ? (
        <a href="tel:+919791846364">Call the school · 9791846364</a>
      ) : failed ? (
        <button onClick={() => window.location.reload()}>Refresh registration QR</button>
      ) : (
        <>
          <img
            width="900"
            height="900"
            src={'/api/events/' + event.id + '/qr.png'}
            alt={'Registration QR code for ' + event.title}
            onError={() => setFailed(true)}
          />
          <p>Scan with another phone or register on this device.</p>
          <a href={event.registrationPath}>Register now</a>
        </>
      )}
    </div>
  )
}
export default function Events() {
  const [items, set] = useState([]),
    [msg, notify] = useState('Loading events…')
  const [selected, select] = useState(null)
  const touch = useRef(null)
  const index = Math.max(
    0,
    items.findIndex((item) => item.id === selected),
  )
  const event = items[index]
  function move(step) {
    if (items.length > 1) select(items[(index + step + items.length) % items.length].id)
  }
  const invitation = useRef(null)
  const loading = useRef(false)
  async function load(initial = false) {
    if (loading.current) return
    loading.current = true
    try {
      if (qrToken) invitation.current ??= request('visit/' + qrToken, {})
      const invited = await invitation.current
      const data = await request('events')
      const list = invited ? data.filter((e) => e.id === invited.id) : data
      set(list)
      select((current) => (list.some((item) => item.id === current) ? current : list[0]?.id))
      notify(list.length ? '' : 'Check back soon for new events.')
      if (initial) {
        if (location.hash === '#register')
          requestAnimationFrame(() =>
            document.getElementById('register')?.scrollIntoView({ behavior: 'instant' }),
          )
      }
    } catch (e) {
      notify(e.message)
    } finally {
      loading.current = false
    }
  }
  useEffect(() => {
    load(true)
    if (qrToken) return
    const refresh = () => {
      if (!document.hidden) load()
    }
    const timer = setInterval(refresh, 20000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return (
    <section id="events" className="competition">
      <div className="wrap">
        <span className="wKicker">Little Talents, Big Dreams</span>
        <h2>Upcoming Events & Competitions</h2>
        {msg && (
          <p role="status">
            {msg} {qrToken && <a href="/#events">View all events</a>}
          </p>
        )}
        {items.length > 1 && (
          <div className="contestControls" role="group" aria-label="Browse competitions">
            <button onClick={() => move(-1)}>
              <ArrowLeft size={18} /> Previous
            </button>
            <span aria-live="polite" aria-atomic="true">
              {index + 1} of {items.length}
              <span className="contestAnnouncement"> {event.title}</span>
            </span>
            <button onClick={() => move(1)}>
              Next <ArrowRight size={18} />
            </button>
          </div>
        )}
        {event && (
          <div
            key={event.id}
            id="register"
            className="eventPair"
            onTouchStart={(e) => {
              touch.current = e.touches.length === 1 ? e.touches[0] : null
            }}
            onTouchCancel={() => {
              touch.current = null
            }}
            onTouchEnd={(e) => {
              const start = touch.current
              touch.current = null
              if (!start || items.length < 2) return
              const end = e.changedTouches[0]
              const dx = end.clientX - start.clientX
              if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 2)
                move(dx < 0 ? 1 : -1)
            }}
          >
            <article>
              {event.poster ? (
                <img className="eventArt" src={event.poster} alt={event.title} />
              ) : (
                event.title === 'Drawing Competition' && (
                  <div className="artists">
                    <div className="wPicture" />
                    <Pencil />
                    <Paintbrush />
                  </div>
                )
              )}
              <h3>{event.title}</h3>
              {event.description && <p>{event.description}</p>}
              <div>
                <CalendarDays />
                {contestSchedule(event)}
              </div>
              <div className="contestCount">
                <Users />
                {event.capacity
                  ? event.registered + ' of ' + event.capacity + ' places filled'
                  : event.registered + (event.registered === 1 ? ' participant' : ' participants')}
              </div>
              <div>
                <MapPin />
                {event.venue}
              </div>
              {event.deadline && <small>Registration deadline · {dateTime(event.deadline)} IST</small>}
              {qrToken && (
                <a href="/#events">
                  All events <ArrowRight />
                </a>
              )}
            </article>
            {qrToken ? (
              <Register key={event.id} event={event} token={qrToken} refresh={() => load()} />
            ) : (
              <RegistrationQR key={event.id} event={event} />
            )}
          </div>
        )}
      </div>
    </section>
  )
}
