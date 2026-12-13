import { describe, expect, it } from 'vitest';
import { cleanBlock, cleanLine, parseEnquiry, LENSES as WORKER_LENSES } from '../../worker/validate';
import { LENSES as SITE_LENSES } from '../../src/lib/lens';

const good = { name: 'Ada Lovelace', email: 'Ada@Example.com', subject: 'Hello', message: 'I would like to talk about a role.', turnstileToken: 't', lens: 'fullstack' };

describe('parseEnquiry', () => {
  it('accepts a valid enquiry and normalises email', () => {
    const r = parseEnquiry(good);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.email).toBe('ada@example.com');
      expect(r.data.lens).toBe('fullstack');
    }
  });
  it('flags the honeypot as spam', () => {
    expect(parseEnquiry({ ...good, website: 'http://spam' })).toEqual({ ok: false, spam: true });
  });
  it('reports every missing field', () => {
    const r = parseEnquiry({});
    expect(r.ok).toBe(false);
    if (!r.ok && !r.spam) expect(Object.keys(r.errors).sort()).toEqual(['email', 'message', 'name', 'turnstileToken']);
  });
  it('rejects bad emails', () => {
    for (const email of ['nope', 'a@b', 'a b@c.com', 'x@y.com\nBcc: z@w.com']) {
      const r = parseEnquiry({ ...good, email });
      expect(r.ok, email).toBe(false);
    }
  });
  it('ignores unknown lenses and non-object bodies', () => {
    const r = parseEnquiry({ ...good, lens: 'admin' });
    expect(r.ok && r.data.lens).toBe(null);
    expect(parseEnquiry(null).ok).toBe(false);
    expect(parseEnquiry('x').ok).toBe(false);
  });
  it('defaults the subject', () => {
    const r = parseEnquiry({ ...good, subject: '' });
    expect(r.ok && r.data.subject).toBe('Website enquiry');
  });
});

describe('cleaners', () => {
  it('strips header-injection and markup from single lines', () => {
    expect(cleanLine('Eve\r\nBcc: x@y.com <b>', 100)).toBe('Eve Bcc: x@y.com b');
    expect(cleanLine('a'.repeat(500), 10)).toHaveLength(10);
    expect(cleanLine(42, 10)).toBe('');
  });
  it('keeps paragraphs in messages but collapses runs of blank lines', () => {
    expect(cleanBlock('one\r\n\r\n\r\n\r\ntwo\u0007', 100)).toBe('one\n\ntwo');
  });
});

it('worker and site agree on the lens list', () => {
  expect([...WORKER_LENSES]).toEqual([...SITE_LENSES]);
});
