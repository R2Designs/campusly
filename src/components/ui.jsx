import { useEffect, useState, useSyncExternalStore } from 'react'
import { X, CheckCircle2 } from 'lucide-react'
import { initials } from '../lib/format.js'

const COLORS = ['#FF385C', '#00A699', '#FC642D', '#484848', '#7B61FF', '#0A66C2', '#B35C00', '#008A05', '#D70466']
export function Avatar({ name, size = '' }) {
  const c = COLORS[[...(name || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % COLORS.length]
  return <div className={`avatar ${size}`} style={{ background: c }}>{initials(name)}</div>
}

export const PageHead = ({ title, sub, children }) => (
  <div className="page-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="row wrap">{children}</div>}</div>
)

export function Stat({ label, value, sub, trend, icon }) {
  return (
    <div className="card stat">
      <div className="row between"><div className="label">{label}</div>{icon}</div>
      <div className="value">{value}</div>
      {sub && <div className="sub">{trend != null && <span className={trend >= 0 ? 'up' : 'down'}>{trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% </span>}{sub}</div>}
    </div>
  )
}

export function Modal({ title, onClose, children, foot, wide }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`}>
        <div className="modal-head no-print"><button className="iconbtn" onClick={onClose} aria-label="Close"><X size={18} /></button>{title}</div>
        <div className="modal-body">{children}</div>
        {foot && <div className="modal-foot no-print">{foot}</div>}
      </div>
    </div>
  )
}

export function Drawer({ onClose, children }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [onClose])
  return (<><div className="overlay" onClick={onClose} /><div className="drawer"><div className="row" style={{ padding: 12 }}><button className="iconbtn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>{children}</div></>)
}

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="tabs">{tabs.map(([k, l]) => <button key={k} className={`tab ${value === k ? 'on' : ''}`} onClick={() => onChange(k)}>{l}</button>)}</div>
)
export const Chips = ({ options, value, onChange }) => (
  <div className="chips">{options.map(([k, l]) => <button key={k} className={`chip ${value === k ? 'on' : ''}`} onClick={() => onChange(k)}>{l}</button>)}</div>
)
export const Empty = ({ icon, title, sub }) => <div className="empty">{icon}<h3 style={{ marginTop: 12 }}>{title}</h3>{sub && <p>{sub}</p>}</div>
export const Bar = ({ value, color }) => <div className="bar"><i style={{ width: `${Math.min(100, value)}%`, background: color }} /></div>

// ---- toast ----
let toasts = []; const tsubs = new Set()
export function toast(msg) { const t = { id: Math.random(), msg }; toasts = [...toasts, t]; tsubs.forEach((f) => f()); setTimeout(() => { toasts = toasts.filter((x) => x !== t); tsubs.forEach((f) => f()) }, 3200) }
export function Toasts() {
  const list = useSyncExternalStore((f) => { tsubs.add(f); return () => tsubs.delete(f) }, () => toasts)
  return <div className="toast-wrap">{list.map((t) => <div className="toast" key={t.id}><CheckCircle2 size={18} color="#5BD16B" />{t.msg}</div>)}</div>
}

// ---- charts (dependency-free SVG) ----
export function Columns({ data, height = 180, color = 'var(--ink)', fmt = (v) => v, max: maxIn, highlightLast }) {
  const max = maxIn || Math.max(...data.map((d) => d.v), 1)
  const [hover, setHover] = useState(null)
  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height }}>
        {data.map((d, i) => (
          <div key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', cursor: 'default' }}>
            <div style={{ height: `${(d.v / max) * 100}%`, minHeight: 2, background: highlightLast && i === data.length - 1 ? 'var(--brand)' : d.color || color, opacity: hover == null || hover === i ? 1 : 0.35, borderRadius: '6px 6px 2px 2px', transition: 'opacity .15s' }} />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>{data.map((d, i) => <div key={i} className="tiny faint" style={{ flex: 1, textAlign: 'center', overflow: 'hidden', whiteSpace: 'nowrap' }}>{d.l}</div>)}</div>
      {hover != null && <div style={{ position: 'absolute', top: -8, left: `${((hover + 0.5) / data.length) * 100}%`, transform: 'translate(-50%,-100%)', background: '#fff', boxShadow: 'var(--sh-2)', padding: '6px 10px', borderRadius: 8, fontSize: 12, whiteSpace: 'nowrap', pointerEvents: 'none' }}><b>{data[hover].full || data[hover].l}</b> · {fmt(data[hover].v)}</div>}
    </div>
  )
}

export function Line({ data, height = 160, min = 0, max = 100, color = 'var(--brand)', fmt = (v) => v }) {
  const w = 600, h = height, n = data.length
  const x = (i) => (i / Math.max(n - 1, 1)) * w, y = (v) => h - ((v - min) / (max - min)) * h
  const pts = data.map((d, i) => `${x(i)},${y(d.v)}`).join(' ')
  const [hv, setHv] = useState(null)
  return (
    <div style={{ position: 'relative' }} onMouseLeave={() => setHv(null)} onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHv(Math.round(((e.clientX - r.left) / r.width) * (n - 1))) }}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: '100%', height, display: 'block', overflow: 'visible' }}>
        {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={w} y1={h * f} y2={h * f} stroke="#EBEBEB" vectorEffect="non-scaling-stroke" />)}
        <polygon points={`0,${h} ${pts} ${w},${h}`} fill={color} opacity=".08" />
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {hv != null && data[hv] && <line x1={x(hv)} x2={x(hv)} y1="0" y2={h} stroke="#222" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
      </svg>
      {hv != null && data[hv] && <div style={{ position: 'absolute', top: 0, left: `${(hv / Math.max(n - 1, 1)) * 100}%`, transform: 'translate(-50%,-110%)', background: '#fff', boxShadow: 'var(--sh-2)', padding: '6px 10px', borderRadius: 8, fontSize: 12, whiteSpace: 'nowrap', pointerEvents: 'none' }}><b>{data[hv].l}</b> · {fmt(data[hv].v)}</div>}
    </div>
  )
}

export function Donut({ parts, size = 140, label, sub }) {
  const total = parts.reduce((a, p) => a + p.v, 0) || 1
  let acc = 0; const R = 15.915
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg viewBox="0 0 42 42" width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="21" cy="21" r={R} fill="none" stroke="#EBEBEB" strokeWidth="5" />
        {parts.map((p, i) => { const len = (p.v / total) * 100; const el = <circle key={i} cx="21" cy="21" r={R} fill="none" stroke={p.color} strokeWidth="5" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={-acc} />; acc += len; return el })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}><div><div style={{ fontWeight: 700, fontSize: 20 }}>{label}</div><div className="tiny muted">{sub}</div></div></div>
    </div>
  )
}
