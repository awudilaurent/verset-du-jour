import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {enCours, ligne, Mots, StyleProps, surgit, va} from './commun';

// Style « Deux chemins » : l'écran coupé en deux. La même pièce, la même lettre, deux soirées différentes.
const SANS = 'Inter, sans-serif', SERIF = '"Playfair Display", serif';

const Piece: React.FC<{f: number; bon: boolean; actif: number; id: string}> = ({f, bon, actif, id}) => {
  const c = bon ? {mur: '#f0b77a', mur2: '#d98a52', sol: '#8a4a30', table: '#6d3620', habit: '#2f7f78', nuit: '#33407a'} : {mur: '#3b4a5e', mur2: '#28323f', sol: '#1b232d', table: '#141a22', habit: '#5a6a7c', nuit: '#0c121c'};
  const peau = bon ? '#7a4a30' : '#5d4336', stress = bon ? 0 : Math.sin(f / 3) * 3;
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" overflow="visible" style={{position: 'absolute', left: 0, top: -90}}>
      <defs><linearGradient id={`m${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.mur2} /><stop offset="1" stopColor={c.mur} /></linearGradient><radialGradient id={`l${id}`}><stop offset="0" stopColor="#fff2c2" stopOpacity="0.9" /><stop offset="1" stopColor="#ffdf9a" stopOpacity="0" /></radialGradient></defs>
      <rect width="1080" height="1920" fill={`url(#m${id})`} /><rect y="1480" width="1080" height="540" fill={c.sol} />
      {/* fenêtre et horloge */}
      <rect x="352" y="560" width="190" height="230" rx="8" fill={c.nuit} stroke={bon ? '#fff0d8' : '#6b7a8c'} strokeWidth="12" /><path d="M447 560 V790 M352 675 H542" stroke={bon ? '#fff0d8' : '#6b7a8c'} strokeWidth="8" />
      {bon ? <><circle cx="400" cy="615" r="20" fill="#fff2c2" /><circle cx="500" cy="720" r="5" fill="#fff" /><circle cx="486" cy="600" r="4" fill="#fff" /></> : [...Array(7)].map((_, n) => <path key={n} d={`M${365 + n * 25} ${570 + ((f * 9 + n * 71) % 190)} l-6 26`} stroke="#7f93aa" strokeWidth="4" strokeLinecap="round" />)}
      <g transform="translate(660 650)"><circle r="68" fill={bon ? '#fff6e6' : '#8b98a8'} stroke={c.table} strokeWidth="9" /><path d="M0 0 V-44" stroke={c.table} strokeWidth="8" strokeLinecap="round" transform={`rotate(${bon ? 0 : f * 9})`} /><path d="M0 0 V-30" stroke={c.table} strokeWidth="10" strokeLinecap="round" transform={`rotate(${bon ? 270 : f * 0.9 + 60})`} /></g>
      {bon ? <circle cx="540" cy="1130" r={300 + 220 * actif + Math.sin(f / 18) * 12} fill="url(#lb)" opacity={0.35 + 0.5 * actif} /> : null}
      {/* la personne, derrière la table */}
      <g transform={`translate(${540 + stress * actif} 1330)`}>
        <path d="M-150 60 C-156 -90 -110 -160 0 -164 C110 -160 156 -90 150 60 Z" fill={c.habit} />
        <g transform={`translate(0 ${bon ? 0 : 26}) rotate(${bon ? 5 : 0})`}>
          <rect x="-24" y="-196" width="48" height="52" fill={peau} /><circle cx="0" cy="-248" r="80" fill={peau} /><path d="M-84 -254 C-90 -360 90 -360 84 -254 C60 -302 -60 -302 -84 -254 Z" fill="#1b1210" />
          <path d={bon ? 'M-44 -240 q14 12 28 0 M16 -240 q14 12 28 0' : 'M-46 -262 l30 10 M46 -262 l-30 10'} stroke="#1b1210" strokeWidth="7" fill="none" strokeLinecap="round" />
          {!bon ? <><circle cx="-28" cy="-234" r="7" fill="#1b1210" /><circle cx="28" cy="-234" r="7" fill="#1b1210" /></> : null}
          <path d={bon ? 'M-20 -204 q20 16 40 0' : 'M-20 -196 q20 -14 40 0'} stroke="#1b1210" strokeWidth="7" fill="none" strokeLinecap="round" />
        </g>
        {bon ? <><path d="M-128 10 C-110 -20 -60 -30 -12 -58 M128 10 C110 -20 60 -30 12 -58" stroke={c.habit} strokeWidth="50" fill="none" strokeLinecap="round" /><path d="M-22 -40 L-6 -122 L6 -122 L22 -40 Z" fill={peau} stroke={peau} strokeWidth="14" strokeLinejoin="round" /></>
          : <><path d="M-138 40 C-190 -60 -140 -130 -98 -186 M138 40 C190 -60 140 -130 98 -186" stroke={c.habit} strokeWidth="46" fill="none" strokeLinecap="round" /><circle cx="-88" cy="-206" r="28" fill={peau} /><circle cx="88" cy="-206" r="28" fill={peau} /></>}
      </g>
      {/* pensées qui tournent */}
      {!bon ? <g transform="translate(540 960)" fill="none" stroke="#dfe7f0" strokeWidth="7" strokeLinecap="round" opacity={0.35 + 0.6 * actif}><path d={[...Array(70)].map((_, n) => { const t = n / 5 + f / 14, r = 40 + random(`g${n}`) * 78; return `${n ? 'L' : 'M'}${Math.cos(t * 2.3) * r * 1.45} ${Math.sin(t * 2.9) * r * 0.62 - 10}`; }).join(' ')} /></g> : null}
      {/* la table, la lettre, le téléphone */}
      <rect x="250" y="1384" width="580" height="44" rx="12" fill={c.table} /><path d="M300 1428 V1640 M780 1428 V1640" stroke={c.table} strokeWidth="32" />
      <g transform={`translate(${bon ? 420 : 540} ${bon ? 1372 : 1340}) rotate(${bon ? 0 : stress})`}>{bon ? <path d="M-86 10 L-66 -26 H70 L90 10 Z" fill="#fffaf0" stroke="#d8442a" strokeWidth="5" /> : <><rect x="-74" y="-66" width="148" height="112" rx="6" fill="#e8edf2" /><path d="M-50 -40 H50 M-50 -16 H36 M-50 8 H44" stroke="#8b98a8" strokeWidth="8" strokeLinecap="round" /><rect x="22" y="14" width="36" height="22" fill="#d8442a" /></>}</g>
      {bon ? <rect x="640" y="1362" width="104" height="20" rx="8" fill="#22303c" /> : null}
    </svg>
  );
};

export const Chemins: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k;
  const g = ligne(lignes, 'gauche'), d = ligne(lignes, 'droite'), par = ligne(lignes, 'pareil'), v = ligne(lignes, 'verset'), passe = ligne(lignes, 'passe');
  // la ligne du milieu bouge vers le côté dont on ne parle pas
  let milieu = 540 + va(f, g.debut - 6, g.debut + 14) * 230 - va(f, d.debut - 6, d.debut + 14) * 460 + va(f, par.debut - 6, par.debut + 14) * 230;
  if (passe) milieu -= va(f, passe.debut - 4, passe.debut + 40) * 640;
  const aG = va(f, g.debut, g.debut + 14) * (1 - va(f, d.debut, d.debut + 14)), aD = va(f, d.debut, d.debut + 14);
  const sombre = k === 'verset' ? va(f, v.debut, v.debut + 14) : f > v.debut + v.duree ? 1 - va(f, v.debut + v.duree, v.debut + v.duree + 14) : 0;
  const bandeau = (t: string, c: string, x: number, o: number, fond: string) => <div style={{position: 'absolute', top: 330, left: x, transform: 'translateX(-50%)', background: fond, color: c, borderRadius: 26, padding: '14px 30px', fontFamily: SANS, fontWeight: 800, fontSize: 44, letterSpacing: 1, opacity: o, whiteSpace: 'nowrap'}}>{t}</div>;
  const cG = milieu / 2, cD = (Math.max(0, milieu) + 1080) / 2, y0 = va(f, 4, 20);
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <AbsoluteFill style={{clipPath: `inset(0 ${1080 - milieu}px 0 0)`}}><AbsoluteFill style={{transform: `translateX(${cG - 540}px)`}}><Piece f={f} bon={false} actif={aG} id="a" /></AbsoluteFill></AbsoluteFill>
      <AbsoluteFill style={{clipPath: `inset(0 0 0 ${Math.max(0, milieu)}px)`}}><AbsoluteFill style={{transform: `translateX(${cD - 540}px)`}}><Piece f={f} bon actif={aD} id="b" /></AbsoluteFill></AbsoluteFill>
      <div style={{position: 'absolute', left: milieu - 5, top: 0, bottom: 0, width: 10, background: '#fff8ea', boxShadow: '0 0 40px #0008'}} />
      {bandeau("S'INQUIÉTER", '#e6edf5', cG, y0 * Math.max(0, Math.min(1, (milieu - 340) / 80)), '#0f161fd0')}{bandeau('CONFIER', '#5a2412', cD, y0, '#fff3dcf0')}
      {['debut', 'gauche', 'droite', 'pareil'].includes(k) ? <div key={i} style={{position: 'absolute', bottom: 225, left: 60, right: 60, background: '#fff8ea', borderRadius: 40, padding: '34px 40px', color: '#2a1a14'}}><Mots l={l} doux={0.12} fort={/^(Toi|si|même)$/} couleur="#d8442a" style={{fontFamily: SERIF, fontWeight: 600, fontSize: 60, lineHeight: 1.24}} /></div> : null}
      {sombre > 0 ? <AbsoluteFill style={{background: '#1a0f0cde', opacity: sombre}} /> : null}
      {k === 'verset' ? <div style={{position: 'absolute', top: 560, left: 80, right: 80}}><Mots l={l} doux={0.1} fort={/^(rien|besoins)$/} couleur="#ffc37a" style={{fontFamily: SERIF, fontWeight: 600, fontSize: 96, lineHeight: 1.26, color: '#fff8ea'}} /><div style={{textAlign: 'center', marginTop: 44, fontFamily: SANS, fontWeight: 600, fontSize: 40, letterSpacing: 6, color: '#ffc37a'}}>{reference.toUpperCase()}</div></div> : null}
      {k === 'cote' ? <>
        <div style={{position: 'absolute', top: 150, left: 150, right: 150, padding: '14px 0 22px', borderRadius: 34, background: '#fff8ea', textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 78, color: '#2a1a14', opacity: va(f, l.debut, l.debut + 12)}}>Ce soir, tu es où ?</div>
        {[['← GAUCHE', 270], ['DROITE →', 810]].map(([t, x], n) => <div key={t} style={{position: 'absolute', bottom: 290, left: x as number, transform: `translateX(-50%) scale(${surgit(f, l.debut + 34 + n * 14) * (1 + 0.03 * Math.sin(f / 7 + n * 3))})`, background: n ? '#fff3dc' : '#0f161f', color: n ? '#5a2412' : '#e6edf5', border: '4px solid #fff8ea', borderRadius: 30, padding: '26px 34px', fontFamily: SANS, fontWeight: 800, fontSize: 54, whiteSpace: 'nowrap'}}>{t}</div>)}
      </> : null}
      {k === 'passe' ? <div style={{position: 'absolute', bottom: 230, left: 70, right: 70, textAlign: 'center', background: '#fff8ea', borderRadius: 44, padding: '44px 40px', color: '#2a1a14', opacity: va(f, l.debut + 20, l.debut + 36)}}><div style={{fontFamily: SANS, fontWeight: 600, fontSize: 40, color: '#b0582f'}}>Dis-lui simplement :</div><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 80, lineHeight: 1.2, marginTop: 14}}>« Seigneur,<br />je te confie ça. »</div></div> : null}
    </AbsoluteFill>
  );
};
