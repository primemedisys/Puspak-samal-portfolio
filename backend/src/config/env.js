// Loads backend/.env (if present) and exposes validated settings.
// In production the host (Render / EC2) provides real environment variables instead of a file.
import { fileURLToPath } from 'node:url';

try {
  process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
} catch {
  // No .env file – rely on the environment.
}

const REQUIRED = ['MONGODB_URI', 'JWT_SECRET', 'FRONTEND_URL'];
const missing = REQUIRED.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}. See backend/.env.example.`);
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

if (isProd && process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production.');
}

const seedAccount = (prefix, role) => ({
  role,
  name: process.env[`${prefix}_NAME`]?.trim(),
  email: process.env[`${prefix}_EMAIL`]?.trim().toLowerCase(),
  phone: process.env[`${prefix}_PHONE`]?.trim(),
  password: process.env[`${prefix}_PASSWORD`],
});

export const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  sessionHours: Number(process.env.SESSION_HOURS) || 12,
  // Number of reverse proxies in front of the API (Render / ALB / nginx = 1). Use 0 when the API is
  // exposed directly – otherwise clients could fake X-Forwarded-For to dodge the login rate limit.
  trustProxy: process.env.TRUST_PROXY !== undefined && process.env.TRUST_PROXY !== '' ? Number(process.env.TRUST_PROXY) : isProd ? 1 : 0,
  // Comma-separated list, e.g. "https://drpuspaksamal.com,https://www.drpuspaksamal.com"
  frontendUrls: process.env.FRONTEND_URL.split(',').map((u) => u.trim().replace(/\/$/, '')).filter(Boolean),
  cookie: {
    // "none" is needed when the frontend and API are on different sites (requires HTTPS / secure).
    sameSite: process.env.COOKIE_SAMESITE || (isProd ? 'none' : 'lax'),
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd,
    domain: process.env.COOKIE_DOMAIN || undefined,
  },
  seedAccounts: [seedAccount('ADMIN', 'admin'), seedAccount('RECEPTIONIST', 'receptionist')],
  // Existing Python AI voice service. Empty URL = not connected; calling features report that honestly.
  python: {
    url: (process.env.PYTHON_AGENT_URL || '').trim().replace(/\/$/, ''),
    apiKey: process.env.PYTHON_AGENT_API_KEY || '',
    timeoutMs: Number(process.env.PYTHON_AGENT_TIMEOUT_MS) || 15000,
    // Shared secret the Python service uses to sign call-status webhooks (HMAC-SHA256).
    webhookSecret: process.env.PYTHON_WEBHOOK_SECRET || '',
  },
  // Outgoing email (password reset). Without SMTP_HOST the reset feature reports that it is not set up.
  mail: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || process.env.SMTP_USER || '',
    // Website address used in email links; defaults to the first FRONTEND_URL.
    appUrl: (process.env.APP_URL || process.env.FRONTEND_URL.split(',')[0]).trim().replace(/\/$/, ''),
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  callSync: {
    intervalSec: process.env.CALL_SYNC_INTERVAL_SEC === undefined ? 60 : Number(process.env.CALL_SYNC_INTERVAL_SEC),
    staleHours: Number(process.env.CALL_STALE_HOURS) || 24,
  },
};
