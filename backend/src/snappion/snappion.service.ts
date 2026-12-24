import { BadRequestException, Injectable } from '@nestjs/common';
import { publicProfile } from '../auth/auth.service';
import { shareOf } from '../common/money';
import { DatabaseService, ProfileRow } from '../database/database.service';

function isUniqueViolation(error: unknown) {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505';
}

@Injectable()
export class SnappionService {
  constructor(private readonly db: DatabaseService) {}

  private assertNotSuspended(me: ProfileRow, message: string) {
    if (me.status === 'SUSPENDED') throw new BadRequestException(message);
  }

  async home(me: ProfileRow) {
    const wallet = await this.db.one<{ balance: number; currency: string }>(
      'select balance, currency from wallets where profile_id = $1 limit 1',
      [me.id],
    );
    const txs = await this.db.query(
      `select t.id, t.amount, t.transaction_type, t.description, t.created_at::text as created_at
       from wallet_transactions t
       join wallets w on w.id = t.wallet_id
       where w.profile_id = $1
       order by t.id desc limit 8`,
      [me.id],
    );
    const plans = await this.db.query(
      `select id, weekday, depart_time, origin, destination, ready
       from weekly_plans where profile_id = $1 order by id`,
      [me.id],
    );
    const groups = await this.db.query(
      `select g.id, g.title, g.origin_area, g.destination_area, g.departure_at, g.meetup,
              g.capacity, g.status, g.fare_total,
              (select count(*)::int from group_members gm where gm.group_id = g.id) as members,
              exists(select 1 from group_members gm where gm.group_id = g.id and gm.profile_id = $1) as joined,
              exists(select 1 from join_requests jr where jr.group_id = g.id and jr.profile_id = $1 and jr.status = 'PENDING') as pending
       from ride_groups g
       order by g.departure_at`,
      [me.id],
    );
    const members = await this.db.query(
      `select gm.group_id, p.full_name
       from group_members gm join profiles p on p.id = gm.profile_id
       order by gm.id`,
    );
    const myTrips = await this.db.query(
      `select id, origin, destination, departure_at, status, notes
       from trips where profile_id = $1 order by departure_at`,
      [me.id],
    );
    const paid = await this.db.query(
      `select group_id, amount from payments where profile_id = $1 and status = 'PAID'`,
      [me.id],
    );
    return {
      me: publicProfile(me),
      wallet: wallet ?? { balance: 0, currency: 'IRR' },
      txs,
      plans,
      groups,
      members,
      myTrips,
      paid,
    };
  }

  async setPlanReady(me: ProfileRow, id: number, ready: boolean) {
    if (!Number.isInteger(id)) throw new BadRequestException('شناسه نامعتبر است.');
    await this.db.query('update weekly_plans set ready = $1 where id = $2 and profile_id = $3', [
      ready,
      id,
      me.id,
    ]);
    return { ok: true };
  }

  async createTrip(me: ProfileRow, input: { origin?: string; destination?: string; departureAt?: string }) {
    this.assertNotSuspended(me, 'حساب شما مسدود است و نمی‌توانید سفر ثبت کنید.');
    const origin = String(input.origin || '').trim().slice(0, 120);
    const destination = String(input.destination || '').trim().slice(0, 120);
    const departureAt = String(input.departureAt || '').trim().slice(0, 40);
    if (!origin || !destination || !departureAt) {
      throw new BadRequestException('مبدأ، مقصد و زمان لازم است.');
    }
    await this.db.query(
      `insert into trips (profile_id, origin, destination, departure_at, notes)
       values ($1, $2, $3, $4, '')`,
      [me.id, origin, destination, departureAt],
    );
    return { ok: true };
  }

  async cancelTrip(me: ProfileRow, tripId: number) {
    if (!Number.isInteger(tripId)) throw new BadRequestException('سفر نامعتبر است.');
    const updated = await this.db.query(
      `update trips set status = 'CANCELLED'
       where id = $1 and profile_id = $2 and status in ('OPEN','MATCHED')
       returning id`,
      [tripId, me.id],
    );
    if (!updated[0]) throw new BadRequestException('این سفر قابل لغو نیست.');
    return { ok: true };
  }

  async topUp(me: ProfileRow, amount: number) {
    if (!Number.isInteger(amount) || amount < 10000 || amount > 5000000) {
      throw new BadRequestException('مبلغ شارژ باید بین ۱۰٬۰۰۰ و ۵٬۰۰۰٬۰۰۰ ریال باشد.');
    }
    this.assertNotSuspended(me, 'حساب مسدود است و نمی‌توانید کیف پول را شارژ کنید.');
    return this.db.transaction(async (client) => {
      const locked = await client.query(
        `select id, balance from wallets where profile_id = $1 for update`,
        [me.id],
      );
      const current = locked.rows[0] as { id: number } | undefined;
      if (!current) throw new BadRequestException('کیف پول پیدا نشد.');
      const updated = await client.query(
        `update wallets set balance = balance + $1, updated_at = now()
         where id = $2 returning id, balance`,
        [amount, current.id],
      );
      const wallet = updated.rows[0] as { id: number; balance: number } | undefined;
      if (!wallet) throw new BadRequestException('کیف پول پیدا نشد.');
      await client.query(
        `insert into wallet_transactions (wallet_id, amount, transaction_type, description)
         values ($1, $2, 'CREDIT', 'شارژ کیف پول')`,
        [wallet.id, amount],
      );
      return { ok: true, balance: Number(wallet.balance) };
    });
  }

  async requestJoin(me: ProfileRow, groupId: number) {
    if (!Number.isInteger(groupId)) throw new BadRequestException('گروه نامعتبر است.');
    if (me.status === 'SUSPENDED') throw new BadRequestException('حساب مسدود است.');
    const group = await this.db.one('select id, capacity from ride_groups where id = $1', [groupId]);
    if (!group) throw new BadRequestException('گروه پیدا نشد.');
    const already = await this.db.one(
      'select id from group_members where group_id = $1 and profile_id = $2 limit 1',
      [groupId, me.id],
    );
    if (already) return { ok: true };
    const pending = await this.db.one(
      `select id from join_requests
       where group_id = $1 and profile_id = $2 and status = 'PENDING' limit 1`,
      [groupId, me.id],
    );
    if (!pending) {
      await this.db.query(
        `insert into join_requests (group_id, profile_id, status) values ($1, $2, 'PENDING')`,
        [groupId, me.id],
      );
    }
    return { ok: true };
  }

  async payShare(me: ProfileRow, groupId: number) {
    if (!Number.isInteger(groupId)) throw new BadRequestException('گروه نامعتبر است.');
    this.assertNotSuspended(me, 'حساب مسدود است و نمی‌توانید پرداخت کنید.');
    try {
      return await this.db.transaction(async (client) => {
        const members = await client.query(
          `select id from group_members where group_id = $1 and profile_id = $2 limit 1`,
          [groupId, me.id],
        );
        if (!members.rows[0]) {
          throw new BadRequestException('فقط عضو گروه می‌تواند سهم را پرداخت کند.');
        }
        const groups = await client.query(
          `select fare_total,
                  (select count(*)::int from group_members gm where gm.group_id = g.id) as members
           from ride_groups g where g.id = $1 for update`,
          [groupId],
        );
        const group = groups.rows[0] as { fare_total: number; members: number } | undefined;
        if (!group) throw new BadRequestException('سفر پیدا نشد.');
        const share = shareOf(Number(group.fare_total), Number(group.members));
        const locked = await client.query(
          `select id, balance from wallets where profile_id = $1 for update`,
          [me.id],
        );
        const wallet = locked.rows[0] as { id: number; balance: number } | undefined;
        if (!wallet) throw new BadRequestException('کیف پول پیدا نشد.');
        const dup = await client.query(
          `select id from payments where profile_id = $1 and group_id = $2 and status = 'PAID' limit 1`,
          [me.id, groupId],
        );
        if (dup.rows[0]) return { ok: true, share, already: true };
        if (Number(wallet.balance) < share) {
          throw new BadRequestException('موجودی کیف پول کافی نیست.');
        }
        const updated = await client.query(
          `update wallets set balance = balance - $1, updated_at = now()
           where id = $2 and balance >= $1
           returning id, balance`,
          [share, wallet.id],
        );
        if (!updated.rows[0]) throw new BadRequestException('موجودی کیف پول کافی نیست.');
        await client.query(
          `insert into payments (profile_id, group_id, amount, status) values ($1, $2, $3, 'PAID')`,
          [me.id, groupId, share],
        );
        await client.query(
          `insert into wallet_transactions (wallet_id, amount, transaction_type, description)
           values ($1, $2, 'DEBIT', 'پرداخت سهم سفر هم‌مسیر')`,
          [wallet.id, -share],
        );
        return { ok: true, share, already: false, balance: Number(updated.rows[0].balance) };
      });
    } catch (error) {
      if (isUniqueViolation(error)) return { ok: true, already: true };
      throw error;
    }
  }

  async updateProfile(me: ProfileRow, input: { fullName?: string; phone?: string }) {
    const fullName = String(input.fullName || '').trim().slice(0, 80);
    const phone = String(input.phone || '').trim().slice(0, 20);
    if (!fullName) throw new BadRequestException('نام را وارد کنید.');
    await this.db.query('update profiles set full_name = $1, phone = $2 where id = $3', [
      fullName,
      phone || null,
      me.id,
    ]);
    return { ok: true };
  }

  async fileReport(me: ProfileRow, input: { reportedName?: string; reason?: string; details?: string }) {
    const reportedName = String(input.reportedName || '').trim().slice(0, 80);
    const reason = String(input.reason || '').trim().slice(0, 120);
    const details = String(input.details || '').trim().slice(0, 500);
    if (!reason) throw new BadRequestException('دلیل گزارش لازم است.');
    const target = reportedName
      ? await this.db.one<{ id: number }>('select id from profiles where full_name = $1 limit 1', [
          reportedName,
        ])
      : null;
    await this.db.query(
      `insert into reports (reporter_id, reported_profile_id, reason, details)
       values ($1, $2, $3, $4)`,
      [me.id, target?.id ?? null, reason, details],
    );
    return { ok: true };
  }
}
