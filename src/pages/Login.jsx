import { useState } from 'react'
import { ArrowRight, ShieldCheck, Zap, Smartphone } from 'lucide-react'
import { DEMO_USERS, ROLES, login } from '../lib/auth.js'
import { Avatar } from '../components/ui.jsx'
import { Logo } from '../components/Layout.jsx'

export default function Login() {
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState('')
  const submit = (e) => { e?.preventDefault(); if (!login(email, pw)) setErr('That email and password don’t match a demo account.') }
  return (
    <div className="login">
      <div className="login-hero">
        <div className="row" style={{ fontWeight: 800, fontSize: 24, letterSpacing: '-.03em' }}><Logo color="#fff" />campusly</div>
        <div>
          <h1>Run your whole school from one calm, simple place.</h1>
          <p style={{ fontSize: 18, opacity: 0.9, maxWidth: 480, marginTop: 16 }}>Attendance in 10 seconds, payroll that reads attendance, fees by UPI, and WhatsApp to parents, all on one record.</p>
          <div className="col" style={{ marginTop: 32, gap: 14 }}>
            {[[Zap, 'Live attendance board for the principal at 9:15 am'], [ShieldCheck, 'Role-based access with a full audit trail'], [Smartphone, 'Works on phones today; native apps next']].map(([I, t]) => <div key={t} className="row"><I size={20} />{t}</div>)}
          </div>
        </div>
        <div className="small" style={{ opacity: 0.75 }}>Demo build · data is stored only in this browser</div>
      </div>
      <div className="login-form">
        <div style={{ width: 'min(420px, 100%)' }}>
          <h2>Log in to Campusly</h2>
          <p className="muted" style={{ marginTop: 6 }}>Greenfield Public School · demo</p>
          <form onSubmit={submit} className="col" style={{ marginTop: 24 }}>
            <div className="field"><label>Email</label><input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.edu" autoComplete="username" /></div>
            <div className="field"><label>Password</label><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>
            {err && <div className="small down">{err}</div>}
            <button className="btn primary lg" type="submit">Continue</button>
          </form>
          <hr className="divider" />
          <div className="small bold" style={{ marginBottom: 10 }}>Or pick a demo account</div>
          <div className="col" style={{ gap: 8 }}>
            {DEMO_USERS.map((u) => (
              <button key={u.email} className="demo-acc" onClick={() => login(u.email, u.password)}>
                <Avatar name={u.name} />
                <div className="grow"><div className="bold">{ROLES[u.role].label} <span className="muted" style={{ fontWeight: 400 }}>· {u.name}</span></div><div className="tiny muted">{u.email} · {u.password}</div></div>
                <ArrowRight size={16} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
