import { createHmac, timingSafeEqual } from 'crypto';

function secret() {
  return process.env.JWT_SECRET || 'snappion-dev-secret';
}

export function signToken(profileId: number, ttlSeconds = 60 * 60 * 24 * 7) {
  const body = Buffer.from(
    JSON.stringify({
      sub: profileId,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    }),
  ).toString('base64url');
  const sig = createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token: string): number {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) throw new Error('invalid');
  const expected = createHmac('sha256', secret()).update(body).digest('base64url');
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    throw new Error('invalid');
  }
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
    sub?: unknown;
    exp?: unknown;
  };
  if (typeof payload.sub !== 'number' || typeof payload.exp !== 'number') {
    throw new Error('invalid');
  }
  if (payload.exp < Math.floor(Date.now() / 1000)) throw new Error('expired');
  return payload.sub;
}
