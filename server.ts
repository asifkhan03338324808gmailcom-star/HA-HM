import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Runtime store for salted scrypt admin password hash when ADMIN_PASSWORD env is unset
const RUNTIME_DIR = path.resolve(__dirname, '.runtime');
const CREDENTIAL_FILE = path.join(RUNTIME_DIR, 'admin-credential.json');

// Signing secret from environment or ephemeral in-memory random bytes per boot
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Revoked token IDs (in memory) for instant logout
const revokedTokenIds = new Set<string>();

// Simple per-IP brute force protection for admin auth endpoints
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 12;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

interface StoredCredential {
  salt: string;
  hash: string;
  updatedAt: string;
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return {
    salt: salt.toString('hex'),
    hash: derived.toString('hex'),
  };
}

function verifyPasswordHash(password: string, stored: StoredCredential): boolean {
  const derived = crypto.scryptSync(password, Buffer.from(stored.salt, 'hex'), 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPassword(password: string, envPass: string): boolean {
  const a = crypto.scryptSync(password, 'env-admin-salt-v1', 32);
  const b = crypto.scryptSync(envPass, 'env-admin-salt-v1', 32);
  return crypto.timingSafeEqual(a, b);
}

function readStoredCredential(): StoredCredential | null {
  try {
    if (!fs.existsSync(CREDENTIAL_FILE)) return null;
    const raw = fs.readFileSync(CREDENTIAL_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredCredential>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredCredential(cred: StoredCredential): void {
  fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  const tempPath = `${CREDENTIAL_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(cred, null, 2), { mode: 0o600 });
  fs.renameSync(tempPath, CREDENTIAL_FILE);
}

function getEnvPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function getAuthState() {
  const envPass = getEnvPassword();
  const stored = readStoredCredential();
  if (envPass.length > 0) {
    return { source: 'env' as const, configured: true, canChangeInApp: false, updatedAt: null };
  }
  if (stored) {
    return { source: 'stored' as const, configured: true, canChangeInApp: true, updatedAt: stored.updatedAt };
  }
  return { source: 'none' as const, configured: false, canChangeInApp: true, updatedAt: null };
}

function issueSessionToken(): string {
  const payload = {
    jti: crypto.randomBytes(16).toString('hex'),
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

function verifySessionToken(token: string): { valid: boolean; jti?: string } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [encoded, signature] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      jti?: string;
      role?: string;
      exp?: number;
    };
    if (payload.role !== 'admin' || typeof payload.exp !== 'number' || typeof payload.jti !== 'string') {
      return { valid: false };
    }
    if (Date.now() > payload.exp) return { valid: false };
    if (revokedTokenIds.has(payload.jti)) return { valid: false };
    return { valid: true, jti: payload.jti };
  } catch {
    return { valid: false };
  }
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function checkRateLimit(req: Request, res: Response): boolean {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + ATTEMPT_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) {
    res.status(429).json({
      error: 'Too many attempts. Please wait 15 minutes and try again.',
    });
    return false;
  }
  entry.count += 1;
  return true;
}

function clearRateLimit(req: Request): void {
  const key = req.ip || 'unknown';
  loginAttempts.delete(key);
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));

// Security headers suitable for embedded preview iframe
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Admin password status
app.get('/api/admin/auth/status', (_req: Request, res: Response) => {
  res.json(getAuthState());
});

// One-time initial admin password setup (locked once env var or credential exists)
app.post('/api/admin/auth/setup', (req: Request, res: Response) => {
  if (!checkRateLimit(req, res)) return;

  const state = getAuthState();
  if (state.configured) {
    res.status(409).json({ error: 'Admin password is already configured.' });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    return;
  }

  const { salt, hash } = hashPassword(password);
  const updatedAt = new Date().toISOString();
  writeStoredCredential({ salt, hash, updatedAt });
  clearRateLimit(req);

  const token = issueSessionToken();
  res.status(201).json({
    token,
    source: 'stored',
    canChangeInApp: true,
    updatedAt,
  });
});

// Admin password login
app.post('/api/admin/auth/login', (req: Request, res: Response) => {
  if (!checkRateLimit(req, res)) return;

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(400).json({ error: 'Please enter the administrator password.' });
    return;
  }

  const envPass = getEnvPassword();
  let ok = false;

  if (envPass.length > 0) {
    ok = verifyEnvPassword(password, envPass);
  } else {
    const stored = readStoredCredential();
    if (!stored) {
      res.status(404).json({ error: 'Admin password has not been created yet.' });
      return;
    }
    ok = verifyPasswordHash(password, stored);
  }

  if (!ok) {
    res.status(401).json({ error: 'Incorrect password.' });
    return;
  }

  clearRateLimit(req);
  const state = getAuthState();
  res.json({
    token: issueSessionToken(),
    source: state.source,
    canChangeInApp: state.canChangeInApp,
    updatedAt: state.updatedAt,
  });
});

// Verify active in-memory Bearer token
app.get('/api/admin/auth/verify', (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ valid: false });
    return;
  }
  const result = verifySessionToken(token);
  if (!result.valid) {
    res.status(401).json({ valid: false });
    return;
  }
  res.json({ valid: true, ...getAuthState() });
});

// Change admin password anytime from inside the admin panel
app.post('/api/admin/auth/change-password', (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (!token || !verifySessionToken(token).valid) {
    res.status(401).json({ error: 'Administrator session required.' });
    return;
  }

  if (!checkRateLimit(req, res)) return;

  const envPass = getEnvPassword();
  if (envPass.length > 0) {
    res.status(403).json({
      error: 'Password is locked by the ADMIN_PASSWORD environment variable. Update it in Settings → Secrets or Vercel Environment Variables.',
    });
    return;
  }

  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword) {
    res.status(400).json({ error: 'Please enter your current password.' });
    return;
  }
  if (newPassword.length < 6 || newPassword.length > 128) {
    res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
    return;
  }

  const stored = readStoredCredential();
  if (!stored || !verifyPasswordHash(currentPassword, stored)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  const { salt, hash } = hashPassword(newPassword);
  const updatedAt = new Date().toISOString();
  writeStoredCredential({ salt, hash, updatedAt });
  clearRateLimit(req);

  res.json({
    ok: true,
    updatedAt,
    message: 'Password updated successfully.',
  });
});

// Logout revokes current Bearer token
app.post('/api/admin/auth/logout', (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (token) {
    const result = verifySessionToken(token);
    if (result.jti) revokedTokenIds.add(result.jti);
  }
  res.json({ ok: true });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
