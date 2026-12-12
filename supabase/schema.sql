-- Campusly — Phase 2 Postgres schema (Supabase). Multi-school (tenant) ready.
-- Every table carries school_id; Row-Level Security limits each user to their school + role.

create type app_role as enum ('admin','principal','accountant','teacher','parent');
create type att_status as enum ('P','A','L','H'); -- present, absent, late, half-day

create table schools (
  id uuid primary key default gen_random_uuid(),
  name text not null, board text, city text, created_at timestamptz default now()
);

create table profiles (               -- 1:1 with auth.users
  id uuid primary key references auth.users on delete cascade,
  school_id uuid not null references schools,
  role app_role not null,
  full_name text not null, phone text
);

create table sections (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools,
  grade int not null, name text not null,
  class_teacher_id uuid references profiles,
  unique (school_id, grade, name)
);

create table students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools,
  section_id uuid references sections,
  adm_no text not null, roll int, full_name text not null, gender text, dob date,
  guardian_name text, guardian_phone text, parent_user_id uuid references profiles,
  status text default 'active',
  unique (school_id, adm_no)
);

-- One row per student per day. ~220k rows / 1,000 students / year.
create table attendance (
  school_id uuid not null references schools,
  student_id uuid not null references students on delete cascade,
  section_id uuid not null references sections,
  date date not null,
  status att_status not null,
  marked_by uuid references profiles,
  marked_at timestamptz default now(),
  primary key (student_id, date)
);
create index on attendance (school_id, date, section_id);

-- Live board: per-section daily summary, kept current by trigger, streamed via Supabase Realtime.
create table attendance_summary (
  school_id uuid not null, section_id uuid not null, date date not null,
  present int default 0, absent int default 0, late int default 0, total int default 0,
  marked_at timestamptz, primary key (section_id, date)
);
create or replace function refresh_att_summary() returns trigger language plpgsql as $$
begin
  insert into attendance_summary (school_id, section_id, date, present, absent, late, total, marked_at)
  select new.school_id, new.section_id, new.date,
         count(*) filter (where status in ('P','H')), count(*) filter (where status='A'),
         count(*) filter (where status='L'), count(*), now()
  from attendance where section_id = new.section_id and date = new.date
  on conflict (section_id, date) do update set present=excluded.present, absent=excluded.absent,
     late=excluded.late, total=excluded.total, marked_at=excluded.marked_at;
  return new;
end $$;
create trigger trg_att_summary after insert or update on attendance
  for each row execute function refresh_att_summary();

create table staff (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools,
  profile_id uuid references profiles,
  emp_code text not null, full_name text not null, designation text, department text,
  join_date date, bank_account_last4 text, pan_last4 text,
  basic numeric(10,2), hra numeric(10,2), da numeric(10,2), special numeric(10,2),
  pf_enabled boolean default true, esi_enabled boolean default true
);

create table staff_attendance (
  school_id uuid not null, staff_id uuid not null references staff on delete cascade,
  date date not null, status att_status not null, check_in timestamptz, source text, -- app|biometric|manual
  primary key (staff_id, date)
);

create table leave_requests (
  id uuid primary key default gen_random_uuid(), school_id uuid not null,
  staff_id uuid references staff, from_date date, to_date date, type text, reason text,
  status text default 'pending', decided_by uuid references profiles
);

create table payroll_runs (
  id uuid primary key default gen_random_uuid(), school_id uuid not null,
  month date not null, status text default 'draft', processed_by uuid, processed_at timestamptz,
  unique (school_id, month)
);
create table payslips (
  run_id uuid references payroll_runs on delete cascade, staff_id uuid references staff,
  gross numeric, lop_days numeric, lop_amount numeric, pf numeric, esi numeric, pt numeric, tds numeric,
  net numeric, primary key (run_id, staff_id)
);

create table fee_invoices (
  id uuid primary key default gen_random_uuid(), school_id uuid not null,
  student_id uuid references students, term text, due_date date,
  amount numeric(10,2) not null, discount numeric(10,2) default 0, paid numeric(10,2) default 0
);
create table fee_payments (
  id uuid primary key default gen_random_uuid(), school_id uuid not null,
  invoice_id uuid references fee_invoices, amount numeric(10,2), mode text,
  gateway_ref text, received_by uuid, paid_at timestamptz default now()
);

create table messages (
  id uuid primary key default gen_random_uuid(), school_id uuid not null,
  channel text, audience text, body text, recipients int, status text, sent_by uuid,
  created_at timestamptz default now()
);

create table audit_log (
  id bigserial primary key, school_id uuid not null, actor uuid, action text, entity text,
  detail jsonb, at timestamptz default now()
);

-- ---------- Row Level Security ----------
create or replace function my_school() returns uuid language sql stable as
  $$ select school_id from profiles where id = auth.uid() $$;
create or replace function my_role() returns app_role language sql stable as
  $$ select role from profiles where id = auth.uid() $$;

alter table students enable row level security;
create policy students_read on students for select using (
  school_id = my_school() and (my_role() <> 'parent' or parent_user_id = auth.uid()));
create policy students_write on students for all using (
  school_id = my_school() and my_role() in ('admin','principal'));

alter table attendance enable row level security;
create policy att_read on attendance for select using (
  school_id = my_school() and (my_role() <> 'parent'
    or student_id in (select id from students where parent_user_id = auth.uid())));
create policy att_write on attendance for insert with check (
  school_id = my_school() and my_role() in ('admin','principal','teacher'));
create policy att_update on attendance for update using (
  school_id = my_school() and my_role() in ('admin','principal','teacher'));

alter table payslips enable row level security;
create policy payslip_read on payslips for select using (
  my_role() in ('admin','principal','accountant')
  or staff_id in (select id from staff where profile_id = auth.uid()));
-- (repeat the same school_id + role pattern for remaining tables)
