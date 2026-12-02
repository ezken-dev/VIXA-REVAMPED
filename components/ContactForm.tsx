'use client';

import React, {useState} from 'react';
import Link from 'next/link';
import {ArrowLeft, CheckCircle2, Loader2, Mail, MessageCircle, Send} from 'lucide-react';
import {
  CONTACT_EMAIL,
  CONTACT_REASONS,
  WHATSAPP_DISPLAY,
  whatsappHref,
} from '@/lib/site-content';
import {track} from '@/lib/track';

type Status = 'idle' | 'sending' | 'sent' | 'error';

/**
 * Contact page. The form posts to Netlify Forms (see public/__forms.html),
 * which emails every message to the Vixa inboxes, so visitors never have to
 * open their own email app.
 */
export default function ContactForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [sentName, setSentName] = useState('');

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const reason = String(data.get('reason') || '');

    const body = new URLSearchParams();
    body.set('form-name', 'contact');
    body.set('subject', `New enquiry from ${name || 'the website'}: ${reason}`);
    body.set('bot-field', String(data.get('bot-field') || ''));
    body.set('name', name);
    body.set('email', String(data.get('email') || '').trim());
    body.set('reason', reason);
    body.set('message', String(data.get('message') || '').trim());

    setStatus('sending');
    try {
      const res = await fetch('/__forms.html', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: body.toString(),
      });
      if (!res.ok) throw new Error(String(res.status));
      setSentName(name);
      setStatus('sent');
      form.reset();
      track('contact_form_sent', {reason});
    } catch {
      setStatus('error');
    }
  };

  const field =
    'w-full rounded-2xl bg-white/[0.04] border border-white/12 px-4 py-3.5 text-[15px] text-white placeholder:text-white/35 outline-none transition-colors focus:border-[#00d2ff]/70 focus:bg-white/[0.06]';
  const label = 'block mb-2 font-mono text-[11px] tracking-[0.16em] uppercase text-[#7ce8ff]/90';

  return (
    <main className="relative min-h-[100svh] w-full bg-[#05070e] text-white overflow-hidden">
      {/* Soft background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(0,210,255,0.14),transparent)]"
      />

      <header className="relative z-10 w-full max-w-[1200px] mx-auto px-6 sm:px-10 pt-7 flex items-center justify-between">
        <Link href="/" className="font-sans font-bold text-2xl tracking-tight">
          Vixa<span className="text-[#00d2ff]">.</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to site
        </Link>
      </header>

      <div className="relative z-10 w-full max-w-[1200px] mx-auto px-6 sm:px-10 pt-12 sm:pt-20 pb-20 grid lg:grid-cols-[1fr_1.15fr] gap-12 lg:gap-16">
        {/* Intro + direct options */}
        <section>
          <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#7ce8ff]">
            Contact us
          </p>
          <h1 className="mt-4 font-sans font-extrabold tracking-[-0.03em] text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.04]">
            Let&apos;s build{' '}
            <span className="font-serif italic font-normal text-[#7ce8ff]">yours.</span>
          </h1>
          <p className="mt-5 max-w-[42ch] text-white/70 text-base sm:text-lg leading-relaxed">
            Tell us what you need and we&apos;ll get back to you with a fixed price.
            No need to open your email: the form sends your message straight to
            our team.
          </p>

          <div className="mt-10 grid gap-3 max-w-md">
            <a
              href={whatsappHref()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('contact_click', {method: 'whatsapp', location: 'contact_page'})}
              className="group flex items-center gap-4 rounded-2xl bg-[#25d366] text-[#06210f] px-5 py-4 hover:bg-[#2ee072] active:scale-[0.99] transition"
            >
              <span className="grid place-items-center w-11 h-11 rounded-full bg-[#06210f]/10">
                <MessageCircle className="w-5 h-5 stroke-[2.25]" aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">Chat on WhatsApp</span>
                <span className="text-sm opacity-80">{WHATSAPP_DISPLAY}</span>
              </span>
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              onClick={() => track('contact_click', {method: 'email', location: 'contact_page'})}
              className="flex items-center gap-4 rounded-2xl border border-white/12 bg-white/[0.03] px-5 py-4 hover:border-[#00d2ff]/50 transition-colors"
            >
              <span className="grid place-items-center w-11 h-11 rounded-full bg-white/[0.06]">
                <Mail className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">Prefer email?</span>
                <span className="text-sm text-white/60">{CONTACT_EMAIL}</span>
              </span>
            </a>
          </div>
        </section>

        {/* Form */}
        <section
          aria-label="Send us a message"
          className="rounded-[28px] border border-white/10 bg-white/[0.03] p-6 sm:p-9 shadow-[0_30px_90px_-30px_rgba(0,210,255,0.25)]"
        >
          {status === 'sent' ? (
            <div className="min-h-[420px] flex flex-col items-center justify-center text-center">
              <CheckCircle2 className="w-14 h-14 text-[#00d2ff]" aria-hidden="true" />
              <h2 className="mt-5 text-2xl sm:text-3xl font-bold tracking-tight">
                Thanks{sentName ? `, ${sentName}` : ''}!
              </h2>
              <p className="mt-3 max-w-[36ch] text-white/70 leading-relaxed">
                Your message is with the Vixa team. We&apos;ll reply to the email you
                gave us.
              </p>
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="mt-8 text-sm text-[#7ce8ff] underline underline-offset-4 cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-5">
              {/* Spam trap: hidden from people, filled by bots */}
              <p className="hidden" aria-hidden="true">
                <label>
                  Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off" />
                </label>
              </p>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="cf-name" className={label}>
                    Your name
                  </label>
                  <input
                    id="cf-name"
                    name="name"
                    required
                    maxLength={120}
                    autoComplete="name"
                    placeholder="Aisha Rahman"
                    className={field}
                  />
                </div>
                <div>
                  <label htmlFor="cf-email" className={label}>
                    Email
                  </label>
                  <input
                    id="cf-email"
                    name="email"
                    type="email"
                    required
                    maxLength={200}
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@business.com"
                    className={field}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cf-reason" className={label}>
                  What is it about?
                </label>
                <select
                  id="cf-reason"
                  name="reason"
                  required
                  defaultValue=""
                  className={`${field} appearance-none cursor-pointer bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%237ce8ff' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")] bg-no-repeat bg-[position:right_1rem_center] pr-10`}
                >
                  <option value="" disabled className="bg-[#0b1018]">
                    Choose a reason
                  </option>
                  {CONTACT_REASONS.map((r) => (
                    <option key={r} value={r} className="bg-[#0b1018]">
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cf-message" className={label}>
                  Your message
                </label>
                <textarea
                  id="cf-message"
                  name="message"
                  required
                  rows={6}
                  maxLength={5000}
                  placeholder="Tell us about your business and what you'd like us to build."
                  className={`${field} resize-y min-h-[150px]`}
                />
              </div>

              {status === 'error' && (
                <div
                  role="alert"
                  className="rounded-2xl border border-[#ff6b6b]/40 bg-[#ff6b6b]/10 px-4 py-3 text-sm text-white/85"
                >
                  Sorry, your message couldn&apos;t be sent just now. Please try again,
                  or reach us on{' '}
                  <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="underline">
                    WhatsApp
                  </a>{' '}
                  or at{' '}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
                    {CONTACT_EMAIL}
                  </a>
                  .
                </div>
              )}

              <button
                type="submit"
                disabled={status === 'sending'}
                className="mt-1 inline-flex items-center justify-center gap-2.5 rounded-full bg-white text-[#15241b] px-7 py-4 text-[15px] font-semibold hover:bg-[#f2f7f5] active:scale-[0.99] disabled:opacity-70 disabled:cursor-wait transition cursor-pointer"
              >
                {status === 'sending' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Sending…
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    Send message
                  </>
                )}
              </button>
              <p className="text-xs text-white/40">
                We only use your details to reply to you.
              </p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
