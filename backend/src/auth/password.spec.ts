import { hashPassword, verifyPassword } from './password';

describe('password', () => {
  it('stores a salted hash, not the password', () => {
    const stored = hashPassword('snappion123');
    expect(stored).not.toContain('snappion123');
    expect(stored.split(':')).toHaveLength(2);
  });

  it('verifies the same password and rejects a different one', () => {
    const stored = hashPassword('snappion123');
    expect(verifyPassword('snappion123', stored)).toBe(true);
    expect(verifyPassword('other-password', stored)).toBe(false);
    expect(verifyPassword('snappion123', 'not-a-hash')).toBe(false);
  });
});
