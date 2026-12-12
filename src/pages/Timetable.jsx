import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Sparkles, Check } from 'lucide-react'
import { useDB, update } from '../lib/store.js'
import { useSession, can } from '../lib/auth.js'
import { myStaff, myChild, staffById, sectionLabel } from '../lib/derive.js'
import { todayISO } from '../lib/format.js'
import { Avatar, PageHead, Tabs, toast } from '../components/ui.jsx'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const TIMES = ['8:30', '9:15', '10:00', '11:00', '11:45', '12:30', '1:45', '2:30']
const SUBJ_COLOR = { English: '#FFF0F3', Hindi: '#FFF4E5', Mathematics: '#EAF2FC', Science: '#E8F5E9', 'Social Studies': '#F3EEFF', Computer: '#E6F7F5', Kannada: '#FDF6E3', Art: '#FCE8F3', PE: '#EEF5E6' }
const todayIdx = () => Math.min(5, (new Date().getDay() + 6) % 7)

export default function Timetable() {
  const user = useSession(); const [sp, setSp] = useSearchParams()
  const leader = can(user, 'timetable', 'edit')
  const tab = leader ? sp.get('tab') || 'class' : 'class'
  return (<><PageHead title="Timetable" sub="Weekly schedule with one-click substitutions when a teacher is away." />
    {leader && <Tabs tabs={[['class', 'Class timetable'], ['subs', 'Today’s substitutions']]} value={tab} onChange={(t) => setSp({ tab: t })} />}
    {tab === 'class' ? <ClassTT /> : <Subs />}</>)
}

function ClassTT() {
  const db = useDB(); const user = useSession(); const me = myStaff(db, user); const child = myChild(db, user)
  const [view, setView] = useState(child ? child.section : user.role === 'teacher' ? 'me' : '5A')
  const subs = db.substitutions?.[todayISO()] || {}
  const grid = view === 'me' ? DAYS.map((_, di) => TIMES.map((_, p) => { const s = db.sections.find((x) => db.timetable[x.id][di][p]?.teacher === me?.id); return s ? { ...db.timetable[s.id][di][p], label: s.label } : null }))
    : db.timetable[view]
  return (
    <>
      {!child && <div className="row" style={{ marginBottom: 16 }}><select className="select" style={{ width: 200 }} value={view} onChange={(e) => setView(e.target.value)}>{me && <option value="me">My timetable</option>}{db.sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>}
      <div style={{ overflowX: 'auto' }}><div className="tt">
        <div />{TIMES.map((t, i) => <div key={i} className="h">P{i + 1}<div className="tiny faint">{t}</div></div>)}
        {DAYS.map((d, di) => [<div key={d} className="h" style={{ display: 'grid', placeItems: 'center', color: di === todayIdx() ? 'var(--brand)' : undefined }}>{d}</div>,
          ...grid[di].map((c, p) => { const sub = di === todayIdx() && view !== 'me' && subs[`${view}-${p}`]; return (
            <div key={d + p} className={`c ${sub ? 'sub' : ''}`} style={{ background: sub ? undefined : c ? SUBJ_COLOR[c.subject] : '#fff' }}>
              {c ? <><b>{c.subject}</b><span className="muted">{view === 'me' ? c.label : sub ? `Sub: ${staffById(db, sub).name}` : staffById(db, c.teacher)?.name}</span></> : <span className="faint">Free</span>}
            </div>) })])}
      </div></div>
    </>
  )
}

function Subs() {
  const db = useDB(); const user = useSession(); const today = todayISO(); const di = todayIdx()
  const absent = db.staff.filter((s) => s.role === 'Teacher' && db.staffAttendance[today]?.[s.id] === 'A')
  const subs = db.substitutions?.[today] || {}
  const busy = (tid, p, m = subs) => db.sections.some((s) => db.timetable[s.id][di][p]?.teacher === tid) || Object.entries(m).some(([k, v]) => v === tid && +k.split('-')[1] === p)
  const slots = []; absent.forEach((t) => db.sections.forEach((s) => db.timetable[s.id][di].forEach((c, p) => c?.teacher === t.id && slots.push({ t, s, p, subject: c.subject }))))
  const suggest = (slot, m = subs) => db.staff.filter((x) => x.role === 'Teacher' && db.staffAttendance[today]?.[x.id] !== 'A' && !busy(x.id, slot.p, m)).sort((a, b) => (b.subject === slot.subject) - (a.subject === slot.subject)).slice(0, 3)
  const assign = (slot, tid) => update((d) => { ((d.substitutions ||= {})[today] ||= {})[`${slot.s.id}-${slot.p}`] = tid }, { actor: user.name, action: `assigned ${staffById(db, tid).name} to cover ${slot.s.label} P${slot.p + 1}`, entity: 'timetable' })
  const autoAll = () => { const m = { ...subs }; let n = 0; slots.forEach((sl) => { const k = `${sl.s.id}-${sl.p}`; if (!m[k]) { const c = suggest(sl, m)[0]; if (c) { m[k] = c.id; n++ } } }); update((d) => { (d.substitutions ||= {})[today] = m }, { actor: user.name, action: `auto-assigned ${n} substitution periods`, entity: 'timetable' }); toast(`${n} periods covered · teachers notified in the app`) }
  if (!absent.length) return <div className="empty"><h3>No teachers absent today 🎉</h3></div>
  return (
    <>
      <div className="row between" style={{ marginBottom: 16 }}><div className="muted">{absent.map((a) => a.name).join(', ')} {absent.length > 1 ? 'are' : 'is'} absent · {slots.length} periods to cover</div><button className="btn primary" onClick={autoAll}><Sparkles size={16} />Auto-assign all</button></div>
      <div className="table-wrap"><table className="t"><thead><tr><th>Period</th><th>Class</th><th>Subject</th><th>Absent teacher</th><th>Cover</th></tr></thead>
        <tbody>{slots.sort((a, b) => a.p - b.p).map((sl) => { const cur = subs[`${sl.s.id}-${sl.p}`]; return (
          <tr key={sl.s.id + sl.p}><td><span className="badge">P{sl.p + 1} · {TIMES[sl.p]}</span></td><td className="bold">{sl.s.label}</td><td>{sl.subject}</td><td className="muted">{sl.t.name}</td>
            <td>{cur ? <span className="badge ok"><Check size={12} />{staffById(db, cur).name}</span> : <div className="chips">{suggest(sl).map((c) => <button key={c.id} className="chip" style={{ height: 32 }} onClick={() => assign(sl, c.id)}><Avatar name={c.name} size="sm" />{c.name.split(' ')[0]}{c.subject === sl.subject && <span className="badge ok tiny">{c.subject}</span>}</button>)}</div>}</td></tr>) })}</tbody></table></div>
    </>
  )
}
