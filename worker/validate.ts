export const LIMITS = { name: 100, email: 254, subject: 150, message: 5000, minMessage: 10 } as const;
export const LENSES = ['ml-research', 'ai-engineering', 'fullstack'] as const;
export type Lens = (typeof LENSES)[number];

export interface Enquiry {
  name: string;
  email: string;
  subject: string;
  message: string;
  lens: Lens | null;
  turnstileToken: string;
}

export type ParseResult =
  | { ok: true; data: Enquiry }
  | { ok: false; spam: true }
  | { ok: false; spam: false; errors: Record<string, string> };

// Practical address check: one @, a dot in the domain, no spaces or brackets.
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

/** One line of untrusted text: no control chars, line breaks or angle brackets. */
export function cleanLine(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Multi-line untrusted text: keeps line breaks, drops other control chars. */
export function cleanBlock(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

export function parseEnquiry(input: unknown): ParseResult {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;

  // Honeypot: a hidden field that people never fill in.
  if (typeof body['website'] === 'string' && body['website'].trim() !== '') {
    return { ok: false, spam: true };
  }

  const name = cleanLine(body['name'], LIMITS.name);
  const email = cleanLine(body['email'], LIMITS.email).toLowerCase();
  const subject = cleanLine(body['subject'], LIMITS.subject) || 'Website enquiry';
  const message = cleanBlock(body['message'], LIMITS.message);
  const rawLens = body['lens'];
  const lens = (LENSES as readonly unknown[]).includes(rawLens) ? (rawLens as Lens) : null;
  const turnstileToken = typeof body['turnstileToken'] === 'string' ? body['turnstileToken'] : '';

  const errors: Record<string, string> = {};
  if (name.length < 2) errors['name'] = 'Please enter your name.';
  if (!EMAIL_RE.test(email)) errors['email'] = 'Please enter a valid email address.';
  if (message.length < LIMITS.minMessage) errors['message'] = `Please write at least ${LIMITS.minMessage} characters.`;
  if (!turnstileToken) errors['turnstileToken'] = 'Please complete the spam check.';

  if (Object.keys(errors).length > 0) return { ok: false, spam: false, errors };
  return { ok: true, data: { name, email, subject, message, lens, turnstileToken } };
}
