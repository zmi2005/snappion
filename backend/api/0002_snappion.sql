-- Schema mirrored from the SQLite file in github.com/zmi2005/snappion
-- (backend/snappion.db): users, wallets, trips, ride groups, reports.

create table if not exists profiles (
  id serial primary key,
  auth_user_id text unique,
  full_name text not null,
  email text unique,
  phone text,
  role text not null default 'USER' check (role in ('USER','ADMIN','SUPER_ADMIN')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE','SUSPENDED')),
  credit_score integer not null default 100,
  created_at timestamptz not null default now()
);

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
