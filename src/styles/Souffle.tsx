import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {clamp, enCours, Mots, StyleProps, va} from './commun';

// Style « Le souffle » : presque rien à l'écran. Une fleur de lumière s'ouvre quand on inspire et se referme quand on expire.
const SERIF = '"Playfair Display", serif', SANS = 'Inter, sans-serif';

export const Souffle: React.FC<StyleProps> = ({lignes, reference, total}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k;
  const p = interpolate(f, [l.debut, l.debut + l.duree], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
  const repos = 0.16 + 0.05 * Math.sin(f / 24);
  const o = k === 'insp' ? 0.12 + p * 0.88 : k === 'exp' ? 1 - p * 0.88 : k === 'fin' ? 0.12 + 0.1 * va(f, l.debut, l.debut + 40) + 0.03 * Math.sin(f / 24) : repos;
  const cycle = lignes.slice(0, i + 1).filter((x) => x.k === 'insp').length, souffle = k === 'insp' || k === 'exp';
  const jour = f / total; // la lumière monte doucement du début à la fin
  const r = 120 + o * 250, texte = k === 'insp' ? "L'Éternel est mon berger" : 'je ne manquerai de rien';
  const ot = interpolate(f, [l.debut, l.debut + 16, l.debut + l.duree - 12, l.debut + l.duree], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: `linear-gradient(180deg, hsl(${196 + jour * 14} 62% ${13 + jour * 12}%) 0%, hsl(${178 + jour * 10} 50% ${20 + jour * 16}%) 55%, hsl(${165 - jour * 120} 45% ${26 + jour * 22}%) 100%)`}}>
      <svg width="1080" height="1920" style={{position: 'absolute'}}>
        <defs><radialGradient id="petale"><stop offset="0" stopColor="#fffbe8" stopOpacity="0.55" /><stop offset="0.7" stopColor="#bff3e2" stopOpacity="0.28" /><stop offset="1" stopColor="#bff3e2" stopOpacity="0.1" /></radialGradient></defs>
        {new Array(26).fill(0).map((_, n) => <circle key={n} cx={random(`a${n}`) * 1080} cy={(random(`b${n}`) * 1920 - f * (0.3 + random(`c${n}`)) + 5760) % 1920} r={2 + random(`d${n}`) * 5} fill="#fff" opacity={0.1 + 0.2 * random(`e${n}`)} />)}
        <g transform={`translate(540 900) rotate(${f * 0.12})`}>
          {[...Array(8)].map((_, n) => <circle key={n} cx={Math.cos((n / 8) * Math.PI * 2) * r * 0.56} cy={Math.sin((n / 8) * Math.PI * 2) * r * 0.56} r={r * 0.62} fill="url(#petale)" style={{mixBlendMode: 'screen'}} />)}
        </g>
        <circle cx="540" cy="900" r="455" fill="none" stroke="#ffffff" strokeOpacity={souffle ? 0.16 : 0} strokeWidth="3" />
        {souffle ? <circle cx="540" cy="900" r="455" fill="none" stroke="#fff6d8" strokeOpacity="0.75" strokeWidth="7" strokeLinecap="round" strokeDasharray={2 * Math.PI * 455} strokeDashoffset={2 * Math.PI * 455 * (k === 'insp' ? 1 - (f - l.debut) / l.duree : (f - l.debut) / l.duree)} transform="rotate(-90 540 900)" /> : null}
      </svg>
      {k === 'intro' ? <div style={{position: 'absolute', top: 1240, left: 100, right: 100}}><Mots l={l} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 88, lineHeight: 1.25, color: '#fffdf5'}} /></div> : null}
      {k === 'verset' ? <div style={{position: 'absolute', top: 1180, left: 90, right: 90}}><Mots l={l} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 82, lineHeight: 1.28, color: '#fffdf5'}} />
        <div style={{textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 36, letterSpacing: 7, color: '#ffeeb8', marginTop: 28, opacity: va(f, l.debut + 20, l.debut + 34)}}>{reference.toUpperCase()}</div></div> : null}
      {souffle ? <>
        <div style={{position: 'absolute', top: 290, width: '100%', textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 62, letterSpacing: 14, color: '#fff6d8', opacity: ot}}>{k === 'insp' ? 'INSPIRE' : 'EXPIRE'}</div>
        <div style={{position: 'absolute', top: 700, height: 400, left: 200, right: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 80, lineHeight: 1.2, color: '#0c3a3f', textShadow: '0 0 26px #fffbe8, 0 0 26px #fffbe8, 0 0 60px #fffbe8', opacity: ot, textWrap: 'balance'} as React.CSSProperties}>{texte}</div>
        <div style={{position: 'absolute', top: 1450, width: '100%', display: 'flex', justifyContent: 'center', gap: 26}}>{[1, 2, 3].map((n) => <div key={n} style={{width: 22, height: 22, borderRadius: 11, background: '#fff6d8', opacity: n <= cycle ? 1 : 0.28}} />)}</div>
      </> : null}
      {k === 'fin' ? <div style={{position: 'absolute', top: 1200, width: '100%', textAlign: 'center', color: '#fffdf5', opacity: va(f, l.debut, l.debut + 20)}}>
        <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: (l.grand ?? '').length > 8 ? 104 : 190, lineHeight: 1.05}}>{l.grand}</div>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 48, marginTop: 28, color: '#ffeeb8', opacity: va(f, l.debut + 34, l.debut + 56)}}>{l.petit}</div>
      </div> : null}
    </AbsoluteFill>
  );
};
