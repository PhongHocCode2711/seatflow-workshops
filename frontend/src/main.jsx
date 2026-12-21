import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight, ArrowUpRight, CalendarDays, Check, CircleCheck, Clock3, Globe2,
  MapPin, Search, Ticket, Users, X, RefreshCw, CalendarX2, BookmarkCheck
} from 'lucide-react'
import '@fontsource-variable/dm-sans'
import './styles.css'
import Artwork from './Artwork.jsx'
import { schedule, availability, filterWorkshops } from './filters.js'
import { useWorkshops } from './useWorkshops.js'

function Poster({ workshop }) {
  const { month, day } = schedule(workshop)
  return <div className="poster">
    <Artwork name={workshop.artwork}/>
    <time dateTime={workshop.startsAt}><span>{month}</span>{day}</time>
  </div>
}

function Capacity({ workshop: w }) {
  const full = w.confirmed >= w.capacity
  const state = w.status === 'CONFIRMED' ? 'confirmed'
    : full ? 'full' : w.capacity - w.confirmed <= 2 ? 'few' : 'open'
  return <span className={'availability ' + state}>
    {w.status === 'CONFIRMED' ? <CircleCheck size={15}/> : <Users size={15}/>}
    {availability(w)}
  </span>
}

function Card({ workshop: w, select }) {
  return <article className="card">
    <Poster workshop={w}/>
    <div className="info">
      <div className="meta"><span>{w.category}</span><span>with {w.host}</span></div>
      <h2><button onClick={select}>{w.title}</button></h2>
      <div className="details">
        <span><Clock3/>{schedule(w).time}</span>
        <span><MapPin/>{w.room}</span>
      </div>
      <div className="card-bottom">
        <Capacity workshop={w}/>
        <span className="open-link">{w.status ? 'Manage' : 'View details'}<ArrowUpRight size={17}/></span>
      </div>
    </div>
  </article>
}

function Alert({ error, retry }) {
  return <div className="alert" role="alert">
    <span>{error}</span>
    <button onClick={retry}><RefreshCw size={15}/> Refresh</button>
  </div>
}

function WorkshopDialog({ workshop: w, close, model }) {
  const dialog = useRef(null)
  const [confirm, setConfirm] = useState(false)
  const { busy, change, error, refresh } = model
  const { date, time } = schedule(w)
  const queued = w.status === 'WAITLISTED'
  const full = w.confirmed >= w.capacity
  const action = w.status ? queued ? 'Leave waitlist' : 'Cancel booking'
    : full ? 'Join waitlist' : 'Reserve seat'

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  async function submit() {
    if (w.status && !confirm) return setConfirm(true)
    if (await change(w)) close()
  }

  return <dialog ref={dialog} aria-labelledby="title" onCancel={e => {
    e.preventDefault()
    if (!busy) close()
  }} onClick={e => { if (e.target === dialog.current && !busy) close() }}>
    <div className="sheet">
      <Poster workshop={w}/>
      <button className="close" aria-label="Close" onClick={close} disabled={busy}><X size={20}/></button>
      <div className="content">
        <div className="meta"><span>{w.category}</span><span>with {w.host}</span></div>
        <h2 id="title">{w.title}</h2>
        <div className="facts">
          <span><CalendarDays/>{date}</span>
          <span><Clock3/>{time} · GMT+7</span>
          <span><MapPin/>{w.room} · Ho Chi Minh City</span>
        </div>
        <p>{w.description}</p>
        <div className="stats">
          <Capacity workshop={w}/>
          <span>{w.confirmed}/{w.capacity} booked · {w.waiting} waiting</span>
        </div>
        <progress value={w.confirmed} max={w.capacity} aria-label="Booked seats"/>
        <p className="hint">{full && (!w.status || queued)
          ? 'If a seat opens, the first person on the waitlist gets it automatically.'
          : 'Bookings are saved in this browser. You can cancel before the workshop starts.'}</p>
        {error && <Alert error={error} retry={refresh}/>}
        {confirm && <p role="alert" className="warning">{queued
          ? 'Leave the waitlist? You’ll lose your place in line.'
          : 'Cancel this booking? Your seat will be released immediately.'}</p>}
        <div className="actions">
          {confirm && <button onClick={() => setConfirm(false)} disabled={busy}>Go back</button>}
          <button className={w.status ? 'danger' : 'primary'} disabled={busy} onClick={submit}>
            {busy ? 'Saving…' : confirm ? 'Yes, ' + action.toLowerCase() : action}
            {!w.status && <ArrowRight size={19}/>}
          </button>
        </div>
      </div>
    </div>
  </dialog>
}

function App() {
  const model = useWorkshops()
  const { items, notice, error, refresh } = model
  const workshops = items || []
  const [mine, setMine] = useState(false)
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [openOnly, setOpenOnly] = useState(false)
  const [selected, setSelected] = useState(null)

  const current = workshops.find(w => w.id === selected)
  const categories = ['All', ...new Set(workshops.map(w => w.category))]
  const visible = filterWorkshops(workshops, { category, query, openOnly, mine })
  const count = workshops.filter(w => w.status).length

  function reset(next) {
    setMine(next)
    setCategory('All')
    setQuery('')
    setOpenOnly(false)
  }

  return <>
    <header>
      <div className="wrap bar">
        <button className="brand" onClick={() => reset(false)}><img alt="" src="/mark.svg"/>SeatFlow</button>
        <nav aria-label="Main">
          <button aria-current={!mine ? 'page' : undefined} onClick={() => reset(false)}>
            <CalendarDays size={18}/>Discover
          </button>
          <button aria-current={mine ? 'page' : undefined} onClick={() => reset(true)}>
            <Ticket size={19}/>My bookings<span className="count">{count}</span>
          </button>
        </nav>
        <span className="city"><MapPin size={17}/> Ho Chi Minh City</span>
      </div>
    </header>
    <main className="wrap">
      <div className="intro">
        <div>
          <h1>{mine ? 'My bookings' : 'Explore workshops'}</h1>
          <p>{mine ? 'Your upcoming workshops and waitlist positions in this browser.'
            : 'Find a workshop, save a seat, and learn something new.'}</p>
        </div>
        <label className="search">
          <Search size={20}/>
          <input type="search" placeholder="Search workshops or hosts" aria-label="Search workshops or hosts"
            value={query} onChange={e => setQuery(e.target.value)}/>
        </label>
      </div>
      <div className="tools">
        <div className="chips" role="group" aria-label="Categories">
          {categories.map(c => <button key={c} aria-pressed={category === c}
            onClick={() => setCategory(c)}>{c}</button>)}
        </div>
        <label className="switch">
          <input type="checkbox" checked={openOnly} onChange={e => setOpenOnly(e.target.checked)}/>
          <span className="toggle"/>Available seats only
        </label>
      </div>
      {error && !current && <Alert error={error} retry={refresh}/>}
      {items === null && !error && <p role="status">Loading workshops…</p>}
      {items && !visible.length && <div className="empty">
        {mine && !count ? <BookmarkCheck/> : <CalendarX2/>}
        <h2>{mine && !count ? 'No bookings yet' : 'No workshops found'}</h2>
        <p>{mine && !count ? 'Reserve a seat or join a waitlist to see it here.' : 'Try another search or category.'}</p>
        <button className="primary" onClick={() => reset(mine && count > 0)}>
          {mine && !count ? 'Discover workshops' : 'Clear filters'} <ArrowRight size={18}/>
        </button>
      </div>}
      <section aria-label="Workshops" className="grid">
        {visible.map(w => <Card key={w.id} workshop={w} select={() => setSelected(w.id)}/>)}
      </section>
      <footer>
        <span><Globe2 size={16}/>All times in Vietnam (GMT+7)</span>
        <span>Bookings are linked to this browser.</span>
      </footer>
    </main>
    {current && <WorkshopDialog key={current.id} workshop={current} close={() => setSelected(null)} model={model}/>}
    {notice && <div className="toast" role="status">
      <Check size={19}/>{notice}
      <button onClick={model.clearNotice} aria-label="Dismiss"><X size={16}/></button>
    </div>}
  </>
}

createRoot(document.getElementById('root')).render(<App/>)
