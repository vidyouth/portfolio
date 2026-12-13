/// <reference types="@cloudflare/workers-types" />
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleContact, MAX_PER_HOUR } from '../../worker/contact';
import type { Env } from '../../worker/env';

/** Minimal stand-in for D1 that records statements. */
function fakeDb(recentCount = 0) {
  const calls: { sql: string; args: unknown[] }[] = [];
  const db = {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          calls.push({ sql, args });
          return {
            first: async () => ({ n: recentCount }),
            run: async () => ({ success: true }),
          };
        },
      };
    },
  };
  return { db: db as unknown as D1Database, calls };
}

function env(db: D1Database): Env {
  return {
    ASSETS: {} as Fetcher,
    DB: db,
    SITE_URL: 'https://vidyuth.dev',
    SITE_OWNER: 'Vidyuth',
    CONTACT_TO: 'me@vidyuth.dev',
    MAIL_FROM: 'Vidyuth <hello@vidyuth.dev>',
    RESEND_API_KEY: 'k',
    TURNSTILE_SECRET_KEY: 's',
    IP_HASH_SALT: 'salt',
  };
}

const body = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello there, a role for you.', turnstileToken: 'tok' };
const req = (b: unknown = body, headers: Record<string, string> = {}) =>
  new Request('https://vidyuth.dev/api/contact', {
    method: 'POST',
    headers: { Origin: 'https://vidyuth.dev', 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4', ...headers },
    body: typeof b === 'string' ? b : JSON.stringify(b),
  });

let waits: Promise<unknown>[];
const ctx = { waitUntil: (p: Promise<unknown>) => void waits.push(p) };
const fetchOk = (turnstile = true) =>
  vi.fn(async (url: string | URL | Request) =>
    String(url).includes('turnstile') ? Response.json({ success: turnstile }) : new Response('{}', { status: 200 }),
  );

beforeEach(() => {
  waits = [];
});

describe('POST /api/contact', () => {
  it('stores the enquiry, then sends both emails and marks them sent', async () => {
    const { db, calls } = fakeDb();
    const f = fetchOk();
    const res = await handleContact(req(), env(db), ctx, { fetch: f as unknown as typeof fetch, uuid: () => 'id-1' });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true, id: 'id-1' });
    expect(calls.some((c) => c.sql.startsWith('INSERT'))).toBe(true);
    const insert = calls.find((c) => c.sql.startsWith('INSERT'))!;
    expect(insert.args).not.toContain('1.2.3.4'); // raw IP is never stored
    await Promise.all(waits);
    const resendCalls = f.mock.calls.filter(([u]) => String(u).includes('resend'));
    expect(resendCalls).toHaveLength(2);
    expect(calls.at(-1)!.args).toEqual(['id-1', 1, 1]);
  });

  it('pretends success for honeypot spam and stores nothing', async () => {
    const { db, calls } = fakeDb();
    const res = await handleContact(req({ ...body, website: 'x' }), env(db), ctx, { fetch: fetchOk() as unknown as typeof fetch, uuid: () => 'x' });
    expect(res.status).toBe(201);
    expect(calls).toHaveLength(0);
  });

  it('rejects other origins, wrong methods and non-JSON', async () => {
    const { db } = fakeDb();
    const deps = { fetch: fetchOk() as unknown as typeof fetch, uuid: () => 'x' };
    expect((await handleContact(req(body, { Origin: 'https://evil.com' }), env(db), ctx, deps)).status).toBe(403);
    expect((await handleContact(new Request('https://vidyuth.dev/api/contact'), env(db), ctx, deps)).status).toBe(405);
    expect((await handleContact(req('not json'), env(db), ctx, deps)).status).toBe(400);
    expect((await handleContact(req(body, { 'Content-Type': 'text/plain' }), env(db), ctx, deps)).status).toBe(415);
  });

  it('returns field errors for invalid input', async () => {
    const { db } = fakeDb();
    const res = await handleContact(req({ name: '' }), env(db), ctx, { fetch: fetchOk() as unknown as typeof fetch, uuid: () => 'x' });
    expect(res.status).toBe(422);
    expect((await res.json() as { fields: object }).fields).toHaveProperty('email');
  });

  it('blocks failed spam checks', async () => {
    const { db, calls } = fakeDb();
    const res = await handleContact(req(), env(db), ctx, { fetch: fetchOk(false) as unknown as typeof fetch, uuid: () => 'x' });
    expect(res.status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('rate-limits repeat senders', async () => {
    const { db } = fakeDb(MAX_PER_HOUR);
    const res = await handleContact(req(), env(db), ctx, { fetch: fetchOk() as unknown as typeof fetch, uuid: () => 'x' });
    expect(res.status).toBe(429);
  });

  it('does not auto-reply to my own address', async () => {
    const { db, calls } = fakeDb();
    const f = fetchOk();
    await handleContact(req({ ...body, email: 'me@vidyuth.dev' }), env(db), ctx, { fetch: f as unknown as typeof fetch, uuid: () => 'id-2' });
    await Promise.all(waits);
    expect(f.mock.calls.filter(([u]) => String(u).includes('resend'))).toHaveLength(1);
    expect(calls.at(-1)!.args).toEqual(['id-2', 1, 0]);
  });
});
