export const zone = 'Asia/Ho_Chi_Minh'

const month = new Intl.DateTimeFormat('en-US', { timeZone: zone, month: 'short' })
const day = new Intl.DateTimeFormat('en-US', { timeZone: zone, day: 'numeric' })
const date = new Intl.DateTimeFormat('en-US', {
  timeZone: zone, weekday: 'long', day: 'numeric', month: 'long'
})
const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: zone, hour: '2-digit', minute: '2-digit'
})

export function schedule(workshop) {
  const start = new Date(workshop.startsAt)
  const end = new Date(start.getTime() + workshop.minutes * 60000)
  return {
    day: day.format(start), month: month.format(start), date: date.format(start),
    time: time.format(start) + ' – ' + time.format(end)
  }
}

export function filterWorkshops(items, { query = '', category = 'All', openOnly = false, mine = false }) {
  const terms = query.trim().toLowerCase().split(/\s+/)
  return items.filter(w => {
    if (mine && !w.status) return false
    if (category !== 'All' && category !== w.category) return false
    if (openOnly && w.capacity <= w.confirmed) return false
    const text = [w.title, w.host, w.category, w.room].join(' ').toLowerCase()
    return terms.every(term => text.includes(term))
  })
}

export function availability(w) {
  if (w.status === 'CONFIRMED') return 'Seat confirmed'
  if (w.status === 'WAITLISTED') return 'Waitlist #' + w.position
  const left = w.capacity - w.confirmed
  if (left <= 0) return 'Waitlist only'
  return left === 1 ? '1 seat left' : left + ' seats left'
}
