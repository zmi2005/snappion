import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { authMiddleware } from "@/lib/auth/middleware";

type Profile = {
  id: number;
  authUserId: string | null;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  creditScore: number;
};

async function loadMine(userId: string): Promise<Profile> {
  const sql = await getSql();
  const { getSessionUser } = await import("@/lib/auth/verify.server");
  const session = await getSessionUser();
  const email = session?.email ?? null;
  const existing = await sql<{ id: number; auth_user_id: string | null; full_name: string; email: string | null; phone: string | null; role: string; status: string; credit_score: number }>`select id, auth_user_id, full_name, email, phone, role, status, credit_score from profiles where auth_user_id = ${userId} limit 1`;
  if (existing[0]) return mapProfile(existing[0]);
  const admins = await sql<{ n: number }>`select count(*)::int as n from profiles where role in ('ADMIN','SUPER_ADMIN') and auth_user_id is not null`;
  const role = (admins[0]?.n ?? 0) === 0 ? "SUPER_ADMIN" : "USER";
  const name = email ? email.split("@")[0] : "کاربر اسنپیون";
  const inserted = await sql<{ id: number; auth_user_id: string | null; full_name: string; email: string | null; phone: string | null; role: string; status: string; credit_score: number }>`insert into profiles (auth_user_id, full_name, email, role, credit_score) values (${userId}, ${name}, ${email}, ${role}, 100) returning id, auth_user_id, full_name, email, phone, role, status, credit_score`;
  const row = inserted[0];
  await sql`insert into wallets (profile_id, balance, currency) values (${row.id}, 120000, 'IRR')`;
  const days = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه"];
  for (const day of days) {
    await sql`insert into weekly_plans (profile_id, weekday, depart_time, origin, destination, ready) values (${row.id}, ${day}, '07:00', 'خانه', 'دانشگاه تهران', ${day === "شنبه" || day === "دوشنبه" || day === "چهارشنبه"}) on conflict (profile_id, weekday) do nothing`;
  }
  return mapProfile(row);
}

function mapProfile(row: { id: number; auth_user_id: string | null; full_name: string; email: string | null; phone: string | null; role: string; status: string; credit_score: number; }): Profile {
  return { id: row.id, authUserId: row.auth_user_id, fullName: row.full_name, email: row.email, phone: row.phone, role: row.role, status: row.status, creditScore: row.credit_score };
}

async function requireStaff(userId: string) {
  const me = await loadMine(userId);
  if (me.role !== "ADMIN" && me.role !== "SUPER_ADMIN") throw new Error("فقط مدیر به این بخش دسترسی دارد.");
  if (me.status === "SUSPENDED") throw new Error("حساب شما مسدود است.");
  return me;
}

export const getHome = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(async ({ context }) => {
  const sql = await getSql();
  const me = await loadMine(context.userId);
  const wallet = await sql<{ balance: number; currency: string }>`select balance, currency from wallets where profile_id = ${me.id} limit 1`;
  const txs = await sql<{ id: number; amount: number; transaction_type: string; description: string | null; created_at: string }>`select t.id, t.amount, t.transaction_type, t.description, t.created_at::text as created_at from wallet_transactions t join wallets w on w.id = t.wallet_id where w.profile_id = ${me.id} order by t.id desc limit 8`;
  const plans = await sql<{ id: number; weekday: string; depart_time: string; origin: string; destination: string; ready: boolean }>`select id, weekday, depart_time, origin, destination, ready from weekly_plans where profile_id = ${me.id} order by id`;
  const groups = await sql<{ id: number; title: string; origin_area: string; destination_area: string; departure_at: string; meetup: string | null; capacity: number; status: string; fare_total: number; members: number; joined: boolean }>`select g.id, g.title, g.origin_area, g.destination_area, g.departure_at, g.meetup, g.capacity, g.status, g.fare_total, (select count(*)::int from group_members gm where gm.group_id = g.id) as members, exists(select 1 from group_members gm where gm.group_id = g.id and gm.profile_id = ${me.id}) as joined from ride_groups g order by g.departure_at`;
  const members = await sql<{ group_id: number; full_name: string }>`select gm.group_id, p.full_name from group_members gm join profiles p on p.id = gm.profile_id order by gm.id`;
  const myTrips = await sql<{ id: number; origin: string; destination: string; departure_at: string; status: string; notes: string | null }>`select id, origin, destination, departure_at, status, notes from trips where profile_id = ${me.id} order by departure_at`;
  const paid = await sql<{ group_id: number | null; amount: number }>`select group_id, amount from payments where profile_id = ${me.id} and status = 'PAID'`;
  return { me, wallet: wallet[0] ?? { balance: 0, currency: "IRR" }, txs, plans, groups, members, myTrips, paid };
});

export const setPlanReady = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { id: number; ready: boolean }) => { if (!Number.isInteger(input.id)) throw new Error("bad id"); return { id: input.id, ready: Boolean(input.ready) }; }).handler(async ({ context, data }) => { const sql = await getSql(); const me = await loadMine(context.userId); await sql`update weekly_plans set ready = ${data.ready} where id = ${data.id} and profile_id = ${me.id}`; return { ok: true }; });

export const createTrip = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { origin: string; destination: string; departureAt: string }) => { const origin = input.origin.trim(); const destination = input.destination.trim(); const departureAt = input.departureAt.trim(); if (!origin || !destination || !departureAt) throw new Error("missing"); return { origin, destination, departureAt }; }).handler(async ({ context, data }) => { const sql = await getSql(); const me = await loadMine(context.userId); if (me.status === "SUSPENDED") throw new Error("suspended"); await sql`insert into trips (profile_id, origin, destination, departure_at, notes) values (${me.id}, ${data.origin}, ${data.destination}, ${data.departureAt}, '')`; return { ok: true }; });

export const requestJoin = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { groupId: number }) => { if (!Number.isInteger(input.groupId)) throw new Error("bad group"); return input; }).handler(async ({ context, data }) => { const sql = await getSql(); const me = await loadMine(context.userId); if (me.status === "SUSPENDED") throw new Error("suspended"); const already = await sql<{ id: number }>`select id from group_members where group_id = ${data.groupId} and profile_id = ${me.id} limit 1`; if (already[0]) return { ok: true }; const pending = await sql<{ id: number }>`select id from join_requests where group_id = ${data.groupId} and profile_id = ${me.id} and status = 'PENDING' limit 1`; if (!pending[0]) await sql`insert into join_requests (group_id, profile_id, status) values (${data.groupId}, ${me.id}, 'PENDING')`; return { ok: true }; });

export const payShare = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { groupId: number }) => { if (!Number.isInteger(input.groupId)) throw new Error("bad group"); return input; }).handler(async ({ context, data }) => { const sql = await getSql(); const me = await loadMine(context.userId); const groups = await sql<{ fare_total: number; members: number }>`select fare_total, (select count(*)::int from group_members gm where gm.group_id = g.id) as members from ride_groups g where g.id = ${data.groupId}`; const group = groups[0]; if (!group) throw new Error("not found"); const share = Math.ceil(group.fare_total / Math.max(group.members, 1)); const dup = await sql<{ id: number }>`select id from payments where profile_id = ${me.id} and group_id = ${data.groupId} and status = 'PAID' limit 1`; if (dup[0]) return { ok: true, share, already: true }; const wallets = await sql<{ id: number; balance: number }>`select id, balance from wallets where profile_id = ${me.id} limit 1`; const wallet = wallets[0]; if (!wallet || wallet.balance < share) throw new Error("insufficient"); await sql`update wallets set balance = balance - ${share}, updated_at = now() where id = ${wallet.id}`; await sql`insert into wallet_transactions (wallet_id, amount, transaction_type, description) values (${wallet.id}, ${-share}, 'DEBIT', 'share')`; await sql`insert into payments (profile_id, group_id, amount, status) values (${me.id}, ${data.groupId}, ${share}, 'PAID')`; return { ok: true, share, already: false }; });

export const updateProfile = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { fullName: string; phone: string }) => ({ fullName: input.fullName.trim().slice(0, 80), phone: input.phone.trim().slice(0, 20) })).handler(async ({ context, data }) => { if (!data.fullName) throw new Error("name"); const sql = await getSql(); const me = await loadMine(context.userId); await sql`update profiles set full_name = ${data.fullName}, phone = ${data.phone || null} where id = ${me.id}`; return { ok: true }; });

export const fileReport = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { reportedName: string; reason: string; details: string }) => ({ reportedName: input.reportedName.trim().slice(0, 80), reason: input.reason.trim().slice(0, 120), details: input.details.trim().slice(0, 500) })).handler(async ({ context, data }) => { if (!data.reason) throw new Error("reason"); const sql = await getSql(); const me = await loadMine(context.userId); const targets = data.reportedName ? await sql<{ id: number }>`select id from profiles where full_name = ${data.reportedName} limit 1` : []; await sql`insert into reports (reporter_id, reported_profile_id, reason, details) values (${me.id}, ${targets[0]?.id ?? null}, ${data.reason}, ${data.details})`; return { ok: true }; });

export const adminOverview = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(async ({ context }) => {
  const me = await requireStaff(context.userId);
  const sql = await getSql();
  const users = await sql`select p.id, p.full_name, p.email, p.phone, p.role, p.status, p.credit_score, w.balance from profiles p left join wallets w on w.profile_id = p.id order by p.id`;
  const trips = await sql`select t.id, p.full_name, t.origin, t.destination, t.departure_at, t.status from trips t join profiles p on p.id = t.profile_id order by t.id desc`;
  const groups = await sql`select g.id, g.title, g.status, g.origin_area, g.destination_area, g.capacity, (select count(*)::int from group_members gm where gm.group_id = g.id) as members from ride_groups g order by g.id`;
  const requests = await sql`select r.id, r.status, p.full_name, g.title, r.group_id, r.profile_id from join_requests r join profiles p on p.id = r.profile_id join ride_groups g on g.id = r.group_id order by r.id desc`;
  const reports = await sql`select r.id, r.reason, r.details, r.status, a.full_name as reporter, b.full_name as reported from reports r join profiles a on a.id = r.reporter_id left join profiles b on b.id = r.reported_profile_id order by r.id desc`;
  const logs = await sql`select l.id, l.action, l.target_type, l.target_id, l.reason, p.full_name as admin_name, l.created_at::text as created_at from admin_audit_logs l join profiles p on p.id = l.admin_id order by l.id desc limit 20`;
  return { me, users, trips, groups, requests, reports, logs };
});

export const adminSetStatus = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { profileId: number; status: string }) => { if (input.status !== "ACTIVE" && input.status !== "SUSPENDED") throw new Error("bad"); return input; }).handler(async ({ context, data }) => { const me = await requireStaff(context.userId); if (data.profileId === me.id) throw new Error("self"); const sql = await getSql(); await sql`update profiles set status = ${data.status} where id = ${data.profileId}`; await sql`insert into admin_audit_logs (admin_id, action, target_type, target_id, reason) values (${me.id}, ${data.status}, 'PROFILE', ${data.profileId}, 'status')`; return { ok: true }; });

export const adminSetRole = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { profileId: number; role: string }) => { if (!["USER", "ADMIN", "SUPER_ADMIN"].includes(input.role)) throw new Error("bad"); return input; }).handler(async ({ context, data }) => { const me = await requireStaff(context.userId); if (me.role !== "SUPER_ADMIN") throw new Error("forbidden"); const sql = await getSql(); await sql`update profiles set role = ${data.role} where id = ${data.profileId}`; await sql`insert into admin_audit_logs (admin_id, action, target_type, target_id, reason) values (${me.id}, 'SET_ROLE', 'PROFILE', ${data.profileId}, ${data.role})`; return { ok: true }; });

export const adminResolveRequest = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { requestId: number; decision: string }) => { if (input.decision !== "ACCEPTED" && input.decision !== "REJECTED") throw new Error("bad"); return input; }).handler(async ({ context, data }) => { const me = await requireStaff(context.userId); const sql = await getSql(); const rows = await sql<{ group_id: number; profile_id: number; status: string }>`select group_id, profile_id, status from join_requests where id = ${data.requestId}`; const req = rows[0]; if (!req || req.status !== "PENDING") throw new Error("closed"); await sql`update join_requests set status = ${data.decision} where id = ${data.requestId}`; if (data.decision === "ACCEPTED") await sql`insert into group_members (group_id, profile_id, member_status) values (${req.group_id}, ${req.profile_id}, 'JOINED') on conflict (group_id, profile_id) do nothing`; await sql`insert into admin_audit_logs (admin_id, action, target_type, target_id, reason) values (${me.id}, ${data.decision}, 'JOIN_REQUEST', ${data.requestId}, 'review')`; return { ok: true }; });

export const adminResolveReport = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { reportId: number; status: string }) => { if (!["UNDER_REVIEW", "RESOLVED", "DISMISSED"].includes(input.status)) throw new Error("bad"); return input; }).handler(async ({ context, data }) => { const me = await requireStaff(context.userId); const sql = await getSql(); await sql`update reports set status = ${data.status} where id = ${data.reportId}`; await sql`insert into admin_audit_logs (admin_id, action, target_type, target_id, reason) values (${me.id}, 'REPORT_STATUS', 'REPORT', ${data.reportId}, ${data.status})`; return { ok: true }; });

export const adminSetGroupStatus = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input: { groupId: number; status: string }) => { if (!["FORMING", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(input.status)) throw new Error("bad"); return input; }).handler(async ({ context, data }) => { const me = await requireStaff(context.userId); const sql = await getSql(); await sql`update ride_groups set status = ${data.status} where id = ${data.groupId}`; await sql`insert into admin_audit_logs (admin_id, action, target_type, target_id, reason) values (${me.id}, 'GROUP_STATUS', 'RIDE_GROUP', ${data.groupId}, ${data.status})`; return { ok: true }; });
