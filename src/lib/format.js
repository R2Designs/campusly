export const iso = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN')
export const inrShort = (n) => n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} L` : inr(n)
export const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0)
export const fmtDate = (d, o = { day: 'numeric', month: 'short' }) => new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('en-IN', o)
export const fmtTime = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const initials = (n = '') => n.replace('Dr. ', '').split(' ').map((x) => x[0]).slice(0, 2).join('')
export const todayISO = () => iso(new Date())
export const monthName = (ym) => new Date(ym + '-15').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
