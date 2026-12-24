import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Pool, PoolClient, QueryResultRow } from 'pg';
import { hashPassword } from '../auth/password';

export const DEMO_PASSWORD = 'snappion123';

/** Seed accounts only. A null hash on any other profile is left untouched. */
export const DEMO_EMAILS = [
  'maryam@example.test',
  'ali@example.test',
  'sara@example.test',
  'reza@example.test',
  'negar@example.test',
  'admin@example.test',
  'root@example.test',
];

export type ProfileRow = {
  id: number;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  credit_score: number;
  password_hash: string | null;
};

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool!: Pool;

  async onModuleInit() {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error('DATABASE_URL is missing. Copy backend/.env.example to backend/.env');
    }
    this.pool = new Pool({ connectionString: url });
    const schemaPath = join(process.cwd(), 'db', 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf8');
    await this.pool.query(schema);
    await this.ensureDemoPasswords();
    await this.ensureWallets();
    this.logger.log('PostgreSQL schema is ready');
  }

  async onModuleDestroy() {
    if (this.pool) await this.pool.end();
  }

  async query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async one<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
    const rows = await this.query<T>(text, params);
    return rows[0] ?? null;
  }

  async transaction<T>(run: (client: PoolClient) => Promise<T>) {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      const value = await run(client);
      await client.query('commit');
      return value;
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  private async ensureDemoPasswords() {
    const hash = hashPassword(DEMO_PASSWORD);
    await this.query(
      `update profiles set password_hash = $1
       where password_hash is null and email = any($2::text[])`,
      [hash, DEMO_EMAILS],
    );
  }

  private async ensureWallets() {
    await this.query(
      `insert into wallets (profile_id, balance, currency)
       select p.id, 120000, 'IRR' from profiles p
       where not exists (select 1 from wallets w where w.profile_id = p.id)`,
    );
  }
}
