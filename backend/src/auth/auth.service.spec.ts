import { hashPassword } from './password';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const previous = process.env.JWT_SECRET;

  beforeAll(() => {
    process.env.JWT_SECRET = 'unit-test-secret';
  });

  afterAll(() => {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });

  it('lets a suspended user log in and reports that status', async () => {
    const hash = hashPassword('snappion123');
    const db = {
      one: jest.fn().mockResolvedValue({
        id: 4,
        full_name: 'رضا کریمی',
        email: 'reza@example.test',
        phone: null,
        role: 'USER',
        status: 'SUSPENDED',
        credit_score: 82,
        password_hash: hash,
      }),
    };
    const result = await new AuthService(db as never).login({
      email: 'Reza@Example.test',
      password: 'snappion123',
    });
    expect(result.token.split('.')).toHaveLength(2);
    expect(result.me.status).toBe('SUSPENDED');
    expect(result.me).not.toHaveProperty('password_hash');
  });

  it('rejects a wrong password', async () => {
    const db = {
      one: jest.fn().mockResolvedValue({
        id: 1,
        full_name: 'مریم',
        email: 'maryam@example.test',
        phone: null,
        role: 'USER',
        status: 'ACTIVE',
        credit_score: 95,
        password_hash: hashPassword('snappion123'),
      }),
    };
    await expect(
      new AuthService(db as never).login({ email: 'maryam@example.test', password: 'wrong-pass' }),
    ).rejects.toThrow(/ایمیل یا رمز/);
  });

  it('stores a hash on registration and never the raw password', async () => {
    const created = {
      id: 20,
      full_name: 'کاربر تازه',
      email: 'new@example.test',
      phone: null,
      role: 'USER',
      status: 'ACTIVE',
      credit_score: 100,
      password_hash: 'stored',
    };
    const one = jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(created);
    const query = jest.fn().mockResolvedValue([]);
    await new AuthService({ one, query } as never).register({
      fullName: 'کاربر تازه',
      email: 'New@Example.test',
      password: 'secret12',
    });
    const stored = one.mock.calls[1][1][3] as string;
    expect(one.mock.calls[1][1][1]).toBe('new@example.test');
    expect(stored).not.toBe('secret12');
    expect(stored).toMatch(/^[0-9a-f]+:[0-9a-f]+$/);
  });
});
