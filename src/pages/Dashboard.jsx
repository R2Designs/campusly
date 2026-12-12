import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, CalendarCheck, Clock, Megaphone, UserX, Wallet, ArrowRight, CheckCircle2 } from 'lucide-react'
import { useDB } from '../lib/store.js'
import { useSession } from '../lib/auth.js'
import { dayStats, feeSummary, sectionStudents, staffById, sectionLabel, myStaff, myChild, studentAttendance } from '../lib/derive.js'
import { fmtDate, inr, inrShort, todayISO } from '../lib/format.js'
import { Stat, Line, Columns, Donut, Avatar, Bar, PageHead } from '../components/ui.jsx'

const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
const dayIdx = () => Math.min(5, (new Date().getDay() + 6) % 7)

export default function Dashboard() {
  const user = useSession()
  if (user.role === 'teacher') return <TeacherHome />
  if (user.role === 'parent') return <ParentHome />
  if (user.role === 'accountant') return <AccountsHome />
  return <LeaderHome />
}

function Announcements({ db }) {
  return (
    <div className="card">
      <div className="card-head"><h3>Notices</h3><Megaphone size={18} className="muted" /></div>
      {db.announcements.slice(0, 3).map((a) => <div key={a.id} className="list-row" style={{ alignItems: 'flex-start' }}><div className="grow"><div className="bold">{a.title}</div><div className="small muted">{a.body}</div></div><span className="tiny faint">{fmtDate(a.date)}</span></div>)}
    </div>
  )
}

function LeaderHome() {
  const db = useDB(); const user = useSession(); const nav = useNavigate()
  const today = todayISO(); const t = dayStats(db, today)
  const trend = db.days.slice(-30).map((d) => ({ l: fmtDate(d), v: Math.round(dayStats(db, d).pct * 10) / 10 }))
  const staffToday = Object.values(db.staffAttendance[today] || {}); const staffPresent = staffToday.filter((s) => s !== 'A').length
  const fees = feeSummary(db, (i) => i.term === 'T3'); const feesAll = feeSummary(db)
  const pending = db.sections.filter((s) => !db.attendance[today]?.[s.id])
  const absentTeachers = db.staff.filter((s) => s.role === 'Teacher' && db.staffAttendance[today]?.[s.id] === 'A')
  const leaves = db.leaves.filter((l) => l.status === 'pending')
  const months = {}; db.payments.forEach((p) => { const m = p.date.slice(0, 7); months[m] = (months[m] || 0) + p.amount })
  const monthCols = Object.keys(months).sort().slice(-9).map((m) => ({ l: new Date(m + '-15').toLocaleDateString('en-IN', { month: 'short' }), v: months[m], full: new Date(m + '-15').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) }))
  const secRank = db.sections.map((s) => ({ s, p: dayStats(db, today, [s.id]) })).filter((x) => x.p.total).sort((a, b) => a.p.pct - b.p.pct).slice(0, 5)

  return (
    <>
      <PageHead title={`${hello()}, ${user.name.split(' ').slice(-2, -1)[0] || user.name.split(' ')[0]}`} sub={`${db.school.name} · ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}`}>
        <Link to="/attendance?tab=live" className="btn"><span className="pulse" />Live board</Link>
        <Link to="/messages" className="btn dark">New message</Link>
      </PageHead>

      {(pending.length > 0 || absentTeachers.length > 0 || leaves.length > 0) && (
        <div className="grid g3" style={{ marginBottom: 20 }}>
          {pending.length > 0 && <div className="banner warn"><AlertTriangle size={18} color="var(--warn)" /><div className="grow"><b>{pending.length} sections</b> haven’t marked attendance<div className="small muted">{pending.slice(0, 5).map((s) => sectionLabel(s.id)).join(', ')}{pending.length > 5 ? '…' : ''}</div></div><Link to="/attendance?tab=live" className="btn sm">View</Link></div>}
          {absentTeachers.length > 0 && <div className="banner brand"><UserX size={18} color="var(--brand)" /><div className="grow"><b>{absentTeachers.length} teachers absent</b>, substitutions needed<div className="small muted">{absentTeachers.map((t) => t.name).join(', ')}</div></div><Link to="/timetable?tab=subs" className="btn sm">Assign</Link></div>}
          {leaves.length > 0 && <div className="banner info"><Clock size={18} color="var(--info)" /><div className="grow"><b>{leaves.length} leave requests</b> waiting<div className="small muted">Approve or decline in Staff</div></div><Link to="/staff?tab=leave" className="btn sm">Review</Link></div>}
        </div>
      )}

      <div className="grid g4">
        <Stat label="Students present today" value={`${t.pct.toFixed(1)}%`} sub={`${t.P + t.L} of ${t.total} marked · ${t.marked}/${t.sections} sections`} />
        <Stat label="Staff present" value={`${staffPresent}/${staffToday.length}`} sub={`${staffToday.length - staffPresent} absent today`} />
        <Stat label="Term 3 collected" value={inrShort(fees.collected)} sub={`${fees.pct.toFixed(0)}% of ${inrShort(fees.billed)} billed`} />
        <Stat label="Outstanding dues" value={inrShort(feesAll.due)} sub={`${feesAll.defaulters} students overdue`} />
      </div>

      <div className="grid g-2-1" style={{ marginTop: 20 }}>
        <div className="card">
          <div className="card-head"><div><h3>Attendance, last 30 school days</h3><div className="small muted">School-wide % present</div></div><span className="badge ok">Avg {(trend.reduce((a, b) => a + b.v, 0) / trend.length).toFixed(1)}%</span></div>
          <Line data={trend} min={80} max={100} fmt={(v) => v + '%'} />
        </div>
        <div className="card">
          <div className="card-head"><h3>Today at a glance</h3><span className="row small muted"><span className="pulse" />Live</span></div>
          <div className="row" style={{ gap: 20 }}>
            <Donut parts={[{ v: t.P, color: 'var(--ok)' }, { v: t.L, color: 'var(--amber)' }, { v: t.A, color: 'var(--warn)' }, { v: t.pendingStudents, color: '#EBEBEB' }]} label={`${t.marked}/${t.sections}`} sub="sections in" />
            <div className="col small" style={{ gap: 8 }}>
              <div><b className="up">{t.P}</b> present</div><div><b style={{ color: 'var(--amber)' }}>{t.L}</b> late</div><div><b className="down">{t.A}</b> absent</div><div className="muted">{t.pendingStudents} not yet marked</div>
            </div>
          </div>
          <hr className="divider" />
          <div className="small bold" style={{ marginBottom: 8 }}>Lowest attendance today</div>
          {secRank.map(({ s, p }) => <div key={s.id} className="row small" style={{ marginBottom: 8 }}><span style={{ width: 44 }}>{sectionLabel(s.id)}</span><div className="grow"><Bar value={p.pct} color={p.pct < 90 ? 'var(--warn)' : 'var(--ok)'} /></div><span className="num" style={{ width: 44, textAlign: 'right' }}>{p.pct.toFixed(0)}%</span></div>)}
        </div>
      </div>

      <div className="grid g-2-1" style={{ marginTop: 20 }}>
        <div className="card">
          <div className="card-head"><div><h3>Fee collections by month</h3><div className="small muted">All modes · UPI, card, cash, net banking</div></div><Link to="/fees" className="btn sm">Open fees</Link></div>
          <Columns data={monthCols} fmt={inr} highlightLast />
        </div>
        <Announcements db={db} />
      </div>
    </>
  )
}

function TeacherHome() {
  const db = useDB(); const user = useSession(); const me = myStaff(db, user); const today = todayISO()
  const sec = db.sections.find((s) => s.classTeacher === me?.id); const kids = sec ? sectionStudents(db, sec.id) : []
  const rec = sec && db.attendance[today]?.[sec.id]
  const periods = []; db.sections.forEach((s) => db.timetable[s.id][dayIdx()].forEach((p, i) => p?.teacher === me?.id && periods.push({ i, s, p })))
  periods.sort((a, b) => a.i - b.i)
  const st = sec ? dayStats(db, today, [sec.id]) : null
  const lowKids = kids.map((k) => ({ k, a: studentAttendance(db, k) })).filter((x) => x.a.pct < 85).slice(0, 5)
  return (
    <>
      <PageHead title={`${hello()}, ${user.name.split(' ')[0]}`} sub={`${user.title} · ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}`} />
      <div className="grid g-2-1">
        <div className="card shadow" style={{ background: rec ? '#fff' : 'var(--brand-soft)' }}>
          <div className="row between">
            <div>
              <div className="small muted">Your class · {sec?.label}</div>
              <h2 style={{ marginTop: 4 }}>{rec ? `Attendance done: ${st.P + st.L}/${st.total} present` : `Attendance not marked yet: ${kids.length} students`}</h2>
              <div className="small muted" style={{ marginTop: 6 }}>{rec ? `Marked at ${new Date(rec.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} · parents of absentees notified on WhatsApp` : 'Everyone starts as present. Just tap the absentees.'}</div>
            </div>
            <Link to="/attendance?tab=mark" className={`btn ${rec ? '' : 'primary'} lg`}><CalendarCheck size={18} />{rec ? 'Edit' : 'Mark now'}</Link>
          </div>
        </div>
        <Stat label="Class attendance (60 days)" value={`${(kids.reduce((a, k) => a + studentAttendance(db, k).pct, 0) / (kids.length || 1)).toFixed(1)}%`} sub={`${lowKids.length} students below 85%`} />
      </div>
      <div className="grid g2" style={{ marginTop: 20 }}>
        <div className="card">
          <div className="card-head"><h3>Today’s periods</h3><Link to="/timetable" className="small">Full timetable</Link></div>
          {periods.length === 0 && <div className="muted">No periods today.</div>}
          {periods.map(({ i, s, p }) => <div key={i} className="list-row"><span className="badge">P{i + 1}</span><div className="grow"><b>{p.subject}</b> · {s.label}</div><span className="small muted">Room {s.room}</span></div>)}
        </div>
        <div className="card">
          <div className="card-head"><h3>Needs attention</h3></div>
          {lowKids.length === 0 && <div className="muted">Everyone is above 85%. 🎉</div>}
          {lowKids.map(({ k, a }) => <div key={k.id} className="list-row"><Avatar name={k.name} size="sm" /><div className="grow">{k.name}<div className="tiny muted">{a.absent} absences in {a.days} days</div></div><span className="badge warn">{a.pct.toFixed(0)}%</span></div>)}
        </div>
      </div>
      <div style={{ marginTop: 20 }}><Announcements db={db} /></div>
    </>
  )
}

function ParentHome() {
  const db = useDB(); const user = useSession(); const nav = useNavigate(); const c = myChild(db, user)
  const a = studentAttendance(db, c); const today = todayISO()
  const todayMark = a.hist[a.hist.length - 1].s
  const inv = db.invoices.filter((i) => i.studentId === c.id); const due = inv.reduce((s, i) => s + (i.amount - i.discount - i.paid), 0)
  const ex = db.exams[db.exams.length - 1]; const m = db.marks[ex.id][c.id]; const tot = Object.values(m).reduce((x, y) => x + y, 0)
  const tt = db.timetable[c.section][dayIdx()]
  return (
    <>
      <PageHead title={`${hello()}, ${user.name.split(' ')[0]}`} sub="Here’s how Aanya is doing" />
      <div className="card shadow row" style={{ gap: 20, marginBottom: 20, flexWrap: 'wrap' }}>
        <Avatar name={c.name} size="lg" />
        <div className="grow"><h2>{c.name}</h2><div className="muted">{sectionLabel(c.section)} · Roll {c.roll} · {c.admNo}</div><div className="small muted">Class teacher: {staffById(db, db.sections.find((s) => s.id === c.section).classTeacher).name}</div></div>
        <div className={`badge ${todayMark === 'A' ? 'warn' : todayMark ? 'ok' : ''}`} style={{ fontSize: 14, padding: '8px 14px' }}>{todayMark === 'A' ? 'Absent today' : todayMark === 'L' ? 'Arrived late today' : todayMark ? <><CheckCircle2 size={14} />In school today</> : 'Not marked yet'}</div>
      </div>
      <div className="grid g3">
        <Stat label="Attendance this term" value={`${a.pct.toFixed(1)}%`} sub={`${a.absent} absent · ${a.late} late in ${a.days} days`} />
        <div className="card stat"><div className="label">Fees due</div><div className="value">{inr(due)}</div><div className="row" style={{ marginTop: 8 }}>{due > 0 ? <button className="btn primary sm" onClick={() => nav('/fees')}><Wallet size={14} />Pay by UPI</button> : <span className="badge ok">All paid</span>}</div></div>
        <Stat label={`${ex.name} result`} value={`${Math.round((tot / (ex.max * 5)) * 100)}%`} sub={`${tot}/${ex.max * 5} across 5 subjects`} />
      </div>
      <div className="grid g2" style={{ marginTop: 20 }}>
        <div className="card"><div className="card-head"><h3>Today’s timetable</h3></div>
          {tt.map((p, i) => p && <div key={i} className="list-row"><span className="badge">P{i + 1}</span><div className="grow bold">{p.subject}</div><span className="small muted">{staffById(db, p.teacher)?.name}</span></div>)}
        </div>
        <Announcements db={db} />
      </div>
    </>
  )
}

function AccountsHome() {
  const db = useDB(); const user = useSession()
  const t3 = feeSummary(db, (i) => i.term === 'T3'); const all = feeSummary(db)
  const today = todayISO(); const todayPay = db.payments.filter((p) => p.date === today)
  const modes = {}; db.payments.forEach((p) => (modes[p.mode] = (modes[p.mode] || 0) + p.amount))
  const col = ['#FF385C', '#00A699', '#484848', '#FC642D', '#7B61FF']
  const days = db.days.slice(-21).map((d) => ({ l: fmtDate(d, { day: 'numeric' }), full: fmtDate(d), v: db.payments.filter((p) => p.date === d).reduce((a, p) => a + p.amount, 0) }))
  return (
    <>
      <PageHead title={`${hello()}, ${user.name.split(' ')[0]}`} sub="Finance overview">
        <Link to="/fees?tab=collect" className="btn primary">Collect fee</Link><Link to="/payroll" className="btn">Run payroll</Link>
      </PageHead>
      <div className="grid g4">
        <Stat label="Collected today" value={inr(todayPay.reduce((a, p) => a + p.amount, 0))} sub={`${todayPay.length} receipts`} />
        <Stat label="Term 3 collected" value={inrShort(t3.collected)} sub={`${t3.pct.toFixed(0)}% of ${inrShort(t3.billed)}`} />
        <Stat label="Outstanding" value={inrShort(all.due)} sub={`${all.defaulters} overdue students`} />
        <Stat label="Payroll" value={db.payrollRuns.some((r) => r.month === '2026-11') ? 'Nov paid' : 'Nov pending'} sub="Runs from staff attendance" />
      </div>
      <div className="grid g-2-1" style={{ marginTop: 20 }}>
        <div className="card"><div className="card-head"><h3>Daily collections, last 3 weeks</h3></div><Columns data={days} fmt={inr} highlightLast /></div>
        <div className="card"><div className="card-head"><h3>By payment mode</h3></div>
          <div className="row" style={{ gap: 20 }}><Donut parts={Object.values(modes).map((v, i) => ({ v, color: col[i] }))} label={inrShort(Object.values(modes).reduce((a, b) => a + b, 0))} sub="this year" />
            <div className="col small" style={{ gap: 6 }}>{Object.entries(modes).map(([k, v], i) => <div key={k} className="row" style={{ gap: 6 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: col[i] }} />{k} <span className="muted">{inrShort(v)}</span></div>)}</div>
          </div>
        </div>
      </div>
    </>
  )
}
