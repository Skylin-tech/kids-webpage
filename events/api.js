export async function request(path, body) {
  const res = await fetch(
    '/api/' + path,
    body === undefined
      ? {}
      : body instanceof File
        ? { method: 'POST', body }
        : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
  )
  const response = await res.json()
  if (!res.ok) throw Object.assign(Error(response.error || 'Request failed'), { status: res.status })
  return response
}
export const number = (id) => 'GPS-' + String(id).padStart(5, '0')
export const dateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'To be announced'
// Set on hosts without the Express server, such as Netlify: no events, enquiries go to WhatsApp.
export const frontendOnly = import.meta.env.VITE_FRONTEND_ONLY === 'true'
export const qrToken = !frontendOnly && location.pathname.match(/^\/r\/([^/]+)/)?.[1]
export function requestKey() {
  return (
    crypto.randomUUID?.() ||
    '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (d) =>
      (Number(d) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (d / 4)))).toString(16),
    )
  )
}
