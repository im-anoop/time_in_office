export const TARGET = 6 * 60 * 60 * 1000
const IST = 'Asia/Kolkata'

const fmt = (opts) => new Intl.DateTimeFormat('en-IN', { timeZone: IST, ...opts })
const timeFmt = fmt({ hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
const dateFmt = fmt({ weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
const keyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: IST })

export const istTime = (ms) => timeFmt.format(ms)
export const istDate = (ms) => dateFmt.format(ms)
export const dayKey = (ms) => keyFmt.format(ms) // YYYY-MM-DD in IST

export function duration(ms) {
  const s = Math.floor(Math.max(0, ms) / 1000)
  return [s / 3600, (s / 60) % 60, s % 60]
    .map((n) => String(Math.floor(n)).padStart(2, '0'))
    .join(':')
}

//anoop todo: use dayjs for this
export const dayTotal = (sessions, key, now) =>
  sessions
    .filter((s) => dayKey(s.start) === key)
    .reduce((sum, s) => sum + (s.end ?? now) - s.start, 0)
