import { signToken, verifyToken } from './token';

describe('token', () => {
  const previous = process.env.JWT_SECRET;

  beforeAll(() => {
    process.env.JWT_SECRET = 'unit-test-secret';
  });

  afterAll(() => {
    process.env.JWT_SECRET = previous;
  });

  it('roundtrips a profile id', () => {
    expect(verifyToken(signToken(12))).toBe(12);
  });

  it('rejects a tampered token', () => {
    const token = signToken(12);
    expect(() => verifyToken(`${token}x`)).toThrow();
  });
});
