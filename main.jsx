import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Phone, ArrowRight, MapPin } from 'lucide-react'
import '@fontsource-variable/nunito/index.css'
import '@fontsource-variable/baloo-2/index.css'
import '@fontsource-variable/fredoka/index.css'
import './style.css'
import Wings from './WingsPage.jsx'
import { frontendOnly } from './events/api.js'
const Admin = React.lazy(() => import('./events/Admin.jsx'))
const address = '2/2/5B Nangavalli Main Road Kunjandiyur'
const call = 'tel:+919791846364'
const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address)
function Logo() {
  return (
    <a href="#home" className="logo">
      <svg viewBox="0 0 100 90" width="65" aria-hidden="true">
        {['#ffb72b', '#ff6876', '#9768df', '#22bdac', '#4ea8fc'].map((c, i) => (
          <g key={c} transform={'rotate(' + (i - 2) * 37 + ' 50 63)'}>
            <ellipse cx="50" cy="37" rx="14" ry="26" fill={c} />
            <circle cx="50" cy="26" r="6" fill="white" opacity=".7" />
          </g>
        ))}
        <path
          fill="#294492"
          stroke="white"
          strokeWidth="3"
          d="M32 66Q33 61 39 54A14 14 0 1 1 61 54Q85 85 50 85Q32 85 32 66Z"
        />
        <circle cx="45" cy="44" r="2" fill="white" />
        <circle cx="55" cy="44" r="2" fill="white" />
        <path fill="gold" d="M44 48h12l-6 6Z" />
      </svg>
      <span>
        Glittering<small>Play School</small>
      </span>
    </a>
  )
}
function App() {
  const [, change] = useState(location.hash)
  const [open, toggle] = useState(false)
  useEffect(() => {
    const go = () => {
      change(location.hash)
      toggle(false)
    }
    window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [])
  const enquire = (
    <a href="#enquire-now" className="btn">
      Enquire Now <ArrowRight size={20} />
    </a>
  )
  const phone = (
    <a href={call} className="phone">
      <Phone size={19} />
      9791846364
    </a>
  )
  const care = (
    <strong>
      Day Care Only <i>•</i> <b lang="ta">பகல்நேர பராமரிப்பு மட்டும்</b>
    </strong>
  )
  const visit = (
    <a className="visit" href="#visit">
      <MapPin size={19} />
      Request a visit
    </a>
  )
  return (
    <div className="site theme15 page0">
      <Wings {...{ map, address, Logo, phone, open, toggle, enquire, visit, care }} />
    </div>
  )
}
createRoot(document.getElementById('root')).render(
  !frontendOnly && location.pathname.split('/')[1] === 'admin' ? (
    <React.Suspense fallback="Loading…">
      <Admin />
    </React.Suspense>
  ) : (
    <App />
  ),
)
