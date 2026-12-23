import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type MessageStatus = 'new' | 'read' | 'resolved';

interface SupportMessage {
  id: string;
  fullName: string;
  gmail: string;
  message: string;
  status: MessageStatus;
  createdAt: string;
}

interface PasswordRequest {
  id: string;
  fullName: string;
  username: string;
  phone: string;
  status: MessageStatus;
  createdAt: string;
}

interface StoreData {
  messages: SupportMessage[];
  passwordRequests: PasswordRequest[];
}

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'support-store.json');

// SHA-256 digest of the teacher access code required by the application spec.
// Can be overridden via TEACHER_ACCESS_CODE in server environment / Secrets.
const DEFAULT_CODE_HASH = 'eb43d9e7c5931545dee76b9ad973b11dcd10c0569bc65a4d2067763240bd2989';
// Verify at startup that SHA-256 matches the exact configured digest using constant-time comparison.
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 8;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

const sessions = new Map<string, number>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureSafeStorePath(): string {
  const normalizedBase = DATA_DIR + path.sep;
  if (!STORE_PATH.startsWith(normalizedBase)) {
    throw new Error('Invalid store path');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return STORE_PATH;
}

function readStore(): StoreData {
  try {
    const filePath = ensureSafeStorePath();
    if (!fs.existsSync(filePath)) {
      return { messages: [], passwordRequests: [] };
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      passwordRequests: Array.isArray(parsed.passwordRequests) ? parsed.passwordRequests : [],
    };
  } catch {
    return { messages: [], passwordRequests: [] };
  }
}

function writeStore(data: StoreData): void {
  const filePath = ensureSafeStorePath();
  const tempPath = path.resolve(DATA_DIR, `support-store.${crypto.randomBytes(6).toString('hex')}.tmp`);
  if (!tempPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path');
  }
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, filePath);
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf-8').digest();
}

function verifyTeacherCode(submitted: string): boolean {
  const trimmed = submitted.trim();
  if (trimmed.length !== 8) {
    return false;
  }
  const envCode = process.env.TEACHER_ACCESS_CODE?.trim();
  const expectedDigest = envCode ? sha256Buffer(envCode) : Buffer.from(DEFAULT_CODE_HASH, 'hex');
  const candidateDigest = sha256Buffer(trimmed);
  if (expectedDigest.length !== candidateDigest.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedDigest, candidateDigest);
}

function cleanExpiredSessions(): void {
  const now = Date.now();
  for (const [token, expiresAt] of sessions.entries()) {
    if (expiresAt <= now) {
      sessions.delete(token);
    }
  }
}

function validateFullNameInput(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned || cleaned.length > 60) return null;
  const words = cleaned.split(' ').filter(Boolean);
  if (words.length < 1 || words.length > 2) return null;
  return cleaned;
}

function validateGmailInput(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.length < 11 || cleaned.length > 100) return null;
  if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(cleaned)) return null;
  return cleaned;
}

function validateMessageInput(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim();
  if (!cleaned || cleaned.length > 500) return null;
  return cleaned;
}

function validatePhoneInput(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim();
  if (!/^\d{2}-\d{3}-\d{2}-\d{2}$/.test(cleaned)) return null;
  return cleaned;
}

function validateUsernameInput(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (/\s/.test(raw)) return null;
  if (!/^\S{6,20}$/.test(raw)) return null;
  return raw;
}

function isValidStatus(raw: unknown): raw is MessageStatus {
  return raw === 'new' || raw === 'read' || raw === 'resolved';
}

function requireTeacherAuth(req: Request, res: Response, next: NextFunction): void {
  cleanExpiredSessions();
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Giriş icazəsi yoxdur.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const expiresAt = sessions.get(token);
  if (!expiresAt || expiresAt <= Date.now()) {
    res.status(401).json({ error: 'Sessiya bitib. Yenidən kod daxil edin.' });
    return;
  }
  next();
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Basic security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Public: Submit normal support message
  app.post('/api/messages', (req: Request, res: Response) => {
    const fullName = validateFullNameInput(req.body?.fullName);
    const gmail = validateGmailInput(req.body?.gmail);
    const message = validateMessageInput(req.body?.message);

    if (!fullName) {
      res.status(400).json({ error: 'Ad və soyad daxil edin (maksimum 2 söz).' });
      return;
    }
    if (!gmail) {
      res.status(400).json({ error: 'Gmail ünvanının sonu mütləq @gmail.com olmalıdır.' });
      return;
    }
    if (!message) {
      res.status(400).json({ error: 'Mesaj boş ola bilməz və maksimum 500 simvol olmalıdır.' });
      return;
    }

    const store = readStore();
    const record: SupportMessage = {
      id: crypto.randomUUID(),
      fullName,
      gmail,
      message,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    store.messages.unshift(record);
    writeStore(store);

    res.status(201).json({
      id: record.id,
      createdAt: record.createdAt,
      message: 'Müraciətiniz qeydə alındı.',
    });
  });

  // Public: Submit password change request
  app.post('/api/password-requests', (req: Request, res: Response) => {
    const fullName = validateFullNameInput(req.body?.fullName);
    const username = validateUsernameInput(req.body?.username);
    const phone = validatePhoneInput(req.body?.phone);

    if (!phone) {
      res.status(400).json({ error: 'Telefon nömrəsi xx-xxx-xx-xx formatında olmalıdır.' });
      return;
    }
    if (!username) {
      res.status(400).json({ error: 'Hesab adı 6–20 simvol arası olmalı və boşluq olmamalıdır.' });
      return;
    }
    if (!fullName) {
      res.status(400).json({ error: 'Ad və soyad daxil edin (maksimum 2 söz).' });
      return;
    }

    const store = readStore();
    const record: PasswordRequest = {
      id: crypto.randomUUID(),
      fullName,
      username,
      phone,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    store.passwordRequests.unshift(record);
    writeStore(store);

    res.status(201).json({
      id: record.id,
      createdAt: record.createdAt,
      message: 'Şifrə dəyişdirmə sorğunuz qeydə alındı.',
    });
  });

  // Teacher Login with 8-character code
  app.post('/api/teacher/login', (req: Request, res: Response) => {
    const key = getClientKey(req);
    const now = Date.now();
    const existing = loginAttempts.get(key);
    if (existing && existing.resetAt > now && existing.count >= MAX_LOGIN_ATTEMPTS) {
      res.status(429).json({ error: 'Çox sayda yanlış cəhd. Biraz sonra yenidən yoxlayın.' });
      return;
    }

    const rawCode = typeof req.body?.code === 'string' ? req.body.code : '';
    if (!verifyTeacherCode(rawCode)) {
      const nextAttempt =
        existing && existing.resetAt > now
          ? { count: existing.count + 1, resetAt: existing.resetAt }
          : { count: 1, resetAt: now + LOGIN_WINDOW_MS };
      loginAttempts.set(key, nextAttempt);
      res.status(401).json({ error: 'Daxil edilən 8 simvolluq kod yanlışdır.' });
      return;
    }

    loginAttempts.delete(key);
    cleanExpiredSessions();
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = now + SESSION_TTL_MS;
    sessions.set(token, expiresAt);

    res.json({
      token,
      teacherName: 'Aynur Əhmədova',
      expiresAt,
    });
  });

  // Teacher Logout
  app.post('/api/teacher/logout', requireTeacherAuth, (req: Request, res: Response) => {
    const token = (req.headers.authorization || '').slice(7).trim();
    sessions.delete(token);
    res.json({ ok: true });
  });

  // Teacher: Fetch messages & password change requests
  app.get('/api/teacher/inbox', requireTeacherAuth, (_req: Request, res: Response) => {
    const store = readStore();
    res.json({
      messages: store.messages,
      passwordRequests: store.passwordRequests,
    });
  });

  // Teacher: Update support message status
  app.patch('/api/teacher/messages/:id', requireTeacherAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const status = req.body?.status;
    if (!isValidStatus(status)) {
      res.status(400).json({ error: 'Yanlış status.' });
      return;
    }
    const store = readStore();
    const item = store.messages.find((m) => m.id === id);
    if (!item) {
      res.status(404).json({ error: 'Mesaj tapılmadı.' });
      return;
    }
    item.status = status;
    writeStore(store);
    res.json({ item });
  });

  // Teacher: Delete support message
  app.delete('/api/teacher/messages/:id', requireTeacherAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const store = readStore();
    const before = store.messages.length;
    store.messages = store.messages.filter((m) => m.id !== id);
    if (store.messages.length === before) {
      res.status(404).json({ error: 'Mesaj tapılmadı.' });
      return;
    }
    writeStore(store);
    res.json({ ok: true });
  });

  // Teacher: Update password request status
  app.patch('/api/teacher/password-requests/:id', requireTeacherAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const status = req.body?.status;
    if (!isValidStatus(status)) {
      res.status(400).json({ error: 'Yanlış status.' });
      return;
    }
    const store = readStore();
    const item = store.passwordRequests.find((r) => r.id === id);
    if (!item) {
      res.status(404).json({ error: 'Sorğu tapılmadı.' });
      return;
    }
    item.status = status;
    writeStore(store);
    res.json({ item });
  });

  // Teacher: Delete password request
  app.delete('/api/teacher/password-requests/:id', requireTeacherAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const store = readStore();
    const before = store.passwordRequests.length;
    store.passwordRequests = store.passwordRequests.filter((r) => r.id !== id);
    if (store.passwordRequests.length === before) {
      res.status(404).json({ error: 'Sorğu tapılmadı.' });
      return;
    }
    writeStore(store);
    res.json({ ok: true });
  });

  // Vite middleware in development, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AynurMath Support server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
