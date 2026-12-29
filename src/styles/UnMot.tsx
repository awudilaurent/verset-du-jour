import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {enCours, ligne, Mots, StyleProps, surgit, va} from './commun';

// Style « Un mot » : un seul mot de la Bible, expliqué comme dans un beau dictionnaire. Un bol brisé redevient entier.
const SANS = 'Inter, sans-serif', SERIF = '"Playfair Display", serif';
const BLEU = '#1f2fbf', PAPIER = '#f4efe4', OR = '#e9b949', NOIR = '#14162b';
const BOL = 'M-300 -120 H300 C290 60 190 190 90 210 H-90 C-190 190 -290 60 -300 -120 Z';
const MORCEAUX: [string, number, number, number][] = [
  ['-320,-140 -90,-140 -40,20 -150,60 -320,40', -150, -90, -24], ['-90,-140 130,-140 90,-20 -40,20', 10, -210, 14], ['130,-140 320,-140 320,60 170,80 90,-20', 160, -80, 26],
  ['-320,40 -150,60 -40,20 -20,230 -320,230', -140, 120, 18], ['-40,20 90,-20 170,80 320,60 320,230 -20,230', 140, 130, -16]];

const Bol: React.FC<{p: number; f: number}> = ({p, f}) => (
  <svg width="960" height="700" viewBox="-480 -350 960 700" style={{overflow: 'visible'}}>
    <defs>{MORCEAUX.map((m, n) => <clipPath key={n} id={`bol${n}`}><polygon points={m[0]} /></clipPath>)}<clipPath id="bolE"><path d={BOL} /></clipPath></defs>
    {MORCEAUX.map(([, x, y, r], n) => { const e = 1 - p; return <g key={n} transform={`translate(${x * e} ${y * e + Math.sin(f / 18 + n) * 8 * e}) rotate(${r * e})`}><g clipPath={`url(#bol${n})`}><path d={BOL} fill={BLEU} /><path d="M-300 -120 H300 L296 -76 H-296 Z" fill="#3a4bdc" /><path d="M-250 20 Q-125 -30 0 20 T250 20" stroke={PAPIER} strokeWidth="10" fill="none" opacity="0.8" /></g></g>; })}
    <g clipPath="url(#bolE)" fill="none" stroke={OR} strokeWidth="11" strokeLinejoin="round" strokeDasharray="900" strokeDashoffset={900 * (1 - Math.max(0, Math.min(1, (p - 0.96) / 0.04)))}><path d="M-90 -140 L-40 20 L-150 60 L-320 40" /><path d="M130 -140 L90 -20 L-40 20 L-20 230" /><path d="M90 -20 L170 80 L320 60" /></g>
  </svg>
);

export const UnMot: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k, a = va(f, l.debut, l.debut + 12);
  const e = ligne(lignes, 'entier'), p = va(f, e.debut + 10, e.debut + e.avant + e.parle * 0.8), joint = Math.max(p * 0.96, p >= 1 ? 0.96 + 0.04 * va(f, e.debut + e.avant + e.parle * 0.8, e.debut + e.duree) : 0);
  const bleu = k === 'mot' || k === 'garde', calme = k === 'bruit' ? 1 - va(f, l.debut + l.avant + l.parle * 0.3, l.debut + l.avant + l.parle * 0.9) : 0;
  return (
    <AbsoluteFill style={{background: bleu ? BLEU : PAPIER, color: bleu ? PAPIER : NOIR, overflow: 'hidden', fontFamily: SANS}}>
      <div style={{position: 'absolute', top: 150, left: 80, right: 80, display: 'flex', justifyContent: 'space-between', borderBottom: `4px solid ${bleu ? PAPIER : NOIR}`, paddingBottom: 20, fontWeight: 800, fontSize: 38}}><span>UN MOT</span><span>paix</span></div>
      {k === 'mot' ? <>
        <div style={{position: 'absolute', top: 640, width: '100%', textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 430, lineHeight: 1, letterSpacing: -10}}>{[...'paix'].map((c, n) => <span key={n} style={{display: 'inline-block', opacity: va(f, 4 + n * 5, 14 + n * 5), transform: `translateY(${(1 - va(f, 4 + n * 5, 18 + n * 5)) * 160}px)`}}>{c}</span>)}</div>
        <div style={{position: 'absolute', top: 1160, width: '100%', textAlign: 'center', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 56, color: OR, opacity: va(f, 30, 44)}}>nom féminin… et bien plus que ça</div>
      </> : null}
      {k === 'bruit' ? <div style={{opacity: a}}><svg width="1080" height="600" style={{position: 'absolute', top: 480}}>{[...Array(23)].map((_, n) => { const h = 12 + calme * (90 + 200 * Math.abs(Math.sin(f / 3 + n * 1.7) * Math.cos(f / 7 + n))); return <rect key={n} x={86 + n * 40} y={300 - h} width="22" height={h * 2} rx="11" fill={BLEU} />; })}</svg></div> : null}
      {k === 'hebreu' ? <div style={{position: 'absolute', top: 560, width: '100%', textAlign: 'center', opacity: a}}><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 250, color: BLEU, lineHeight: 1.1, transform: `scale(${surgit(f, l.debut + l.avant + l.parle - 26, 14)})`}}>shalom</div></div> : null}
      {k === 'entier' ? <div style={{position: 'absolute', top: 440, left: 60, opacity: a}}><Bol p={joint} f={f} /></div> : null}
      {k === 'toi' ? <div style={{position: 'absolute', top: 440, left: 60, opacity: a}}><Bol p={1} f={f} /></div> : null}
      {['bruit', 'hebreu', 'entier', 'toi'].includes(k) ? <div key={i} style={{position: 'absolute', top: 1190, left: 80, right: 80}}><Mots l={l} doux={0.1} fort={/^(shalom|entier|rien|bruit)$/} couleur={BLEU} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 80, lineHeight: 1.24, textAlign: 'left', textWrap: 'wrap'} as React.CSSProperties} /></div> : null}
      {k === 'verset' ? <div style={{position: 'absolute', top: 560, left: 80, right: 80}}><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 260, lineHeight: 0.7, color: OR, height: 130}}>“</div><Mots l={l} doux={0.1} fort={/^paix$/} couleur={BLEU} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 124, lineHeight: 1.16, textAlign: 'left'}} /><div style={{marginTop: 50, fontWeight: 800, fontSize: 42, letterSpacing: 3, color: BLEU}}>{reference.toUpperCase()}</div></div> : null}
      {k === 'choix' ? <div style={{position: 'absolute', top: 400, left: 80, right: 80, opacity: a}}><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 100, lineHeight: 1.12}}>Et ensuite,<br />quel mot ?</div>
        {['grâce', 'espérance', 'pardon'].map((m, n) => <div key={m} style={{marginTop: n ? 30 : 80, background: [BLEU, NOIR, OR][n], color: n === 2 ? NOIR : PAPIER, borderRadius: 26, padding: '30px 50px 42px', fontFamily: SERIF, fontWeight: 600, fontSize: 120, lineHeight: 1.1, transform: `translateX(${(1 - va(f, l.debut + l.avant + l.parle * (0.42 + n * 0.17), l.debut + l.avant + l.parle * (0.42 + n * 0.17) + 14)) * 1100}px)`}}>{m}</div>)}</div> : null}
      {k === 'garde' ? <AbsoluteFill style={{alignItems: 'center', opacity: a}}><div style={{marginTop: 420, transform: 'scale(0.8)'}}><svg width="960" height="560" viewBox="-480 -300 960 560"><clipPath id="bolG"><path d={BOL} /></clipPath><path d={BOL} fill={PAPIER} /><g clipPath="url(#bolG)" fill="none" stroke={OR} strokeWidth="13" strokeLinejoin="round"><path d="M-90 -120 L-40 20 L-150 60 L-284 40" /><path d="M126 -120 L90 -20 L-40 20 L-20 210" /><path d="M90 -20 L170 80 L272 66" /></g></svg></div><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 230, lineHeight: 1}}>shalom</div><div style={{marginTop: 40, fontWeight: 600, fontSize: 50, color: OR}}>Garde ce mot aujourd'hui</div></AbsoluteFill> : null}
    </AbsoluteFill>
  );
};
