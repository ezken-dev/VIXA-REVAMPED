import type { CSSProperties, ReactNode } from 'react';

import { MOMO, VEE, WATER } from './art';
import Rig from './Rig';

/** The long logo (drawn by vixa/logo/logo.mjs). momo: with Momo standing beside it. */
const LETTERS = [<path key="v" d="M3 9H22L50 65 78 9H97L59 91H41Z" />, <g key="i"><path d="M127 40h14v51h-14z" /><circle className="sun" cx="134" cy="18" r="11.500" /></g>, <g key="x" transform="translate(164)"><path d="M8 9H29L50 35 71 9H92L61 46H39Z" />{WATER.map((d) => <path key={d} className="wet" d={d} />)}</g>, <path key="a" d="M287 91H306L334 35 362 91H381L343 9H325Z" />];
export const Wordmark = ({ momo = false }: { momo?: boolean }) => <svg className="wm" viewBox={momo ? '-150 -26 534 126' : '0 0 384 100'} aria-hidden="true">{momo && <g className="wmo"><g transform="translate(-82 47) scale(1.060)" dangerouslySetInnerHTML={{ __html: MOMO }} /></g>}{LETTERS.map((l, i) => <g key={i} className="lt" style={{ '--i': i } as CSSProperties}>{l}</g>)}</svg>;
/** The loading screen: Momo sleeps in the V while the pool fills, and wakes up when it is full. It only moves whole layers, so it stays smooth while the world loads. */
export const Boot = () => <div className="fill" role="img" aria-label="Loading"><i className="glow" /><div className="boat"><div><Rig mood="sleep" /><svg className="vb" viewBox="0 0 128 128"><path d={VEE} /><ellipse cx="39" cy="57" rx="6" ry="7" /><ellipse className="hr" cx="89" cy="57" rx="6" ry="7" /></svg></div></div><div className="sea"><i /><i /></div>{WATER.map((d, i) => <svg key={d} className="part rip" style={{ '--i': i } as CSSProperties} viewBox="0 0 100 100"><path d={d} /></svg>)}<p>Filling the pool <b className="pct">0%</b></p></div>;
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
