import { useState } from 'react'
import { Printer, Trophy } from 'lucide-react'
import { useDB, update } from '../lib/store.js'
import { useSession, can } from '../lib/auth.js'
import { myStaff, myChild, sectionStudents, sectionLabel, staffById, studentAttendance } from '../lib/derive.js'
import { Avatar, Chips, Columns, Modal, PageHead, Stat, toast } from '../components/ui.jsx'
import { Logo } from '../components/Layout.jsx'

const grade = (p) => (p >= 91 ? 'A1' : p >= 81 ? 'A2' : p >= 71 ? 'B1' : p >= 61 ? 'B2' : p >= 51 ? 'C1' : p >= 41 ? 'C2' : p >= 33 ? 'D' : 'E')

export default function Exams() {
  const db = useDB(); const user = useSession(); const child = myChild(db, user); const me = myStaff(db, user)
  if (child) return <><PageHead title="Report card" sub={`${child.name} · ${sectionLabel(child.section)}`} /><ReportCard db={db} s={child} /></>
  const secs = user.role === 'teacher' ? db.sections.filter((s) => s.classTeacher === me?.id) : db.sections
  const [sec, setSec] = useState(secs[0].id); const [ex, setEx] = useState(db.exams[db.exams.length - 1].id); const [rc, setRc] = useState(null)
  const exam = db.exams.find((e) => e.id === ex); const kids = sectionStudents(db, sec); const edit = can(user, 'exams', 'edit')
  const total = (id) => Object.values(db.marks[ex][id] || {}).reduce((a, b) => a + b, 0)
  const max = exam.max * db.examSubjects.length
  const ranked = [...kids].sort((a, b) => total(b.id) - total(a.id))
  const avg = kids.reduce((a, k) => a + total(k.id), 0) / (kids.length || 1)
  const subjAvg = db.examSubjects.map((s) => ({ l: s.split(' ')[0], full: s, v: Math.round((kids.reduce((a, k) => a + (db.marks[ex][k.id]?.[s] || 0), 0) / (kids.length || 1) / exam.max) * 100) }))
  const setMark = (sid, subj, v) => { const n = Math.max(0, Math.min(exam.max, +v || 0)); update((d) => { d.marks[ex][sid][subj] = n }) }
  return (
    <>
      <PageHead title="Exams & results" sub="Enter marks once; report cards and analysis are generated automatically.">
        <select className="select" style={{ width: 150 }} value={sec} onChange={(e) => setSec(e.target.value)}>{secs.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
      </PageHead>
      <Chips options={db.exams.map((e) => [e.id, `${e.name} · /${e.max}`])} value={ex} onChange={setEx} />
      <div className="grid g4" style={{ margin: '20px 0' }}>
        <Stat label="Class average" value={`${Math.round((avg / max) * 100)}%`} />
        <Stat label="Topper" value={ranked[0]?.name.split(' ')[0]} sub={`${total(ranked[0]?.id)}/${max}`} icon={<Trophy size={18} color="#B35C00" />} />
        <Stat label="Below 40%" value={kids.filter((k) => total(k.id) / max < 0.4).length} sub="Need remedial support" />
        <div className="card"><div className="small muted" style={{ marginBottom: 8 }}>Subject averages</div><Columns data={subjAvg} height={70} max={100} fmt={(v) => v + '%'} color="var(--teal)" /></div>
      </div>
      <div className="table-wrap"><table className="t"><thead><tr><th>Roll</th><th>Student</th>{db.examSubjects.map((s) => <th key={s} className="r">{s}</th>)}<th className="r">Total</th><th className="r">Grade</th><th /></tr></thead>
        <tbody>{kids.map((k) => { const t = total(k.id); return (
          <tr key={k.id}><td className="muted">{k.roll}</td><td className="bold" style={{ whiteSpace: 'nowrap' }}>{k.name}</td>
            {db.examSubjects.map((s) => <td key={s} className="r">{edit ? <input className="input num" style={{ width: 60, height: 32, textAlign: 'right', padding: '0 8px' }} value={db.marks[ex][k.id]?.[s] ?? ''} onChange={(e) => setMark(k.id, s, e.target.value)} /> : db.marks[ex][k.id]?.[s]}</td>)}
            <td className="r bold num">{t}</td><td className="r"><span className="badge">{grade((t / max) * 100)}</span></td><td><button className="btn sm" onClick={() => setRc(k)}>Report</button></td></tr>) })}</tbody></table></div>
      {edit && <p className="small muted">Marks save automatically as you type. Each change is recorded in the audit log in Phase 2.</p>}
      {rc && <Modal wide title="Report card" onClose={() => setRc(null)} foot={<><span className="small muted">Shared with the parent app when results are published</span><button className="btn dark" onClick={() => window.print()}><Printer size={16} />Print / PDF</button></>}><ReportCard db={db} s={rc} /></Modal>}
    </>
  )
}

function ReportCard({ db, s }) {
  const a = studentAttendance(db, s); const sec = db.sections.find((x) => x.id === s.section)
  return (
    <div className="card" style={{ maxWidth: 820 }}>
      <div className="row between"><div className="row" style={{ color: 'var(--brand)' }}><Logo /><div><div className="bold" style={{ color: 'var(--ink)' }}>{db.school.name}</div><div className="tiny muted">{db.school.board} · {db.school.city} · {db.school.year}</div></div></div><Avatar name={s.name} /></div>
      <hr className="divider" />
      <div className="grid g3 small" style={{ gap: 8 }}><div><span className="muted">Student</span><br /><b>{s.name}</b></div><div><span className="muted">Class</span><br /><b>{sectionLabel(s.section)} · Roll {s.roll}</b></div><div><span className="muted">Attendance</span><br /><b>{a.pct.toFixed(1)}% ({a.days - a.absent}/{a.days})</b></div></div>
      <div className="table-wrap" style={{ marginTop: 20 }}><table className="t"><thead><tr><th>Subject</th>{db.exams.map((e) => <th key={e.id} className="r">{e.name} <span className="faint">/{e.max}</span></th>)}<th className="r">Overall</th><th className="r">Grade</th></tr></thead>
        <tbody>{db.examSubjects.map((sub) => { const got = db.exams.reduce((x, e) => x + (db.marks[e.id][s.id]?.[sub] || 0), 0); const mx = db.exams.reduce((x, e) => x + e.max, 0); return (
          <tr key={sub}><td className="bold">{sub}</td>{db.exams.map((e) => <td key={e.id} className="r num">{db.marks[e.id][s.id]?.[sub]}</td>)}<td className="r num">{Math.round((got / mx) * 100)}%</td><td className="r"><span className="badge">{grade((got / mx) * 100)}</span></td></tr>) })}</tbody></table></div>
      <div className="banner" style={{ marginTop: 16 }}><span className="small"><b>Class teacher’s remark:</b> {s.name.split(' ')[0]} is attentive in class and participates well. Keep practising maths word problems. · <i>{staffById(db, sec.classTeacher)?.name}</i></span></div>
    </div>
  )
}
