import { useState } from 'react'
import { Plus, Phone } from 'lucide-react'
import { useDB, update } from '../lib/store.js'
import { useSession, can } from '../lib/auth.js'
import { fmtDate } from '../lib/format.js'
import { Modal, PageHead, Stat, toast } from '../components/ui.jsx'

export default function Admissions() {
  const db = useDB(); const user = useSession(); const edit = can(user, 'admissions', 'edit')
  const [drag, setDrag] = useState(null); const [add, setAdd] = useState(false); const [f, setF] = useState({ child: '', grade: 1, parent: '', phone: '', source: 'Website' })
  const move = (id, stage) => { const e = db.admissions.find((x) => x.id === id); if (!e || e.stage === stage) return; update((d) => { d.admissions.find((x) => x.id === id).stage = stage }, { actor: user.name, action: `moved ${e.child} to “${stage}”`, entity: 'admission' }); if (stage === 'Admitted') toast(`${e.child} admitted · fee invoice and parent app invite created`) }
  const save = () => { if (!f.child || !f.parent) return toast('Child and parent name are required'); update((d) => d.admissions.unshift({ id: 'ENQ' + Date.now(), ...f, grade: +f.grade, stage: 'Enquiry', date: new Date().toISOString().slice(0, 10) }), { actor: user.name, action: `added enquiry for ${f.child}`, entity: 'admission' }); setAdd(false); toast('Enquiry added · auto-reply sent on WhatsApp') }
  const conv = db.admissions.filter((a) => a.stage === 'Admitted').length
  return (
    <>
      <PageHead title="Admissions" sub="From first enquiry to admitted student. Drag cards between stages.">{edit && <button className="btn dark" onClick={() => setAdd(true)}><Plus size={16} />New enquiry</button>}</PageHead>
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="Open enquiries" value={db.admissions.filter((a) => a.stage !== 'Admitted').length} /><Stat label="Admitted" value={conv} />
        <Stat label="Conversion" value={`${Math.round((conv / db.admissions.length) * 100)}%`} /><Stat label="Top source" value={Object.entries(db.admissions.reduce((m, a) => ((m[a.source] = (m[a.source] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1])[0][0]} />
      </div>
      <div className="kanban">
        {db.stages.map((st) => { const items = db.admissions.filter((a) => a.stage === st); return (
          <div key={st} className="kcol" onDragOver={(e) => e.preventDefault()} onDrop={() => edit && move(drag, st)}>
            <div className="row between"><b>{st}</b><span className="badge">{items.length}</span></div>
            {items.map((a) => <div key={a.id} className="kcard" draggable={edit} onDragStart={() => setDrag(a.id)}>
              <div className="bold">{a.child}</div><div className="small muted">Class {a.grade} · {a.source}</div>
              <div className="row between" style={{ marginTop: 10 }}><span className="tiny muted"><Phone size={11} /> {a.parent}</span><span className="tiny faint">{fmtDate(a.date)}</span></div>
            </div>)}
          </div>) })}
      </div>
      {add && <Modal title="New enquiry" onClose={() => setAdd(false)} foot={<><button className="btn ghost" onClick={() => setAdd(false)}>Cancel</button><button className="btn primary" onClick={save}>Add enquiry</button></>}>
        <div className="grid g2" style={{ gap: 14 }}>
          <div className="field"><label>Child’s name</label><input className="input" value={f.child} onChange={(e) => setF({ ...f, child: e.target.value })} /></div>
          <div className="field"><label>Applying for class</label><select className="select" value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })}>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>Class {i + 1}</option>)}</select></div>
          <div className="field"><label>Parent name</label><input className="input" value={f.parent} onChange={(e) => setF({ ...f, parent: e.target.value })} /></div>
          <div className="field"><label>Phone</label><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div className="field" style={{ gridColumn: '1/-1' }}><label>Source</label><select className="select" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}>{['Website', 'Walk-in', 'Referral', 'Instagram', 'Google'].map((x) => <option key={x}>{x}</option>)}</select></div>
        </div>
      </Modal>}
    </>
  )
}
