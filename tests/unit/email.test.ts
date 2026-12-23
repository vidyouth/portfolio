import { describe, expect, it, vi } from 'vitest';
import { autoReplyEmail, escapeHtml, notificationEmail, sendViaResend } from '../../worker/email';
import type { Enquiry } from '../../worker/validate';

const e: Enquiry = { name: 'Ada <script>', email: 'ada@example.com', subject: 'Hi', message: 'Line 1\n<img src=x onerror=alert(1)>', lens: null, turnstileToken: 't' };

describe('emails', () => {
  it('escapes visitor text in HTML bodies', () => {
    expect(escapeHtml(`<a href="x">'&`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
    const n = notificationEmail(e, 'id1', 'from@x.com', 'me@x.com');
    expect(n.html).not.toContain('<img');
    expect(n.html).not.toContain('<script');
    expect(n.replyTo).toContain('ada@example.com');
    const a = autoReplyEmail(e, 'Vidyuth', 'https://vidyuth.dev', 'from@x.com', 'me@x.com');
    expect(a.replyTo).toBe('me@x.com');
    expect(a.to).toBe('ada@example.com');
    expect(a.html).not.toContain('<img');
  });
  it('sends to Resend with an idempotency key', async () => {
    const fetcher = vi.fn(async () => new Response('{}', { status: 200 }));
    const ok = await sendViaResend(notificationEmail(e, 'id1', 'f@x.com', 'me@x.com'), 'key', 'id1-notify', fetcher as unknown as typeof fetch);
    expect(ok).toBe(true);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBe('id1-notify');
    expect(JSON.parse(init.body as string).reply_to).toContain('ada@example.com');
  });
});
