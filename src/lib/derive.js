// Read-side helpers (become SQL views / RPCs in Phase 2)
import { todayISO } from './format.js'

const memo = new WeakMap()
export function bySection(db) {
  let m = memo.get(db.students)
  if (!m) { m = {}; db.students.forEach((s) => (m[s.section] ||= []).push(s)); memo.set(db.students, m) }
  return m
}
export const sectionStudents = (db, id) => bySection(db)[id] || []
export const staffById = (db, id) => db.staff.find((s) => s.id === id)
export const studentById = (db, id) => db.students.find((s) => s.id === id)
export const sectionLabel = (id) => `${id.slice(0, -1)}-${id.slice(-1)}`
export const myStaff = (db, user) => db.staff.find((s) => s.name === user?.name)
export const myChild = (db, user) => user?.role === 'parent' ? db.students.find((s) => s.guardian === user.name) : null

export function dayStats(db, date = todayISO(), sectionIds) {
  const rec = db.attendance[date] || {}
  let P = 0, A = 0, L = 0, marked = 0, pendingStudents = 0
  const secs = sectionIds || db.sections.map((s) => s.id)
  secs.forEach((id) => {
    const r = rec[id]
    if (!r) { pendingStudents += sectionStudents(db, id).length; return }
    marked++
    for (const c of r.marks) c === 'P' || c === 'H' ? P++ : c === 'A' ? A++ : L++
  })
  const total = P + A + L
  return { P, A, L, total, marked, sections: secs.length, pendingStudents, pct: total ? ((P + L) / total) * 100 : 0 }
}

export function studentAttendance(db, st) {
  const list = sectionStudents(db, st.section); const idx = list.findIndex((x) => x.id === st.id)
  const hist = db.days.map((d) => ({ d, s: db.attendance[d]?.[st.section]?.marks[idx] || null }))
  const counted = hist.filter((h) => h.s)
  const present = counted.filter((h) => h.s !== 'A').length
  return { hist, pct: counted.length ? (present / counted.length) * 100 : 0, absent: counted.filter((h) => h.s === 'A').length, late: counted.filter((h) => h.s === 'L').length, days: counted.length }
}

export function feeSummary(db, filter = () => true) {
  let billed = 0, collected = 0, due = 0, defaulters = new Set()
  const today = todayISO()
  db.invoices.forEach((i) => {
    if (!filter(i)) return
    const net = i.amount - i.discount; billed += net; collected += i.paid
    if (i.paid < net) { due += net - i.paid; if (i.due < today) defaulters.add(i.studentId) }
  })
  return { billed, collected, due, defaulters: defaulters.size, pct: billed ? (collected / billed) * 100 : 0 }
}

export const STATUS = { P: 'Present', A: 'Absent', L: 'Late', H: 'Half day' }
export const STATUS_COLOR = { P: '#008A05', A: '#C13515', L: '#B35C00', H: '#0A66C2' }
