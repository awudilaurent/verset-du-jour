import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {enCours, ligne, Mots, StyleProps, surgit, va} from './commun';

// Style « L'objet qui parle » : un réveil sur la table de nuit raconte ce qu'il voit. Le jour se lève pendant qu'il parle.
const SANS = 'Inter, sans-serif', SERIF = '"Playfair Display", serif', ENCRE = '#3a2030';

export const Objet: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k;
  const v = ligne(lignes, 'verset'), j = va(f, 0, v.debut + v.duree);
  const t = f - l.debut - l.avant, parle = t >= 0 && t < l.parle;
  const bouche = parle ? 8 + 22 * Math.abs(Math.sin(f / 2.3)) : 5, sonne = f < 16 ? Math.sin(f * 2.4) * 9 : 0;
  const saute = parle ? Math.abs(Math.sin(f / 5)) * 7 : 0, cligne = f % 96 < 5 || (k === 'demain' && f > l.debut + l.duree - 34);
  const c = (a: string, b: string) => interpolateColors(j, [0, 1], [a, b]);
  const grave = k === 'grave';
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${c('#3b2c57', '#f6c79a')} 0%, ${c('#54406e', '#fbe2bd')} 100%)`, overflow: 'hidden', color: ENCRE}}>
      <svg width="1080" height="1920" style={{position: 'absolute'}}>
        <defs><radialGradient id="jour"><stop offset="0" stopColor="#fff6d6" stopOpacity="0.95" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
          <linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c('#23234d', '#8fd0ee')} /><stop offset="1" stopColor={c('#7a4a78', '#ffe3a8')} /></linearGradient><clipPath id="vitre"><rect x="610" y="700" width="350" height="430" rx="10" /></clipPath></defs>
        <circle cx="785" cy="930" r="620" fill="url(#jour)" opacity={j * 0.75} />
        <g clipPath="url(#vitre)"><rect x="610" y="700" width="350" height="430" fill="url(#ciel)" /><circle cx="785" cy={1190 - j * 290} r="78" fill="#fff0b8" /><path d="M600 1090 C700 1030 800 1060 970 1020 V1140 H600 Z" fill={c('#2c2347', '#7fae6a')} /></g>
        <path d="M610 700 H960 V1130 H610 Z M785 700 V1130 M610 915 H960" fill="none" stroke={c('#c9b2cf', '#fffaf0')} strokeWidth="18" strokeLinejoin="round" />
        <path d="M560 660 C590 800 560 980 520 1190 L600 1190 C640 1000 640 800 640 660 Z M1010 660 C980 800 1010 980 1050 1190 L970 1190 C930 1000 930 800 930 660 Z" fill={c('#8a4a68', '#ef8f72')} />
        {/* table de nuit, livre, verre */}
        <rect x="0" y="1580" width="1080" height="340" fill={c('#5a3440', '#c57a4a')} /><rect x="0" y="1560" width="1080" height="34" fill={c('#754650', '#e09a63')} />
        <g><rect x="700" y="1500" width="250" height="60" rx="8" fill={c('#3f2a55', '#7b4b8c')} /><rect x="712" y="1512" width="238" height="36" fill="#fff3dc" /><rect x="716" y="1446" width="224" height="54" rx="8" fill={c('#5b2b3c', '#c8443a')} /><rect x="728" y="1457" width="212" height="32" fill="#fff3dc" /></g>
        {/* le réveil */}
        <g transform={`translate(${380 + sonne} ${1330 - saute}) rotate(${sonne * 0.6 + (grave ? -4 : Math.sin(f / 16) * 1.5)})`}>
          <path d="M-130 178 L-168 240 M130 178 L168 240" stroke="#8c2f2a" strokeWidth="30" strokeLinecap="round" />
          <g fill="#ffcf5a"><path d="M-206 -140 A88 88 0 0 1 -72 -234 Z" /><path d="M206 -140 A88 88 0 0 0 72 -234 Z" /></g><path d="M0 -236 V-284 M-34 -290 H34" stroke="#8c2f2a" strokeWidth="22" strokeLinecap="round" />
          <circle r="224" fill="#e2503f" /><circle r="182" fill="#fff8e8" />
          {[...Array(12)].map((_, n) => <path key={n} d={`M0 -${n % 3 ? 164 : 158} V-${n % 3 ? 152 : 138}`} stroke={ENCRE} strokeWidth={n % 3 ? 6 : 10} strokeLinecap="round" transform={`rotate(${n * 30})`} />)}
          <path d="M0 4 V-92" stroke={ENCRE} strokeWidth="9" strokeLinecap="round" opacity="0.28" /><path d="M0 4 V80" stroke={ENCRE} strokeWidth="12" strokeLinecap="round" opacity="0.28" />
          {[-62, 62].map((x) => cligne ? <path key={x} d={`M${x - 26} -26 q26 18 52 0`} stroke={ENCRE} strokeWidth="11" fill="none" strokeLinecap="round" /> : <g key={x}><circle cx={x} cy="-30" r="27" fill={ENCRE} /><circle cx={x + 9} cy="-40" r="9" fill="#fff" /></g>)}
          <path d={grave ? 'M-92 -84 L-40 -72 M92 -84 L40 -72' : 'M-90 -78 q26 -16 50 -4 M90 -78 q-26 -16 -50 -4'} stroke={ENCRE} strokeWidth="10" fill="none" strokeLinecap="round" />
          <circle cx="-108" cy="24" r="22" fill="#ff9d8a" opacity="0.6" /><circle cx="108" cy="24" r="22" fill="#ff9d8a" opacity="0.6" />
          <ellipse cx="0" cy="52" rx="34" ry={bouche} fill="#7a2230" />
        </g>
        {f < 34 ? <g stroke="#ffcf5a" strokeWidth="12" strokeLinecap="round" fill="none" opacity={1 - va(f, 18, 34)}><path d="M110 1010 l-46 -40 M80 1090 l-62 -14 M650 1010 l46 -40 M680 1090 l62 -14" /></g> : null}
      </svg>
      {k !== 'verset' && k !== 'cinq' ? <div key={i} style={{position: 'absolute', top: 260, left: 70, right: 70, transform: `scale(${surgit(f, l.debut, 9)})`, transformOrigin: '30% 100%'}}>
        <div style={{background: '#fffaf0', borderRadius: 54, padding: '44px 46px', boxShadow: '0 14px 40px #0002'}}><Mots l={l} doux={0.1} fort={/^(hier|Même|celui|épuisées|doucement)$/} couleur="#d8442a" style={{fontFamily: SANS, fontWeight: 800, fontSize: 62, lineHeight: 1.22}} /></div>
        <div style={{marginLeft: 250, width: 0, height: 0, borderLeft: '26px solid transparent', borderRight: '46px solid transparent', borderTop: '54px solid #fffaf0'}} />
      </div> : null}
      {k === 'verset' ? <div style={{position: 'absolute', top: 210, left: 60, right: 60, background: '#fffaf0f2', borderRadius: 54, padding: '46px 40px 40px'}}><Mots l={l} doux={0.1} fort={/^(chaque|matin)$/} couleur="#d8442a" style={{fontFamily: SERIF, fontWeight: 600, fontSize: 78, lineHeight: 1.24}} /><div style={{textAlign: 'center', marginTop: 24, fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 4, color: '#a2582f'}}>{reference.toUpperCase()}</div></div> : null}
      {k === 'cinq' ? <div style={{position: 'absolute', top: 240, left: 90, right: 90, textAlign: 'center', fontFamily: SANS, fontWeight: 800}}>
        <div style={{background: '#fffaf0', borderRadius: 44, padding: '38px 20px', fontSize: 70, transform: `scale(${surgit(f, l.debut)})`}}>Encore 5 minutes ?</div>
        <div style={{background: '#d8442a', color: '#fffaf0', borderRadius: 44, padding: '38px 20px', marginTop: 34, fontSize: 70, transform: `scale(${surgit(f, l.debut + l.avant + l.parle * 0.62)})`}}>Oui, avec lui</div>
      </div> : null}
    </AbsoluteFill>
  );
};
