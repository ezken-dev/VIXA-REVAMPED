/** Momo, put together from loose parts (rendered by vixa/logo/rig.py). momo.css moves them: data-mood picks the face and the arms, data-talk opens the mouth. */
export type Mood = 'idle' | 'wave' | 'happy' | 'wow' | 'star' | 'think' | 'shy' | 'sad' | 'sleep';
const part = (n: string) => <img src={`/momo/${n}.webp`} alt="" width={480} height={480} draggable={false} />;
const EYES = [39.8, 60.2];
export default function Rig({ mood = 'idle', talk = false }: { mood?: Mood; talk?: boolean }) {
  return (
    <div className="mo" data-mood={mood} data-talk={talk || undefined} aria-hidden="true"><div className="mo-in">
      <span className="leaf l">{part('leaf-l')}</span><span className="leaf r">{part('leaf-r')}</span>
      <span className="arm l">{part('arm')}</span><span className="arm r">{part('arm')}</span>
      <span className="body">{part('body')}</span>
      <svg className="face" viewBox="0 0 100 100">
        <g className="open">{EYES.map((x) => <g key={x} className="eye" transform={`translate(${x} 57.8)`}><g><ellipse rx="5.1" ry="5.8" fill="#3b211c" /><ellipse rx="4.500" ry="5.200" fill="#120e10" /><g className="look"><ellipse cy="2.500" rx="2.900" ry="1.900" fill="#8fc04a" /><circle cx="-1.500" cy="-2.200" r="1.700" fill="#fff" /><circle cx="1.900" cy="1.500" r=".75" fill="#fff" /></g></g></g>)}</g>
        <g className="arc smile">{EYES.map((x) => <path key={x} d={`M${x - 4.6} 59.4Q${x} 51.6 ${x + 4.6} 59.4`} />)}</g>
        <g className="arc nap">{EYES.map((x) => <path key={x} d={`M${x - 4.4} 57.6Q${x} 62.4 ${x + 4.4} 57.6`} />)}</g>
        <g className="stars">{EYES.map((x) => <g key={x} transform={`translate(${x} 57.6)`}><ellipse rx="5.800" ry="6.500" fill="#231512" /><path d="M0-4.600 1.400-1.500 4.700-1.200 2.200 1 3 4.300 0 2.500-3 4.300-2.200 1-4.700-1.200-1.400-1.500Z" fill="#ffe27a" stroke="#ffe27a" strokeWidth="1" strokeLinejoin="round" /></g>)}</g>
        <path className="m-smile" d="M47 63.300Q50 66.500 53 63.300" /><path className="m-flat" d="M48.200 64.600Q50 63.700 52 64.300" /><path className="m-sad" d="M47.300 65.400Q50 62.700 52.700 65.400" />
        <g className="m-open"><path d="M46.300 62.900Q50 63.700 53.700 62.900C53.700 66.200 52 68.200 50 68.200S46.300 66.200 46.300 62.900Z" fill="#7a1f2b" /><ellipse cx="50" cy="66.900" rx="2" ry="1.100" fill="#ff8379" /></g>
        <ellipse className="m-o" cx="50" cy="64.700" rx="1.800" ry="2.300" fill="#7a1f2b" />
      </svg>
      <svg className="prize" viewBox="-10 -10 20 20"><path d="M0-7.500 2.300-2.600 7.600-2 3.700 1.700 4.800 7 0 4.300-4.800 7-3.700 1.700-7.600-2-2.300-2.600Z" fill="#ffc23d" stroke="#ffc23d" strokeWidth="3" strokeLinejoin="round" /></svg>
    </div></div>
  );
}
