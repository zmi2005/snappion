import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { DatabaseService, ProfileRow } from '../database/database.service';
import { hashPassword, verifyPassword } from './password';
import { signToken, verifyToken } from './token';

const WEEK = [
  ['شنبه', true],
  ['یکشنبه', false],
  ['دوشنبه', true],
  ['سه‌شنبه', false],
  ['چهارشنبه', true],
] as const;

export function publicProfile(row: ProfileRow) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    status: row.status,
    creditScore: row.credit_score,
  };
}

@Injectable()
export class AuthService {
  constructor(private readonly db: DatabaseService) {}

  async register(input: { fullName?: string; email?: string; password?: string; phone?: string }) {
    const fullName = String(input.fullName || '').trim().slice(0, 80);
    const email = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');
    const phone = String(input.phone || '').trim().slice(0, 20);
    if (fullName.length < 2) throw new BadRequestException('نام را وارد کنید.');
    if (!email.includes('@') || email.length > 120) throw new BadRequestException('ایمیل نامعتبر است.');
    if (password.length < 6) throw new BadRequestException('رمز باید حداقل ۶ کاراکتر باشد.');
    const existing = await this.db.one('select id from profiles where email = $1', [email]);
    if (existing) throw new BadRequestException('این ایمیل قبلاً ثبت شده است.');
    const row = await this.db.one<ProfileRow>(
      `insert into profiles (full_name, email, phone, role, password_hash, credit_score)
       values ($1, $2, $3, 'USER', $4, 100)
       returning id, full_name, email, phone, role, status, credit_score, password_hash`,
      [fullName, email, phone || null, hashPassword(password)],
    );
    if (!row) throw new BadRequestException('ثبت‌نام انجام نشد.');
    await this.db.query(
      `insert into wallets (profile_id, balance, currency) values ($1, 120000, 'IRR')`,
      [row.id],
    );
    for (const [day, ready] of WEEK) {
      await this.db.query(
        `insert into weekly_plans (profile_id, weekday, depart_time, origin, destination, ready)
         values ($1, $2, '07:30', 'خانه', 'دانشگاه', $3)
         on conflict (profile_id, weekday) do nothing`,
        [row.id, day, ready],
      );
    }
    return this.issue(row);
  }

  async login(input: { email?: string; password?: string }) {
    const email = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');
    const row = await this.db.one<ProfileRow>(
      `select id, full_name, email, phone, role, status, credit_score, password_hash
       from profiles where email = $1`,
      [email],
    );
    if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
      throw new UnauthorizedException('ایمیل یا رمز اشتباه است.');
    }
    return this.issue(row);
  }

  async profileFromToken(token: string) {
    let id = 0;
    try {
      id = verifyToken(token);
    } catch {
      throw new UnauthorizedException('وارد حساب شوید.');
    }
    const row = await this.db.one<ProfileRow>(
      `select id, full_name, email, phone, role, status, credit_score, password_hash
       from profiles where id = $1`,
      [id],
    );
    if (!row) throw new UnauthorizedException('حساب پیدا نشد.');
    return row;
  }

  private issue(row: ProfileRow) {
    return { token: signToken(row.id), me: publicProfile(row) };
  }
}
