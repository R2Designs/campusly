import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, MessageCircle, Send, Download, Bell } from 'lucide-react'
import { useDB, update } from '../lib/store.js'
import { useSession, can } from '../lib/auth.js'
import { dayStats, sectionStudents, staffById, sectionLabel, myStaff, myChild, studentAttendance, STATUS, STATUS_COLOR } from '../lib/derive.js'
import { fmtDate, fmtTime, todayISO } from '../lib/format.js'
import { Avatar, Bar, Chips, Modal, PageHead, Stat, Tabs, toast, Empty } from '../components/ui.jsx'

export default function Attendance() {
  const user = useSession(); const [sp, setSp] = useSearchParams()
  if (user.role === 'parent') return <ParentView />
  const tabs = user.role === 'teacher' ? [['mark', 'Mark attendance'], ['report', 'My class report']] : [['live', 'Live board'], ['mark', 'Mark attendance'], ['report', 'Reports'], ['staff', 'Staff attendance']]
  const tab = sp.get('tab') && tabs.some((t) => t[0] === sp.get('tab')) ? sp.get('tab') : tabs[0][0]
  return (
    <>
      <PageHead title="Attendance" sub="Mark in seconds; see the whole school live." />
      <Tabs tabs={tabs} value={tab} onChange={(t) => setSp({ tab: t })} />
      {tab === 'live' && <Live />}{tab === 'mark' && <Mark />}{tab === 'report' && <Report />}{tab === 'staff' && <StaffAtt />}
    </>
  )
}

function Mark() {
  const db = useDB(); const user = useSession(); const me = myStaff(db, user); const today = todayISO()
  const allowed = user.role === 'teacher' ? db.sections.filter((s) => s.classTeacher === me?.id) : db.sections
  const [sec, setSec] = useState(allowed.find((s) => !db.attendance[today]?.[s.id])?.id || allowed[0].id)
  const [date, setDate] = useState(today)
  const kids = sectionStudents(db, sec)
  const existing = db.attendance[date]?.[sec]
  const [marks, setMarks] = useState('')
  useEffect(() => setMarks(existing?.marks || 'P'.repeat(kids.length)), [sec, date]) // eslint-disable-line
  const [confirm, setConfirm] = useState(false)
  const cycle = (i) => setMarks((m) => { const n = { P: 'A', A: 'L', L: 'P', H: 'P' }[m[i]]; return m.slice(0, i) + n + m.slice(i + 1) })
  const count = (c) => [...marks].filter((x) => x === c).length
  const absentees = kids.filter((_, i) => marks[i] === 'A')
  const save = (notify) => {
    update((d) => {
      (d.attendance[date] ||= {})[sec] = { marks, by: me?.id || user.name, at: new Date().toISOString() }
      if (notify && absentees.length) d.messages.unshift({ id: 'M' + Date.now(), channel: 'WhatsApp', audience: `Parents of ${absentees.length} absentees · ${sectionLabel(sec)}`, body: `Dear parent, {child} was marked absent today (${fmtDate(date)}). Reply to this message if this is unexpected.`, recipients: absentees.length, delivered: absentees.length, read: 0, at: new Date().toISOString(), by: user.name })
    }, { actor: user.name, action: `marked attendance for ${sectionLabel(sec)} (${count('P') + count('L')}/${kids.length} present)`, entity: 'attendance' })
    setConfirm(false)
    toast(notify && absentees.length ? `Saved · WhatsApp sent to ${absentees.length} parents` : 'Attendance saved')
  }
  return (
    <>
      <div className="row between wrap" style={{ marginBottom: 20 }}>
        <div className="row wrap">
          {allowed.length > 1 ? <select className="select" style={{ width: 160 }} value={sec} onChange={(e) => setSec(e.target.value)}>{allowed.map((s) => <option key={s.id} value={s.id}>{s.label}{db.attendance[today]?.[s.id] ? ' ✓' : ''}</option>)}</select> : <h2>{allowed[0]?.label}</h2>}
          {can(user, 'settings') ? <input type="date" className="input" style={{ width: 170 }} value={date} max={today} onChange={(e) => setDate(e.target.value)} /> : <span className="badge">{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'short' })}</span>}
          {existing && <span className="badge ok"><Check size={12} />Marked {fmtTime(existing.at)}</span>}
        </div>
        <div className="row">
          <span className="small"><b className="up">{count('P')}</b> present · <b style={{ color: 'var(--amber)' }}>{count('L')}</b> late · <b className="down">{count('A')}</b> absent</span>
          <button className="btn sm" onClick={() => setMarks('P'.repeat(kids.length))}>All present</button>
          <button className="btn primary" onClick={() => setConfirm(true)}>Save attendance</button>
        </div>
      </div>
      <div className="banner" style={{ marginBottom: 16 }}><span className="small">Tip: everyone starts as <b>Present</b>. Tap a student once for <b className="down">Absent</b>, twice for <b style={{ color: 'var(--amber)' }}>Late</b>.</span></div>
      <div className="att-grid">
        {kids.map((k, i) => (
          <div key={k.id} className={`att-card ${marks[i] || 'P'}`} onClick={() => cycle(i)}>
            <Avatar name={k.name} size="sm" />
            <div className="grow"><div className="bold" style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.name}</div><div className="tiny muted">Roll {k.roll}</div></div>
            <div className={`att-pill ${marks[i] || 'P'}`}>{marks[i] || 'P'}</div>
          </div>
        ))}
      </div>
      {confirm && (
        <Modal title="Save attendance" onClose={() => setConfirm(false)} foot={<><button className="btn ghost" onClick={() => save(false)}>Save without notifying</button><button className="btn primary" onClick={() => save(true)}><MessageCircle size={16} />Save & notify {absentees.length || ''}</button></>}>
          <h3>{sectionLabel(sec)} · {fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
          <p className="muted">{count('P') + count('L')} of {kids.length} present. {absentees.length ? 'A WhatsApp message will go to the parents of:' : 'Nobody is absent. 🎉'}</p>
          <div className="chips">{absentees.map((a) => <span key={a.id} className="badge warn">{a.name}</span>)}</div>
          {absentees.length > 0 && <div className="card flat small" style={{ marginTop: 16, padding: 14 }}>“Dear parent, <b>{absentees[0].name.split(' ')[0]}</b> was marked absent today ({fmtDate(date)}). Reply to this message if this is unexpected.” · <span className="muted">Greenfield Public School</span></div>}
        </Modal>
      )}
    </>
  )
}

function Live() {
  const db = useDB(); const user = useSession(); const today = todayISO(); const t = dayStats(db, today)
  const [filter, setFilter] = useState('all')
  const [now, setNow] = useState(new Date()); useEffect(() => { const i = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(i) }, [])
  const tiles = db.sections.map((s) => ({ s, r: db.attendance[today]?.[s.id], st: dayStats(db, today, [s.id]) })).filter((x) => filter === 'all' || (filter === 'pending' ? !x.r : x.r))
  const absentees = []; db.sections.forEach((s) => { const r = db.attendance[today]?.[s.id]; if (r) sectionStudents(db, s.id).forEach((k, i) => r.marks[i] === 'A' && absentees.push(k)) })
  const remind = () => { const p = db.sections.filter((s) => !db.attendance[today]?.[s.id]); update((d) => d.messages.unshift({ id: 'M' + Date.now(), channel: 'In-app', audience: `${p.length} class teachers (pending attendance)`, body: 'Reminder: please mark today’s attendance for your class.', recipients: p.length, delivered: p.length, read: 0, at: new Date().toISOString(), by: user.name }), { actor: user.name, action: `reminded ${p.length} teachers to mark attendance`, entity: 'attendance' }); toast(`Push reminder sent to ${p.length} teachers`) }
  return (
    <>
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="Present now" value={`${t.pct.toFixed(1)}%`} sub={`${t.P + t.L} students in school`} />
        <Stat label="Absent" value={t.A} sub={`${absentees.length} parents notified`} />
        <Stat label="Late arrivals" value={t.L} sub="after 8:45 am" />
        <Stat label="Sections reported" value={`${t.marked}/${t.sections}`} sub={`${t.pendingStudents} students unmarked`} />
      </div>
      <div className="row between wrap" style={{ marginBottom: 16 }}>
        <Chips options={[['all', 'All sections'], ['pending', `Not marked (${t.sections - t.marked})`], ['done', 'Marked']]} value={filter} onChange={setFilter} />
        <div className="row small muted"><span className="pulse" />Live · updated {fmtTime(now)} <button className="btn sm" onClick={remind} disabled={t.marked === t.sections}><Bell size={14} />Remind pending teachers</button></div>
      </div>
      <div className="grid g-2-1">
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12, alignContent: 'start' }}>
          {tiles.map(({ s, r, st }) => (
            <div key={s.id} className={`live-tile ${r ? '' : 'pending'}`}>
              <div className="row between"><b>{s.label}</b>{r ? <span className={`badge ${st.pct < 90 ? 'warn' : 'ok'}`}>{st.pct.toFixed(0)}%</span> : <span className="badge amber">Pending</span>}</div>
              <div style={{ margin: '10px 0 8px' }}><Bar value={r ? st.pct : 0} color={st.pct < 90 ? 'var(--warn)' : 'var(--ok)'} /></div>
              <div className="tiny muted">{r ? `${st.P + st.L}/${st.total} · ${st.A} absent · ${fmtTime(r.at)}` : `${staffById(db, s.classTeacher)?.name}`}</div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-head"><h3>Absent today</h3><span className="badge warn">{absentees.length}</span></div>
          <div style={{ maxHeight: 520, overflow: 'auto' }}>
            {absentees.length === 0 && <div className="muted">No absentees reported yet.</div>}
            {absentees.map((k) => { const a = studentAttendance(db, k); return (
              <div key={k.id} className="list-row"><Avatar name={k.name} size="sm" /><div className="grow"><div className="small bold">{k.name}</div><div className="tiny muted">{sectionLabel(k.section)} · {k.phone.replace(/(\d{5})(\d+)/, '$1 $2')}</div></div>
                {a.pct < 80 ? <span className="badge warn" title="Chronic absentee">{a.pct.toFixed(0)}%</span> : <span className="badge ok"><MessageCircle size={11} />Sent</span>}</div>) })}
          </div>
        </div>
      </div>
    </>
  )
}

function Report() {
  const db = useDB(); const user = useSession(); const me = myStaff(db, user)
  const secs = user.role === 'teacher' ? db.sections.filter((s) => s.classTeacher === me?.id) : db.sections
  const [sec, setSec] = useState(secs[0].id)
  const kids = sectionStudents(db, sec).map((k) => ({ k, a: studentAttendance(db, k) }))
  const days = db.days
  const exportCsv = () => {
    const rows = [['Roll', 'Name', 'Adm No', ...days, 'Present %'], ...kids.map(({ k, a }) => [k.roll, k.name, k.admNo, ...a.hist.map((h) => h.s || ''), a.pct.toFixed(1)])]
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' }))
    Object.assign(document.createElement('a'), { href: url, download: `attendance-${sec}.csv` }).click()
  }
  const secAvg = secs.map((s) => { const ps = db.days.map((d) => dayStats(db, d, [s.id])).filter((x) => x.total); return { s, v: ps.reduce((a, b) => a + b.pct, 0) / (ps.length || 1) } })
  return (
    <>
      {secs.length > 1 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-head"><h3>Section averages, last {db.days.length} school days</h3></div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px,1fr))', gap: 10 }}>
            {secAvg.map(({ s, v }) => <button key={s.id} onClick={() => setSec(s.id)} className={`chip ${sec === s.id ? 'on' : ''}`} style={{ justifyContent: 'space-between' }}>{s.label}<b>{v.toFixed(1)}%</b></button>)}
          </div>
        </div>
      )}
      <div className="row between" style={{ marginBottom: 12 }}><h2>{sectionLabel(sec)} register</h2><button className="btn sm" onClick={exportCsv}><Download size={14} />Export CSV</button></div>
      <div className="legend" style={{ marginBottom: 12 }}>{Object.entries(STATUS).map(([k, v]) => <span key={k}><i style={{ background: STATUS_COLOR[k] }} />{v}</span>)}<span><i style={{ background: '#EBEBEB' }} />Not marked</span></div>
      <div className="table-wrap">
        <table className="t"><thead><tr><th>Roll</th><th>Student</th><th>Last {db.days.length} days</th><th className="r">Absent</th><th className="r">Present %</th></tr></thead>
          <tbody>{kids.map(({ k, a }) => (
            <tr key={k.id}><td className="muted">{k.roll}</td><td className="bold" style={{ whiteSpace: 'nowrap' }}>{k.name}</td>
              <td><div style={{ display: 'flex', gap: 2 }}>{a.hist.map((h) => <i key={h.d} title={`${fmtDate(h.d)}: ${STATUS[h.s] || 'Not marked'}`} style={{ width: 6, height: 18, borderRadius: 2, background: h.s ? (h.s === 'P' ? '#B7E1B9' : STATUS_COLOR[h.s]) : '#EBEBEB' }} />)}</div></td>
              <td className="r num">{a.absent}</td><td className="r"><span className={`badge ${a.pct < 75 ? 'warn' : a.pct < 85 ? 'amber' : 'ok'}`}>{a.pct.toFixed(1)}%</span></td></tr>))}
          </tbody></table>
      </div>
    </>
  )
}

function StaffAtt() {
  const db = useDB(); const user = useSession(); const today = todayISO(); const rec = db.staffAttendance[today] || {}
  const edit = can(user, 'staff', 'edit')
  const set = (id, st) => update((d) => { (d.staffAttendance[today] ||= {})[id] = st }, { actor: user.name, action: `set ${staffById(db, id).name} as ${STATUS[st]} today`, entity: 'staff_attendance' })
  const counts = Object.values(rec).reduce((a, s) => ((a[s] = (a[s] || 0) + 1), a), {})
  return (
    <>
      <div className="banner info" style={{ marginBottom: 16 }}><span className="small">In the mobile app, staff check in with a selfie inside the school geofence (or via a biometric device). Here, admins can correct entries. <b>Absences feed straight into payroll as loss of pay.</b></span></div>
      <div className="row" style={{ marginBottom: 16 }}>{Object.entries(STATUS).map(([k, v]) => <span key={k} className="badge" style={{ color: STATUS_COLOR[k] }}>{v}: {counts[k] || 0}</span>)}</div>
      <div className="table-wrap"><table className="t"><thead><tr><th>Staff</th><th>Role</th><th>Check-in</th><th>Status today</th></tr></thead>
        <tbody>{db.staff.map((s, i) => { const st = rec[s.id] || 'P'; return (
          <tr key={s.id}><td><div className="row"><Avatar name={s.name} size="sm" /><b>{s.name}</b></div></td><td className="muted">{s.role}{s.subject ? ` · ${s.subject}` : ''}</td>
            <td className="small muted">{st === 'A' ? '—' : `${st === 'L' ? '9:0' + (i % 9) : '8:' + (20 + (i % 25))} am · ${i % 3 ? 'App (geofence)' : 'Biometric'}`}</td>
            <td>{edit ? <div className="chips">{['P', 'L', 'H', 'A'].map((k) => <button key={k} className={`chip ${st === k ? 'on' : ''}`} style={{ height: 30, padding: '0 10px' }} onClick={() => set(s.id, k)}>{STATUS[k]}</button>)}</div> : <span className="badge">{STATUS[st]}</span>}</td></tr>) })}
        </tbody></table></div>
    </>
  )
}

function ParentView() {
  const db = useDB(); const user = useSession(); const c = myChild(db, user); const a = studentAttendance(db, c)
  const months = {}; a.hist.forEach((h) => (months[h.d.slice(0, 7)] ||= []).push(h))
  return (
    <>
      <PageHead title={`${c.name.split(' ')[0]}’s attendance`} sub={`${sectionLabel(c.section)} · last ${a.days} school days`} />
      <div className="grid g3" style={{ marginBottom: 20 }}><Stat label="Present" value={`${a.pct.toFixed(1)}%`} sub="School minimum is 75%" /><Stat label="Absent days" value={a.absent} /><Stat label="Late arrivals" value={a.late} /></div>
      <div className="grid g3">
        {Object.entries(months).map(([m, hs]) => (
          <div key={m} className="card"><h3 style={{ marginBottom: 12 }}>{new Date(m + '-15').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h3>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
              {hs.map((h) => <div key={h.d} title={STATUS[h.s] || 'Not marked'} style={{ aspectRatio: '1', borderRadius: 8, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 600, background: h.s === 'A' ? 'var(--warn)' : h.s === 'L' ? 'var(--amber)' : h.s ? 'var(--ok-soft)' : 'var(--bg-2)', color: h.s === 'A' || h.s === 'L' ? '#fff' : 'var(--ink)' }}>{+h.d.slice(8)}</div>)}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
