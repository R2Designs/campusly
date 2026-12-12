# Campusly: School ERP (Phase 1, desktop / mobile web)

A minimal, Airbnb-inspired school ERP: attendance, payroll, fees, messages, timetable, exams and admissions, with role-based dashboards.

**Live demo:** https://r2designs.github.io/campusly/

## Demo accounts
| Role | Email | Password |
|---|---|---|
| Admin (trustee) | admin@campusly.demo | Admin@123 |
| Principal | principal@campusly.demo | Principal@123 |
| Accountant | accounts@campusly.demo | Accounts@123 |
| Teacher (class teacher 5-A) | teacher@campusly.demo | Teacher@123 |
| Parent (of Aanya, 5-A) | parent@campusly.demo | Parent@123 |

> Phase 1 is a front-end demo: data is generated and stored **in your browser only** (localStorage), and the logins above are demo-only, not real security.
> Open two tabs (teacher + principal) to watch the live attendance board update in real time.
> Use the profile menu → *Reset demo data* to start over.

## What's inside
- **Home**: a different dashboard for each role (leader, accountant, teacher, parent)
- **Attendance**: 10-second marking (everyone starts present), live board, WhatsApp absence alerts, register heat-map + CSV export, staff attendance
- **Payroll**: reads staff attendance → loss of pay, PF, ESI, PT, TDS (new regime) → payslips + bank transfer file
- **Fees**: term invoices, defaulters + WhatsApp reminders, counter collection with receipts, parent UPI checkout
- **Messages**: WhatsApp / SMS / email / in-app composer with templates, cost estimate and delivery log
- **Timetable**: class/teacher views; auto-substitution for absent teachers
- **Exams**: marks entry, analysis, CBSE-style report cards
- **Admissions**: drag-and-drop enquiry pipeline
- **Settings**: role-permission matrix, users, audit log, integrations

See [docs/PRODUCT_PLAN.md](docs/PRODUCT_PLAN.md) for the competitor analysis, phases and infrastructure costs, and [supabase/schema.sql](supabase/schema.sql) for the Phase 2 database.

## Run locally
```bash
npm install
npm run dev
```
