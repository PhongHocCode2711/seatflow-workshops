import { useCallback, useEffect, useRef, useState } from 'react'

async function api(method, id) {
  const url = '/api/workshops' + (id == null ? '' : '/' + id + '/booking')
  const response = await fetch(url, { method, cache: 'no-store', signal: AbortSignal.timeout(12000) })
  if (response.status === 409) throw new Error('This workshop has already started. Refresh the list.')
  if (response.status === 400) throw new Error('Allow cookies for this site, then refresh to book.')
  if (response.status === 404) throw new Error('This workshop is no longer available. Refresh the list.')
  if (!response.ok) throw new Error('The workshop service is unavailable. Please try again.')
  return response.json()
}

function message(error) {
  return error instanceof TypeError || error instanceof DOMException
    ? 'Connection interrupted. Refresh to check your bookings.' : error.message
}

export function useWorkshops() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const latest = useRef(0)
  const pending = useRef(false)
  const syncing = useRef(false)

  const refresh = useCallback(async () => {
    if (pending.current || syncing.current) return
    syncing.current = true
    const token = ++latest.current
    try {
      const data = await api('GET')
      if (token !== latest.current) return
      setItems(data)
      setError('')
    } catch (e) {
      if (token === latest.current) setError(message(e))
    } finally {
      syncing.current = false
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(() => { if (!document.hidden) refresh() }, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [refresh])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3600)
    return () => clearTimeout(timer)
  }, [notice])

  async function change(item) {
    if (pending.current) return false
    pending.current = true
    ++latest.current // Discard any pre-mutation snapshot still in flight.
    setBusy(true)
    try {
      const data = await api(item.status ? 'DELETE' : 'PUT', item.id)
      setItems(data)
      setError('')
      const current = data.find(w => w.id === item.id)
      if (item.status) {
        setNotice(item.status === 'WAITLISTED' ? 'You left the waitlist.' : 'Your booking was canceled.')
      } else if (current?.status === 'WAITLISTED') {
        setNotice('You’re #' + current.position + ' on the waitlist.')
      } else if (current?.status === 'CONFIRMED') {
        setNotice('Seat confirmed for ' + current.title + '.')
      } else {
        setNotice('This workshop has started.')
      }
      return true
    } catch (e) {
      setError(message(e))
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return { items, refresh, busy, error, change, notice, clearNotice: () => setNotice('') }
}
