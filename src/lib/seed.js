// Deterministic demo data for one school. Everything lives in the browser in Phase 1.
import { iso, addDays } from './format.js'

function rng(seed) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296) }
const r = rng(42)
const pick = (a) => a[Math.floor(r() * a.length)]
const int = (a, b) => a + Math.floor(r() * (b - a + 1))

const FIRST_M = ['Aarav','Vivaan','Aditya','Arjun','Reyansh','Kabir','Ishaan','Rohan','Krish','Atharv','Dhruv','Vihaan','Ayaan','Shaurya','Rudra','Arnav','Yash','Dev','Kunal','Siddharth','Nikhil','Pranav','Harsh','Aryan','Rahul']
const FIRST_F = ['Aanya','Diya','Saanvi','Ananya','Aadhya','Pari','Myra','Ira','Kiara','Navya','Riya','Sara','Anika','Meera','Tara','Kavya','Isha','Nisha','Pooja','Sneha','Avni','Siya','Prisha','Zara','Advika']
const LAST = ['Sharma','Verma','Iyer','Reddy','Nair','Gupta','Patel','Singh','Kumar','Das','Mehta','Joshi','Rao','Menon','Kapoor','Banerjee','Chopra','Pillai','Mishra','Shetty','Agarwal','Bose','Kulkarni','Desai']
export const SUBJECTS = ['English','Hindi','Mathematics','Science','Social Studies','Computer','Kannada','Art','PE']
const ROUTES = ['Route 1 · Indiranagar','Route 2 · Koramangala','Route 3 · HSR Layout','Route 4 · Whitefield','—','—']

export function schoolDays(n, today = new Date()) {
  const days = []; let d = new Date(today); d.setHours(12)
  days.push(iso(d)) // today always counts in the demo
  while (days.length < n) { d = addDays(d, -1); if (d.getDay() !== 0) days.push(iso(d)) }
  return days.reverse()
}

export function buildSeed() {
  const today = iso(new Date())
  const days = schoolDays(60)

  // ---- staff ----
  const staff = []
  const teacherSubjects = []
  SUBJECTS.forEach((s) => { const n = ['Mathematics','English','Science'].includes(s) ? 4 : ['Art','PE','Kannada','Computer'].includes(s) ? 2 : 3; for (let i = 0; i < n; i++) teacherSubjects.push(s) })
  teacherSubjects.forEach((subject, i) => {
    const f = r() > 0.35; const name = `${f ? pick(FIRST_F) : pick(FIRST_M)} ${pick(LAST)}`
    const basic = int(22, 42) * 1000
    staff.push({ id: `T${String(i + 1).padStart(3, '0')}`, name, gender: f ? 'F' : 'M', role: 'Teacher', dept: 'Academics', subject,
      phone: `98${int(10000000, 99999999)}`, join: `20${int(12, 24)}-0${int(1, 9)}-1${int(0, 9)}`,
      basic, hra: Math.round(basic * 0.4), da: Math.round(basic * 0.1), special: int(2, 8) * 1000, leaveBal: int(4, 12) })
  })
  ;[['Principal','Administration',90],['Vice Principal','Administration',70],['Accountant','Finance',32],['Office Admin','Administration',24],['Librarian','Academics',22],['Lab Assistant','Academics',18],['Transport Head','Operations',20],['Driver','Operations',15],['Driver','Operations',15],['Attendant','Operations',12],['Security','Operations',13],['Housekeeping','Operations',11]].forEach(([role, dept, k], i) => {
    const f = r() > 0.5; const basic = k * 1000
    staff.push({ id: `S${String(i + 1).padStart(3, '0')}`, name: `${f ? pick(FIRST_F) : pick(FIRST_M)} ${pick(LAST)}`, gender: f ? 'F' : 'M', role, dept, subject: null,
      phone: `97${int(10000000, 99999999)}`, join: `20${int(12, 24)}-0${int(1, 9)}-2${int(0, 8)}`,
      basic, hra: Math.round(basic * 0.4), da: Math.round(basic * 0.1), special: int(1, 5) * 1000, leaveBal: int(4, 12) })
  })
  staff.find((s) => s.role === 'Principal').name = 'Dr. Meera Iyer'
  staff.find((s) => s.role === 'Accountant').name = 'Ramesh Rao'
  const teachers = staff.filter((s) => s.role === 'Teacher')

  // ---- sections & students ----
  const sections = []; const students = []
  let adm = 1001
  for (let g = 1; g <= 10; g++) for (const sec of ['A', 'B']) {
    const id = `${g}${sec}`
    const ct = teachers[(sections.length) % teachers.length]
    sections.push({ id, grade: g, name: sec, label: `Class ${g}-${sec}`, classTeacher: ct.id, room: `${g < 6 ? 'G' : 'F'}-${sections.length + 1}` })
    const n = int(26, 32)
    for (let i = 0; i < n; i++) {
      const f = r() > 0.5; const last = pick(LAST)
      students.push({ id: `ST${adm}`, admNo: `GPS${adm++}`, name: `${f ? pick(FIRST_F) : pick(FIRST_M)} ${last}`, gender: f ? 'F' : 'M',
        section: id, grade: g, roll: i + 1, dob: `${2020 - g}-${String(int(1, 12)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`,
        guardian: `${pick(FIRST_M)} ${last}`, phone: `9${int(100000000, 999999999)}`, route: pick(ROUTES), blood: pick(['A+','B+','O+','AB+','O-']),
        risk: r() < 0.06 })
    }
  }
  // sort rolls alphabetically like a real register
  sections.forEach((s) => students.filter((x) => x.section === s.id).sort((a, b) => a.name.localeCompare(b.name)).forEach((x, i) => (x.roll = i + 1)))
  students.sort((a, b) => a.grade - b.grade || a.section.localeCompare(b.section) || a.roll - b.roll)

  staff.find((t) => t.id === sections.find((x) => x.id === '5A').classTeacher).name = 'Neha Kapoor'
  // demo parent's child
  const child = students.find((s) => s.section === '5A'); child.name = 'Aanya Sharma'; child.guardian = 'Vikram Sharma'

  // ---- student attendance: attendance[date][sectionId] = { marks: 'PPAL..', by, at } ----
  const attendance = {}
  days.forEach((d, di) => {
    attendance[d] = {}
    sections.forEach((s, si) => {
      if (d === today && si % 3 === 2) return // some sections not yet marked today → live board shows pending
      const kids = students.filter((x) => x.section === s.id)
      const marks = kids.map((k) => { const p = k.risk ? 0.72 : 0.95; const x = r(); return x < p ? 'P' : x < p + 0.02 ? 'L' : 'A' }).join('')
      attendance[d][s.id] = { marks, by: s.classTeacher, at: `${d}T0${int(8, 9)}:${String(int(5, 55)).padStart(2, '0')}:00` }
    })
  })

  // ---- staff attendance: staffAttendance[date][staffId] = P|A|L|H ----
  const staffAttendance = {}
  days.forEach((d) => { staffAttendance[d] = {}; staff.forEach((s) => { const x = r(); staffAttendance[d][s.id] = x < 0.93 ? 'P' : x < 0.96 ? 'L' : x < 0.98 ? 'H' : 'A' }) })
  // two teachers absent today → drives substitution demo
  staffAttendance[today][teachers[2].id] = 'A'; staffAttendance[today][teachers[9].id] = 'A'

  const leaves = [
    { id: 'LV1', staffId: teachers[2].id, from: today, to: today, type: 'Sick', reason: 'Fever', status: 'approved' },
    { id: 'LV2', staffId: teachers[5].id, from: iso(addDays(new Date(), 3)), to: iso(addDays(new Date(), 4)), type: 'Casual', reason: 'Family function', status: 'pending' },
    { id: 'LV3', staffId: staff[32].id, from: iso(addDays(new Date(), 7)), to: iso(addDays(new Date(), 7)), type: 'Casual', reason: 'Bank work', status: 'pending' },
  ]

  // ---- timetable: timetable[sectionId][day][period] = { subject, teacher } ----
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const timetable = {}; const busy = {}
  sections.forEach((s) => { timetable[s.id] = DAYS.map(() => Array(8).fill(null)) })
  DAYS.forEach((_, di) => {
    for (let p = 0; p < 8; p++) {
      sections.forEach((s) => {
        const pool = SUBJECTS.filter((x) => !(s.grade < 6 && x === 'Computer'))
        for (let t = 0; t < 12; t++) {
          const subject = p < 3 ? pick(['English', 'Mathematics', 'Science', 'Hindi']) : pick(pool)
          const cand = teachers.filter((x) => x.subject === subject && !busy[`${di}-${p}-${x.id}`])
          if (cand.length) { const te = cand[(s.grade + di) % cand.length]; busy[`${di}-${p}-${te.id}`] = 1; timetable[s.id][di][p] = { subject, teacher: te.id }; break }
        }
      })
    }
  })

  // ---- fees ----
  const feeOf = (g) => (g <= 5 ? 14000 : g <= 8 ? 17000 : 20000)
  const terms = [{ id: 'T1', name: 'Term 1', due: '2026-04-15' }, { id: 'T2', name: 'Term 2', due: '2026-08-15' }, { id: 'T3', name: 'Term 3', due: '2026-12-10' }]
  const invoices = []; const payments = []
  let pay = 1
  students.forEach((s) => {
    terms.forEach((t, ti) => {
      const amount = feeOf(s.grade) + (s.route !== '—' ? 3500 : 0)
      const disc = r() < 0.08 ? 2000 : 0
      const x = r()
      let paid = ti < 2 ? (x < 0.95 ? amount - disc : x < 0.98 ? Math.round((amount - disc) / 2) : 0) : (x < 0.62 ? amount - disc : x < 0.72 ? Math.round((amount - disc) / 2) : 0)
      const inv = { id: `INV${s.id.slice(2)}${t.id}`, studentId: s.id, term: t.id, due: t.due, amount, discount: disc, paid }
      invoices.push(inv)
      if (paid > 0) {
        const dt = ti === 2 ? iso(addDays(new Date(), -int(0, 40))) : `2026-${ti === 0 ? '04' : '08'}-${String(int(1, 28)).padStart(2, '0')}`
        payments.push({ id: `RCPT${String(pay++).padStart(5, '0')}`, invoiceId: inv.id, studentId: s.id, amount: paid, mode: pick(['UPI', 'UPI', 'UPI', 'Card', 'Cash', 'Net banking']), date: dt })
      }
    })
  })

  // demo parent has Term 3 pending so the UPI flow can be tried
  const ci = invoices.find((i) => i.studentId === child.id && i.term === 'T3'); ci.paid = 0
  const pi = payments.findIndex((p) => p.invoiceId === ci.id); if (pi >= 0) payments.splice(pi, 1)

  // ---- exams ----
  const exams = [{ id: 'UT1', name: 'Unit Test 1', max: 25, date: '2026-07-10' }, { id: 'HY', name: 'Half-Yearly', max: 80, date: '2026-09-25' }, { id: 'UT2', name: 'Unit Test 2', max: 25, date: '2026-11-20' }]
  const examSubjects = ['English', 'Hindi', 'Mathematics', 'Science', 'Social Studies']
  const marks = {}
  exams.forEach((e) => { marks[e.id] = {}; students.forEach((s) => { const base = s.risk ? 0.5 : 0.62 + r() * 0.3; marks[e.id][s.id] = Object.fromEntries(examSubjects.map((sub) => [sub, Math.min(e.max, Math.round(e.max * (base + (r() - 0.5) * 0.2)))])) }) })

  // ---- admissions ----
  const stages = ['Enquiry', 'Campus visit', 'Test / Interaction', 'Offer', 'Admitted']
  const admissions = Array.from({ length: 22 }, (_, i) => { const f = r() > 0.5; return { id: `ENQ${200 + i}`, child: `${f ? pick(FIRST_F) : pick(FIRST_M)} ${pick(LAST)}`, grade: int(1, 9), parent: `${pick(FIRST_M)} ${pick(LAST)}`, phone: `9${int(100000000, 999999999)}`, source: pick(['Website', 'Walk-in', 'Referral', 'Instagram', 'Google']), stage: stages[Math.min(4, Math.floor(r() * 5.2))], date: iso(addDays(new Date(), -int(0, 45))) } })

  const messages = [
    { id: 'M1', channel: 'WhatsApp', audience: 'Parents · Class 5-A', body: 'Reminder: Science exhibition models due Friday.', recipients: 29, delivered: 29, read: 26, at: `${days[days.length - 2]}T16:10:00`, by: 'T001' },
    { id: 'M2', channel: 'SMS', audience: 'Fee defaulters · Term 3', body: 'Dear parent, Term 3 fee is overdue. Pay via the Campusly app or at the office.', recipients: 141, delivered: 138, read: null, at: `${days[days.length - 3]}T11:00:00`, by: 'S003' },
    { id: 'M3', channel: 'In-app', audience: 'All staff', body: 'Staff meeting on Saturday at 1:30 pm in the AV room.', recipients: 47, delivered: 47, read: 41, at: `${days[days.length - 4]}T09:00:00`, by: 'S001' },
  ]
  const announcements = [
    { id: 'A1', title: 'Annual Day rehearsals begin', body: 'Rehearsals for Annual Day start Monday after 2 pm. Parents may pick up at 4:30 pm.', date: days[days.length - 2], audience: 'Everyone' },
    { id: 'A2', title: 'Winter uniform from 15 Dec', body: 'Students should switch to winter uniform from 15 December.', date: days[days.length - 5], audience: 'Parents' },
    { id: 'A3', title: 'PTM — 20 December', body: 'Parent-teacher meeting for classes 1–10 on Saturday, 20 Dec, 9 am – 1 pm.', date: days[days.length - 6], audience: 'Parents' },
  ]

  const payrollRuns = [
    { month: '2026-10', status: 'paid', processedAt: '2026-10-31', total: 0 },
  ]

  return {
    version: 1, school: { name: 'Greenfield Public School', board: 'CBSE', city: 'Bengaluru', year: '2026–27' },
    days, staff, sections, students, attendance, staffAttendance, leaves, timetable, terms, invoices, payments,
    exams, examSubjects, marks, admissions, stages, messages, announcements, payrollRuns,
    notifications: [], audit: [{ id: 1, at: new Date().toISOString(), actor: 'System', action: 'Demo school created', entity: 'school' }],
  }
}
