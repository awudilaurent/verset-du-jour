import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {enCours, ligne, Mots, StyleProps, surgit, va} from './commun';

// Style « Le contexte » : on lit une phrase joyeuse de tout près, puis la caméra recule… et on découvre une cellule.
const SANS = 'Inter, sans-serif', SERIF = '"Playfair Display", serif';
const NUIT = '#171a38', PIERRE = '#2a2f5c', PIERRE2 = '#343a6e', JAUNE = '#ffd35c', CORAIL = '#ff7a59', PAPIER = '#fff4d6';

export const Contexte: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k, r = ligne(lignes, 'recul'), v = ligne(lignes, 'verset');
  const p = va(f, r.debut + 4, r.debut + r.duree + 16), z = 5.2 - 4.2 * p; // la caméra recule
  const lum = va(f, v.debut, v.debut + 40), fin = k === 'ou' || k === 'lire', aF = fin ? va(f, l.debut, l.debut + 16) : 0;
  return (
    <AbsoluteFill style={{background: NUIT, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${(540 - 640) * (1 - p)}px, ${(900 - 1328) * (1 - p)}px) scale(${z})`, transformOrigin: '640px 1328px'}}>
        <svg width="1080" height="1920" style={{overflow: 'visible'}}>
          <rect x="-400" y="-400" width="1900" height="1960" fill={PIERRE} />
          {[...Array(13)].map((_, y) => [...Array(7)].map((_, x) => <rect key={`${x}-${y}`} x={x * 190 - 100 + (y % 2) * 95} y={y * 120 + 4} width="180" height="110" rx="10" fill={random(`p${x}${y}`) > 0.55 ? PIERRE2 : '#2e3464'} />))}
          <rect x="-400" y="1500" width="1900" height="900" fill="#1f2347" />
          {/* fenêtre à barreaux et rayon */}
          <path d={`M330 760 L560 ${760} L1010 1500 L460 1500 Z`} fill={JAUNE} opacity={0.16 + lum * 0.26} /><rect x="322" y="590" width="246" height="190" rx="10" fill={JAUNE} />{[0, 1, 2, 3].map((n) => <rect key={n} x={362 + n * 50} y="582" width="16" height="206" fill={NUIT} />)}<rect x="310" y="578" width="270" height="214" rx="14" fill="none" stroke="#141733" strokeWidth="22" />
          {/* Paul, assis, qui écrit */}
          <ellipse cx="450" cy="1562" rx="300" ry="30" fill="#141733" />
          <path d="M250 1560 C230 1380 270 1220 370 1176 C450 1150 500 1200 510 1290 L520 1400 C600 1420 640 1480 640 1560 Z" fill={CORAIL} /><path d="M270 1560 C262 1470 300 1420 380 1410 L520 1400" stroke="#d9563a" strokeWidth="12" fill="none" />
          <circle cx="430" cy="1098" r="72" fill="#7a4a30" /><path d="M352 1100 C340 1000 500 990 502 1070 C460 1050 400 1056 392 1130 Z" fill="#e8e3da" /><path d="M424 1128 C440 1190 500 1190 506 1112 C480 1140 450 1140 424 1128 Z" fill="#e8e3da" /><circle cx="470" cy="1092" r="6" fill={NUIT} />
          <path d={`M400 1236 C450 1320 510 1336 ${584 + Math.sin(f / 5) * 5} ${1310 + Math.cos(f / 5) * 3}`} stroke="#e86a4a" strokeWidth="44" fill="none" strokeLinecap="round" /><circle cx={592 + Math.sin(f / 5) * 5} cy="1312" r="21" fill="#7a4a30" /><path d={`M${596 + Math.sin(f / 5) * 5} 1316 l34 -72`} stroke={PAPIER} strokeWidth="7" strokeLinecap="round" />
          {/* chaîne */}
          {[...Array(9)].map((_, n) => <ellipse key={n} cx={252 - n * 27} cy={1470 + Math.sin(n / 8 * Math.PI) * 60 - n * 4} rx="19" ry="11" fill="none" stroke="#9aa1cf" strokeWidth="7" transform={`rotate(${n % 2 ? 34 : -24} ${252 - n * 27} ${1470 + Math.sin(n / 8 * Math.PI) * 60 - n * 4})`} />)}<rect x="-14" y="1400" width="40" height="70" rx="8" fill="#9aa1cf" /><rect x="238" y="1450" width="46" height="34" rx="12" fill="#9aa1cf" />
          {/* pierre et lettre */}
          <path d="M520 1560 L540 1400 H800 L826 1560 Z" fill="#454c88" /><path d="M530 1400 H812 V1380 H530 Z" fill="#5a62a6" />
          <g transform="translate(640 1328)"><rect x="-92" y="-54" width="184" height="108" rx="3" fill={PAPIER} /><text x="0" y="-6" textAnchor="middle" fontFamily="Caveat" fontWeight="700" fontSize="30" fill="#d9442a">Réjouissez-vous</text><text x="0" y="30" textAnchor="middle" fontFamily="Caveat" fontWeight="700" fontSize="30" fill="#d9442a">toujours !</text></g>
        </svg>
      </AbsoluteFill>
      {k === 'carte' ? <div style={{position: 'absolute', top: 1310, width: '100%', textAlign: 'center', opacity: va(f, l.debut + l.avant + l.parle * 0.45, l.debut + l.avant + l.parle * 0.6)}}><span style={{background: NUIT, color: PAPIER, borderRadius: 30, padding: '20px 46px 26px', fontFamily: SANS, fontWeight: 800, fontSize: 66}}>Facile à dire, non ?</span></div> : null}
      {['recul', 'prison', 'joie', 'cle'].includes(k) ? <div key={i} style={{position: 'absolute', top: 170, left: 80, right: 80}}><Mots l={l} doux={0.12} fort={k === 'cle' ? /^(dans|le|Seigneur)$/ : /^(enchaîné|joie|où)$/} couleur={JAUNE} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 84, lineHeight: 1.22, color: PAPIER, textShadow: '0 4px 30px #171a38'}} /></div> : null}
      {k === 'verset' ? <div style={{position: 'absolute', top: 105, left: 70, right: 70}}><Mots l={l} doux={0.12} fort={/^Seigneur$/} couleur={JAUNE} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 76, lineHeight: 1.18, color: '#fff', textShadow: '0 4px 30px #171a38'}} /><div style={{textAlign: 'center', marginTop: 18, fontFamily: SANS, fontWeight: 600, fontSize: 36, letterSpacing: 5, color: JAUNE}}>{reference.toUpperCase()}</div></div> : null}
      {fin ? <AbsoluteFill style={{background: JAUNE, opacity: aF, color: NUIT, alignItems: 'center', textAlign: 'center'}}>
        {k === 'ou' ? <><div style={{marginTop: 360, fontFamily: SERIF, fontWeight: 600, fontSize: 124, lineHeight: 1.08}}>D'où tu<br />m'écoutes ?</div>
          <div style={{display: 'flex', gap: 34, marginTop: 90}}>{([['bus', <><rect x="10" y="20" width="140" height="96" rx="16" /><rect x="24" y="36" width="50" height="36" fill={JAUNE} /><rect x="86" y="36" width="50" height="36" fill={JAUNE} /><circle cx="46" cy="120" r="17" /><circle cx="114" cy="120" r="17" /></>], ['lit', <><rect x="6" y="30" width="16" height="106" rx="6" /><rect x="138" y="70" width="16" height="66" rx="6" /><rect x="14" y="82" width="132" height="34" rx="8" /><rect x="28" y="56" width="50" height="28" rx="12" /></>], ['bureau', <><rect x="6" y="84" width="148" height="16" rx="6" /><rect x="18" y="98" width="13" height="44" /><rect x="129" y="98" width="13" height="44" /><rect x="46" y="26" width="72" height="48" rx="7" /><rect x="76" y="70" width="12" height="16" /></>]] as [string, React.ReactNode][]).map(([t, d], n) => <div key={t} style={{width: 270, height: 290, borderRadius: 44, background: '#fff4d6', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, fontFamily: SANS, fontWeight: 800, fontSize: 42, transform: `scale(${surgit(f, l.debut + l.avant + l.parle * (0.34 + n * 0.13))})`}}><svg width="160" height="146" viewBox="0 0 160 146" fill={NUIT}>{d}</svg>{t}</div>)}</div>
          <div style={{marginTop: 90, fontFamily: SERIF, fontWeight: 600, fontSize: 88, opacity: va(f, l.debut + l.avant + l.parle * 0.8, l.debut + l.avant + l.parle)}}>Il est là aussi.</div></>
          : <><div style={{marginTop: 430, fontFamily: SANS, fontWeight: 800, fontSize: 54}}>Ce soir, lis</div><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 168, lineHeight: 1.1}}>Philippiens</div><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 420, lineHeight: 0.95, color: '#d9442a', transform: `scale(${surgit(f, l.debut + 16, 14)})`}}>4</div><div style={{marginTop: 50, fontFamily: SANS, fontWeight: 600, fontSize: 54}}>Cinq minutes suffisent</div></>}
      </AbsoluteFill> : null}
    </AbsoluteFill>
  );
};
