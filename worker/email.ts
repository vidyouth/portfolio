import type { Enquiry } from './validate';

export interface OutgoingEmail {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const paragraphs = (s: string) =>
  s.split(/\n{2,}/).map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('');

/** The email I receive. Reply-To is the visitor, so "Reply" answers them. */
export function notificationEmail(e: Enquiry, id: string, from: string, to: string): OutgoingEmail {
  const lens = e.lens ?? 'none';
  return {
    from,
    to,
    replyTo: `${e.name} <${e.email}>`,
    subject: `[Website] ${e.subject} (from ${e.name})`,
    text: `${e.message}\n\n---\nFrom: ${e.name} <${e.email}>\nLens: ${lens}\nID: ${id}`,
    html:
      paragraphs(e.message) +
      `<hr><p style="color:#666;font-size:13px">From: ${escapeHtml(e.name)} &lt;${escapeHtml(e.email)}&gt;<br>` +
      `Lens: ${escapeHtml(lens)}<br>ID: ${escapeHtml(id)}</p>`,
  };
}

/** The instant acknowledgement the visitor receives. Reply-To is my inbox, since `from` can't receive mail. */
export function autoReplyEmail(e: Enquiry, owner: string, siteUrl: string, from: string, replyTo: string): OutgoingEmail {
  const first = e.name.split(' ')[0] ?? e.name;
  const text =
    `Hi ${first},\n\nThanks for getting in touch. I've received your message and will reply within two working days.\n\n` +
    `For reference, you wrote:\n\n> ${e.message.replace(/\n/g, '\n> ')}\n\n${owner}\n${siteUrl}`;
  const html =
    `<p>Hi ${escapeHtml(first)},</p>` +
    `<p>Thanks for getting in touch. I've received your message and will reply within two working days.</p>` +
    `<p style="color:#666">For reference, you wrote:</p>` +
    `<blockquote style="border-left:3px solid #ddd;margin:0;padding-left:12px;color:#444">${paragraphs(e.message)}</blockquote>` +
    `<p>${escapeHtml(owner)}<br><a href="${escapeHtml(siteUrl)}">${escapeHtml(siteUrl.replace(/^https?:\/\//, ''))}</a></p>`;
  return { from, to: e.email, replyTo, subject: `Thanks for your message, ${first}`, text, html };
}

export async function sendViaResend(
  email: OutgoingEmail,
  apiKey: string,
  idempotencyKey: string,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  const res = await fetcher('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      from: email.from,
      to: [email.to],
      subject: email.subject,
      text: email.text,
      html: email.html,
      ...(email.replyTo ? { reply_to: email.replyTo } : {}),
    }),
  });
  return res.ok;
}
