import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {enCours, ligne, Mots, quand, StyleProps, surgit, va} from './commun';

// Style « Avant de sortir » : une entrée, une porte, un minuteur qui tourne vraiment jusqu'à l'ouverture.
const SANS = 'Inter, sans-serif', SERIF = '"Playfair Display", serif';
const VERT = '#0f5c4d', MENTHE = '#bfe6d2', CREME = '#fff7e6', ROUGE = '#ff5a3c', NOIR = '#10231f';

export const Sortir: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k;
  const s = ligne(lignes, 'sors'), sac = ligne(lignes, 'sac'), v = ligne(lignes, 'verset');
  const reste = Math.max(0, Math.ceil((s.debut - f) / 30)), part = Math.max(0, 1 - f / s.debut), ouvre = va(f, s.debut + 6, s.debut + 46);
  const pris = va(f, v.debut + v.duree - 14, v.debut + v.duree + 8), fin = k === 'route' || k === 'midi';
  const zoom = fin ? va(f, l.debut, l.debut + 60) : 0;
  const objets: [string, RegExp][] = [['Clés', /clés/], ['Téléphone', /téléphone/], ['Sac', /sac/]];
  return (
    <AbsoluteFill style={{background: MENTHE, overflow: 'hidden', fontFamily: SANS, color: NOIR}}>
      <svg width="1080" height="1920" style={{position: 'absolute', transform: `scale(${1 + zoom * 0.5})`, transformOrigin: '540px 1150px'}}>
        <defs><linearGradient id="dehors" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd4f2" /><stop offset="0.6" stopColor="#fff0bd" /><stop offset="1" stopColor="#ffe2a0" /></linearGradient></defs>
        <rect y="1560" width="1080" height="360" fill="#e0a867" />{[0, 1, 2, 3, 4].map((n) => <path key={n} d={`M${n * 270} 1560 L${n * 270 * 1.5 - 270} 1920`} stroke="#c98f50" strokeWidth="6" />)}
        <rect x="318" y="708" width="444" height="852" fill={CREME} />
        <rect x="350" y="740" width="380" height="820" fill="url(#dehors)" /><circle cx="620" cy="960" r="62" fill="#fffbe0" /><path d="M350 1330 C450 1270 620 1290 730 1250 V1560 H350 Z" fill="#7dbb77" /><path d="M490 1560 C510 1450 560 1380 600 1292 L622 1292 C610 1380 610 1460 640 1560 Z" fill="#fff0cf" />
        <path d={`M350 1560 H730 L${730 + 200 * ouvre} 1920 H${350 - 200 * ouvre} Z`} fill="#fff6cf" opacity={ouvre * 0.65} />
        {/* la porte qui pivote */}
        <g transform={`translate(350 0) scale(${1 - ouvre * 0.84} 1)`}><path d={`M0 740 L380 ${740 - ouvre * 50} V${1560 + ouvre * 50} L0 1560 Z`} fill={VERT} /><rect x="50" y="800" width="280" height="300" rx="8" fill="#17715f" /><rect x="50" y="1160" width="280" height="330" rx="8" fill="#17715f" /><circle cx="336" cy="1140" r="20" fill="#ffcf5a" /></g>
        {/* manteau, plante */}
        <path d="M70 900 H270" stroke="#a9703a" strokeWidth="22" strokeLinecap="round" /><path d="M170 900 C120 930 100 960 92 1290 H248 C240 960 220 930 170 900 Z" fill={ROUGE} /><path d="M170 940 V1290" stroke="#d63f24" strokeWidth="6" />
        <g transform="translate(910 1560)"><path d="M-66 -130 H66 L46 0 H-46 Z" fill="#c8643a" />{[-60, -32, 0, 32, 60].map((r) => <path key={r} d="M0 -130 C-34 -230 -20 -320 0 -372 C20 -320 34 -230 0 -130 Z" fill={r % 60 ? '#2a8c5c' : '#1f7350'} transform={`rotate(${r + Math.sin(f / 26) * 2} 0 -130)`} />)}</g>
      </svg>
      {/* le minuteur */}
      {f < s.debut + 14 ? <div style={{position: 'absolute', top: 130, left: 390, opacity: 1 - va(f, s.debut, s.debut + 12)}}><svg width="300" height="300" viewBox="-150 -150 300 300"><circle r="132" fill={CREME} /><circle r="132" fill="none" stroke="#10231f22" strokeWidth="24" /><circle r="132" fill="none" stroke={ROUGE} strokeWidth="24" strokeLinecap="round" strokeDasharray={2 * Math.PI * 132} strokeDashoffset={2 * Math.PI * 132 * (1 - part)} transform="rotate(-90)" /><text y="44" textAnchor="middle" fontFamily="Inter" fontWeight="800" fontSize="128" fill={NOIR}>{reste}</text></svg></div> : null}
      {k === 'attends' ? <div style={{position: 'absolute', top: 480, width: '100%', textAlign: 'center'}}><span style={{display: 'inline-block', background: ROUGE, color: CREME, borderRadius: 40, padding: '20px 60px 28px', fontWeight: 800, fontSize: 148, letterSpacing: -4, transform: `scale(${surgit(f, 0, 10)}) rotate(-4deg)`}}>Attends !</span></div> : null}
      {k === 'sac' || k === 'manque' ? <div style={{position: 'absolute', top: 480, left: 60, right: 60, display: 'flex', justifyContent: 'space-between'}}>{[...objets, ['?', /Il/] as [string, RegExp]].map(([t, m], n) => { const q = n < 3 ? quand(sac, m) : ligne(lignes, 'manque').debut; const o = surgit(f, q - 2); return <div key={t} style={{width: 222, height: 236, borderRadius: 40, background: n < 3 ? CREME : ROUGE, color: n < 3 ? NOIR : CREME, transform: `scale(${o})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 36, gap: 12}}>
        {n === 0 ? <svg width="110" height="110" viewBox="0 0 110 110"><circle cx="34" cy="38" r="24" fill="none" stroke="#d99a1c" strokeWidth="14" /><path d="M52 54 L96 98 M80 82 L94 68" stroke="#d99a1c" strokeWidth="14" strokeLinecap="round" /></svg> : n === 1 ? <svg width="110" height="110" viewBox="0 0 110 110"><rect x="28" y="4" width="54" height="102" rx="12" fill={NOIR} /><rect x="35" y="16" width="40" height="72" fill={MENTHE} /></svg> : n === 2 ? <svg width="110" height="110" viewBox="0 0 110 110"><path d="M36 38 V26 a19 19 0 0 1 38 0 V38" fill="none" stroke="#7a4522" strokeWidth="9" /><rect x="14" y="38" width="82" height="66" rx="14" fill="#b86a34" /></svg> : <span style={{fontSize: 140, lineHeight: 1}}>?</span>}
        {n < 3 ? t : null}</div>; })}</div> : null}
      {['sac', 'manque', 'sors'].includes(k) ? <div key={i} style={{position: 'absolute', bottom: 250, left: 70, right: 70, background: CREME, borderRadius: 40, padding: '32px 40px'}}><Mots l={l} doux={0.1} fort={/^(manque|chose|phrase|Maintenant)$/} couleur="#d63f24" style={{fontWeight: 800, fontSize: 64, lineHeight: 1.2}} /></div> : null}
      {(k === 'verset' || (pris > 0 && pris < 1)) ? <div style={{position: 'absolute', top: 540, left: 80, right: 80, background: CREME, borderRadius: 36, padding: '70px 50px 56px', boxShadow: '0 30px 80px #10231f55', borderTop: `26px solid ${ROUGE}`, transform: `translateY(${(1 - va(f, v.debut - 2, v.debut + 14)) * 1500 + pris * 700}px) rotate(${-1.5 + pris * 12}deg) scale(${1 - pris * 0.9})`}}>
        <Mots l={v} doux={0.1} fort={/^(départ|arrivée)$/} couleur="#d63f24" style={{fontFamily: SERIF, fontWeight: 600, fontSize: 90, lineHeight: 1.24}} /><div style={{textAlign: 'center', marginTop: 34, fontWeight: 800, fontSize: 40, letterSpacing: 4, color: VERT}}>{reference.toUpperCase()}</div></div> : null}
      {k === 'route' ? <div style={{position: 'absolute', top: 210, width: '100%', textAlign: 'center', opacity: va(f, l.debut, l.debut + 14)}}><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 130, lineHeight: 1.1}}>Bonne journée</div><div style={{marginTop: 26, fontWeight: 800, fontSize: 64, color: VERT, opacity: va(f, l.debut + l.avant + l.parle * 0.5, l.debut + l.avant + l.parle * 0.7)}}>Il sort avec toi.</div></div> : null}
      {k === 'midi' ? <div style={{position: 'absolute', top: 330, left: 70, right: 70, transform: `scale(${surgit(f, l.debut)})`, background: CREME, borderRadius: 40, padding: '56px 46px', textAlign: 'center', boxShadow: '0 30px 80px #10231f44'}}><div style={{textWrap: 'balance', fontFamily: SERIF, fontWeight: 600, fontSize: 82, lineHeight: 1.22}}>{v.texte}</div><div style={{marginTop: 26, fontWeight: 800, fontSize: 38, letterSpacing: 4, color: VERT}}>{reference.toUpperCase()}</div><div style={{marginTop: 44, display: 'inline-block', background: ROUGE, color: CREME, borderRadius: 30, padding: '22px 44px', fontWeight: 800, fontSize: 50}}>Fais une capture, relis à midi</div></div> : null}
    </AbsoluteFill>
  );
};
