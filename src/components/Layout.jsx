import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Search, Bell, Menu, LayoutGrid, Users, CalendarCheck, BriefcaseBusiness, Wallet, Receipt, MessageCircle, CalendarDays, GraduationCap, UserPlus, Settings, LogOut, RotateCcw, FileText } from 'lucide-react'
import { useSession, logout, can, MODULES, ROLES } from '../lib/auth.js'
import { useDB, resetDemo } from '../lib/store.js'
import { Avatar, toast } from './ui.jsx'
import { sectionLabel } from '../lib/derive.js'

const ICONS = { dashboard: LayoutGrid, students: Users, attendance: CalendarCheck, staff: BriefcaseBusiness, payroll: Wallet, fees: Receipt, messages: MessageCircle, timetable: CalendarDays, exams: GraduationCap, admissions: UserPlus, settings: Settings }

export const Logo = ({ color = 'currentColor' }) => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><path d="M3 12.5 16 5l13 7.5L16 20z" fill={color} /><path d="M8.5 15.5v6c0 2.4 3.4 4.5 7.5 4.5s7.5-2.1 7.5-4.5v-6" stroke={color} strokeWidth="2.6" strokeLinecap="round" /><path d="M27 13v7" stroke={color} strokeWidth="2.2" strokeLinecap="round" /></svg>
)

function GlobalSearch() {
  const db = useDB(); const user = useSession(); const nav = useNavigate()
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [act, setAct] = useState(0)
  const ref = useRef()
  useEffect(() => { const f = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); ref.current?.focus() } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const results = useMemo(() => {
    const t = q.trim().toLowerCase(); if (!t) return []
    const out = []
    if (can(user, 'students')) db.students.filter((s) => s.name.toLowerCase().includes(t) || s.admNo.toLowerCase().includes(t)).slice(0, 6).forEach((s) => out.push({ k: s.id, name: s.name, sub: `Student · ${sectionLabel(s.section)} · ${s.admNo}`, go: `/students?id=${s.id}` }))
    if (can(user, 'staff')) db.staff.filter((s) => s.name.toLowerCase().includes(t)).slice(0, 4).forEach((s) => out.push({ k: s.id, name: s.name, sub: `Staff · ${s.role}${s.subject ? ' · ' + s.subject : ''}`, go: `/staff?id=${s.id}` }))
    MODULES.filter(([m, l]) => can(user, m) && l.toLowerCase().includes(t)).forEach(([m, l]) => out.push({ k: m, name: l, sub: 'Go to page', go: `/${m}`, mod: m }))
    return out
  }, [q, db, user])
  const go = (r) => { nav(r.go); setQ(''); setOpen(false); ref.current?.blur() }
  return (
    <div className="searchpill">
      <input ref={ref} value={q} placeholder={user.role === 'parent' ? 'Search pages…' : 'Search students, staff, pages…  ⌘K'} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => { setQ(e.target.value); setAct(0) }}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') setAct((a) => Math.min(a + 1, results.length - 1)); if (e.key === 'ArrowUp') setAct((a) => Math.max(a - 1, 0)); if (e.key === 'Enter' && results[act]) go(results[act]) }} />
      <button className="go" aria-label="Search" onClick={() => ref.current?.focus()}><Search size={16} strokeWidth={3} /></button>
      {open && q && (
        <div className="search-results">
          {results.length === 0 && <div className="muted" style={{ padding: 12 }}>No matches for “{q}”</div>}
          {results.map((r, i) => { const I = ICONS[r.mod]; return (
            <div key={r.k} className={`search-item ${i === act ? 'active' : ''}`} onMouseDown={() => go(r)}>
              {I ? <div className="avatar" style={{ background: 'var(--bg-2)', color: 'var(--ink)' }}><I size={16} /></div> : <Avatar name={r.name} />}
              <div><div className="bold">{r.name}</div><div className="small muted">{r.sub}</div></div>
            </div>) })}
        </div>
      )}
    </div>
  )
}

export default function Layout({ children }) {
  const user = useSession(); const db = useDB(); const nav = useNavigate()
  const [menu, setMenu] = useState(false); const [bell, setBell] = useState(false)
  const notes = db.audit.slice(0, 8)
  return (
    <>
      <header className="header">
        <div className="header-top">
          <NavLink to="/dashboard" className="logo"><Logo /><span>campusly</span></NavLink>
          <GlobalSearch />
          <div className="usermenu">
            <div style={{ position: 'relative' }}>
              <button className="iconbtn" aria-label="Activity" onClick={() => { setBell(!bell); setMenu(false) }}><Bell size={18} /><span className="dot" /></button>
              {bell && (
                <div className="menu" style={{ width: 340, right: -50, padding: 16 }} onMouseLeave={() => setBell(false)}>
                  <h3 style={{ marginBottom: 8 }}>Recent activity</h3>
                  {notes.map((n) => <div key={n.id} className="list-row small"><div className="grow"><b>{n.actor}</b> {n.action}<div className="faint tiny">{new Date(n.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div></div></div>)}
                </div>
              )}
            </div>
            <button className="profile-pill" onClick={() => { setMenu(!menu); setBell(false) }}>
              <Menu size={16} /><span className="pname small bold">{user.name.split(' ').slice(-1)}</span><Avatar name={user.name} size="sm" />
            </button>
            {menu && (
              <div className="menu" onMouseLeave={() => setMenu(false)}>
                <div style={{ padding: '10px 16px' }}><div className="bold">{user.name}</div><div className="small muted">{user.title}</div><span className="badge brand" style={{ marginTop: 6 }}>{ROLES[user.role].label}</span></div>
                <hr />
                <div className="mi" onClick={() => { setMenu(false); nav('/settings') }} hidden={!can(user, 'settings')}><Settings size={16} />Roles & settings</div>
                <a className="mi" href="https://github.com/R2Designs/campusly/blob/main/docs/PRODUCT_PLAN.md" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}><FileText size={16} />Product plan</a>
                <div className="mi" onClick={() => { resetDemo(); setMenu(false); toast('Demo data reset') }}><RotateCcw size={16} />Reset demo data</div>
                <hr />
                <div className="mi" onClick={() => { logout(); nav('/') }}><LogOut size={16} />Log out</div>
              </div>
            )}
          </div>
        </div>
        <nav className="catnav">
          {MODULES.filter(([m]) => can(user, m)).map(([m, l]) => { const I = ICONS[m]; return (
            <NavLink key={m} to={`/${m}`} className={({ isActive }) => `cat ${isActive ? 'active' : ''}`}><I size={22} strokeWidth={1.6} />{m === 'dashboard' ? 'Home' : l}</NavLink>) })}
        </nav>
      </header>
      <main className="page">{children}</main>
    </>
  )
}
