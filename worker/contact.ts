import type { Env } from './env';
import { parseEnquiry } from './validate';
import { verifyTurnstile } from './turnstile';
import { autoReplyEmail, notificationEmail, sendViaResend } from './email';

export const MAX_PER_HOUR = 3;
const MAX_BODY_BYTES = 16 * 1024;

export interface Deps {
  fetch: typeof fetch;
  uuid: () => string;
}

const json = (status: number, body: unknown, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });

export async function hashIp(ip: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function allowedOrigin(origin: string | null, siteUrl: string): boolean {
  if (!origin) return false;
  try {
    const o = new URL(origin);
    const s = new URL(siteUrl);
    if (o.hostname === 'localhost' || o.hostname === '127.0.0.1') return true;
    return o.host === s.host || o.host === `www.${s.host}` || `www.${o.host}` === s.host;
  } catch {
    return false;
  }
}

export async function handleContact(
  request: Request,
  env: Env,
  ctx: Pick<ExecutionContext, 'waitUntil'>,
  deps: Deps = { fetch: (...a) => fetch(...a), uuid: () => crypto.randomUUID() },
): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { Allow: 'POST' });
  if (!allowedOrigin(request.headers.get('Origin'), env.SITE_URL)) return json(403, { error: 'Forbidden' });
  if (!(request.headers.get('Content-Type') ?? '').includes('application/json')) {
    return json(415, { error: 'Send JSON' });
  }
  const declared = Number(request.headers.get('Content-Length') ?? '0');
  if (declared > MAX_BODY_BYTES) return json(413, { error: 'Message too large' });

  let raw: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return json(413, { error: 'Message too large' });
    raw = JSON.parse(text);
  } catch {
    return json(400, { error: 'Invalid JSON' });
  }

  const parsed = parseEnquiry(raw);
  // Bots that fill the honeypot get a normal-looking success and nothing is stored.
  if (!parsed.ok && parsed.spam) return json(201, { ok: true });
  if (!parsed.ok) return json(422, { error: 'Please check the form.', fields: parsed.errors });
  const enquiry = parsed.data;

  const ip = request.headers.get('CF-Connecting-IP');
  const human = await verifyTurnstile(enquiry.turnstileToken, env.TURNSTILE_SECRET_KEY, ip, deps.fetch);
  if (!human) return json(400, { error: 'Spam check failed. Please try again.', fields: { turnstileToken: 'Spam check failed.' } });

  const ipHash = await hashIp(ip ?? 'unknown', env.IP_HASH_SALT);
  const recent = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM enquiries WHERE ip_hash = ?1 AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour')`,
  )
    .bind(ipHash)
    .first<{ n: number }>();
  if ((recent?.n ?? 0) >= MAX_PER_HOUR) {
    return json(429, { error: 'Too many messages. Please try again later.' }, { 'Retry-After': '3600' });
  }

  const id = deps.uuid();
  await env.DB.prepare(
    `INSERT INTO enquiries (id, name, email, subject, message, lens, ip_hash, user_agent) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
  )
    .bind(
      id,
      enquiry.name,
      enquiry.email,
      enquiry.subject,
      enquiry.message,
      enquiry.lens,
      ipHash,
      (request.headers.get('User-Agent') ?? '').slice(0, 300),
    )
    .run();

  // Emails go out after the response; the enquiry is already safe in D1.
  ctx.waitUntil(deliver(env, deps, id, enquiry));
  return json(201, { ok: true, id });
}

async function deliver(env: Env, deps: Deps, id: string, enquiry: import('./validate').Enquiry) {
  const [notified, acknowledged] = await Promise.all([
    sendViaResend(notificationEmail(enquiry, id, env.MAIL_FROM, env.CONTACT_TO), env.RESEND_API_KEY, `${id}-notify`, deps.fetch).catch(() => false),
    // Never auto-reply to my own address.
    enquiry.email === env.CONTACT_TO.toLowerCase()
      ? Promise.resolve(false)
      : sendViaResend(autoReplyEmail(enquiry, env.SITE_OWNER, env.SITE_URL, env.MAIL_FROM, env.CONTACT_TO), env.RESEND_API_KEY, `${id}-ack`, deps.fetch).catch(() => false),
  ]);
  await env.DB.prepare(`UPDATE enquiries SET notified = ?2, acknowledged = ?3 WHERE id = ?1`)
    .bind(id, notified ? 1 : 0, acknowledged ? 1 : 0)
    .run();
}
