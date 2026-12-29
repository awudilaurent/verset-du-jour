import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {clamp, enCours, Ligne, ligne, Mots, quand, StyleProps, surgit, va} from './commun';

// Style « Qui suis-je ? » : un jeu, aplats de couleurs vives, trois cartes d'indices puis la révélation.
const SANS = 'Inter, sans-serif', SERIF = '"Playfair Display", serif';
const FOND = '#ff6b4a', NUIT = '#2a1346', CREME = '#fff3df', JAUNE = '#ffc93c', VERT = '#2fae7a', VERT2 = '#1f7f5a', BRUN = '#7a4522';

const Bonhomme: React.FC<{x: number; y: number; s: number; c: string; peau?: string; yeux?: boolean}> = ({x, y, s, c, peau = '#8a5a3c', yeux}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-46 0 C-50 -70 -40 -120 0 -124 C40 -120 50 -70 46 0 Z" fill={c} /><circle cx="0" cy="-158" r="38" fill={peau} /><path d="M-40 -164 C-38 -214 38 -214 40 -164 C20 -182 -20 -182 -40 -164 Z" fill="#22130e" />
    {yeux ? <><circle cx="-13" cy="-156" r="5" fill="#fff" /><circle cx="13" cy="-156" r="5" fill="#fff" /><path d="M-12 -138 q12 10 24 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" /></> : null}</g>
);
const Foule: React.FC<{f: number; y: number; decal?: number}> = ({f, y, decal = 0}) => <g>{[0, 1, 2, 3, 4, 5].map((n) => <Bonhomme key={n} x={60 + n * 150 + (n > 2 ? decal : -decal)} y={y + Math.sin(f / 9 + n * 2) * 7} s={1.28 + (n % 3) * 0.12} c={['#3f6fb5', '#8a4fa3', '#d9574a', '#4d8f6a', '#c98a2f', '#5a5fa8'][n]} peau={['#8a5a3c', '#6d432b', '#a06a48'][n % 3]} />)}</g>;
const Arbre: React.FC<{f: number}> = ({f}) => (
  <g><path d="M-34 0 C-24 -140 -40 -260 -20 -380 L30 -380 C36 -260 30 -140 48 0 Z" fill={BRUN} /><path d="M0 -300 C80 -330 150 -340 210 -330 M0 -330 C-80 -370 -130 -380 -190 -420" stroke={BRUN} strokeWidth="30" fill="none" strokeLinecap="round" />
    {[[-190, -470, 130], [0, -560, 165], [190, -470, 135], [-80, -640, 120], [110, -650, 115]].map(([x, y, r], n) => <circle key={n} cx={x + Math.sin(f / 24 + n) * 5} cy={y} r={r} fill={n % 2 ? VERT : VERT2} />)}</g>
);
const Dessin: React.FC<{n: number; f: number; l: Ligne}> = ({n, f, l}) => (
  <svg width="800" height="560" viewBox="0 0 800 560" style={{display: 'block'}}>
    {n === 1 ? <g>{[0, 1, 2].map((c) => [...Array(3 + c)].map((_, k) => { const a = va(f, l.debut + 8 + k * 4 + c * 3, l.debut + 18 + k * 4 + c * 3); return <g key={`${c}${k}`} transform={`translate(${200 + c * 200} ${500 - k * 48 - (1 - a) * 300})`} opacity={a}><ellipse rx="86" ry="30" fill="#d99a1c" /><ellipse cy="-14" rx="86" ry="30" fill={JAUNE} /><ellipse cy="-14" rx="54" ry="17" fill="none" stroke="#d99a1c" strokeWidth="6" /></g>; }))}
      {[[150, 120], [600, 90]].map(([x, y], k) => <g key={k} transform={`translate(${x} ${y}) scale(${surgit(f, quand(l, /parle/) + k * 7)})`}><path d="M-90 -50 H90 V34 H10 L-14 66 L-18 34 H-90 Z" fill={NUIT} /><path d="M-54 -22 H54 M-54 4 H20" stroke={CREME} strokeWidth="11" strokeLinecap="round" /></g>)}</g> : null}
    {n === 2 ? <g><Bonhomme x={400} y={440 - Math.abs(Math.sin(f / 7)) * 46} s={0.78} c={FOND} yeux /><g transform="translate(40 80) scale(0.86)"><Foule f={f} y={590} /></g></g> : null}
    {n === 3 ? <g transform="translate(400 560) scale(0.68)"><Arbre f={f} /><Bonhomme x={120} y={-20 - va(f, l.debut + 20, l.debut + l.duree - 6) * 330} s={0.8} c={FOND} yeux /></g> : null}
  </svg>
);

export const Devinette: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k;
  const n = Number(/indice(\d)/.exec(k)?.[1] ?? 0), nom = ligne(lignes, 'nom');
  const jeu = f < nom.debut, revele = va(f, nom.debut - 2, nom.debut + 14), scene = ['nom', 'appel', 'verset', 'toi'].includes(k), fin = k === 'score' || k === 'suivant';
  const reste = k === 'compte' ? Math.max(1, 3 - Math.floor((f - l.debut) / (l.duree / 3))) : 0;
  const lum = va(f, ligne(lignes, 'appel').debut, ligne(lignes, 'appel').debut + 40);
  return (
    <AbsoluteFill style={{background: jeu || fin ? FOND : '#ffd9a0', overflow: 'hidden', fontFamily: SANS, color: NUIT}}>
      {jeu || fin ? <svg width="1080" height="1920" style={{position: 'absolute'}}><g transform={`rotate(${f * 0.05} 540 960)`}>{[...Array(18)].map((_, a) => <path key={a} d="M540 960 L400 -900 L680 -900 Z" transform={`rotate(${a * 20} 540 960)`} fill="#ff7f5e" opacity={a % 2 ? 0 : 1} />)}</g></svg> : null}
      {k === 'titre' ? <AbsoluteFill style={{alignItems: 'center'}}>
        <div style={{marginTop: 400, fontWeight: 800, fontSize: 156, lineHeight: 0.98, color: CREME, textAlign: 'center', transform: `scale(${surgit(f, 0, 14)}) rotate(-3deg)`}}>QUI<br />SUIS-JE ?</div>
        <svg width="620" height="720" viewBox="-310 -360 620 720" style={{marginTop: 50, transform: `translateY(${(1 - va(f, 6, 24)) * 300}px)`}}><path d="M-240 360 C-250 150 -150 60 0 60 C150 60 250 150 240 360 Z" fill={NUIT} /><circle cx="0" cy="-90" r="160" fill={NUIT} /><text x="0" y="-10" textAnchor="middle" fontFamily="Inter" fontWeight="800" fontSize="230" fill={JAUNE}>?</text></svg>
      </AbsoluteFill> : null}
      {n || k === 'compte' ? <>
        <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', fontWeight: 800, fontSize: 82, color: CREME, letterSpacing: 2}}>QUI SUIS-JE ?</div>
        <div style={{position: 'absolute', top: 380, width: '100%', display: 'flex', justifyContent: 'center', gap: 22}}>{[1, 2, 3].map((x) => <div key={x} style={{width: 74, height: 74, borderRadius: 37, background: x <= n || k === 'compte' ? JAUNE : '#ffffff44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 42}}>{x}</div>)}</div>
        {[1, 2, 3].filter((x) => x <= n || k === 'compte').map((x) => { const q = ligne(lignes, `indice${x}`), a = va(f, q.debut - 2, q.debut + 14), dessous = (k === 'compte' ? 3 : n) - x; return (
          <div key={x} style={{position: 'absolute', top: 510 - dessous * 14, left: 90, right: 90, height: 940, background: CREME, borderRadius: 54, boxShadow: '0 26px 60px rgba(70,15,10,0.3)', overflow: 'hidden', transform: `translateY(${(1 - a) * 1500}px) rotate(${(1 - a) * 14 + (x - 2) * 1.4}deg) scale(${1 - dessous * 0.035})`}}>
            <div style={{height: 560, marginTop: 34, display: 'flex', justifyContent: 'center'}}><Dessin n={x} f={f} l={q} /></div>
            <div style={{padding: '34px 50px 0', textWrap: 'balance', textAlign: 'center', fontWeight: 800, fontSize: 60, lineHeight: 1.2}}>{q.texte.replace(/^(Un|Deux|Trois)\. /, '')}</div>
          </div>); })}
        {k === 'compte' ? <AbsoluteFill style={{background: '#2a1346aa', alignItems: 'center', justifyContent: 'center', opacity: va(f, l.debut, l.debut + 6)}}><div style={{width: 520, height: 520, borderRadius: 260, background: JAUNE, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 330, transform: `scale(${1.12 - 0.12 * interpolate((f - l.debut) % (l.duree / 3), [0, 8], [0, 1], clamp)})`}}>{reste}</div></AbsoluteFill> : null}
      </> : null}
      {scene ? <>
        <svg width="1080" height="1920" style={{position: 'absolute'}}>
          <circle cx="860" cy="330" r="130" fill="#fff0c4" /><path d="M0 1500 C300 1440 760 1450 1080 1500 V1920 H0 Z" fill="#d98b4a" /><path d="M0 1600 C400 1540 700 1570 1080 1610 V1920 H0 Z" fill="#b96a34" />
          <circle cx="250" cy="1480" r={lum * 420} fill="#fff6d0" opacity="0.5" /><circle cx="250" cy="1480" r={lum * 250} fill="#fffbe6" opacity="0.75" />
          <g transform="translate(640 1560) scale(1.18)"><Arbre f={f} /><Bonhomme x={150} y={-338} s={0.85} c={FOND} yeux /></g>
          <g opacity={0.95} transform={`translate(${lum * 40} 0)`}><Foule f={f} y={1960} decal={lum * 120} /></g>
        </svg>
        {k === 'nom' ? <div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', fontWeight: 800, color: NUIT, transform: `scale(${surgit(f, nom.debut, 14)}) rotate(-3deg)`, opacity: revele}}><div style={{fontSize: 62}}>Je suis</div><div style={{fontSize: 220, lineHeight: 1, letterSpacing: -4}}>Zachée !</div></div> : null}
        {k !== 'nom' ? <div key={i} style={{position: 'absolute', top: 250, left: 70, right: 70, background: k === 'verset' ? NUIT : CREME, color: k === 'verset' ? CREME : NUIT, borderRadius: 50, padding: '46px 48px'}}>
          <Mots l={l} doux={0.12} guillemets={k === 'verset'} fort={k === 'verset' ? /^(maison|Zachée)$/ : /^(nom|tien)$/} couleur={k === 'verset' ? JAUNE : '#d8442a'} style={{fontFamily: k === 'verset' ? SERIF : SANS, fontWeight: k === 'verset' ? 600 : 800, fontSize: k === 'verset' ? 72 : 60, lineHeight: 1.25}} />
          {k === 'verset' ? <div style={{textAlign: 'center', fontWeight: 600, fontSize: 34, letterSpacing: 5, marginTop: 22, color: JAUNE}}>{reference.toUpperCase()}</div> : null}
        </div> : null}
      </> : null}
      {k === 'score' ? <AbsoluteFill style={{alignItems: 'center'}}>
        <div style={{marginTop: 400, fontWeight: 800, fontSize: 104, lineHeight: 1.08, color: CREME, textAlign: 'center'}}>Tu m'as trouvé<br />à quel indice ?</div>
        <div style={{display: 'flex', gap: 34, marginTop: 90}}>{['Un', 'deux', 'trois'].map((m, x) => { const t = [/^Un/, /^deux/, /^trois/][x]; return <div key={m} style={{width: 270, height: 340, borderRadius: 44, background: x === 1 ? JAUNE : CREME, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 210, transform: `scale(${surgit(f, quand(l, t) - 3)}) rotate(${(x - 1) * 4}deg)`}}>{x + 1}</div>; })}</div>
        <div style={{marginTop: 90, fontWeight: 600, fontSize: 54, color: CREME}}>Réponds avec le chiffre</div>
      </AbsoluteFill> : null}
      {k === 'suivant' ? <AbsoluteFill style={{alignItems: 'center'}}>
        <div style={{marginTop: 330, fontWeight: 800, fontSize: 130, color: CREME}}>Et moi ?</div>
        <svg width="860" height="620" viewBox="-430 -330 860 620" style={{marginTop: 20}}>
          {[-235, 235].map((x, a) => <g key={x} transform={`translate(${x} ${40 + Math.sin(f / 14 + a) * 6})`}><circle r="175" fill="#c9781f" /><circle r="122" fill="#f2b24a" /><circle cx="-88" cy="-128" r="38" fill="#c9781f" /><circle cx="88" cy="-128" r="38" fill="#c9781f" /><circle cx="-42" cy="-22" r="14" fill={NUIT} /><circle cx="42" cy="-22" r="14" fill={NUIT} /><path d="M-24 22 H24 L0 46 Z" fill={NUIT} /><path d="M0 46 V66 M-34 72 Q-14 90 0 66 Q14 90 34 72" stroke={NUIT} strokeWidth="9" fill="none" strokeLinecap="round" /></g>)}
          <g transform="translate(0 270)"><path d="M-80 0 C-86 -120 -66 -190 0 -196 C66 -190 86 -120 80 0 Z" fill={NUIT} /><circle cx="0" cy="-250" r="66" fill={NUIT} /><text x="0" y="-222" textAnchor="middle" fontFamily="Inter" fontWeight="800" fontSize="84" fill={JAUNE}>?</text></g>
        </svg>
        <div style={{margin: '30px 90px 0', textAlign: 'center', fontWeight: 800, fontSize: 68, lineHeight: 1.18, color: CREME, opacity: va(f, quand(l, /passé/) - 4, quand(l, /passé/) + 10)}}>J'ai passé une nuit entière avec des lions.</div>
        <div style={{marginTop: 50, background: NUIT, color: JAUNE, borderRadius: 40, padding: '26px 60px', fontWeight: 800, fontSize: 60, transform: `scale(${surgit(f, quand(l, /cris/))})`}}>Écris mon nom</div>
      </AbsoluteFill> : null}
    </AbsoluteFill>
  );
};
