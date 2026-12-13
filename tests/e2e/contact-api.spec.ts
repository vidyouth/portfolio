import { expect, test } from '@playwright/test';

const headers = { Origin: 'http://localhost:8787', 'Content-Type': 'application/json' };

test('health check', async ({ request }) => {
  expect(await (await request.get('/api/health')).json()).toEqual({ ok: true });
});

test('rejects cross-site posts', async ({ request }) => {
  const res = await request.post('/api/contact', { headers: { ...headers, Origin: 'https://evil.example' }, data: {} });
  expect(res.status()).toBe(403);
});

test('returns field errors for an empty form', async ({ request }) => {
  const res = await request.post('/api/contact', { headers, data: {} });
  expect(res.status()).toBe(422);
  expect((await res.json()).fields).toHaveProperty('email');
});

test('honeypot submissions look successful', async ({ request }) => {
  const res = await request.post('/api/contact', {
    headers,
    data: { name: 'Bot', email: 'bot@example.com', message: 'buy now buy now', turnstileToken: 'x', website: 'spam' },
  });
  expect(res.status()).toBe(201);
});

// Uses Cloudflare's always-pass Turnstile test secret from .dev.vars, so it
// needs network access to challenges.cloudflare.com.
test('stores a valid enquiry', async ({ request }) => {
  test.skip(!!process.env.OFFLINE, 'needs network for Turnstile');
  const res = await request.post('/api/contact', {
    headers,
    data: { name: 'Test Person', email: 'test@example.com', message: 'End-to-end test enquiry.', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' },
  });
  expect(res.status()).toBe(201);
  expect((await res.json()).id).toBeTruthy();
});
