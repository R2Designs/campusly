import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Phone, Bus, Droplet, Plus, Upload } from 'lucide-react'
import { useDB, update } from '../lib/store.js'
import { useSession, can } from '../lib/auth.js'
import { sectionLabel, studentAttendance, staffById, myStaff, STATUS_COLOR } from '../lib/derive.js'
import { fmtDate, inr } from '../lib/format.js'
import { Avatar, Drawer, Modal, PageHead, Stat, toast } from '../components/ui.jsx'

export default function Students() {
  const db = useDB(); const user = useSession(); const [sp, setSp] = useSearchParams()
  const me = myStaff(db, user)
  const scope = user.role === 'teacher' ? db.sections.filter((s) => s.classTeacher === me?.id).map((s) => s.id) : null
  const [q, setQ] = useState(''); const [grade, setGrade] = useState('all'); const [risk, setRisk] = useState(false); const [add, setAdd] = useState(false)
  const list = useMemo(() => db.students.filter((s) => (!scope || scope.includes(s.section)) && (grade === 'all' || s.section === grade) && (!q || (s.name + s.admNo + s.guardian + s.phone).toLowerCase().includes(q.toLowerCase())))
    .map((s) => ({ s, a: studentAttendance(db, s) })).filter((x) => !risk || x.a.pct < 80), [db, q, grade, risk, scope])
  const open = sp.get('id') && db.students.find((s) => s.id === sp.get('id'))
  const boys = list.filter((x) => x.s.gender === 'M').length
  return (
    <>
      <PageHead title="Students" sub={`${list.length} students${scope ? ' in your class' : ` · ${db.sections.length} sections · ${db.school.year}`}`}>
        {can(user, 'students', 'edit') && <><button className="btn" onClick={() => toast('CSV import arrives in Phase 2 (bulk upload with column mapping)')}><Upload size={16} />Import CSV</button><button className="btn dark" onClick={() => setAdd(true)}><Plus size={16} />Add student</button></>}
      </PageHead>
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="Enrolled" value={list.length} sub={`${boys} boys · ${list.length - boys} girls`} />
        <Stat label="Avg attendance" value={`${(list.reduce((a, x) => a + x.a.pct, 0) / (list.length || 1)).toFixed(1)}%`} />
        <Stat label="At risk (<80%)" value={list.filter((x) => x.a.pct < 80).length} sub="Flagged for counselling" />
        <Stat label="Use school transport" value={list.filter((x) => x.s.route !== '—').length} />
      </div>
      <div className="row wrap" style={{ marginBottom: 16 }}>
        <input className="input" style={{ maxWidth: 320 }} placeholder="Search name, admission no., parent, phone" value={q} onChange={(e) => setQ(e.target.value)} />
        {!scope && <select className="select" style={{ width: 160 }} value={grade} onChange={(e) => setGrade(e.target.value)}><option value="all">All sections</option>{db.sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>}
        <button className={`chip ${risk ? 'on' : ''}`} onClick={() => setRisk(!risk)}>Attendance below 80%</button>
      </div>
      <div className="table-wrap">
        <table className="t"><thead><tr><th>Student</th><th>Class</th><th>Adm. no</th><th>Parent</th><th>Phone</th><th className="r">Attendance</th></tr></thead>
          <tbody>{list.slice(0, 300).map(({ s, a }) => (
            <tr key={s.id} className="click" onClick={() => setSp({ id: s.id })}>
              <td><div className="row"><Avatar name={s.name} size="sm" /><b>{s.name}</b></div></td><td>{sectionLabel(s.section)} · {s.roll}</td><td className="muted">{s.admNo}</td><td>{s.guardian}</td><td className="muted num">{s.phone}</td>
              <td className="r"><span className={`badge ${a.pct < 75 ? 'warn' : a.pct < 85 ? 'amber' : 'ok'}`}>{a.pct.toFixed(0)}%</span></td></tr>))}
          </tbody></table>
      </div>
      {list.length > 300 && <p className="small muted">Showing 300 of {list.length}. Refine with search or section filter.</p>}
      {open && <Profile s={open} onClose={() => setSp({})} />}
      {add && <AddStudent onClose={() => setAdd(false)} />}
    </>
  )
}

function Profile({ s, onClose }) {
  const db = useDB(); const user = useSession(); const a = studentAttendance(db, s)
  const inv = db.invoices.filter((i) => i.studentId === s.id); const due = inv.reduce((x, i) => x + i.amount - i.discount - i.paid, 0)
  const sec = db.sections.find((x) => x.id === s.section)
  return (
    <Drawer onClose={onClose}>
      <div style={{ padding: '0 28px 28px' }}>
        <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 8 }}><Avatar name={s.name} size="lg" /><h2>{s.name}</h2><div className="muted">{sectionLabel(s.section)} · Roll {s.roll} · {s.admNo}</div></div>
        <div className="grid g3" style={{ gap: 10, marginTop: 20 }}>
          <div className="card flat" style={{ padding: 14, textAlign: 'center' }}><div className="bold">{a.pct.toFixed(1)}%</div><div className="tiny muted">Attendance</div></div>
          <div className="card flat" style={{ padding: 14, textAlign: 'center' }}><div className="bold">{due > 0 ? inr(due) : 'Paid'}</div><div className="tiny muted">Fees due</div></div>
          <div className="card flat" style={{ padding: 14, textAlign: 'center' }}><div className="bold">{a.absent}</div><div className="tiny muted">Absences</div></div>
        </div>
        <hr className="divider" />
        <h3 style={{ marginBottom: 10 }}>Details</h3>
        {[['Date of birth', fmtDate(s.dob, { day: 'numeric', month: 'long', year: 'numeric' })], ['Gender', s.gender === 'F' ? 'Female' : 'Male'], ['Parent / guardian', s.guardian], ['Class teacher', staffById(db, sec.classTeacher)?.name]].map(([k, v]) => <div key={k} className="list-row small"><span className="muted grow">{k}</span><b>{v}</b></div>)}
        <div className="list-row small"><Phone size={14} /><span className="grow">{s.phone}</span><a className="btn sm" href={`https://wa.me/91${s.phone}`} target="_blank" rel="noreferrer">WhatsApp</a></div>
        <div className="list-row small"><Bus size={14} /><span className="grow">{s.route === '—' ? 'Own transport' : s.route}</span></div>
        <div className="list-row small"><Droplet size={14} /><span className="grow">Blood group {s.blood}</span></div>
        <hr className="divider" />
        <h3 style={{ marginBottom: 10 }}>Attendance, last {a.days} days</h3>
        <div className="heat">{a.hist.map((h) => <i key={h.d} title={h.d} style={{ background: h.s ? (h.s === 'P' ? '#B7E1B9' : STATUS_COLOR[h.s]) : '#EBEBEB' }} />)}</div>
        <hr className="divider" />
        <h3 style={{ marginBottom: 10 }}>Results</h3>
        {db.exams.map((e) => { const m = db.marks[e.id][s.id]; const t = Object.values(m).reduce((x, y) => x + y, 0); return <div key={e.id} className="list-row small"><span className="grow">{e.name}</span><b>{t}/{e.max * 5}</b><span className="badge">{Math.round((t / (e.max * 5)) * 100)}%</span></div> })}
        {can(user, 'fees') && <><hr className="divider" /><h3 style={{ marginBottom: 10 }}>Fees</h3>{inv.map((i) => <div key={i.id} className="list-row small"><span className="grow">{db.terms.find((t) => t.id === i.term).name}</span><span className="num">{inr(i.amount - i.discount)}</span><span className={`badge ${i.paid >= i.amount - i.discount ? 'ok' : 'warn'}`}>{i.paid >= i.amount - i.discount ? 'Paid' : `Due ${inr(i.amount - i.discount - i.paid)}`}</span></div>)}</>}
      </div>
    </Drawer>
  )
}

function AddStudent({ onClose }) {
  const db = useDB(); const user = useSession()
  const [f, setF] = useState({ name: '', section: '1A', guardian: '', phone: '', gender: 'F', dob: '2018-06-01', route: '—' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    if (!f.name || !f.guardian || !/^\d{10}$/.test(f.phone)) return toast('Fill name, parent and a 10-digit phone')
    update((d) => {
      const n = Math.max(...d.students.map((s) => +s.admNo.slice(3))) + 1
      const roll = d.students.filter((s) => s.section === f.section).length + 1
      const st = { ...f, id: `ST${n}`, admNo: `GPS${n}`, grade: +f.section.slice(0, -1), roll, blood: 'O+', risk: false }
      d.students = [...d.students, st]
      d.terms.forEach((t) => d.invoices.push({ id: `INV${n}${t.id}`, studentId: st.id, term: t.id, due: t.due, amount: (st.grade <= 5 ? 14000 : st.grade <= 8 ? 17000 : 20000) + (f.route !== '—' ? 3500 : 0), discount: 0, paid: 0 }))
      const r = d.attendance[d.days[d.days.length - 1]]?.[f.section]; if (r) r.marks += 'P'
    }, { actor: user.name, action: `admitted ${f.name} to ${sectionLabel(f.section)} (fee invoices auto-created)`, entity: 'student' })
    toast(`${f.name} added · 3 term invoices created`); onClose()
  }
  return (
    <Modal title="Add student" onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Add student</button></>}>
      <div className="grid g2" style={{ gap: 14 }}>
        <div className="field" style={{ gridColumn: '1/-1' }}><label>Full name</label><input className="input" value={f.name} onChange={set('name')} /></div>
        <div className="field"><label>Section</label><select className="select" value={f.section} onChange={set('section')}>{db.sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
        <div className="field"><label>Gender</label><select className="select" value={f.gender} onChange={set('gender')}><option value="F">Female</option><option value="M">Male</option></select></div>
        <div className="field"><label>Date of birth</label><input type="date" className="input" value={f.dob} onChange={set('dob')} /></div>
        <div className="field"><label>Transport</label><select className="select" value={f.route} onChange={set('route')}>{['—', 'Route 1 · Indiranagar', 'Route 2 · Koramangala', 'Route 3 · HSR Layout', 'Route 4 · Whitefield'].map((r) => <option key={r}>{r}</option>)}</select></div>
        <div className="field"><label>Parent / guardian</label><input className="input" value={f.guardian} onChange={set('guardian')} /></div>
        <div className="field"><label>Parent phone (WhatsApp)</label><input className="input" value={f.phone} onChange={set('phone')} maxLength={10} /></div>
      </div>
      <p className="small muted" style={{ marginTop: 14 }}>Fee invoices for all three terms are created automatically, and the parent gets an app invite on WhatsApp (Phase 2).</p>
    </Modal>
  )
}
