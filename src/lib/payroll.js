// Indian payroll rules (simplified, FY 2026-27 new regime). Driven by staff attendance.
export function workingDaysIn(db, ym) { return db.days.filter((d) => d.startsWith(ym)).length }

export function computePayslip(db, s, ym) {
  const days = db.days.filter((d) => d.startsWith(ym))
  const wd = Math.max(days.length, 1)
  let absent = 0, half = 0, late = 0
  days.forEach((d) => { const st = db.staffAttendance[d]?.[s.id]; if (st === 'A') absent++; else if (st === 'H') half++; else if (st === 'L') late++ })
  const approvedLeave = db.leaves.filter((l) => l.staffId === s.id && l.status === 'approved' && l.from.startsWith(ym)).length
  const unpaid = Math.max(0, absent + half * 0.5 + Math.floor(late / 3) * 0.5 - approvedLeave)
  const gross = s.basic + s.hra + s.da + s.special
  const lopAmt = Math.round((gross / wd) * unpaid)
  const earned = gross - lopAmt
  const pfBase = Math.min(s.basic + s.da, 15000)
  const pf = Math.round(pfBase * 0.12)
  const esi = gross <= 21000 ? Math.round(earned * 0.0075) : 0
  const pt = gross > 15000 ? 200 : 0
  const tds = Math.round(annualTax(gross * 12 - 75000) / 12)
  const deductions = pf + esi + pt + tds
  return { staffId: s.id, gross, wd, absent, half, late, unpaid, lopAmt, earned, pf, esi, pt, tds, deductions, net: earned - deductions,
    employerPf: pf, employerEsi: gross <= 21000 ? Math.round(earned * 0.0325) : 0,
    lines: [['Basic', s.basic], ['HRA', s.hra], ['DA', s.da], ['Special allowance', s.special]] }
}

function annualTax(taxable) {
  if (taxable <= 1200000) return 0 // full rebate u/s 87A under the new regime
  const slabs = [[400000, 0], [800000, 0.05], [1200000, 0.1], [1600000, 0.15], [2000000, 0.2], [2400000, 0.25], [Infinity, 0.3]]
  let tax = 0, prev = 0
  for (const [lim, rate] of slabs) { if (taxable > prev) tax += (Math.min(taxable, lim) - prev) * rate; prev = lim }
  return tax * 1.04
}
