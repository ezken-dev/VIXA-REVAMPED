'use client';
import { useState, type FormEvent } from 'react';
import { EMAIL, REASONS, WHATSAPP_SHOWN, waHref } from '@/lib/content';
import { track } from '@/lib/track';
import { Btn } from './bits';

/** Posts to app/api/contact, which emails every message to the Vixa inbox. */
export default function Form({ reason, setReason, tell }: { reason: string; setReason: (r: string) => void; tell?: (s: 'sending' | 'sent' | 'error', name: string) => void }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [name, setName] = useState(''), [oops, setOops] = useState('');
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, d = new FormData(form), get = (k: string) => String(d.get(k) || '').trim(), about = get('reason') || 'Something else';
    setState('sending'); setName(get('name')); tell?.('sending', get('name'));
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: get('name'), email: get('email'), reason: about, message: get('message'), website: get('website') }) });
      if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? '');
      setState('sent'); tell?.('sent', get('name')); form.reset(); track('contact_form_sent', { reason: about });
    } catch (e) { setOops(e instanceof Error && !(e instanceof TypeError) ? e.message : ''); setState('error'); tell?.('error', get('name')); }
  };
  if (state === 'sent') return <div className="sent" role="status"><h3>Thank you, {name}.</h3><p>Your message is on its way. We’ll reply by email.</p><Btn kind="line" onClick={() => setState('idle')}>Write another</Btn></div>;
  return (
    <form className="form" onSubmit={send}>
      <p hidden><label>Leave this empty <input name="website" tabIndex={-1} autoComplete="off" /></label></p>
      <fieldset><legend>What do you need?</legend><div className="picks">{REASONS.map((r) => <label key={r}><input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} /><span>{r}</span></label>)}</div></fieldset>
      <div className="two">
        <label className="field"><input name="name" required maxLength={120} autoComplete="name" placeholder=" " /><span>Your name</span></label>
        <label className="field"><input name="email" type="email" required maxLength={200} autoComplete="email" inputMode="email" placeholder=" " /><span>Your email</span></label>
      </div>
      <label className="field"><textarea name="message" required rows={3} maxLength={5000} placeholder=" " /><span>Tell us about it</span></label>
      {state === 'error' && <p className="oops" role="alert">{oops || 'That didn’t send.'} You can also reach us on <a href={waHref}>WhatsApp</a> or at <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>}
      <div className="row"><Btn kind="hot" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Send it'}</Btn><a className="ul" href={waHref} target="_blank" rel="noreferrer" onClick={() => track('contact_click', { method: 'whatsapp', location: 'form' })}>WhatsApp {WHATSAPP_SHOWN}</a></div>
    </form>
  );
}
