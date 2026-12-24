import { DEMO_EMAILS, DatabaseService } from './database.service';

describe('demo passwords', () => {
  it('hashes a password only for the known seed emails', async () => {
    const service = new DatabaseService();
    const calls: { text: string; params: unknown[] }[] = [];
    (service as unknown as { query: (text: string, params: unknown[]) => Promise<unknown[]> }).query =
      async (text, params) => {
        calls.push({ text, params });
        return [];
      };
    await (service as unknown as { ensureDemoPasswords: () => Promise<void> }).ensureDemoPasswords();
    expect(calls).toHaveLength(1);
    expect(calls[0].text).toContain('password_hash is null');
    expect(calls[0].text).toContain('email = any');
    expect(calls[0].params[1]).toEqual(DEMO_EMAILS);
    expect(calls[0].params[0]).not.toBe('snappion123');
    expect(String(calls[0].params[0])).toMatch(/^[0-9a-f]+:[0-9a-f]+$/);
  });
});
