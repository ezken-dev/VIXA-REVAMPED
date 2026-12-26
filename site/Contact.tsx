'use client';
import { useState } from 'react';
import { Title, Wordmark } from './bits';
import Form from './Form';
/** The form on its own, for old links to /contact. */
export default function Contact() {
  const [reason, setReason] = useState('');
  return <main className="alone"><a href="/" aria-label="Vixa, home"><Wordmark momo /></a><div className="talk"><div><Title as="h1" live={false} text="*Your idea* / goes here" /><p className="lead">Tell us what you want to make. We’ll come back with a fixed price.</p></div><div className="card"><Form reason={reason} setReason={setReason} /></div></div></main>;
}
