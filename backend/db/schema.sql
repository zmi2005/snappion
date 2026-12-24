-- Snappion Postgres schema.
-- Designed from the SQLite snapshot at backend/snappion (1).db
-- (users, wallets, trips, groups, payments, reports) and extended
-- with roles, weekly plans, join requests and an admin audit log.
-- Safe to run on every startup.

create table if not exists profiles (
  id serial primary key,
  full_name text not null,
  email text unique,
  phone text,
  role text not null default 'USER' check (role in ('USER','ADMIN','SUPER_ADMIN')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE','SUSPENDED')),
  credit_score integer not null default 100,
  password_hash text,
  created_at timestamptz not null default now()
);

alter table profiles add column if not exists password_hash text;

create table if not exists wallets (
  id serial primary key,
  profile_id integer not null unique references profiles(id),
  balance integer not null default 0,
  currency text not null default 'IRR',
  updated_at timestamptz not null default now()
);

create table if not exists wallet_transactions (
  id serial primary key,
  wallet_id integer not null references wallets(id),
  amount integer not null,
  transaction_type text not null check (transaction_type in ('CREDIT','DEBIT','PENALTY','REFUND')),
  description text,
  created_at timestamptz not null default now()
);

create table if not exists trips (
  id serial primary key,
  profile_id integer not null references profiles(id),
  origin text not null,
  destination text not null,
  departure_at text not null,
  seats_needed integer not null default 1 check (seats_needed > 0),
  status text not null default 'OPEN' check (status in ('OPEN','MATCHED','COMPLETED','CANCELLED')),
  notes text,
  fare_total integer not null default 150000,
  created_at timestamptz not null default now()
);

create table if not exists ride_groups (
  id serial primary key,
  title text not null,
  origin_area text not null,
  destination_area text not null,
  departure_at text not null,
  meetup text,
  capacity integer not null default 4 check (capacity > 0),
  status text not null default 'FORMING' check (status in ('FORMING','CONFIRMED','COMPLETED','CANCELLED')),
  fare_total integer not null default 150000,
  created_at timestamptz not null default now()
);

create table if not exists group_members (
  id serial primary key,
  group_id integer not null references ride_groups(id) on delete cascade,
  profile_id integer not null references profiles(id),
  trip_id integer references trips(id),
  member_status text not null default 'JOINED',
  joined_at timestamptz not null default now(),
  unique (group_id, profile_id)
);

create table if not exists join_requests (
  id serial primary key,
  trip_id integer references trips(id),
  group_id integer not null references ride_groups(id),
  profile_id integer not null references profiles(id),
  status text not null default 'PENDING' check (status in ('PENDING','ACCEPTED','REJECTED','CANCELLED')),
  created_at timestamptz not null default now()
);

create table if not exists reports (
  id serial primary key,
  reporter_id integer not null references profiles(id),
  reported_profile_id integer references profiles(id),
  trip_id integer references trips(id),
  reason text not null,
  details text,
  status text not null default 'OPEN' check (status in ('OPEN','UNDER_REVIEW','RESOLVED','DISMISSED')),
  created_at timestamptz not null default now()
);

create table if not exists admin_audit_logs (
  id serial primary key,
  admin_id integer not null references profiles(id),
  action text not null,
  target_type text not null,
  target_id integer,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists weekly_plans (
  id serial primary key,
  profile_id integer not null references profiles(id),
  weekday text not null,
  depart_time text not null,
  origin text not null,
  destination text not null,
  ready boolean not null default false,
  unique (profile_id, weekday)
);

create table if not exists payments (
  id serial primary key,
  profile_id integer not null references profiles(id),
  group_id integer references ride_groups(id),
  amount integer not null,
  status text not null default 'PAID' check (status in ('PAID','FAILED')),
  created_at timestamptz not null default now()
);

create index if not exists trips_profile_idx on trips (profile_id);
create index if not exists reports_status_idx on reports (status);

insert into profiles (id, full_name, email, phone, role, status, credit_score, created_at)
values
  (1, 'مریم احمدی', 'maryam@example.test', '09120000001', 'USER', 'ACTIVE', 95, '2026-12-02 12:50:42+00'),
  (2, 'علی رضایی', 'ali@example.test', '09120000002', 'USER', 'ACTIVE', 88, '2026-12-02 12:50:42+00'),
  (3, 'سارا محمدی', 'sara@example.test', '09120000003', 'USER', 'ACTIVE', 98, '2026-12-02 12:50:42+00'),
  (4, 'رضا کریمی', 'reza@example.test', '09120000004', 'USER', 'ACTIVE', 82, '2026-12-02 12:50:42+00'),
  (5, 'نگار حسینی', 'negar@example.test', '09120000005', 'USER', 'ACTIVE', 91, '2026-12-02 12:50:42+00'),
  (6, 'مدیر سامانه', 'admin@example.test', '09120000090', 'ADMIN', 'ACTIVE', 100, '2026-12-02 12:50:42+00'),
  (7, 'مدیر ارشد', 'root@example.test', '09120000099', 'SUPER_ADMIN', 'ACTIVE', 100, '2026-12-02 12:50:42+00')
on conflict (id) do nothing;

insert into wallets (id, profile_id, balance, currency, updated_at) values
  (1, 1, 850000, 'IRR', '2026-12-02 12:50:42+00'),
  (2, 2, 420000, 'IRR', '2026-12-02 12:50:42+00'),
  (3, 3, 1200000, 'IRR', '2026-12-02 12:50:42+00'),
  (4, 4, 300000, 'IRR', '2026-12-02 12:50:42+00'),
  (5, 5, 650000, 'IRR', '2026-12-02 12:50:42+00'),
  (6, 6, 500000, 'IRR', '2026-12-02 12:50:42+00'),
  (7, 7, 500000, 'IRR', '2026-12-02 12:50:42+00')
on conflict (id) do nothing;

insert into wallet_transactions (id, wallet_id, amount, transaction_type, description, created_at) values
  (1, 1, 200000, 'CREDIT', 'شارژ آزمایشی کیف پول', '2026-12-02 12:50:42+00'),
  (2, 1, -50000, 'DEBIT', 'هزینه آزمایشی سفر', '2026-12-02 12:50:42+00'),
  (3, 2, -30000, 'PENALTY', 'جریمه آزمایشی لغو دیرهنگام', '2026-12-02 12:50:42+00'),
  (4, 3, 100000, 'REFUND', 'بازگشت وجه آزمایشی', '2026-12-02 12:50:42+00')
on conflict (id) do nothing;

insert into trips (id, profile_id, origin, destination, departure_at, seats_needed, status, notes, fare_total) values
  (1, 1, 'میدان ونک', 'دانشگاه تهران', '2026-12-03 07:30', 1, 'OPEN', 'سفر روزانه به دانشگاه', 150000),
  (2, 2, 'میدان ولیعصر', 'دانشگاه تهران', '2026-12-03 07:40', 1, 'OPEN', '', 150000),
  (3, 3, 'صادقیه', 'دانشگاه شریف', '2026-12-03 08:00', 1, 'OPEN', '', 180000),
  (4, 4, 'میدان ونک', 'دانشگاه تهران', '2026-12-03 07:35', 1, 'MATCHED', '', 150000),
  (5, 5, 'تهرانپارس', 'دانشگاه علم و صنعت', '2026-12-03 07:50', 1, 'OPEN', '', 160000),
  (6, 1, 'دانشگاه تهران', 'میدان ونک', '2026-12-03 16:00', 1, 'OPEN', 'مسیر برگشت', 150000)
on conflict (id) do nothing;

insert into ride_groups (id, title, origin_area, destination_area, departure_at, meetup, capacity, status, fare_total) values
  (1, 'گروه ونک به دانشگاه تهران', 'میدان ونک', 'دانشگاه تهران', '2026-12-03 07:30', 'ورودی شمالی مترو ونک', 4, 'FORMING', 150000),
  (2, 'گروه صادقیه به شریف', 'صادقیه', 'دانشگاه شریف', '2026-12-03 08:00', 'خروجی غربی مترو صادقیه', 4, 'FORMING', 180000),
  (3, 'گروه ونک - مسیر برگشت', 'دانشگاه تهران', 'میدان ونک', '2026-12-03 16:00', 'درب شمالی پردیس مرکزی', 4, 'CONFIRMED', 150000)
on conflict (id) do nothing;

insert into group_members (id, group_id, profile_id, trip_id, member_status) values
  (1, 1, 1, 1, 'JOINED'),
  (2, 1, 4, 4, 'JOINED'),
  (3, 2, 3, 3, 'JOINED'),
  (4, 3, 1, 6, 'JOINED')
on conflict (id) do nothing;

insert into join_requests (id, trip_id, group_id, profile_id, status) values
  (1, 2, 1, 2, 'PENDING'),
  (2, 5, 2, 5, 'PENDING'),
  (3, 4, 1, 4, 'ACCEPTED')
on conflict (id) do nothing;

insert into reports (id, reporter_id, reported_profile_id, trip_id, reason, details, status) values
  (1, 1, 2, 2, 'تأخیر در حضور', 'گزارش آزمایشی برای بررسی پنل مدیریت', 'OPEN')
on conflict (id) do nothing;

insert into admin_audit_logs (id, admin_id, action, target_type, target_id, reason) values
  (1, 6, 'CREATE_DEMO_REPORT', 'REPORT', 1, 'ثبت داده آزمایشی اولیه')
on conflict (id) do nothing;

insert into weekly_plans (profile_id, weekday, depart_time, origin, destination, ready) values
  (1, 'شنبه', '07:30', 'میدان ونک', 'دانشگاه تهران', true),
  (1, 'یکشنبه', '07:30', 'میدان ونک', 'دانشگاه تهران', false),
  (1, 'دوشنبه', '07:30', 'میدان ونک', 'دانشگاه تهران', true),
  (1, 'سه‌شنبه', '07:30', 'میدان ونک', 'دانشگاه تهران', false),
  (1, 'چهارشنبه', '07:30', 'میدان ونک', 'دانشگاه تهران', true),
  (2, 'شنبه', '07:40', 'میدان ولیعصر', 'دانشگاه تهران', true),
  (2, 'دوشنبه', '07:40', 'میدان ولیعصر', 'دانشگاه تهران', true),
  (2, 'چهارشنبه', '07:40', 'میدان ولیعصر', 'دانشگاه تهران', false),
  (3, 'شنبه', '08:00', 'صادقیه', 'دانشگاه شریف', true),
  (3, 'سه‌شنبه', '08:00', 'صادقیه', 'دانشگاه شریف', true),
  (4, 'شنبه', '07:35', 'میدان ونک', 'دانشگاه تهران', true),
  (5, 'شنبه', '07:50', 'تهرانپارس', 'دانشگاه علم و صنعت', true)
on conflict (profile_id, weekday) do nothing;

select setval(pg_get_serial_sequence('profiles','id'), greatest((select max(id) from profiles), 1));
select setval(pg_get_serial_sequence('wallets','id'), greatest((select max(id) from wallets), 1));
select setval(pg_get_serial_sequence('wallet_transactions','id'), greatest((select max(id) from wallet_transactions), 1));
select setval(pg_get_serial_sequence('trips','id'), greatest((select max(id) from trips), 1));
select setval(pg_get_serial_sequence('ride_groups','id'), greatest((select max(id) from ride_groups), 1));
select setval(pg_get_serial_sequence('group_members','id'), greatest((select max(id) from group_members), 1));
select setval(pg_get_serial_sequence('join_requests','id'), greatest((select max(id) from join_requests), 1));
select setval(pg_get_serial_sequence('reports','id'), greatest((select max(id) from reports), 1));
select setval(pg_get_serial_sequence('admin_audit_logs','id'), greatest((select max(id) from admin_audit_logs), 1));
select setval(pg_get_serial_sequence('weekly_plans','id'), greatest((select coalesce(max(id), 1) from weekly_plans), 1));
select setval(pg_get_serial_sequence('payments','id'), greatest((select coalesce(max(id), 1) from payments), 1));

-- Phase 1 payment integrity. Existing rows are not updated or deleted.
-- If duplicate paid shares already exist, the index is skipped so startup
-- still succeeds; the API also rejects a second payment in a transaction.
do $$
begin
  if not exists (
    select 1 from pg_indexes where indexname = 'payments_one_paid_per_group'
  ) then
    if not exists (
      select 1
      from payments
      where status = 'PAID' and group_id is not null
      group by profile_id, group_id
      having count(*) > 1
    ) then
      create unique index payments_one_paid_per_group
        on payments (profile_id, group_id)
        where status = 'PAID' and group_id is not null;
    end if;
  end if;
end $$;
