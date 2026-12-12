import { Routes, Route, Navigate } from 'react-router-dom'
import { useSession, can } from './lib/auth.js'
import Layout from './components/Layout.jsx'
import { Toasts } from './components/ui.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Students from './pages/Students.jsx'
import Attendance from './pages/Attendance.jsx'
import Staff from './pages/Staff.jsx'
import Payroll from './pages/Payroll.jsx'
import Fees from './pages/Fees.jsx'
import Messages from './pages/Messages.jsx'
import Timetable from './pages/Timetable.jsx'
import Exams from './pages/Exams.jsx'
import Admissions from './pages/Admissions.jsx'
import Settings from './pages/Settings.jsx'

const PAGES = { dashboard: Dashboard, students: Students, attendance: Attendance, staff: Staff, payroll: Payroll, fees: Fees, messages: Messages, timetable: Timetable, exams: Exams, admissions: Admissions, settings: Settings }

export default function App() {
  const user = useSession()
  if (!user) return <><Login /><Toasts /></>
  return (
    <>
      <Layout>
        <Routes>
          {Object.entries(PAGES).map(([k, C]) => <Route key={k} path={`/${k}/*`} element={can(user, k) ? <C /> : <Navigate to="/dashboard" />} />)}
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Layout>
      <Toasts />
    </>
  )
}
