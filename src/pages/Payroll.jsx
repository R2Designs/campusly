import { useMemo, useState } from 'react'
import { Download, Printer, Play, Info } from 'lucide-react'
import { useDB, update } from '../lib/store.js'
import { useSession, can } from '../lib/auth.js'
import { myStaff, staffById } from '../lib/derive.js'
import { computePayslip } from '../lib/payroll.js'
import { inr, inrShort, monthName } from '../lib/format.js'
import { Avatar, Modal, PageHead, Stat, toast } from '../components/ui.jsx'
import { Logo } from '../components/Layout.jsx'

export default function Payroll() {
  const db = useDB(); const user = useSession()
  const months = [...new Set(db.days.map((d) => d.slice(0, 7)))].filter((m) => db.days.filter((d) => d.startsWith(m)).length >= 15)
  const [month, setMonth] = useState(months.find((m) => !db.payrollRuns.some((r) => r.month === m)) || months[months.length - 1])
  const [slip, setSlip] = useState(null); const [confirm, setConfirm] = useState(false)
  const edit = can(user, 'payroll', 'edit'); const self = user.role === 'teacher' ? myStaff(db, user) : null
  const slips = useMemo(() => (self ? [self] : db.staff).map((s) => computePayslip(db, s, month)), [db, month, self])
  const run = db.payrollRuns.find((r) => r.month === month)
  const tot = (k) => slips.reduce((a, s) => a + s[k], 0)
  const process = () => {
    update((d) => { d.payrollRuns = [...d.payrollRuns.filter((r) => r.month !== month), { month, status: 'paid', processedAt: new Date().toISOString(), total: tot('net') }] }, { actor: user.name, action: `processed payroll for ${monthName(month)}: ${inr(tot('net'))} net to ${slips.length} staff`, entity: 'payroll' })
    setConfirm(false); toast(`Payroll processed · payslips sent to ${slips.length} staff`)
  }
  const bankFile = () => {
    const rows = [['Emp code', 'Name', 'Net pay', 'Narration'], ...slips.map((p) => { const s = staffById(db, p.staffId); return [s.id, s.name, p.net, `Salary ${month}`] })]
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' }))
    Object.assign(document.createElement('a'), { href: url, download: `bank-transfer-${month}.csv` }).click()
  }
  if (self) return (
    <>
      <PageHead title="My payslips" sub="Salary is calculated from your attendance and approved leave." />
      <div className="row" style={{ marginBottom: 16 }}>{months.map((m) => <button key={m} className={`chip ${m === month ? 'on' : ''}`} onClick={() => setMonth(m)}>{monthName(m)}</button>)}</div>
      <SlipBody db={db} p={slips[0]} month={month} />
    </>
  )
  return (
    <>
      <PageHead title="Payroll" sub="Attendance → loss of pay → PF / ESI / PT / TDS → payslips, in one run.">
        <select className="select" style={{ width: 200 }} value={month} onChange={(e) => setMonth(e.target.value)}>{months.map((m) => <option key={m} value={m}>{monthName(m)}{db.payrollRuns.some((r) => r.month === m) ? ' · paid' : ''}</option>)}</select>
        <button className="btn" onClick={bankFile}><Download size={16} />Bank file</button>
        {edit && <button className="btn primary" onClick={() => setConfirm(true)} disabled={!!run}><Play size={16} />{run ? 'Processed' : 'Run payroll'}</button>}
      </PageHead>
      {run ? <div className="banner" style={{ marginBottom: 20 }}><span className="badge ok">Paid</span>{monthName(month)} was processed on {new Date(run.processedAt).toLocaleDateString('en-IN')}.</div>
        : <div className="banner brand" style={{ marginBottom: 20 }}><Info size={18} color="var(--brand)" /><span className="small"><b>Draft.</b> Numbers update live as staff attendance or leave changes. Review, then run payroll to lock and send payslips.</span></div>}
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="Net payout" value={inrShort(tot('net'))} sub={`${slips.length} staff`} />
        <Stat label="Gross" value={inrShort(tot('gross'))} sub={`LOP deducted ${inr(tot('lopAmt'))}`} />
        <Stat label="Statutory (PF + ESI + PT)" value={inrShort(tot('pf') + tot('esi') + tot('pt'))} sub={`Employer PF ${inr(tot('employerPf'))}`} />
        <Stat label="TDS" value={inr(tot('tds'))} sub="New regime, 87A rebate applied" />
      </div>
      <div className="table-wrap"><table className="t"><thead><tr><th>Staff</th><th className="r">Gross</th><th className="r">Days</th><th className="r">LOP</th><th className="r">PF</th><th className="r">ESI</th><th className="r">PT</th><th className="r">TDS</th><th className="r">Net pay</th><th /></tr></thead>
        <tbody>{slips.map((p) => { const s = staffById(db, p.staffId); return (
          <tr key={p.staffId} className="click" onClick={() => setSlip(p)}>
            <td><div className="row"><Avatar name={s.name} size="sm" /><div><b>{s.name}</b><div className="tiny muted">{s.role}</div></div></div></td>
            <td className="r num">{inr(p.gross)}</td><td className="r num">{p.wd - p.unpaid}/{p.wd}</td>
            <td className="r num">{p.unpaid ? <span className="down">−{inr(p.lopAmt)} <span className="tiny">({p.unpaid}d)</span></span> : '—'}</td>
            <td className="r num">{inr(p.pf)}</td><td className="r num">{p.esi ? inr(p.esi) : '—'}</td><td className="r num">{inr(p.pt)}</td><td className="r num">{p.tds ? inr(p.tds) : '—'}</td>
            <td className="r num bold">{inr(p.net)}</td><td className="r"><button className="btn sm">Payslip</button></td></tr>) })}
        </tbody></table></div>
      {slip && <Modal wide title="Payslip" onClose={() => setSlip(null)} foot={<><span className="small muted">Delivered to the staff app & email on payroll run</span><button className="btn dark" onClick={() => window.print()}><Printer size={16} />Print / PDF</button></>}><SlipBody db={db} p={slip} month={month} /></Modal>}
      {confirm && <Modal title={`Run payroll · ${monthName(month)}`} onClose={() => setConfirm(false)} foot={<><button className="btn ghost" onClick={() => setConfirm(false)}>Cancel</button><button className="btn primary" onClick={process}>Confirm & send payslips</button></>}>
        <p>This locks attendance for {monthName(month)} and sends payslips to <b>{slips.length} staff</b>.</p>
        {[['Net payout', tot('net')], ['Employee PF', tot('pf')], ['Employer PF', tot('employerPf')], ['ESI (employee + employer)', tot('esi') + tot('employerEsi')], ['Professional tax', tot('pt')], ['TDS', tot('tds')]].map(([k, v]) => <div key={k} className="list-row"><span className="grow">{k}</span><b className="num">{inr(v)}</b></div>)}
      </Modal>}
    </>
  )
}

function SlipBody({ db, p, month }) {
  const s = staffById(db, p.staffId)
  return (
    <div className="card" style={{ maxWidth: 760 }}>
      <div className="row between"><div className="row" style={{ color: 'var(--brand)' }}><Logo /><div><div className="bold" style={{ color: 'var(--ink)' }}>{db.school.name}</div><div className="tiny muted">{db.school.city}</div></div></div><div style={{ textAlign: 'right' }}><div className="bold">Payslip</div><div className="small muted">{monthName(month)}</div></div></div>
      <hr className="divider" />
      <div className="grid g2 small" style={{ gap: 8 }}>
        <div><span className="muted">Employee:</span> <b>{s.name}</b> ({s.id})</div><div><span className="muted">Designation:</span> {s.role}</div>
        <div><span className="muted">Working days:</span> {p.wd}</div><div><span className="muted">Paid days:</span> {p.wd - p.unpaid} {p.unpaid ? <span className="down">({p.absent} absent, {p.half} half-day, {p.late} late)</span> : ''}</div>
      </div>
      <div className="grid g2" style={{ marginTop: 20, gap: 28 }}>
        <div><div className="small bold muted" style={{ marginBottom: 6 }}>EARNINGS</div>{p.lines.map(([k, v]) => <div key={k} className="list-row small"><span className="grow">{k}</span><span className="num">{inr(v)}</span></div>)}{p.lopAmt > 0 && <div className="list-row small down"><span className="grow">Loss of pay ({p.unpaid} d)</span><span className="num">−{inr(p.lopAmt)}</span></div>}<div className="list-row"><b className="grow">Total earnings</b><b className="num">{inr(p.earned)}</b></div></div>
        <div><div className="small bold muted" style={{ marginBottom: 6 }}>DEDUCTIONS</div>{[['Provident fund (12%)', p.pf], ['ESI (0.75%)', p.esi], ['Professional tax', p.pt], ['Income tax (TDS)', p.tds]].map(([k, v]) => <div key={k} className="list-row small"><span className="grow">{k}</span><span className="num">{inr(v)}</span></div>)}<div className="list-row"><b className="grow">Total deductions</b><b className="num">{inr(p.deductions)}</b></div></div>
      </div>
      <div className="banner brand" style={{ marginTop: 20, justifyContent: 'space-between' }}><b>Net pay</b><b style={{ fontSize: 22 }}>{inr(p.net)}</b></div>
    </div>
  )
}
