import { useState } from 'react'
import { MessageCircle, Smartphone, Mail, Bell, Send, Megaphone } from 'lucide-react'
import { useDB, update } from '../lib/store.js'
import { useSession, can } from '../lib/auth.js'
import { myStaff, sectionStudents, staffById } from '../lib/derive.js'
import { fmtDate, fmtTime, inr } from '../lib/format.js'
import { Chips, PageHead, Stat, toast } from '../components/ui.jsx'

const CH = { WhatsApp: { icon: MessageCircle, color: '#25D366', cost: 0.35 }, SMS: { icon: Smartphone, color: '#0A66C2', cost: 0.2 }, Email: { icon: Mail, color: '#7B61FF', cost: 0 }, 'In-app': { icon: Bell, color: '#FF385C', cost: 0 } }
const TEMPLATES = [['Holiday notice', 'Dear parent, school will remain closed on {date} on account of {reason}.'], ['PTM invite', 'Dear parent, you are invited to the parent-teacher meeting on {date} at {time}.'], ['Fee reminder', 'Dear parent, the fee for {child} is due on {date}. Pay instantly by UPI: {pay_link}'], ['Exam schedule', 'Dear parent, {exam} begins on {date}. The timetable is available in the Campusly app.']]

export default function Messages() {
  const db = useDB(); const user = useSession()
  if (!can(user, 'messages', 'edit')) return <Inbox />
  const me = myStaff(db, user)
  const audiences = user.role === 'teacher' ? db.sections.filter((s) => s.classTeacher === me?.id).map((s) => [`sec:${s.id}`, `Parents · ${s.label}`, sectionStudents(db, s.id).length])
    : [['all-parents', 'All parents', db.students.length], ['all-staff', 'All staff', db.staff.length], ...[1, 5, 10].map((g) => [`grade:${g}`, `Parents · Class ${g}`, db.students.filter((s) => s.grade === g).length]), ['transport', 'Transport users', db.students.filter((s) => s.route !== '—').length]]
  const [aud, setAud] = useState(audiences[0][0]); const [ch, setCh] = useState('WhatsApp'); const [body, setBody] = useState(''); const [notice, setNotice] = useState(false); const [title, setTitle] = useState('')
  const a = audiences.find((x) => x[0] === aud)
  const send = () => {
    if (!body.trim()) return toast('Write a message first')
    update((d) => { d.messages.unshift({ id: 'M' + Date.now(), channel: ch, audience: a[1], body, recipients: a[2], delivered: a[2], read: 0, at: new Date().toISOString(), by: user.name }); if (notice) d.announcements.unshift({ id: 'A' + Date.now(), title: title || body.slice(0, 40), body, date: new Date().toISOString().slice(0, 10), audience: a[1] }) }, { actor: user.name, action: `sent a ${ch} message to ${a[1]} (${a[2]})`, entity: 'message' })
    toast(`Sent to ${a[2]} recipients via ${ch}`); setBody(''); setTitle('')
  }
  const sent = db.messages.reduce((x, m) => x + m.recipients, 0); const wa = db.messages.filter((m) => m.channel === 'WhatsApp')
  return (
    <>
      <PageHead title="Messages" sub="One composer for WhatsApp, SMS, email and in-app push, with delivery tracking." />
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="Messages sent" value={sent.toLocaleString('en-IN')} sub={`${db.messages.length} campaigns`} />
        <Stat label="WhatsApp read rate" value={`${Math.round((wa.reduce((x, m) => x + (m.read || 0), 0) / (wa.reduce((x, m) => x + m.recipients, 0) || 1)) * 100)}%`} />
        <Stat label="Est. messaging cost" value={inr(db.messages.reduce((x, m) => x + m.recipients * CH[m.channel].cost, 0))} sub="At Meta / DLT cost, no markup" />
        <Stat label="Notices live" value={db.announcements.length} />
      </div>
      <div className="grid g-2-1">
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>New message</h3>
          <div className="field"><label>To</label><select className="select" value={aud} onChange={(e) => setAud(e.target.value)}>{audiences.map(([k, l, n]) => <option key={k} value={k}>{l} ({n})</option>)}</select></div>
          <div className="field" style={{ marginTop: 14 }}><label>Channel</label><Chips options={Object.keys(CH).map((k) => [k, k])} value={ch} onChange={setCh} /></div>
          <div className="field" style={{ marginTop: 14 }}><label>Templates</label><div className="chips">{TEMPLATES.map(([n, t]) => <button key={n} className="chip" onClick={() => setBody(t)}>{n}</button>)}</div></div>
          <div className="field" style={{ marginTop: 14 }}><label>Message</label><textarea className="input" rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Type your message. Use {child} to personalise." /></div>
          <label className="row small" style={{ marginTop: 12, gap: 8 }}><input type="checkbox" checked={notice} onChange={(e) => setNotice(e.target.checked)} />Also pin as a notice on the notice board</label>
          {notice && <input className="input" style={{ marginTop: 8 }} placeholder="Notice title" value={title} onChange={(e) => setTitle(e.target.value)} />}
          <div className="row between" style={{ marginTop: 18 }}><span className="small muted">{a[2]} recipients · est. {inr(a[2] * CH[ch].cost)}</span><button className="btn primary" onClick={send}><Send size={16} />Send</button></div>
        </div>
        <div className="card flat">
          <div className="small bold muted" style={{ marginBottom: 10 }}>PREVIEW · {ch.toUpperCase()}</div>
          <div style={{ background: ch === 'WhatsApp' ? '#E5DDD5' : '#fff', borderRadius: 12, padding: 16, minHeight: 160 }}>
            <div style={{ background: ch === 'WhatsApp' ? '#DCF8C6' : 'var(--bg-2)', borderRadius: 10, padding: '10px 12px', maxWidth: '90%', fontSize: 13, whiteSpace: 'pre-wrap', boxShadow: '0 1px 1px rgba(0,0,0,.1)' }}>
              <b style={{ display: 'block', marginBottom: 4 }}>{db.school.name}</b>{(body || 'Your message appears here…').replace('{child}', 'Aanya')}<div className="tiny faint" style={{ textAlign: 'right', marginTop: 4 }}>{fmtTime(new Date())} ✓✓</div>
            </div>
          </div>
        </div>
      </div>
      <h2 style={{ margin: '32px 0 16px' }}>Sent</h2>
      <div className="table-wrap"><table className="t"><thead><tr><th>Channel</th><th>Audience</th><th>Message</th><th className="r">Delivered</th><th className="r">Read</th><th>When</th></tr></thead>
        <tbody>{db.messages.map((m) => { const C = CH[m.channel]; return <tr key={m.id}><td><span className="row" style={{ gap: 6 }}><C.icon size={16} color={C.color} />{m.channel}</span></td><td className="bold">{m.audience}</td><td className="muted small" style={{ maxWidth: 360 }}>{m.body}</td><td className="r num">{m.delivered}/{m.recipients}</td><td className="r num">{m.read ?? '—'}</td><td className="small muted" style={{ whiteSpace: 'nowrap' }}>{fmtDate(m.at)} · {fmtTime(m.at)}</td></tr> })}</tbody></table></div>
    </>
  )
}

function Inbox() {
  const db = useDB()
  return (
    <>
      <PageHead title="Notices & messages" sub="Everything the school has sent you" />
      <div className="col" style={{ maxWidth: 720 }}>
        {db.announcements.map((a) => <div key={a.id} className="card"><div className="row"><Megaphone size={18} color="var(--brand)" /><h3 className="grow">{a.title}</h3><span className="small muted">{fmtDate(a.date)}</span></div><p className="muted" style={{ marginBottom: 0 }}>{a.body}</p></div>)}
        {db.messages.filter((m) => m.audience.includes('Parents') || m.audience.includes('parent')).slice(0, 10).map((m) => <div key={m.id} className="card"><div className="row"><MessageCircle size={18} color="#25D366" /><b className="grow">{m.channel}</b><span className="small muted">{fmtDate(m.at)}</span></div><p className="muted" style={{ marginBottom: 0 }}>{m.body.replace('{child}', 'Aanya')}</p></div>)}
      </div>
    </>
  )
}
