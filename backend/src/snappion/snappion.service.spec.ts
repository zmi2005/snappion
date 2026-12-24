import { ProfileRow } from '../database/database.service';
import { SnappionService } from './snappion.service';

type Store = {
  members: { group_id: number; profile_id: number }[];
  wallets: { id: number; profile_id: number; balance: number }[];
  payments: { profile_id: number; group_id: number; amount: number; status: string }[];
  txs: { wallet_id: number; amount: number }[];
  groups: { id: number; fare_total: number }[];
  trips: unknown[];
  joins: unknown[];
  forceUnique: boolean;
};

function restore(store: Store, snapshot: Store) {
  store.members = snapshot.members;
  store.wallets = snapshot.wallets;
  store.payments = snapshot.payments;
  store.txs = snapshot.txs;
  store.groups = snapshot.groups;
  store.trips = snapshot.trips;
  store.joins = snapshot.joins;
  store.forceUnique = snapshot.forceUnique;
}

function apply(store: Store, sql: string, params: unknown[]) {
  const text = sql.replace(/\s+/g, ' ').trim();
  if (text.startsWith('select id from group_members')) {
    return {
      rows: store.members
        .filter((member) => member.group_id === params[0] && member.profile_id === params[1])
        .slice(0, 1),
    };
  }
  if (text.startsWith('select fare_total')) {
    const group = store.groups.find((item) => item.id === params[0]);
    if (!group) return { rows: [] };
    return {
      rows: [
        {
          fare_total: group.fare_total,
          members: store.members.filter((member) => member.group_id === group.id).length,
        },
      ],
    };
  }
  if (text.startsWith('select id, balance from wallets')) {
    return { rows: store.wallets.filter((wallet) => wallet.profile_id === params[0]) };
  }
  if (text.startsWith('select id from payments')) {
    return {
      rows: store.payments
        .filter(
          (payment) =>
            payment.profile_id === params[0] && payment.group_id === params[1] && payment.status === 'PAID',
        )
        .slice(0, 1),
    };
  }
  if (text.startsWith('update wallets set balance = balance -')) {
    const amount = Number(params[0]);
    const wallet = store.wallets.find((item) => item.id === params[1] && item.balance >= amount);
    if (!wallet) return { rows: [] };
    wallet.balance -= amount;
    return { rows: [{ id: wallet.id, balance: wallet.balance }] };
  }
  if (text.startsWith('update wallets set balance = balance +')) {
    const wallet = store.wallets.find((item) => item.id === params[1]);
    if (!wallet) return { rows: [] };
    wallet.balance += Number(params[0]);
    return { rows: [{ id: wallet.id, balance: wallet.balance }] };
  }
  if (text.startsWith('insert into payments')) {
    if (store.forceUnique) {
      const error = new Error('duplicate key') as Error & { code: string };
      error.code = '23505';
      throw error;
    }
    const duplicate = store.payments.find(
      (payment) => payment.profile_id === params[0] && payment.group_id === params[1] && payment.status === 'PAID',
    );
    if (duplicate) {
      const error = new Error('duplicate key') as Error & { code: string };
      error.code = '23505';
      throw error;
    }
    store.payments.push({
      profile_id: Number(params[0]),
      group_id: Number(params[1]),
      amount: Number(params[2]),
      status: 'PAID',
    });
    return { rows: [] };
  }
  if (text.startsWith('insert into wallet_transactions')) {
    store.txs.push({ wallet_id: Number(params[0]), amount: Number(params[1]) });
    return { rows: [] };
  }
  if (text.startsWith('insert into trips')) {
    store.trips.push(params);
    return { rows: [] };
  }
  if (text.startsWith('insert into join_requests')) {
    store.joins.push(params);
    return { rows: [] };
  }
  throw new Error(`unexpected sql: ${text}`);
}

function createHarness() {
  const store: Store = {
    members: [{ group_id: 1, profile_id: 1 }],
    wallets: [{ id: 10, profile_id: 1, balance: 200000 }],
    payments: [],
    txs: [],
    groups: [{ id: 1, fare_total: 150000 }],
    trips: [],
    joins: [],
    forceUnique: false,
  };
  const db = {
    async query(sql: string, params: unknown[] = []) {
      return apply(store, sql, params).rows;
    },
    async one(sql: string, params: unknown[] = []) {
      return apply(store, sql, params).rows[0] ?? null;
    },
    async transaction<T>(run: (client: { query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }) => Promise<T>) {
      const snapshot = structuredClone(store);
      try {
        return await run({
          query: async (sql: string, params: unknown[] = []) => apply(store, sql, params),
        });
      } catch (error) {
        restore(store, snapshot);
        throw error;
      }
    },
  };
  return { store, service: new SnappionService(db as never) };
}

function user(status: ProfileRow['status']): ProfileRow {
  return {
    id: 1,
    full_name: 'مریم احمدی',
    email: 'maryam@example.test',
    phone: null,
    role: 'USER',
    status,
    credit_score: 95,
    password_hash: null,
  };
}

describe('payment integrity and suspension', () => {
  it('rejects payment from someone who is not a member and does not touch the wallet', async () => {
    const { store, service } = createHarness();
    store.members = [];
    await expect(service.payShare(user('ACTIVE'), 1)).rejects.toThrow(/فقط عضو گروه/);
    expect(store.wallets[0].balance).toBe(200000);
    expect(store.payments).toHaveLength(0);
  });

  it('debits once and refuses a second payment for the same group', async () => {
    const { store, service } = createHarness();
    const first = await service.payShare(user('ACTIVE'), 1);
    const second = await service.payShare(user('ACTIVE'), 1);
    expect(first).toMatchObject({ ok: true, already: false, share: 150000 });
    expect(second).toMatchObject({ ok: true, already: true, share: 150000 });
    expect(store.wallets[0].balance).toBe(50000);
    expect(store.payments).toHaveLength(1);
    expect(store.txs).toEqual([{ wallet_id: 10, amount: -150000 }]);
  });

  it('rolls the wallet back when the database rejects a duplicate payment', async () => {
    const { store, service } = createHarness();
    store.forceUnique = true;
    const result = await service.payShare(user('ACTIVE'), 1);
    expect(result).toEqual({ ok: true, already: true });
    expect(store.wallets[0].balance).toBe(200000);
    expect(store.payments).toHaveLength(0);
    expect(store.txs).toHaveLength(0);
  });

  it('does not pay, top up, create a trip, or join when the account is suspended', async () => {
    const { store, service } = createHarness();
    const suspended = user('SUSPENDED');
    await expect(service.payShare(suspended, 1)).rejects.toThrow(/مسدود/);
    await expect(service.topUp(suspended, 10000)).rejects.toThrow(/مسدود/);
    await expect(
      service.createTrip(suspended, { origin: 'ونک', destination: 'دانشگاه', departureAt: '2026-12-04 07:00' }),
    ).rejects.toThrow(/مسدود/);
    await expect(service.requestJoin(suspended, 1)).rejects.toThrow(/مسدود/);
    expect(store.wallets[0].balance).toBe(200000);
    expect(store.payments).toHaveLength(0);
    expect(store.trips).toHaveLength(0);
    expect(store.joins).toHaveLength(0);
  });

  it('keeps the wallet unchanged when the balance is too low', async () => {
    const { store, service } = createHarness();
    store.wallets[0].balance = 1000;
    await expect(service.payShare(user('ACTIVE'), 1)).rejects.toThrow(/موجودی/);
    expect(store.wallets[0].balance).toBe(1000);
    expect(store.payments).toHaveLength(0);
  });
});
