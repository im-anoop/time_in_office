import { useEffect, useState } from 'react'
import { TARGET, istTime, istDate, dayKey, duration, dayTotal } from './time'
import { unlockAudio, startAlarm, stopAlarm } from './alarm'

const STORE = 'office-hours'

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORE))
    if (Array.isArray(data?.sessions)) return data
  } catch {
 // todo: log error-anoop
  }
  return { sessions: [], alerted: null }
}

export default function OfficeTimer() {
  const [data, setData] = useState(load)
  const [now, setNow] = useState(Date.now)

  const { sessions, alerted } = data
  const running = sessions.find((s) => s.end === null)
  const key = dayKey(running ? running.start : now)
  
  const total = dayTotal(sessions.filter((s) => s.start >= (data.resetAt ?? 0)), key, now)
  const inOffice = dayTotal(sessions, key, now)
  const done = total >= TARGET
  const ringing = Boolean(running) && done && alerted !== key
  const [popup, setPopup] = useState(false)

  if (ringing && !popup) setPopup(true)

  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, 500)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORE, JSON.stringify(data))
  }, [data])

  useEffect(() => {
    if (!popup) return
    startAlarm()
    if (window.Notification?.permission === 'granted') {
      new Notification('6 hours completed in office')
    }
    return stopAlarm
  }, [popup])

  useEffect(() => {
    document.title = running ? `${duration(total)} - Office Hours` : 'Office Hours Calculator'
  }, [running, total])

  function start() {
    unlockAudio()
    window.Notification?.requestPermission()
    const t = Date.now()
    setNow(t)
    setData((d) => ({ ...d, sessions: [...d.sessions, { start: t, end: null }] }))
  }

  function stop() {
    const t = Date.now()
    setNow(t)
    setData((d) => ({
      ...d,
      sessions: d.sessions.map((s) => (s.end === null ? { ...s, end: t } : s)),
    }))
  }

  function reset() {
    if (!window.confirm('Reset the timer to 6 hours? Your history is kept.')) return
    const t = Date.now()
    setNow(t)
    setPopup(false)
    setData((d) => ({
      ...d,
      sessions: d.sessions.map((s) => (s.end === null ? { ...s, end: t } : s)),
      alerted: null,
      resetAt: t,
    }))
  }

  function closePopup() {
    setPopup(false)
    setData((d) => ({ ...d, alerted: key }))
  }

  function removeDay(day) {
    if (!window.confirm(`Delete the record for ${day}?`)) return
    setData((d) => ({ ...d, sessions: d.sessions.filter((s) => dayKey(s.start) !== day) }))
  }

  const days = [...new Set(sessions.map((s) => dayKey(s.start)))].sort().reverse()

  return (
    <>
      <section className="calculator-card timer-card">
        <div className="time-group timer-main">
          <span className="section-label">Live office timer</span>
          <p className="label">{istDate(now)}, {istTime(now)} IST</p>
          <div className="timer-count">{duration(done ? total - TARGET : TARGET - total)}</div>
          <p className="label">{done ? '6 hours completed, extra time' : 'Left of your 6 hours'}</p>
          <div className="hours" role="progressbar" aria-label="Hours completed" aria-valuemin="0"
            aria-valuemax="6" aria-valuenow={Math.min(6, Math.floor(total / 3600000))}>
            {[0, 1, 2, 3, 4, 5].map((h) => (
              <span key={h}>
                <i style={{ width: `${Math.min(1, Math.max(0, total / 3600000 - h)) * 100}%` }} />
              </span>
            ))}
          </div>
          <button className="timer-button" onClick={running ? stop : start}>
            {running ? 'Stop' : 'Start'}
          </button>
          <button className="reset-button" onClick={reset}>Reset</button>
        </div>

        <aside className="result-panel">
          <h2>Today</h2>
          <div className="result-row">
            <span className="label">In office</span>
            <span className="value">{duration(inOffice)}</span>
          </div>
          <div className="result-row">
            <span className="label">Started at</span>
            <span className="value">{running ? istTime(running.start) : 'Not started'}</span>
          </div>
        </aside>
      </section>

      <section className="calculator-card history-card">
        <div className="result-panel">
          <h2>History</h2>
          {days.length === 0 && <p className="label">No records yet. Press Start when you reach the office.</p>}
          {days.map((day) => {
            const list = sessions.filter((s) => dayKey(s.start) === day)
            const open = list.some((s) => s.end === null)
            return (
              <div className="result-row" key={day}>
                <div>
                  <strong>{istDate(list[0].start)}</strong>
                  {list.map((s) => (
                    <div className="label" key={s.start}>
                      In {istTime(s.start)}, out {s.end ? istTime(s.end) : 'still in office'}
                    </div>
                  ))}
                </div>
                <div className="value">
                  {duration(dayTotal(sessions, day, now))}
                  {!open && (
                    <button className="link-button" onClick={() => removeDay(day)}>Delete</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {popup && (
        <div className="overlay">
          <div className="popup" role="alertdialog" aria-modal="true" aria-labelledby="done-title">
            <h2 id="done-title">6 hours completed in office</h2>
            <p>The timer keeps recording until you press Stop.</p>
            <button className="timer-button" autoFocus
              onClick={() => { unlockAudio(); closePopup() }}>Close</button>
          </div>
        </div>
      )}
    </>
  )
}
