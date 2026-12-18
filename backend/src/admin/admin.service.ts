import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { DatabaseService, ProfileRow } from '../database/database.service';

const USER_STATUS = ['ACTIVE', 'SUSPENDED'];
const ROLES = ['USER', 'ADMIN', 'SUPER_ADMIN'];
const REQUESTS = ['ACCEPTED', 'REJECTED'];
const REPORTS = ['UNDER_REVIEW', 'RESOLVED', 'DISMISSED'];
const GROUPS = ['FORMING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

@Injectable()
export class AdminService {
  constructor(private readonly db: DatabaseService) {}

  async overview() {
    const users = await this.db.query(
      `select p.id, p.full_name, p.email, p.phone, p.role, p.status, p.credit_score, w.balance
       from profiles p left join wallets w on w.profile_id = p.id
       order by p.id`,
    );
    const trips = await this.db.query(
      `select t.id, p.full_name, t.origin, t.destination, t.departure_at, t.status
       from trips t join profiles p on p.id = t.profile_id order by t.id desc`,
    );
    const groups = await this.db.query(
      `select g.id, g.title, g.status, g.origin_area, g.destination_area, g.capacity,
              (select count(*)::int from group_members gm where gm.group_id = g.id) as members
       from ride_groups g order by g.id`,
    );
    const requests = await this.db.query(
      `select r.id, r.status, p.full_name, g.title, r.group_id, r.profile_id
       from join_requests r
       join profiles p on p.id = r.profile_id
       join ride_groups g on g.id = r.group_id
       order by r.id desc`,
    );
    const reports = await this.db.query(
      `select r.id, r.reason, r.details, r.status, a.full_name as reporter, b.full_name as reported
       from reports r
       join profiles a on a.id = r.reporter_id
       left join profiles b on b.id = r.reported_profile_id
       order by r.id desc`,
    );
    const logs = await this.db.query(
      `select l.id, l.action, l.target_type, l.target_id, l.reason, p.full_name as admin_name,
              l.created_at::text as created_at
       from admin_audit_logs l join profiles p on p.id = l.admin_id
       order by l.id desc limit 20`,
    );
    return { users, trips, groups, requests, reports, logs };
  }

  async setStatus(me: ProfileRow, profileId: number, status: string) {
    if (!Number.isInteger(profileId) || !USER_STATUS.includes(status)) {
      throw new BadRequestException('وضعیت نامعتبر است.');
    }
    if (profileId === me.id) throw new BadRequestException('نمی‌توانید حساب خودتان را مسدود کنید.');
    const updated = await this.db.query('update profiles set status = $1 where id = $2 returning id', [
      status,
      profileId,
    ]);
    if (!updated[0]) throw new BadRequestException('کاربر پیدا نشد.');
    await this.audit(me.id, status === 'SUSPENDED' ? 'SUSPEND_USER' : 'ACTIVATE_USER', 'PROFILE', profileId, 'تغییر وضعیت از پنل');
    return { ok: true };
  }

  async setRole(me: ProfileRow, profileId: number, role: string) {
    if (me.role !== 'SUPER_ADMIN') throw new ForbiddenException('فقط مدیر ارشد می‌تواند نقش را عوض کند.');
    if (!Number.isInteger(profileId) || !ROLES.includes(role)) {
      throw new BadRequestException('نقش نامعتبر است.');
    }
    const updated = await this.db.query('update profiles set role = $1 where id = $2 returning id', [role, profileId]);
    if (!updated[0]) throw new BadRequestException('کاربر پیدا نشد.');
    await this.audit(me.id, 'SET_ROLE', 'PROFILE', profileId, role);
    return { ok: true };
  }

  async resolveRequest(me: ProfileRow, requestId: number, decision: string) {
    if (!Number.isInteger(requestId) || !REQUESTS.includes(decision)) {
      throw new BadRequestException('تصمیم نامعتبر است.');
    }
    const req = await this.db.one<{ group_id: number; profile_id: number; status: string }>(
      'select group_id, profile_id, status from join_requests where id = $1',
      [requestId],
    );
    if (!req || req.status !== 'PENDING') throw new BadRequestException('درخواست باز نیست.');
    const group = await this.db.one<{ capacity: number; members: number }>(
      `select capacity, (select count(*)::int from group_members gm where gm.group_id = g.id) as members
       from ride_groups g where g.id = $1`,
      [req.group_id],
    );
    if (decision === 'ACCEPTED' && group && group.members >= group.capacity) {
      throw new BadRequestException('ظرفیت گروه پر است.');
    }
    await this.db.query('update join_requests set status = $1 where id = $2', [decision, requestId]);
    if (decision === 'ACCEPTED') {
      await this.db.query(
        `insert into group_members (group_id, profile_id, member_status)
         values ($1, $2, 'JOINED')
         on conflict (group_id, profile_id) do nothing`,
        [req.group_id, req.profile_id],
      );
    }
    await this.audit(me.id, decision, 'JOIN_REQUEST', requestId, 'بررسی درخواست عضویت');
    return { ok: true };
  }

  async resolveReport(me: ProfileRow, reportId: number, status: string) {
    if (!Number.isInteger(reportId) || !REPORTS.includes(status)) {
      throw new BadRequestException('وضعیت نامعتبر است.');
    }
    const updated = await this.db.query('update reports set status = $1 where id = $2 returning id', [
      status,
      reportId,
    ]);
    if (!updated[0]) throw new BadRequestException('گزارش پیدا نشد.');
    await this.audit(me.id, 'REPORT_STATUS', 'REPORT', reportId, status);
    return { ok: true };
  }

  async setGroupStatus(me: ProfileRow, groupId: number, status: string) {
    if (!Number.isInteger(groupId) || !GROUPS.includes(status)) {
      throw new BadRequestException('وضعیت گروه نامعتبر است.');
    }
    const updated = await this.db.query('update ride_groups set status = $1 where id = $2 returning id', [
      status,
      groupId,
    ]);
    if (!updated[0]) throw new BadRequestException('گروه پیدا نشد.');
    await this.audit(me.id, 'GROUP_STATUS', 'RIDE_GROUP', groupId, status);
    return { ok: true };
  }

  private audit(adminId: number, action: string, targetType: string, targetId: number, reason: string) {
    return this.db.query(
      `insert into admin_audit_logs (admin_id, action, target_type, target_id, reason)
       values ($1, $2, $3, $4, $5)`,
      [adminId, action, targetType, targetId, reason],
    );
  }
}
