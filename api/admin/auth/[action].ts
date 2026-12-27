import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

type ServerlessReq = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// In-memory rate limiter (best-effort per warm function instance)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 12;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

function getEnvPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function getSigningSecret(): string {
  const explicit = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  const envPass = getEnvPassword();
  // Derive deterministic key from ADMIN_PASSWORD so tokens verify across warm/cold instances on Vercel
  if (envPass) {
    return crypto.createHash('sha256').update(`admin-session-v1:${envPass}`).digest('hex');
  }
  return crypto.randomBytes(32).toString('hex');
}

function verifyEnvPassword(password: string, envPass: string): boolean {
  const a = crypto.scryptSync(password, 'env-admin-salt-v1', 32);
  const b = crypto.scryptSync(envPass, 'env-admin-salt-v1', 32);
  return crypto.timingSafeEqual(a, b);
}

function issueSessionToken(): string {
  const payload = {
    jti: crypto.randomBytes(16).toString('hex'),
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return payload.role === 'admin' && typeof payload.exp === 'number' && Date.now() <= payload.exp;
  } catch {
    return false;
  }
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function readBody(req: ServerlessReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk: Buffer | string) => {
      raw += String(chunk);
      if (raw.length > 100_000) {
        resolve({});
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function getClientIp(req: ServerlessReq): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0]?.trim() || 'unknown';
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(req: ServerlessReq, res: ServerResponse): boolean {
  const key = getClientIp(req);
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + ATTEMPT_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) {
    sendJson(res, 429, { error: 'Too many attempts. Please wait 15 minutes and try again.' });
    return false;
  }
  entry.count += 1;
  return true;
}

function getAction(req: ServerlessReq): string {
  const queryAction = req.query?.action;
  if (typeof queryAction === 'string' && queryAction.trim()) return queryAction.trim();
  if (Array.isArray(queryAction) && queryAction[0]) return queryAction[0].trim();
  const urlPath = (req.url || '').split('?')[0] || '';
  const parts = urlPath.split('/').filter(Boolean);
  return parts[parts.length - 1] || '';
}

function getBearerToken(req: ServerlessReq): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function getStatus() {
  const envPass = getEnvPassword();
  if (envPass.length > 0) {
    return { source: 'env' as const, configured: true, canChangeInApp: false, updatedAt: null };
  }
  return {
    source: 'env_missing' as const,
    configured: false,
    canChangeInApp: false,
    updatedAt: null,
  };
}

export default async function handler(req: ServerlessReq, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const action = getAction(req);

  if (action === 'status' && method === 'GET') {
    sendJson(res, 200, getStatus());
    return;
  }

  if (action === 'setup' && method === 'POST') {
    sendJson(res, 400, {
      error:
        'On Vercel, please set the ADMIN_PASSWORD environment variable in Project Settings → Environment Variables and redeploy.',
    });
    return;
  }

  if (action === 'login' && method === 'POST') {
    if (!checkRateLimit(req, res)) return;

    const envPass = getEnvPassword();
    if (!envPass) {
      sendJson(res, 503, {
        error:
          'ADMIN_PASSWORD is not configured yet. Add it in Vercel Project Settings → Environment Variables and redeploy.',
      });
      return;
    }

    const body = await readBody(req);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) {
      sendJson(res, 400, { error: 'Please enter the administrator password.' });
      return;
    }

    if (!verifyEnvPassword(password, envPass)) {
      sendJson(res, 401, { error: 'Incorrect password.' });
      return;
    }

    loginAttempts.delete(getClientIp(req));
    sendJson(res, 200, {
      token: issueSessionToken(),
      source: 'env',
      canChangeInApp: false,
      updatedAt: null,
    });
    return;
  }

  if (action === 'verify' && method === 'GET') {
    const token = getBearerToken(req);
    if (!token || !verifySessionToken(token)) {
      sendJson(res, 401, { valid: false });
      return;
    }
    sendJson(res, 200, { valid: true, ...getStatus() });
    return;
  }

  if (action === 'change-password' && method === 'POST') {
    const token = getBearerToken(req);
    if (!token || !verifySessionToken(token)) {
      sendJson(res, 401, { error: 'Administrator session required.' });
      return;
    }
    sendJson(res, 403, {
      error:
        'On Vercel, password updates are managed via the ADMIN_PASSWORD environment variable in Project Settings → Environment Variables (then redeploy).',
    });
    return;
  }

  if (action === 'logout' && method === 'POST') {
    sendJson(res, 200, { ok: true });
    return;
  }

  sendJson(res, 404, { error: 'Endpoint not found.' });
}
