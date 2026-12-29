import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {enCours, ligne, Mots, StyleProps, surgit, va} from './commun';

// Style « Trois mercis » : une guirlande, trois photos en papier qu'on accroche, et un vrai silence pour dire son merci.
const SERIF = '"Playfair Display", serif', SANS = 'Inter, sans-serif', MAIN = 'Caveat, cursive';
const MUR = '#4a2545', ROSE = '#ffb8a3', CREME = '#fff6e9', OR = '#ffd27a';

const Image: React.FC<{n: number; f: number}> = ({n, f}) => (
  <svg width="100%" viewBox="0 0 400 400" style={{display: 'block'}}>
    {n === 1 ? <><rect width="400" height="400" fill="#ffd9a8" /><rect y="290" width="400" height="110" fill="#d98a5c" /><path d="M110 170 H270 V250 Q270 310 190 310 Q110 310 110 250 Z" fill={CREME} /><path d="M270 190 q56 0 50 44 q-6 40 -56 38" fill="none" stroke={CREME} strokeWidth="20" /><ellipse cx="190" cy="172" rx="80" ry="15" fill="#6b3a24" />{[150, 190, 230].map((x, q) => <path key={x} d={`M${x} 146 q${14 * Math.sin(f / 12 + q)} -28 0 -52 q${-14 * Math.sin(f / 12 + q)} -24 0 -44`} stroke="#fff" strokeWidth="9" fill="none" strokeLinecap="round" opacity="0.75" />)}</> : null}
    {n === 2 ? <><rect width="400" height="400" fill="#a9d8cf" /><circle cx="310" cy="90" r="42" fill="#fff1b8" />{[[138, '#e2604a', '#7a4a30'], [262, '#3f6fb5', '#5d3826']].map(([x, c, t], q) => <g key={q}><path d={`M${Number(x) - 88} 400 C${Number(x) - 88} 280 ${Number(x) - 50} 252 ${x} 252 C${Number(x) + 50} 252 ${Number(x) + 88} 280 ${Number(x) + 88} 400 Z`} fill={c} /><circle cx={x} cy="192" r="58" fill={t} /><path d={`M${Number(x) - 61} 188 C${Number(x) - 66} 108 ${Number(x) + 66} 108 ${Number(x) + 61} 188 C${Number(x) + 30} 156 ${Number(x) - 30} 156 ${Number(x) - 61} 188 Z`} fill="#22130e" /><path d={`M${Number(x) - 27} 190 q9 -10 18 0 M${Number(x) + 9} 190 q9 -10 18 0 M${Number(x) - 18} 212 q18 18 36 0`} stroke="#22130e" strokeWidth="6" fill="none" strokeLinecap="round" /></g>)}</> : null}
    {n === 3 ? <><rect width="400" height="400" fill="#6d7fae" /><rect x="200" width="200" height="400" fill="#ffd98f" /><circle cx="318" cy="112" r="46" fill="#fff6d0" /><path d="M200 400 L200 290 L290 180 L400 330 V400 Z" fill="#6aa36f" /><path d="M0 400 V260 L90 200 L200 300 V400 Z" fill="#465683" />{[...Array(9)].map((_, q) => <path key={q} d={`M${20 + q * 20} ${((f * 6 + q * 53) % 220) + 10} l-6 24`} stroke="#c6d2ef" strokeWidth="6" strokeLinecap="round" />)}<path d="M0 372 C120 330 220 372 400 300" stroke="#fff1cf" strokeWidth="17" fill="none" strokeLinecap="round" strokeDasharray="26 24" /></> : null}
  </svg>
);

export const Merci: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k, v = ligne(lignes, 'verset'), nuit = k === 'nuit' ? va(f, l.debut + 20, l.debut + 80) : 0;
  const legende = ['une petite chose', 'une personne', 'un moment traversé'];
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 30%, #6d3a5f, ${MUR} 70%)`, overflow: 'hidden', color: CREME}}>
      <svg width="1080" height="1920" style={{position: 'absolute'}}>
        {[[250, 0], [1290, 5]].map(([y, d]) => <g key={y}><path d={`M-20 ${y} Q540 ${y + 170} 1100 ${y}`} fill="none" stroke="#2b1329" strokeWidth="6" />{[...Array(9)].map((_, q) => { const t = (q + 0.5) / 9, yy = y + 4 * t * (1 - t) * 85, b = (0.6 + 0.4 * Math.sin(f / 15 + q * 2.1 + d)) * (1 - nuit * 0.85); return <g key={q}><circle cx={t * 1080} cy={yy + 26} r="42" fill={OR} opacity={0.22 * b} /><path d={`M${t * 1080} ${yy} v12`} stroke="#2b1329" strokeWidth="8" /><ellipse cx={t * 1080} cy={yy + 28} rx="13" ry="18" fill={OR} opacity={0.3 + 0.7 * b} /></g>; })}</g>)}
      </svg>
      {k === 'intro' ? <div style={{position: 'absolute', top: 560, left: 80, right: 80}}><Mots l={l} doux={0.1} fort={/^(trois|mercis)$/} couleur={OR} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 118, lineHeight: 1.16}} /></div> : null}
      {[1, 2, 3].map((n) => { const q = ligne(lignes, `m${n}`); if (f < q.debut) return null; const actif = k === `m${n}`, suiv = q.debut + q.duree, r = va(f, suiv - 4, suiv + 18), a = va(f, q.debut, q.debut + 18), rot = [-4, 3, -3][n - 1];
        // en grand au centre, puis rangée avec les autres
        const x = 540 + r * ([-335, 0, 335][n - 1]), y = 860 + r * (k === 'verset' || f >= v.debut ? 620 : 660), s = 1 - r * 0.55, reste = (f - q.debut - q.avant - q.parle) / Math.max(1, q.duree - q.avant - q.parle);
        return <React.Fragment key={n}>
          <div style={{position: 'absolute', left: x, top: y, width: 640, transform: `translate(-50%, -50%) translateY(${(1 - a) * -1300}px) scale(${s}) rotate(${rot + Math.sin(f / 26 + n) * 1.2}deg)`, transformOrigin: '50% 0'}}>
            <div style={{position: 'absolute', top: -34, left: 296, width: 48, height: 84, borderRadius: 10, background: '#d99a5a', zIndex: 2}} />
            <div style={{background: CREME, padding: '34px 34px 0', boxShadow: '0 26px 60px #0007'}}><Image n={n} f={f} /><div style={{height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MAIN, fontWeight: 700, fontSize: 70, color: '#5a2f4f', whiteSpace: 'nowrap'}}>{legende[n - 1]}</div></div>
          </div>
          {actif ? <>
            <div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 96, transform: `scale(${surgit(f, q.debut + 4)})`}}>Merci n° {n}</div>
            <div style={{position: 'absolute', top: 1660, width: '100%', textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 46, color: OR, opacity: Math.max(0, Math.min(1, reste * 8))}}>À toi, dis-le</div>
            <div style={{position: 'absolute', top: 1740, left: 290, width: 500, height: 14, borderRadius: 7, background: '#ffffff2a', opacity: reste > 0 ? 1 : 0}}><div style={{width: `${Math.max(0, Math.min(1, reste)) * 100}%`, height: 14, borderRadius: 7, background: ROSE}} /></div>
          </> : null}
        </React.Fragment>; })}
      {k === 'verset' ? <div style={{position: 'absolute', top: 470, left: 80, right: 80}}><Mots l={l} doux={0.12} fort={/^(aucun|bienfaits)$/} couleur={OR} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 104, lineHeight: 1.2}} /><div style={{textAlign: 'center', marginTop: 34, fontFamily: SANS, fontWeight: 600, fontSize: 38, letterSpacing: 6, color: OR}}>{reference.toUpperCase()}</div></div> : null}
      {k === 'ecris' ? <div style={{position: 'absolute', top: 480, left: 80, right: 80, textAlign: 'center'}}><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 110, lineHeight: 1.14}}>Écris un seul<br />de tes mercis</div><div style={{margin: '70px auto 0', background: CREME, color: '#5a2f4f', borderRadius: 40, padding: '34px 44px', width: 760, textAlign: 'left', fontFamily: MAIN, fontWeight: 700, fontSize: 80, transform: `scale(${surgit(f, l.debut + 22)})`}}>Merci pour…<span style={{opacity: Math.floor(f / 14) % 2}}>|</span></div></div> : null}
      {k === 'nuit' ? <><AbsoluteFill style={{background: '#1a0c1c', opacity: nuit * 0.62}} /><div style={{position: 'absolute', top: 600, width: '100%', textAlign: 'center', opacity: va(f, l.debut + 4, l.debut + 20)}}><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 150}}>Bonne nuit</div><div style={{marginTop: 30, fontFamily: SANS, fontWeight: 600, fontSize: 50, color: OR}}>Demain soir, trois nouveaux</div></div>{[...Array(16)].map((_, q) => <div key={q} style={{position: 'absolute', left: random(`h${q}`) * 1060, top: 60 + random(`j${q}`) * 1100, width: 7, height: 7, borderRadius: 4, background: CREME, opacity: nuit * (0.4 + 0.5 * Math.sin(f / 11 + q))}} />)}</> : null}
    </AbsoluteFill>
  );
};
