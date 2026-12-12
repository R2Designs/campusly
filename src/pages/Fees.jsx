import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Send, Printer, Smartphone, CheckCircle2 } from 'lucide-react'
import { useDB, update } from '../lib/store.js'
import { useSession, can } from '../lib/auth.js'
import { feeSummary, sectionLabel, studentById, myChild } from '../lib/derive.js'
import { fmtDate, inr, inrShort, todayISO } from '../lib/format.js'
import { Avatar, Bar, Modal, PageHead, Stat, Tabs, toast, Chips } from '../components/ui.jsx'
import { Logo } from '../components/Layout.jsx'

const netDue = (i) => i.amount - i.discount - i.paid

export default function Fees() {
  const user = useSession(); const [sp, setSp] = useSearchParams()
  if (user.role === 'parent') return <ParentFees />
  const tab = sp.get('tab') || 'overview'
  const tabs = [['overview', 'Overview'], ['defaulters', 'Defaulters'], ...(can(user, 'fees', 'edit') ? [['collect', 'Collect fee']] : []), ['receipts', 'Receipts']]
  return (<><PageHead title="Fees" sub="Invoices are created at admission; parents pay by UPI in the app." /><Tabs tabs={tabs} value={tab} onChange={(t) => setSp({ tab: t })} />
    {tab === 'overview' && <Overview />}{tab === 'defaulters' && <Defaulters />}{tab === 'collect' && <Collect initial={sp.get('student')} />}{tab === 'receipts' && <Receipts />}</>)
}

function Overview() {
  const db = useDB(); const [term, setTerm] = useState('T3')
  const s = feeSummary(db, (i) => term === 'all' || i.term === term)
  const bySec = db.sections.map((sec) => { const ids = new Set(db.students.filter((x) => x.section === sec.id).map((x) => x.id)); return { sec, f: feeSummary(db, (i) => ids.has(i.studentId) && (term === 'all' || i.term === term)) } })
  return (
    <>
      <Chips options={[...db.terms.map((t) => [t.id, `${t.name} · due ${fmtDate(t.due)}`]), ['all', 'Full year']]} value={term} onChange={setTerm} />
      <div className="grid g4" style={{ margin: '20px 0' }}>
        <Stat label="Billed" value={inrShort(s.billed)} /><Stat label="Collected" value={inrShort(s.collected)} sub={`${s.pct.toFixed(1)}% collected`} />
        <Stat label="Outstanding" value={inrShort(s.due)} /><Stat label="Overdue students" value={s.defaulters} />
      </div>
      <div className="card"><div className="card-head"><h3>Collection by section</h3></div>
        <div className="grid g2" style={{ gap: '12px 40px' }}>{bySec.map(({ sec, f }) => <div key={sec.id} className="row small"><span style={{ width: 70 }} className="bold">{sec.label.replace('Class ', '')}</span><div className="grow"><Bar value={f.pct} color={f.pct < 75 ? 'var(--warn)' : 'var(--ok)'} /></div><span className="num" style={{ width: 150, textAlign: 'right' }}>{inrShort(f.collected)} / {inrShort(f.billed)}</span></div>)}</div>
      </div>
    </>
  )
}

function Defaulters() {
  const db = useDB(); const user = useSession(); const today = todayISO(); const [sel, setSel] = useState(new Set())
  const rows = useMemo(() => { const m = {}; db.invoices.forEach((i) => { if (netDue(i) > 0 && i.due < today) { (m[i.studentId] ||= { s: studentById(db, i.studentId), due: 0, terms: [] }).due += netDue(i); m[i.studentId].terms.push(i.term) } }); return Object.values(m).sort((a, b) => b.due - a.due) }, [db])
  const toggle = (id) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n) }
  const remind = () => { const n = sel.size || rows.length; update((d) => d.messages.unshift({ id: 'M' + Date.now(), channel: 'WhatsApp', audience: `Fee defaulters (${n})`, body: 'Dear parent, a fee payment of {amount} for {child} is overdue. Pay instantly by UPI: {pay_link}', recipients: n, delivered: n, read: 0, at: new Date().toISOString(), by: user.name }), { actor: user.name, action: `sent fee reminders to ${n} parents`, entity: 'fees' }); toast(`WhatsApp reminder with UPI pay link sent to ${n} parents`); setSel(new Set()) }
  return (
    <>
      <div className="row between" style={{ marginBottom: 16 }}><div className="muted">{rows.length} students · {inr(rows.reduce((a, r) => a + r.due, 0))} overdue</div>{can(user, 'messages', 'edit') && <button className="btn primary" onClick={remind}><Send size={16} />Remind {sel.size || 'all'} on WhatsApp</button>}</div>
      <div className="table-wrap"><table className="t"><thead><tr><th style={{ width: 30 }} /><th>Student</th><th>Class</th><th>Parent</th><th>Terms</th><th className="r">Overdue</th></tr></thead>
        <tbody>{rows.map(({ s, due, terms }) => <tr key={s.id}><td><input type="checkbox" checked={sel.has(s.id)} onChange={() => toggle(s.id)} /></td><td><div className="row"><Avatar name={s.name} size="sm" /><b>{s.name}</b></div></td><td>{sectionLabel(s.section)}</td><td className="muted">{s.guardian} · {s.phone}</td><td>{terms.map((t) => <span key={t} className="badge" style={{ marginRight: 4 }}>{t}</span>)}</td><td className="r bold num down">{inr(due)}</td></tr>)}</tbody></table></div>
    </>
  )
}

function Collect({ initial }) {
  const db = useDB(); const user = useSession(); const [q, setQ] = useState(''); const [stId, setStId] = useState(initial)
  const [mode, setMode] = useState('UPI'); const [receipt, setReceipt] = useState(null)
  const st = stId && studentById(db, stId); const inv = st ? db.invoices.filter((i) => i.studentId === st.id) : []
  const matches = q ? db.students.filter((s) => (s.name + s.admNo).toLowerCase().includes(q.toLowerCase())).slice(0, 8) : []
  const pay = (i) => {
    const amt = netDue(i); const id = `RCPT${String(db.payments.length + 1).padStart(5, '0')}`
    const p = { id, invoiceId: i.id, studentId: st.id, amount: amt, mode, date: todayISO() }
    update((d) => { d.invoices.find((x) => x.id === i.id).paid += amt; d.payments.unshift(p) }, { actor: user.name, action: `collected ${inr(amt)} (${mode}) from ${st.name}`, entity: 'fees' })
    setReceipt(p); toast(`${inr(amt)} received · receipt sent to parent on WhatsApp`)
  }
  return (
    <div className="grid g-2-1">
      <div>
        <input className="input" placeholder="Search student by name or admission no." value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 420 }} />
        {matches.length > 0 && <div className="card shadow" style={{ padding: 8, marginTop: 8, maxWidth: 420 }}>{matches.map((s) => <div key={s.id} className="search-item" onClick={() => { setStId(s.id); setQ('') }}><Avatar name={s.name} size="sm" /><div><b>{s.name}</b><div className="tiny muted">{sectionLabel(s.section)} · {s.admNo}</div></div></div>)}</div>}
        {st && <div className="card" style={{ marginTop: 20 }}>
          <div className="row" style={{ marginBottom: 16 }}><Avatar name={st.name} /><div><h3>{st.name}</h3><div className="small muted">{sectionLabel(st.section)} · {st.admNo} · {st.guardian}</div></div></div>
          <div className="small muted" style={{ marginBottom: 8 }}>Payment mode</div><Chips options={['UPI', 'Cash', 'Card', 'Cheque', 'Net banking'].map((x) => [x, x])} value={mode} onChange={setMode} />
          <div style={{ marginTop: 16 }}>{inv.map((i) => <div key={i.id} className="list-row"><div className="grow"><b>{db.terms.find((t) => t.id === i.term).name}</b><div className="tiny muted">Tuition{st.route !== '—' ? ' + transport' : ''}{i.discount ? ` · ${inr(i.discount)} sibling discount` : ''} · due {fmtDate(i.due)}</div></div><span className="num">{inr(i.amount - i.discount)}</span>{netDue(i) > 0 ? <button className="btn sm primary" onClick={() => pay(i)}>Collect {inr(netDue(i))}</button> : <span className="badge ok">Paid</span>}</div>)}</div>
        </div>}
      </div>
      <div className="card flat"><h3>Today’s counter</h3><div className="value" style={{ fontSize: 28, fontWeight: 700, margin: '8px 0' }}>{inr(db.payments.filter((p) => p.date === todayISO()).reduce((a, p) => a + p.amount, 0))}</div><div className="small muted">{db.payments.filter((p) => p.date === todayISO()).length} receipts today</div></div>
      {receipt && <ReceiptModal db={db} p={receipt} onClose={() => setReceipt(null)} />}
    </div>
  )
}

function ReceiptModal({ db, p, onClose }) {
  const s = studentById(db, p.studentId); const inv = db.invoices.find((i) => i.id === p.invoiceId)
  return (
    <Modal title="Receipt" onClose={onClose} foot={<><span /><button className="btn dark" onClick={() => window.print()}><Printer size={16} />Print</button></>}>
      <div className="row" style={{ color: 'var(--brand)' }}><Logo /><b style={{ color: 'var(--ink)' }}>{db.school.name}</b></div>
      <div className="col" style={{ alignItems: 'center', margin: '20px 0' }}><CheckCircle2 size={40} color="var(--ok)" /><h2>{inr(p.amount)}</h2><div className="muted">received via {p.mode}</div></div>
      {[['Receipt no.', p.id], ['Date', fmtDate(p.date, { day: 'numeric', month: 'long', year: 'numeric' })], ['Student', `${s.name} (${s.admNo})`], ['Class', sectionLabel(s.section)], ['For', db.terms.find((t) => t.id === inv?.term)?.name]].map(([k, v]) => <div key={k} className="list-row small"><span className="grow muted">{k}</span><b>{v}</b></div>)}
    </Modal>
  )
}

function Receipts() {
  const db = useDB(); const [r, setR] = useState(null)
  return (<><div className="table-wrap"><table className="t"><thead><tr><th>Receipt</th><th>Date</th><th>Student</th><th>Mode</th><th className="r">Amount</th></tr></thead>
    <tbody>{[...db.payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 150).map((p) => { const s = studentById(db, p.studentId); return <tr key={p.id} className="click" onClick={() => setR(p)}><td className="muted">{p.id}</td><td>{fmtDate(p.date)}</td><td><b>{s?.name}</b> <span className="muted small">{sectionLabel(s?.section || '1A')}</span></td><td><span className="badge">{p.mode}</span></td><td className="r num bold">{inr(p.amount)}</td></tr> })}</tbody></table></div>
    {r && <ReceiptModal db={db} p={r} onClose={() => setR(null)} />}</>)
}

function ParentFees() {
  const db = useDB(); const user = useSession(); const c = myChild(db, user)
  const inv = db.invoices.filter((i) => i.studentId === c.id); const [paying, setPaying] = useState(null); const [step, setStep] = useState(0)
  const confirm = () => {
    setStep(1)
    setTimeout(() => { const amt = netDue(paying); update((d) => { d.invoices.find((x) => x.id === paying.id).paid += amt; d.payments.unshift({ id: `RCPT${String(d.payments.length + 1).padStart(5, '0')}`, invoiceId: paying.id, studentId: c.id, amount: amt, mode: 'UPI', date: todayISO() }) }, { actor: user.name, action: `paid ${inr(amt)} online (UPI) for ${c.name}`, entity: 'fees' }); setStep(2) }, 1400)
  }
  return (
    <>
      <PageHead title="Fees" sub={`${c.name} · ${sectionLabel(c.section)} · ${db.school.year}`} />
      <div className="grid g3">{inv.map((i) => { const t = db.terms.find((x) => x.id === i.term); const due = netDue(i); return (
        <div key={i.id} className="card"><div className="row between"><h3>{t.name}</h3>{due > 0 ? <span className={`badge ${i.due < todayISO() ? 'warn' : 'amber'}`}>{i.due < todayISO() ? 'Overdue' : 'Due'}</span> : <span className="badge ok">Paid</span>}</div>
          <div style={{ fontSize: 28, fontWeight: 700, margin: '12px 0 4px' }}>{inr(i.amount - i.discount)}</div><div className="small muted">Due {fmtDate(t.due, { day: 'numeric', month: 'long' })}</div>
          {due > 0 && <button className="btn primary" style={{ width: '100%', marginTop: 16 }} onClick={() => { setPaying(i); setStep(0) }}><Smartphone size={16} />Pay {inr(due)} by UPI</button>}
        </div>) })}</div>
      {paying && <Modal title="Pay fees" onClose={() => setPaying(null)}>
        {step === 0 && <div className="col" style={{ alignItems: 'center', textAlign: 'center' }}><div className="small muted">Paying {db.school.name}</div><h1>{inr(netDue(paying))}</h1>
          <div className="chips" style={{ justifyContent: 'center' }}>{['GPay', 'PhonePe', 'Paytm', 'BHIM'].map((a) => <span key={a} className="chip">{a}</span>)}</div>
          <button className="btn primary lg" style={{ width: '100%' }} onClick={confirm}>Pay with UPI</button><div className="tiny faint">Demo checkout: no real money moves. Phase 2 uses the Razorpay/Cashfree test gateway.</div></div>}
        {step === 1 && <div className="empty">Waiting for UPI approval…</div>}
        {step === 2 && <div className="col" style={{ alignItems: 'center', textAlign: 'center' }}><CheckCircle2 size={48} color="var(--ok)" /><h2>Payment successful</h2><p className="muted">Receipt sent to your WhatsApp and email.</p><button className="btn dark" onClick={() => setPaying(null)}>Done</button></div>}
      </Modal>}
    </>
  )
}
