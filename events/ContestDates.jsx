import React, { useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import { format, parseISO, isBefore, isSameDay } from 'date-fns'
import 'react-day-picker/style.css'

const label = (day) => format(day, 'MMM dd, yyyy')

export default function ContestDates({ start, end }) {
  const [range, setRange] = useState(() =>
    start
      ? {
          from: parseISO(start.slice(0, 10)),
          to: end ? parseISO(end) : undefined,
        }
      : undefined,
  )
  const [open, toggle] = useState(false)
  const [wide, setWide] = useState(() => matchMedia('(min-width: 720px)').matches)
  const [time, setTime] = useState(start.slice(11))
  const [choosingEnd, chooseEnd] = useState(false)
  useEffect(() => {
    const media = matchMedia('(min-width: 720px)')
    const resize = () => setWide(media.matches)
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  function pick(day) {
    if (!choosingEnd || !range) {
      setRange({ from: day })
      chooseEnd(true)
    } else {
      const first = range.from
      setRange(
        isSameDay(day, first)
          ? { from: day }
          : isBefore(day, first)
            ? { from: day, to: first }
            : { from: first, to: day },
      )
      chooseEnd(false)
    }
  }
  return (
    <>
      <label htmlFor="contest-dates">Contest date or range</label>
      <button
        id="contest-dates"
        type="button"
        aria-expanded={open}
        onClick={() => {
          toggle(!open)
          chooseEnd(false)
        }}
      >
        <CalendarDays size={18} />
        {range ? label(range.from) + (range.to ? ' – ' + label(range.to) : '') : 'Pick a date'}
      </button>
      {open && (
        <div className="datePanel">
          <DayPicker
            mode="range"
            defaultMonth={range?.from}
            selected={range}
            onDayClick={pick}
            numberOfMonths={wide ? 2 : 1}
          />
          <p aria-live="polite">
            {choosingEnd
              ? 'Choose the last day or tap Done for one day.'
              : range ? 'Tap Done to keep these dates or choose a new first day.' : 'Choose the first day of the contest.'}
          </p>
          <div className="ops">
            <button
              type="button"
              onClick={() => {
                setRange(undefined)
                setTime('')
                chooseEnd(false)
              }}
            >
              Clear dates
            </button>
            <button type="button" className="primary" onClick={() => toggle(false)}>
              Done
            </button>
          </div>
        </div>
      )}
      {range && (
        <label>
          Start time (IST)
          <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      )}
      <input
        type="hidden"
        name="starts"
        value={range && time ? format(range.from, 'yyyy-MM-dd') + 'T' + time : ''}
      />
      <input type="hidden" name="end_date" value={range?.to ? format(range.to, 'yyyy-MM-dd') : ''} />
    </>
  )
}
