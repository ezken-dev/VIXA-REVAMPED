// The contact form's post office. Resend sends each message to the Vixa inbox; nothing is stored here.
// RESEND_KEY is set in Netlify, and ALERT_TO if the inbox is not the one below. The picture comes from vixa/logo/mail.mjs.
import { randomUUID } from 'node:crypto';

const INBOX = 'buildwithvixa@gmail.com', SITE = 'https://vixa.pro';
const ADDRESS = /^[^\s@<>,;:"'()[\]\\]+@[^\s@<>,;:"'()[\]\\]+\.[^\s@<>,;:"'()[\]\\.]{2,}$/;
const line = (v: unknown, max: number) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
interface Message { name: string; email: string; reason: string; message: string }
interface Mail { subject: string; reply_to: string; text: string; html: string }

export async function contact(req: Request, send: (id: string, mail: Mail) => Promise<void> = post) {
  const raw = await req.text(); let b: Record<string, unknown> | null = null;
  try { b = raw.length < 30000 ? JSON.parse(raw) : null; } catch {}
  if (!b || typeof b !== 'object') return json({ error: 'That didn’t arrive in one piece. Please try again.' }, 400);
  if (b.website) return json({ ok: true }); // a hidden box that only bots fill in
  const m: Message = { name: line(b.name, 120), email: line(b.email, 200), reason: line(b.reason, 80) || 'Something else', message: (typeof b.message === 'string' ? b.message : '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 5000) };
  if (!m.name || !m.message) return json({ error: 'Please add your name and a few words.' }, 400);
  if (!ADDRESS.test(m.email)) return json({ error: 'That email address looks wrong. Please check it.' }, 400);
  try { await send(randomUUID(), letter(m)); return json({ ok: true }); }
  catch (e) { console.error('Message not sent:', e); return json({ error: 'Our post office is closed for a moment. Your message is still here, so try again in a minute.' }, 502); }
}

const SERIF = "font-family:'Newsreader',Georgia,'Times New Roman',serif", SANS = "font-family:'Host Grotesk','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
/** The email you get. Pressing Reply in Gmail answers the person who wrote. */
export function letter(m: Message): Mail {
  const first = m.name.split(' ')[0], back = `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Your message to Vixa: ${m.reason}`)}&body=${encodeURIComponent(`Hi ${first},\n\n`)}`;
  const row = (k: string, v: string) => `<tr><td style="${SANS};padding:13px 0;border-top:1px solid #E7D6C1;font-size:14px;color:#7A5C4C;width:92px;vertical-align:top">${k}</td><td style="${SANS};padding:13px 0;border-top:1px solid #E7D6C1;font-size:16px;font-weight:600;color:#17161A;overflow-wrap:anywhere">${v}</td></tr>`;
  return {
    subject: `${m.reason}: new message from ${m.name}`, reply_to: m.email, text: `${m.message}\n\n${m.name}\n${m.email}\nWants: ${m.reason}`,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light only"><title>New message</title></head>
<body style="margin:0;padding:0;background:#EAD9C3"><div style="display:none;max-height:0;overflow:hidden">${safe(m.message.slice(0, 140))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EAD9C3"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFF6EA;border-radius:28px;overflow:hidden">
<tr><td style="font-size:0;line-height:0;background:#C2512B"><img src="${SITE}/mail/letter.jpg" width="600" alt="Someone is at the pier" style="display:block;width:100%;height:auto;border:0;border-radius:28px 28px 0 0;${SERIF};font-size:36px;line-height:2;color:#FFF6EA;text-align:center"></td></tr>
<tr><td style="padding:30px 36px 34px">
<span style="${SANS};display:inline-block;padding:8px 16px;border-radius:99px;background:#FF5F2E;color:#17161A;font-size:14px;font-weight:700">${safe(m.reason)}</span>
<p dir="auto" style="${SERIF};margin:20px 0 28px;font-size:24px;line-height:1.42;color:#17161A;white-space:pre-line;overflow-wrap:anywhere">${safe(m.message)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${row('From', safe(m.name))}${row('Email', `<a href="mailto:${encodeURIComponent(m.email)}" style="color:#0D6F78">${safe(m.email)}</a>`)}</table>
<p style="margin:26px 0 0"><a href="${back}" style="${SANS};display:inline-block;padding:16px 30px;border-radius:99px;background:#0D6F78;color:#FFF6EA;font-size:16px;font-weight:700;text-decoration:none">Write back to ${safe(first)}</a></p>
</td></tr></table>
<p style="${SANS};margin:20px 0 0;font-size:13px;line-height:1.6;color:#6B5143">Sent from the form at vixa.pro. Pressing Reply works too.</p>
</td></tr></table></body></html>`,
  };
}

/** Puts one email in the inbox. Throws if it could not. */
async function post(id: string, mail: Mail) {
  const { RESEND_KEY, ALERT_TO } = process.env; if (!RESEND_KEY) throw new Error('set RESEND_KEY in Netlify');
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { authorization: `Bearer ${RESEND_KEY}`, 'content-type': 'application/json', 'idempotency-key': id }, body: JSON.stringify({ from: 'Vixa <onboarding@resend.dev>', to: ALERT_TO || INBOX, ...mail }) });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
}
