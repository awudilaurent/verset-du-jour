import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {clamp, enCours, Ligne, ligne, StyleProps, va} from './commun';

// Style « La lettre » : une enveloppe s'ouvre, et la lettre s'écrit à la main au rythme de la voix.
const MAIN = 'Caveat, cursive', SANS = 'Inter, sans-serif', ENCRE = '#24356b', CIRE = '#b5382c', PAPIER = '#fffaf0';

const Ecrit: React.FC<{l: Ligne; style?: React.CSSProperties; depuis?: number}> = ({l, style, depuis = 0}) => {
  const f = useCurrentFrame() - l.debut - l.avant;
  return <div style={style}>{l.mots.slice(depuis).map((x, n) => <React.Fragment key={n}><span style={{display: 'inline-block', clipPath: `inset(-20px ${interpolate(f, [x.t - 2, x.t + 4 + x.m.length], [100, -6], clamp)}% -20px ${f > x.t - 2 ? -6 : 0}px)`}}>{x.m}</span>{l.k === 'ami' && x.m === 'toi.' ? <br /> : ' '}</React.Fragment>)}</div>;
};

export const Lettre: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k, o = ligne(lignes, 'ouvre'), v = ligne(lignes, 'verset');
  const rabat = va(f, o.debut + 22, o.debut + 44), sort = va(f, o.debut + o.duree - 24, o.debut + o.duree + 6), rep = k === 'reponse' ? va(f, l.debut, l.debut + 24) : 0;
  const texte = lignes.filter((x) => ['ecrit', 'verset', 'ami'].includes(x.k) && f >= x.debut - 2);
  const saisie = 'Seigneur, ce soir, je te donne…', d = l.debut + l.avant + l.parle * 0.55, n = Math.round(interpolate(f, [d, d + 60], [0, saisie.length], clamp));
  const flamme = Math.sin(f / 4) * 3 + Math.sin(f / 7) * 4;
  return (
    <AbsoluteFill style={{background: '#5b3624', overflow: 'hidden'}}>
      <svg width="1080" height="1920" style={{position: 'absolute'}}>
        {[...Array(7)].map((_, p) => <g key={p}><rect y={p * 280} width="1080" height="274" fill={p % 2 ? '#6b412b' : '#643b27'} /><path d={`M0 ${p * 280 + 90} C300 ${p * 280 + 60} 600 ${p * 280 + 130} 1080 ${p * 280 + 84} M0 ${p * 280 + 190} C400 ${p * 280 + 220} 700 ${p * 280 + 160} 1080 ${p * 280 + 200}`} stroke="#4d2c1c" strokeWidth="4" fill="none" opacity="0.5" /></g>)}
        <defs><radialGradient id="bougie"><stop offset="0" stopColor="#ffd98a" stopOpacity="0.75" /><stop offset="1" stopColor="#ffb14d" stopOpacity="0" /></radialGradient></defs><circle cx="930" cy="180" r={620 + flamme * 6} fill="url(#bougie)" />
      </svg>
      {/* enveloppe */}
      <div style={{position: 'absolute', top: 640 + sort * 2100, left: 110, width: 860, height: 580, filter: 'drop-shadow(0 30px 50px #0007)', transform: `scale(${va(f, 0, 14, 0.9, 1)})`}}>
        <svg width="860" height="580" style={{overflow: 'visible'}}><rect width="860" height="580" rx="14" fill="#e6cfa6" />
          <rect x="50" y={40 - rabat * 130} width="760" height="420" fill={PAPIER} /><path d="M0 560 V20 L430 340 L860 20 V560 Q860 580 840 580 H20 Q0 580 0 560 Z" fill="#f0dcb6" /><path d="M0 570 L350 280 M860 570 L510 280" stroke="#d2b886" strokeWidth="5" />
          <path d={`M4 8 L430 ${350 - rabat * 640} L856 8 Z`} fill={rabat > 0.5 ? '#d9bf90' : '#f7e6c4'} stroke="#d2b886" strokeWidth="5" strokeLinejoin="round" />
          <g opacity={1 - va(f, o.debut + 18, o.debut + 26)}><circle cx="430" cy="330" r="62" fill={CIRE} /><circle cx="430" cy="330" r="46" fill="none" stroke="#8c2820" strokeWidth="6" /><path d="M430 356 C396 330 402 304 420 306 C428 307 430 316 430 318 C430 316 432 307 440 306 C458 304 464 330 430 356 Z" fill="#ffd9cc" /></g></svg>
      </div>
      <div style={{position: 'absolute', top: 1290, width: '100%', textAlign: 'center', fontFamily: MAIN, fontWeight: 700, fontSize: 110, color: '#fff0d2', opacity: k === 'ouvre' ? va(f, 6, 18) * (1 - sort) : 0}}>Pour toi</div>
      {/* la lettre */}
      <div style={{position: 'absolute', top: 150, left: 60, width: 960, height: 1500, background: `repeating-linear-gradient(180deg, ${PAPIER} 0 82px, #dfe3ee 82px 85px)`, backgroundPosition: '0 60px', boxShadow: '0 30px 70px #0008', borderRadius: 8, transform: `translateY(${(1 - sort) * 1900 - rep * 1900}px) rotate(${-1.2 - rep * 8}deg)`, padding: '64px 56px', boxSizing: 'border-box', fontFamily: MAIN, fontWeight: 700, fontSize: 72, lineHeight: '85px', color: ENCRE}}>
        {texte.map((x, q) => x.k === 'verset' ? <div key={x.debut} style={{margin: '42px 0', padding: '0 0 0 36px', borderLeft: `8px solid ${CIRE}`}}><Ecrit l={x} style={{color: CIRE, fontSize: 80}} /><div style={{fontFamily: SANS, fontWeight: 600, fontSize: 32, lineHeight: '43px', letterSpacing: 3, color: '#8c5a4a', opacity: va(f, v.debut + v.avant + v.parle, v.debut + v.avant + v.parle + 12)}}>{reference.toUpperCase()}</div></div>
          : x.k === 'ami' ? <div key={x.debut} style={{textAlign: 'right', fontSize: 84}}><Ecrit l={x} /></div> : <Ecrit key={x.debut} l={x} style={{marginBottom: q ? 0 : 20, fontSize: q ? 72 : 88}} />)}
        {k === 'ami' ? <svg width="90" height="80" viewBox="0 0 90 80" style={{position: 'absolute', right: 330, bottom: 84}}><path d="M45 74 C0 44 6 8 26 8 C38 8 44 18 45 26 C46 18 52 8 64 8 C84 8 90 44 45 74 Z" fill="none" stroke={CIRE} strokeWidth="7" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - va(f, l.debut + l.avant + l.parle, l.debut + l.avant + l.parle + 26)} /></svg> : null}
      </div>
      {k === 'reponse' ? <div style={{position: 'absolute', top: 330, left: 60, width: 960, height: 1080, background: `repeating-linear-gradient(180deg, ${PAPIER} 0 117px, #dfe3ee 117px 120px)`, boxShadow: '0 30px 70px #0008', borderRadius: 8, transform: `translateY(${(1 - rep) * 1700}px) rotate(1deg)`, boxSizing: 'border-box', padding: '120px 60px', fontFamily: MAIN, fontWeight: 700, color: ENCRE}}>
        <div style={{color: CIRE, fontSize: 88, lineHeight: '120px'}}>Et si tu lui répondais ?</div><div style={{fontSize: 108, lineHeight: '120px', marginTop: 120}}>{saisie.slice(0, n)}<span style={{display: 'inline-block', width: 6, height: 84, background: ENCRE, marginLeft: 10, verticalAlign: 'middle', opacity: Math.floor(f / 14) % 2 ? 0 : 1}} /></div></div> : null}
    </AbsoluteFill>
  );
};
