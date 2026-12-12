# Campusly — Product Plan

> Working name: **Campusly** (placeholder; rename any time).
> Goal: a school ERP with a calm, minimal look inspired by Airbnb's design style. It covers what edumerge does, includes **payroll and staff attendance out of the box**, puts mobile first for teachers and parents, and costs as little as possible to run.

---

## 1. What edumerge offers (source: edumerge.com/products/school-erp)

| Area | edumerge claims |
|---|---|
| Student lifecycle | Admissions (enquiry → admission → auto fee invoice), SIS, portfolio, attendance, leave |
| Academics | Lesson plans, homework, online assessments, exams, CCE / progress cards (CBSE/ICSE/IGCSE/State), result analysis, JEE/NEET tracking |
| Communication | Chat, notices, help desk, WhatsApp/SMS/email, "AI chatbot & voice" |
| Admin | Fees + payment gateway, AI timetable + substitution, front office / certificates / ID cards, visitors, library, hostel, transport + GPS, events, gallery, health records, report builder, bulk upload |
| Leadership | Principal / trustee dashboards, multi-campus "edumergeOS", predictive analytics, AI Q&A |
| **Not in School ERP** | **Payroll, biometric attendance, inventory**: sold as separate HRMS / Finance products |
| Pricing | Not public ("Get a quote"); reported as per student per month, billed quarterly |
| Claims | 800+ schools, go live in < 7 hrs, 8–10 staff hours saved per week |

## 2. What the wider market offers (Teachmint, Fedena, Entab CampusCare, MyClassboard, Classe365, PowerSchool, Veracross, OpenEduCat)

Features that are **table stakes** (every serious player has them):
student records, daily attendance, fees + online payment, exams/report cards, timetable, notices/SMS, parent app, role-based access.

Features that are **common but uneven**: transport GPS, library, HR/payroll, admissions CRM, LMS/homework, hostel, inventory, biometric integration, multi-branch.

**Where competitors are weak** (our opportunity):
1. **Payroll is sold separately or is basic.** It is rarely linked to staff attendance, so LOP (loss of pay) gets calculated by hand.
2. **Cluttered UIs from the 2010s.** Teachers hate data entry, and adoption fails because of it.
3. **Attendance is slow on mobile.** Most apps take 3–5 taps per student.
4. **Opaque pricing** and add-on billing for SMS/WhatsApp.
5. **Live visibility is poor.** Principals can't see "who's marked, who's missing" at 9:15 am.
6. **Substitutions are manual** when a teacher is absent.

## 3. Our differentiators

| # | Differentiator | How |
|---|---|---|
| D1 | **Attendance in 10 seconds per class** | Everyone starts "Present"; tap only the absentees. Works offline, syncs later |
| D2 | **Live attendance board** | Real-time per-section status ("not yet marked" warnings at 9:30), auto WhatsApp to parents of absentees |
| D3 | **Payroll included, driven by attendance** | Staff attendance → leave balance → LOP → PF/ESI/PT/TDS → payslip in one click |
| D4 | **Auto substitution** | Teacher marked absent → free teachers suggested for each of their periods |
| D5 | **Airbnb-style UX** | One accent colour, lots of white space, big touch targets, search-first ("find any student in 1 keystroke") |
| D6 | **Transparent pricing** | Flat per-student price; WhatsApp/SMS passed through at cost |
| D7 | **Roles with field-level permissions** | Admin, Principal, Accountant, Teacher, Parent (+ custom), with an audit trail on every change |

## 4. Roles & privileges (Phase 1)

| Module | Admin | Principal | Accountant | Teacher | Parent |
|---|---|---|---|---|---|
| Dashboard | Full | Full | Finance | My classes | My child |
| Students | Edit | Edit | View | View (own classes) | Own child |
| Attendance | Edit | Edit | — | Mark own sections | View child |
| Staff & leave | Edit | Edit | View | Own leave | — |
| Payroll | Edit | View | Edit | Own payslip | — |
| Fees | Edit | View | Edit | — | Pay / view own |
| Messages | Edit | Edit | Send fee reminders | Own class parents | Inbox |
| Timetable | Edit | Edit | — | View | Child's |
| Exams | Edit | Edit | — | Enter marks | Report card |
| Admissions | Edit | Edit | View | — | — |
| Settings & audit | Edit | View | — | — | — |

## 5. Phases

**Phase 1: desktop/m-web (this build)**
Dashboard per role · Students (SIS) · Student attendance + live board · Staff attendance & leave · Payroll · Fees & collections · Messages (WhatsApp/SMS/email/in-app, simulated) · Timetable + substitution · Exams & report cards · Admissions pipeline · Roles/permissions & audit log. Runs on demo data in the browser.

**Phase 2: real backend (≈1–2 weeks)**
Supabase Postgres + Auth + Row-Level Security · Realtime for the live board · Edge Functions for WhatsApp (Meta Cloud API) and payment gateway webhooks (Razorpay/Cashfree UPI) · CSV bulk import · PDF payslips/report cards.

**Phase 3: mobile apps**
One React Native (Expo) codebase → Android + iOS:
- *Teacher app:* 10-second attendance (offline), homework, marks entry, leave apply, own payslip, staff check-in via geofence/QR
- *Parent app:* push notification on absence, pay fees by UPI, homework, report cards, bus tracking, chat with class teacher
- *Principal app:* live attendance board, collections today, approvals (leave, discounts)
- *Driver app (optional):* shares GPS for bus tracking

**Phase 4: extras**
Transport + GPS, library, hostel, inventory, visitor management, ID cards/certificates, multi-campus, AI assistant ("which sections are below 90% this week?"), biometric device sync.

## 6. Cheapest infrastructure that still scales

| Need | Choice | Cost |
|---|---|---|
| Web hosting | GitHub Pages / Cloudflare Pages | **₹0** |
| Database + Auth + Realtime + Storage | Supabase Free (500 MB DB, 50k MAU) | **₹0** for a pilot with 1–3 schools |
| | Supabase Pro once in production (daily backups, no pausing) | ~$25/mo (~₹2,100) for many schools |
| WhatsApp | Meta WhatsApp Cloud API direct (no reseller) | ~₹0.12–0.80 per message (utility/marketing templates); service replies are free |
| SMS fallback | MSG91 / Fast2SMS (DLT registration required in India) | ~₹0.15–0.25 per SMS |
| Payments | Razorpay / Cashfree | ~0% on UPI for many plans, ~2% on cards: pass on to parent or absorb |
| Push notifications | Firebase Cloud Messaging | ₹0 |
| Mobile build | Expo EAS free tier | ₹0 (Apple dev account $99/yr, Google Play $25 once) |
| Domain | .in / .com | ~₹800/yr |

**Attendance volume sanity check:** 1,000 students × 220 days = 220k rows per school per year (~25 MB). Postgres handles tens of millions of rows easily, so 20 schools fit inside Supabase Pro's 8 GB for years.
One row per student per day, unique on `(student_id, date)`; the live board reads a per-section summary that updates in realtime.

## 7. Accounts you will need (Phase 2+)
1. GitHub (have it): code + Pages hosting
2. Supabase: database/auth (free)
3. Meta Business Manager + WhatsApp Business API number (verified business)
4. Razorpay or Cashfree business account (needs PAN, bank, GST optional)
5. Firebase project: push notifications
6. Apple Developer ($99/yr) + Google Play Console ($25 once): for the mobile apps
7. DLT registration (Jio/Vi/Airtel portal) if you send SMS in India
