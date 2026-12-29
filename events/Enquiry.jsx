import React, { useState } from 'react'
import { ArrowRight, MessageCircle } from 'lucide-react'
import { request, requestKey } from './api'

export default function Enquiry({ visit }) {
  const [id, setId] = useState(requestKey)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(null)
  async function submit(e) {
    e.preventDefault()
    const values = new FormData(e.currentTarget)
    const data = {
      id,
      parent: values.get('parent').trim(),
      mobile: values.get('mobile').trim(),
      kind: visit ? 'Visit' : 'Admission',
      message: values.get('message').trim(),
    }
    setBusy(true)
    setError('')
    try {
      await request('enquiries', data)
      setSaved(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  if (saved) {
    const text = 'Hello Glittering Play School! I’m ' + saved.parent + '. ' + saved.message
    return (
      <div className="enquirySent" role="status">
        <h3>{visit ? 'Visit request received' : 'Enquiry received'}</h3>
        <p>Thank you, {saved.parent}. The school has your message and phone number.
          {visit && ' Please wait for the school to confirm a time before visiting.'}</p>
        <a className="btn" href={'https://wa.me/919791846364?text=' + encodeURIComponent(text)}
           target="_blank" rel="noopener noreferrer">Open WhatsApp <MessageCircle size={19} /></a>
        <button className="wLink" onClick={() => { setId(requestKey()); setSaved(null) }}>Send another message</button>
      </div>
    )
  }
  return (
    <form onSubmit={submit} className="schoolEnquiry">
      <label>Parent or guardian name
        <input required name="parent" autoComplete="name" maxLength={70} pattern=".*\S.*" />
      </label>
      <label>Mobile number
        <input required name="mobile" type="tel" autoComplete="tel-national" inputMode="numeric"
          pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile number" />
      </label>
      <label>{visit ? 'When would you like to visit?' : 'Your question'}
        <textarea required name="message" rows={3} maxLength={500}
          placeholder={visit ? 'Share a preferred day and time' : 'Ask about timings, fees or available places'} />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="btn" disabled={busy}>
        {busy ? 'Sending…' : visit ? 'Send visit request' : 'Send enquiry'} <ArrowRight size={18} />
      </button>
      <small>The school will use your mobile number to respond.</small>
    </form>
  )
}
