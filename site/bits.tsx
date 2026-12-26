import type { CSSProperties, ReactNode } from 'react';

const STROKES = ['M6 8 38 72 70 8', 'M98 8V72', 'M126 8 188 72', 'M188 8 126 72', 'M216 72 248 8 280 72'];
/** V I X and the V again, reflected. --k draws it, from 0 to 1. */
export const Wordmark = ({ className = '' }: { className?: string }) => <svg className={`wm ${className}`} viewBox="0 0 286 80" aria-hidden="true">{STROKES.map((d, i) => <path key={i} d={d} pathLength={1} style={{ '--i': i } as CSSProperties} />)}</svg>;
/** The V and its reflection. */
export const Mark = () => <svg className="mk" viewBox="0 0 100 100" aria-hidden="true"><path d="M4 5H29L50 49z M96 5H71L50 49z" /><path d="M4 95H29L50 51z M96 95H71L50 51z" opacity=".38" /></svg>;
export const Arrow = () => <svg className="ar" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5" /></svg>;
/** Words that roll over to a second copy on hover. */
export const Roll = ({ children }: { children: string }) => <span className="roll"><span>{children}</span><span aria-hidden="true">{children}</span></span>;
interface BtnProps { href?: string; onClick?: (e: React.MouseEvent) => void; children: string; kind?: string; type?: 'submit' | 'button'; disabled?: boolean; blank?: boolean }
export const Btn = ({ href, onClick, children, kind = '', type = 'button', disabled, blank }: BtnProps) => {
  const inner = <span className="in"><Roll>{children}</Roll><i><Arrow /><Arrow /></i></span>;
  return href ? <a data-mag className={`btn ${kind}`} href={href} onClick={onClick} {...(blank ? { target: '_blank', rel: 'noreferrer' } : {})}>{inner}</a> : <button data-mag className={`btn ${kind}`} type={type} disabled={disabled} onClick={onClick}>{inner}</button>;
};
/** A headline: *stars* mark the italic words, / breaks the line. Painted by the 3D lens when there is one. */
export const Title = ({ text, as: T = 'h2', live = true }: { text: string; as?: 'h1' | 'h2'; live?: boolean }) => (
  <T className={live ? 'title live' : 'title'} aria-label={text.replace(/[*/]/g, '').replace(/\s+/g, ' ')}>{text.split('/').map((l, i) => <span className="ln" key={i} aria-hidden="true">{l.trim().split(/(\*[^*]+\*)/).filter(Boolean).map((w, j) => (w[0] === '*' ? <em key={j}>{w.slice(1, -1)}</em> : <b key={j}>{w}</b>))}</span>)}</T>
);
/** Body copy that rises line by line out of its own mask. */
export const Rise = ({ children, className = '' }: { children: string; className?: string }) => <p className={`rise ${className}`}>{children.split(' ').map((w, i) => <span key={i}><span style={{ '--i': i } as CSSProperties}>{w}</span> </span>)}</p>;
export const Lines = ({ children }: { children: ReactNode }) => <div className="lines">{children}</div>;
