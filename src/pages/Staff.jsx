import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, X, Plus } from 'lucide-react'
import { useDB, update } from '../lib/store.js'
import { useSession, can } from '../lib/auth.js'
import { staffById, myStaff, STATUS } from '../lib/derive.js'
import { fmtDate, inr, todayISO } from '../lib/format.js'
import { Avatar, Drawer, Modal, PageHead, Stat, Tabs, toast, Chips } from '../components/ui.jsx'

export default function Staff() {
  const db = useDB(); const user = useSession(); const [sp, setSp] = useSearchParams()
  const tab = sp.get('tab') || 'directory'
  const pending = db.leaves.filter((l) => l.status === 'pending').length
  return (
    <>
      <PageHead title="Staff" sub={`${db.staff.length} people · ${db.staff.filter((s) => s.role === 'Teacher').length} teachers`} />
      <Tabs tabs={[['directory', 'Directory'], ['leave', `Leave${pending ? ` (${pending})` : ''}`]]} value={tab} onChange={(t) => setSp({ tab: t })} />
      {tab === 'directory' ? <Directory openId={sp.get('id')} onOpen={(id) => setSp(id ? { id } : {})} /> : <Leave />}
    </>
  )
}

function Directory({ openId, onOpen }) {
  const db = useDB(); const user = useSession(); const [dept, setDept] = useState('all'); const [q, setQ] = useState('')
  const depts = [...new Set(db.staff.map((s) => s.dept))]
  const list = db.staff.filter((s) => (dept === 'all' || s.dept === dept) && (!q || s.name.toLowerCase().includes(q.toLowerCase())))
  const today = todayISO(); const open = openId && staffById(db, openId)
  const showPay = can(user, 'payroll', 'edit') || user.role === 'principal'
  return (
    <>
      <div className="row wrap" style={{ marginBottom: 16 }}><input className="input" style={{ maxWidth: 280 }} placeholder="Search staff" value={q} onChange={(e) => setQ(e.target.value)} /><Chips options={[['all', 'All'], ...depts.map((d) => [d, d])]} value={dept} onChange={setDept} /></div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 16 }}>
        {list.map((s) => { const st = db.staffAttendance[today]?.[s.id]; return (
          <div key={s.id} className="card" style={{ cursor: 'pointer', padding: 20 }} onClick={() => onOpen(s.id)}>
            <div className="row"><Avatar name={s.name} /><div className="grow"><div className="bold">{s.name}</div><div className="small muted">{s.role}{s.subject ? ` · ${s.subject}` : ''}</div></div></div>
            <div className="row between" style={{ marginTop: 14 }}><span className="tiny muted">{s.id} · since {s.join.slice(0, 4)}</span><span className={`badge ${st === 'A' ? 'warn' : st === 'L' ? 'amber' : 'ok'}`}>{STATUS[st] || 'Present'}</span></div>
          </div>) })}
      </div>
      {open && (
        <Drawer onClose={() => onOpen(null)}>
          <div style={{ padding: '0 28px 28px' }}>
            <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 8 }}><Avatar name={open.name} size="lg" /><h2>{open.name}</h2><div className="muted">{open.role}{open.subject ? ` · ${open.subject}` : ''} · {open.dept}</div></div>
            <hr className="divider" />
            {[['Employee code', open.id], ['Joined', fmtDate(open.join, { month: 'long', year: 'numeric' })], ['Phone', open.phone], ['Leave balance', `${open.leaveBal} days`], ['Class teacher of', db.sections.find((x) => x.classTeacher === open.id)?.label || '—']].map(([k, v]) => <div key={k} className="list-row small"><span className="muted grow">{k}</span><b>{v}</b></div>)}
            {showPay && <><hr className="divider" /><h3 style={{ marginBottom: 8 }}>Salary structure (monthly)</h3>
              {[['Basic', open.basic], ['HRA', open.hra], ['DA', open.da], ['Special allowance', open.special]].map(([k, v]) => <div key={k} className="list-row small"><span className="grow muted">{k}</span><span className="num">{inr(v)}</span></div>)}
              <div className="list-row"><b className="grow">Gross</b><b className="num">{inr(open.basic + open.hra + open.da + open.special)}</b></div></>}
          </div>
        </Drawer>
      )}
    </>
  )
}

function Leave() {
  const db = useDB(); const user = useSession(); const me = myStaff(db, user)
  const approver = ['admin', 'principal'].includes(user.role)
  const list = approver ? db.leaves : db.leaves.filter((l) => l.staffId === me?.id)
  const [apply, setApply] = useState(false); const [f, setF] = useState({ from: todayISO(), to: todayISO(), type: 'Casual', reason: '' })
  const decide = (l, status) => { update((d) => { d.leaves.find((x) => x.id === l.id).status = status }, { actor: user.name, action: `${status} leave for ${staffById(db, l.staffId).name}`, entity: 'leave' }); toast(`Leave ${status}${status === 'approved' ? ' · substitution plan will update' : ''}`) }
  const submit = () => { if (!f.reason) return toast('Add a reason'); update((d) => d.leaves.unshift({ id: 'LV' + Date.now(), staffId: me?.id, ...f, status: 'pending' }), { actor: user.name, action: `applied for ${f.type.toLowerCase()} leave`, entity: 'leave' }); setApply(false); toast('Leave request sent to the principal') }
  return (
    <>
      {me && <div className="row between" style={{ marginBottom: 16 }}><div className="muted">Your leave balance: <b>{me.leaveBal} days</b></div><button className="btn dark" onClick={() => setApply(true)}><Plus size={16} />Apply for leave</button></div>}
      <div className="table-wrap"><table className="t"><thead><tr><th>Staff</th><th>Dates</th><th>Type</th><th>Reason</th><th>Status</th>{approver && <th />}</tr></thead>
        <tbody>{list.map((l) => { const s = staffById(db, l.staffId); return (
          <tr key={l.id}><td><div className="row"><Avatar name={s?.name} size="sm" />{s?.name}</div></td><td>{fmtDate(l.from)}{l.to !== l.from ? ` – ${fmtDate(l.to)}` : ''}</td><td>{l.type}</td><td className="muted">{l.reason}</td>
            <td><span className={`badge ${l.status === 'approved' ? 'ok' : l.status === 'declined' ? 'warn' : 'amber'}`}>{l.status}</span></td>
            {approver && <td className="r">{l.status === 'pending' && <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn sm" onClick={() => decide(l, 'declined')}><X size={14} /></button><button className="btn sm dark" onClick={() => decide(l, 'approved')}><Check size={14} />Approve</button></div>}</td>}</tr>) })}
          {list.length === 0 && <tr><td colSpan={6} className="muted" style={{ textAlign: 'center', padding: 32 }}>No leave requests</td></tr>}
        </tbody></table></div>
      {apply && (
        <Modal title="Apply for leave" onClose={() => setApply(false)} foot={<><button className="btn ghost" onClick={() => setApply(false)}>Cancel</button><button className="btn primary" onClick={submit}>Send request</button></>}>
          <div className="grid g2" style={{ gap: 14 }}>
            <div className="field"><label>From</label><input type="date" className="input" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></div>
            <div className="field"><label>To</label><input type="date" className="input" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></div>
            <div className="field" style={{ gridColumn: '1/-1' }}><label>Type</label><Chips options={['Casual', 'Sick', 'Earned', 'Unpaid'].map((x) => [x, x])} value={f.type} onChange={(t) => setF({ ...f, type: t })} /></div>
            <div className="field" style={{ gridColumn: '1/-1' }}><label>Reason</label><textarea className="input" rows={3} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></div>
          </div>
        </Modal>
      )}
    </>
  )
}
