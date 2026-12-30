import React, { useRef, useState, useEffect } from 'react'
import {
  Menu,
  X,
  Play,
  Music,
  Pause,
  ArrowRight,
  MapPin,
  Heart,
  Blocks,
  HandHeart,
  ShieldCheck,
} from 'lucide-react'
import { Banner, Questions, PlayLab, LittleBee } from './Wings'
import Events from './events/Registration'
import Enquiry from './events/Enquiry'
import { qrToken, frontendOnly } from './events/api'
import './single.css'

const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches
const nav = [
  ['home', 'Home'],
  ['about-us', 'About'],
  ...(frontendOnly ? [] : [['events', 'Events']]),
  ['day-care', 'Activities'],
  ['gallery', 'Gallery'],
  ['admissions', 'Admissions'],
  ['contact', 'Contact'],
]
const days = [
  [8363772, 'Welcome & warm greetings'],
  [8535150, 'Morning circle time'],
  [8612992, 'Creative learning'],
  [1001914, 'Snack & refreshment'],
  [296302, 'Outdoor play'],
  [8613089, 'Storytelling'],
  [8613139, 'Goodbye & happy smiles'],
]
const values = [
  [
    'Our Vision',
    'To nurture confident, compassionate, and curious little learners who step into the world with joy and resilience.',
  ],
  [
    'Our Mission',
    'To partner with families in providing warm care, hands-on play, and meaningful everyday experiences tailored to each child.',
  ],
  [
    'Learning Philosophy',
    'Children learn best through unhurried play, sensory discovery, storytelling, and warm human connection.',
  ],
  ['Why We Started', 'To give parents peace of mind knowing their child is truly known and cherished.'],
]
const clips = ['Classrooms', 'Play Area', 'School Activities']
// Pexels photo IDs double as stable local filenames and source references.
const gallery = [
  [8612925, 'Counting with a rainbow abacus'],
  [1148998, 'A colourful pair of painted hands'],
  [8535225, 'Making music with shakers'],
  [3662667, 'Building together at the play table'],
  [8613170, 'Friends playing tug of war'],
  [8364028, 'Showing off a giant pencil'],
  [1250722, 'Exploring a picture book'],
  [8613059, 'Making crafts around the table'],
  [3933030, 'Stacking wooden blocks'],
]
const photoUrl = (id) => '/wings/photos/' + id + '.webp'
function MusicBox({ quiet }) {
  const audio = useRef(null)
  const [singing, setSinging] = useState(false)
  // Let the incoming sing-along own its controls. Only pause the background melody.
  useEffect(() => {
    const hero = document.querySelector('.wSky')
    if (!hero) return
    const sync = () => {
      const video = hero.querySelector('video')
      setSinging(Boolean(video && !video.paused && !video.muted && video.volume > 0))
    }
    const events = ['playing', 'pause', 'volumechange', 'ended']
    events.forEach(name => hero.addEventListener(name, sync, true))
    const observer = new MutationObserver(sync)
    observer.observe(hero, {childList:true, subtree:true})
    sync()
    return () => {
      observer.disconnect()
      events.forEach(name => hero.removeEventListener(name, sync, true))
    }
  }, [])
  const [on, set] = useState(false),
    [volume, adjust] = useState(Number(localStorage.wingsVolume || 0.22))
  useEffect(() => {
    audio.current.volume = volume
    localStorage.wingsVolume = volume
  }, [volume])
  useEffect(() => {
    if (localStorage.wingsMusic !== 'yes') return
    const play = () => {
      if (localStorage.wingsMusic === 'yes') set(true)
    }
    window.addEventListener('pointerdown', play, { once: true })
    return () => window.removeEventListener('pointerdown', play)
  }, [])
  useEffect(() => {
    if (on && !quiet && !singing)
      audio.current.play().catch((e) => {
        if (e.name !== 'AbortError') set(false)
      })
    else audio.current.pause()
  }, [on, quiet, singing])
  return (
    <div className={'musicBox ' + (on ? 'playing' : '')}>
      <audio ref={audio} src="/wings/melody.mp3" preload="none" loop />
      <button
        aria-label={on ? 'Pause school music' : 'Play school music'}
        aria-pressed={on}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => {
          localStorage.wingsMusic = on ? 'no' : 'yes'
          set(!on)
        }}
      >
        {on ? <Pause size={18} /> : <Music size={18} />}
        <span>{on ? 'Pause music' : 'Play school music'}</span>
      </button>
      {on && (
        <input
          type="range"
          aria-label="Music volume"
          min="0"
          max="1"
          step=".01"
          value={volume}
          onChange={(e) => adjust(+e.target.value)}
        />
      )}
    </div>
  )
}
function Media({ view, open, quiet }) {
  const dialog = useRef(),
    start = useRef()
  useEffect(() => {
    if (view) dialog.current.showModal()
  }, [view])
  return (
    <>
      <section className="tour wReveal" id="videos">
        <div className="wrap">
          <span className="wKicker">Come, Explore Our Happy Place</span>
          <h2>A Little Glimpse Into Our World</h2>
          <p>Discover the spaces where little minds learn, play and grow in three animated stories.</p>
          <div className="movieGrid">
            {clips.map((title, i) => (
              <button key={i} onClick={() => open({ movie: i })}>
                <video
                  muted
                  loop
                  playsInline
                  preload="none"
                  poster={'/wings/story' + i + '.jpg'}
                  src={'/wings/story' + i + '.mp4'}
                />
                <span>
                  <Play fill="currentColor" />
                </span>
                {title}
              </button>
            ))}
          </div>
        </div>
      </section>
      <dialog
        ref={dialog}
        className="showcase"
        aria-label="Gallery viewer"
        onClose={() => {
          open(null)
          quiet(false)
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.target.close()
        }}
      >
        {view && (
          <>
            <button className="exit" aria-label="Close viewer" onClick={() => dialog.current.close()}>
              <X />
            </button>
            {view.movie != null ? (
              <video
                src={'/wings/story' + view.movie + '.mp4'}
                autoPlay
                loop
                controls
                playsInline
                onPlay={() => quiet(true)}
                onPause={() => quiet(false)}
              />
            ) : (
              <div
                onTouchStart={(e) => (start.current = e.touches[0].clientX)}
                onTouchEnd={(e) => {
                  const dx = start.current - e.changedTouches[0].clientX
                  if (Math.abs(dx) > 50)
                    open({ photo: (view.photo + gallery.length + Math.sign(dx)) % gallery.length })
                }}
              >
                <Photo i={view.photo} />
                <button onClick={() => open({ photo: (view.photo + gallery.length - 1) % gallery.length })}>
                  ← Previous
                </button>{' '}
                {gallery[view.photo][1]}{' '}
                <button onClick={() => open({ photo: (view.photo + 1) % gallery.length })}>Next →</button>
              </div>
            )}
          </>
        )}
      </dialog>
    </>
  )
}
function Photo({ i }) {
  const [id, caption] = gallery[i]
  return <img key={id} loading="lazy" src={photoUrl(id)} alt={caption} />
}
export default function WingsPage({ Logo, phone, map, address, open, toggle, enquire, visit, care }) {
  const [view, setView] = useState(null),
    [quiet, mute] = useState(false),
    [active, activate] = useState('home')
  useEffect(() => {
    const area = document.querySelector('.theme15')
    const stop = reduced()
    const watcher = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) target.classList.add('wSeen')
          if (target.matches('video')) {
            if (isIntersecting && !stop) target.play().catch(() => {})
            else target.pause()
          } else target.classList.toggle('offstage', !isIntersecting)
        }),
      { rootMargin: '100px' },
    )
    area.querySelectorAll('.wReveal,.tour video,.eventPair').forEach((el) => {
      if (!stop && el.matches('.wReveal')) el.classList.add('wAwait')
      watcher.observe(el)
    })
    const contact = document.getElementById('contact')
    const scroll = () => {
      // The last section can be too short to reach the usual activation line.
      if (contact && contact.getBoundingClientRect().bottom <= window.innerHeight) {
        activate('contact')
        return
      }
      activate(
        nav.filter(([id]) => document.getElementById(id)?.getBoundingClientRect().top < 180).at(-1)?.[0] ||
          'home',
      )
    }
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', scroll)
    const layout = new ResizeObserver(scroll)
    layout.observe(area)
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
    scroll()
    return () => {
      watcher.disconnect()
      layout.disconnect()
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', scroll)
    }
  }, [])
  if (qrToken)
    return (
      <main className="wings invite">
        <a href="/">← Glittering Play School</a>
        <Events />
      </main>
    )
  return (
    <>
      <div className="launch" aria-hidden="true">
        <img src="/peacock.svg" alt="" />
        <span>Glittering</span>
      </div>
      <header>
        <div className="wrap bar">
          <Logo />
          <nav className={open ? 'open' : ''}>
            {nav.map(([id, label]) => (
              <a
                key={id}
                href={'#' + id}
                aria-current={active === id ? 'location' : undefined}
                onClick={() => toggle(false)}
              >
                {label}
              </a>
            ))}
          </nav>
          <a href={frontendOnly ? '#enquire-now' : '#events'} className="btn" onClick={() => toggle(false)}>
            {frontendOnly ? 'Enquire Now' : 'Register Now'} <ArrowRight size={17} />
          </a>
          <button className="menu" aria-label="Navigation" aria-expanded={open} onClick={() => toggle(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main className="wings" id="home">
        <Banner page={0} {...{ enquire, visit, care, map, phone }} />
        <section className="wrap wPair wAbout wReveal" id="about-us">
          <div className="schoolArt">
            <img
              loading="lazy"
              src="/wings/school.webp"
              alt="A teacher guiding children in a sunlit classroom"
            />
            <img src="/wings/leaf.svg" alt="" />
          </div>
          <div>
            <span className="wKicker">About Our School</span>
            <h2>A Place Where Childhood Blooms</h2>
            <p>
              Our day care offers a calm, joyful and culturally rooted haven where young minds feel safe to
              wonder, ask and grow at their own pace.
            </p>
            <div className="beliefs">
              {values.map(([name, body]) => (
                <div key={name}>
                  <h3>{name}</h3>
                  {body}
                </div>
              ))}
            </div>
          </div>
        </section>
        {!frontendOnly && <Events />}
        <section className="rhythm wrap">
          <span className="wKicker">A Day at Glittering</span>
          <h2>Little Moments, Happy Days</h2>
          <div>
            {days.map(([id, label]) => (
              <div key={id}>
                <img loading="lazy" src={photoUrl(id)} alt="" />
                <span>{label}</span>
              </div>
            ))}
          </div>
          <small>Sample routine · Contact the school to confirm timings.</small>
        </section>
        <Media view={view} open={setView} quiet={mute} />
        <section className="wrap why wReveal">
          <span className="wKicker">How We Care for Children</span>
          <h2>Little Hearts Deserve Big Care</h2>
          <div className="beliefs">
            {[
              [Heart, 'Love & Care', 'Every child receives kindness, encouragement and attention.'],
              [Blocks, 'Creative Learning', 'Hands-on activities invite children to explore and discover.'],
              [ShieldCheck, 'Safety First', 'A caring space for little ones to play together.'],
              [HandHeart, 'Personal Growth', 'Everyday routines help build confidence and independence.'],
            ].map(([Icon, name, copy]) => (
              <div key={name}>
                <Icon />
                <h3>{name}</h3>
                {copy}
              </div>
            ))}
          </div>
        </section>
        <div id="day-care">
          <PlayLab extra />
        </div>
        <div className="wJourney">
          <LittleBee />
        </div>
        <section className="wrap photos" id="gallery">
          <span className="wKicker">Our Gallery</span>
          <h2>Little moments together</h2>
          <div>
            {gallery.map(([id, name], i) => (
              <button aria-label={name} key={id} onClick={() => setView({ photo: i })}>
                <Photo i={i} />
              </button>
            ))}
          </div>
        </section>
        <section className="admit" id="admissions">
          <div className="wrap wPair wReveal">
            <div>
              <span className="wKicker">Why Parents Choose Us</span>
              <h2>Peace of Mind for Every Parent</h2>
              <p>
                Day care admissions for 2026–2027. Ask us about settling in, hours and availability for your
                child.
              </p>
              <img src="/wings/family.webp" loading="lazy" alt="A mother and child sharing a hug" />
            </div>
            <div id="visit">
              <h3 id="enquire-now">{location.hash === '#visit' ? 'Request a Visit' : 'Admission Enquiry'}</h3>
              <Enquiry visit={location.hash === '#visit'} key={location.hash === '#visit' ? 'visit' : 'admission'} />
            </div>
          </div>
        </section>
        <Questions visit={visit} />
        <section className="wFinal" id="contact">
          <div className="wrap">
            <div>
              <h2>Visit us in Kunjandiyur</h2>
              <a href={map}>
                <MapPin />
                {address} ↗
              </a>
            </div>
            {phone}
            <a className="btn" href="#enquire-now">
              Enquire Now
            </a>
          </div>
        </section>
      </main>
      <footer className="wrap">
        <Logo />
        <span>© Glittering Play School</span>
        <a href="#home">Back to top ↑</a>
      </footer>
      <MusicBox quiet={quiet} />
    </>
  )
}
