// Phase 1 data layer: a single JSON "database" in localStorage, synced across tabs
// with BroadcastChannel (stands in for Supabase Realtime in Phase 2).
import { useSyncExternalStore } from 'react'
import { buildSeed } from './seed.js'
import { todayISO } from './format.js'

const KEY = 'campusly:db:v3'
const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('campusly') : null
let db = load()
let version = 0
const subs = new Set()

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const d = JSON.parse(raw)
      // roll the demo forward if it was created on an earlier day
      if (d.days[d.days.length - 1] === todayISO()) return d
    }
  } catch {}
  const d = buildSeed(); persist(d); return d
}
function persist(d) { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch (e) { console.warn('storage full', e) } }
function emit() { version++; subs.forEach((f) => f()) }

bc && (bc.onmessage = () => { const raw = localStorage.getItem(KEY); if (raw) { db = JSON.parse(raw); emit() } })

export const getDB = () => db
export function update(fn, audit) {
  fn(db)
  if (audit) db.audit.unshift({ id: Date.now(), at: new Date().toISOString(), ...audit })
  db.audit = db.audit.slice(0, 300)
  persist(db); emit(); bc && bc.postMessage('sync')
}
export function resetDemo() { localStorage.removeItem(KEY); db = load(); emit(); bc && bc.postMessage('sync') }
export function useDB() { useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => version); return db }
