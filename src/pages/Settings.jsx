import { useSearchParams } from 'react-router-dom'
import { Check, Minus, Eye } from 'lucide-react'
import { useDB } from '../lib/store.js'
import { useSession, PERMS, MODULES, ROLES, DEMO_USERS } from '../lib/auth.js'
import { PageHead, Tabs, Avatar } from '../components/ui.jsx'

const INTEGRATIONS = [
  ['WhatsApp Business (Meta Cloud API)', 'Absence alerts, fee reminders, receipts', 'Phase 2'],
  ['Razorpay / Cashfree', 'UPI, cards and net banking for fees', 'Phase 2'],
  ['SMS (MSG91, DLT)', 'Fallback when WhatsApp isn’t available', 'Phase 2'],
  ['Biometric devices (ZKTeco / eSSL)', 'Staff check-in sync', 'Phase 4'],
  ['Google Workspace', 'Single sign-on for staff', 'Phase 2'],
  ['Tally export', 'Fee & payroll ledgers for the auditor', 'Phase 3'],
]

export default function Settings() {
  const db = useDB(); const user = useSession(); const [sp, setSp] = useSearchParams(); const tab = sp.get('tab') || 'roles'
  return (
    <>
      <PageHead title="Settings" sub={`${db.school.name} · ${db.school.board} · ${db.school.city}`} />
      <Tabs tabs={[['roles', 'Roles & permissions'], ['users', 'Users'], ['audit', 'Audit log'], ['integrations', 'Integrations']]} value={tab} onChange={(t) => setSp({ tab: t })} />
      {tab === 'roles' && (<>
        <p className="muted" style={{ marginTop: 0 }}>Each role sees only what it needs. In Phase 2 these rules are enforced in the database (Row-Level Security), not just in the UI, and admins can create custom roles.</p>
        <div className="table-wrap"><table className="t"><thead><tr><th>Module</th>{Object.keys(ROLES).map((r) => <th key={r} style={{ textAlign: 'center' }}>{ROLES[r].label}</th>)}</tr></thead>
          <tbody>{MODULES.map(([m, l]) => <tr key={m}><td className="bold">{l}</td>{Object.keys(ROLES).map((r) => { const p = PERMS[r][m]; return <td key={r} style={{ textAlign: 'center' }}>{p === 'edit' ? <span className="badge ok"><Check size={12} />Edit</span> : p === 'view' ? <span className="badge info"><Eye size={12} />View</span> : <Minus size={14} className="faint" />}</td> })}</tr>)}</tbody></table></div>
      </>)}
      {tab === 'users' && <div className="table-wrap"><table className="t"><thead><tr><th>User</th><th>Role</th><th>Login</th><th>2-step</th></tr></thead><tbody>{DEMO_USERS.map((u) => <tr key={u.email}><td><div className="row"><Avatar name={u.name} size="sm" /><div><b>{u.name}</b><div className="tiny muted">{u.title}</div></div></div></td><td><span className="badge brand">{ROLES[u.role].label}</span></td><td className="muted">{u.email}</td><td><span className="badge">WhatsApp OTP · Phase 2</span></td></tr>)}</tbody></table></div>}
      {tab === 'audit' && <div className="table-wrap"><table className="t"><thead><tr><th>When</th><th>Who</th><th>What</th></tr></thead><tbody>{db.audit.map((a) => <tr key={a.id}><td className="small muted" style={{ whiteSpace: 'nowrap' }}>{new Date(a.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td><td className="bold">{a.actor}</td><td>{a.action}</td></tr>)}</tbody></table></div>}
      {tab === 'integrations' && <div className="grid g3">{INTEGRATIONS.map(([n, d, p]) => <div key={n} className="card"><div className="row between"><h3>{n}</h3></div><p className="small muted">{d}</p><span className="badge amber">{p}</span></div>)}</div>}
    </>
  )
}
