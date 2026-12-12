// Demo accounts + role permissions. In Phase 2 this moves to Supabase Auth + RLS.
import { useSyncExternalStore } from 'react'

export const ROLES = {
  admin: { label: 'Admin', desc: 'School owner / IT admin: everything, including settings' },
  principal: { label: 'Principal', desc: 'Academic head: full visibility, approvals' },
  accountant: { label: 'Accountant', desc: 'Fees, payroll and finance reports' },
  teacher: { label: 'Teacher', desc: 'Own classes: attendance, marks, messages' },
  parent: { label: 'Parent', desc: "Child's attendance, fees, results, notices" },
}

export const DEMO_USERS = [
  { email: 'admin@campusly.demo', password: 'Admin@123', role: 'admin', name: 'Arjun Mehta', title: 'Trustee & Admin' },
  { email: 'principal@campusly.demo', password: 'Principal@123', role: 'principal', name: 'Dr. Meera Iyer', title: 'Principal' },
  { email: 'accounts@campusly.demo', password: 'Accounts@123', role: 'accountant', name: 'Ramesh Rao', title: 'Accountant' },
  { email: 'teacher@campusly.demo', password: 'Teacher@123', role: 'teacher', name: 'Neha Kapoor', title: 'Class teacher · 5-A', section: '5A' },
  { email: 'parent@campusly.demo', password: 'Parent@123', role: 'parent', name: 'Vikram Sharma', title: 'Parent of Aanya (5-A)' },
]

// none | view | edit
const E = 'edit', V = 'view', N = 'none'
export const MODULES = [
  ['dashboard', 'Home'], ['students', 'Students'], ['attendance', 'Attendance'], ['staff', 'Staff'], ['payroll', 'Payroll'],
  ['fees', 'Fees'], ['messages', 'Messages'], ['timetable', 'Timetable'], ['exams', 'Exams'], ['admissions', 'Admissions'], ['settings', 'Settings'],
]
export const PERMS = {
  admin:      { dashboard: E, students: E, attendance: E, staff: E, payroll: E, fees: E, messages: E, timetable: E, exams: E, admissions: E, settings: E },
  principal:  { dashboard: E, students: E, attendance: E, staff: E, payroll: V, fees: V, messages: E, timetable: E, exams: E, admissions: E, settings: V },
  accountant: { dashboard: V, students: V, attendance: N, staff: V, payroll: E, fees: E, messages: E, timetable: N, exams: N, admissions: V, settings: N },
  teacher:    { dashboard: V, students: V, attendance: E, staff: V, payroll: V, fees: N, messages: E, timetable: V, exams: E, admissions: N, settings: N },
  parent:     { dashboard: V, students: N, attendance: V, staff: N, payroll: N, fees: E, messages: V, timetable: V, exams: V, admissions: N, settings: N },
}

const SKEY = 'campusly:session'
let session = JSON.parse(sessionStorage.getItem(SKEY) || 'null')
const subs = new Set()
const emit = () => subs.forEach((f) => f())
export function login(email, password) {
  const u = DEMO_USERS.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password)
  if (!u) return false
  session = { ...u }; delete session.password; sessionStorage.setItem(SKEY, JSON.stringify(session)); emit(); return true
}
export function logout() { session = null; sessionStorage.removeItem(SKEY); emit() }
export function useSession() { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => session) }
export const can = (user, mod, level = 'view') => { const p = user && PERMS[user.role][mod]; return level === 'view' ? p === V || p === E : p === E }
