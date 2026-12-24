import { signToken, verifyToken } from './token';

describe('token', () => {
  const previous = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'unit-test-secret';
  });

  afterAll(() => {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });

  it('roundtrips a profile id', () => {
    expect(verifyToken(signToken(12))).toBe(12);
  });

  it('rejects a tampered token', () => {
    const token = signToken(12);
    expect(() => verifyToken(`${token}x`)).toThrow();
  });

  it('refuses to sign when JWT_SECRET is missing', () => {
    delete process.env.JWT_SECRET;
    expect(() => signToken(1)).toThrow(/JWT_SECRET/);
  });

  it('refuses a short JWT_SECRET', () => {
    process.env.JWT_SECRET = 'too-short';
    expect(() => signToken(1)).toThrow(/JWT_SECRET/);
  });
});
