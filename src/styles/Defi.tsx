import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {enCours, ligne, Mots, quand, StyleProps, surgit, va} from './commun';

// Style « Le défi » : une affiche de match, des mots énormes, des règles très courtes, un bracelet qui change de poignet.
const SANS = 'Inter, sans-serif', NOIR = '#0d0d10', JAUNE = '#e4ff3a', BLANC = '#fafaf5', ROUGE = '#ff3d5a';

const Perso: React.FC<{droite: number; f: number; fond: string}> = ({droite, f, fond}) => {
  // le bracelet saute d'un poignet à l'autre
  const x = -262 + droite * 524, y = -300 - Math.sin(droite * Math.PI) * 190, s = Math.sin(f / 11) * 5;
  return (
    <svg width="900" height="860" viewBox="-450 -470 900 860" style={{overflow: 'visible'}}>
      <g stroke={fond} strokeWidth="86" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={`M-130 60 L-250 -60 L-262 ${-340 + s}`} /><path d={`M130 60 L250 -60 L262 ${-340 - s}`} /></g>
      <path d="M-180 390 V130 C-180 40 -120 10 0 10 C120 10 180 40 180 130 V390 Z" fill={fond} /><circle cx="0" cy="-120" r="104" fill={fond} />
      <g transform={`translate(${x} ${y})`}><rect x="-60" y="-26" width="120" height="52" rx="24" fill={ROUGE} /><rect x="-40" y="-14" width="80" height="10" rx="5" fill="#ffffff88" /></g>
    </svg>
  );
};

export const Defi: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k, r2 = ligne(lignes, 'r2');
  const jaune = ['r1', 'r3', 'pret'].includes(k), fond = jaune ? JAUNE : NOIR, texte = jaune ? NOIR : BLANC;
  const change = quand(r2, /change/), droite = va(f, change - 4, change + 20), zero = quand(r2, /zéro/);
  const coup = 1 + 0.05 * Math.max(0, 1 - (f - l.debut) / 8);
  const regle = (n: number, t: string) => <div style={{position: 'absolute', top: 130, left: 70, right: 70}}><div style={{display: 'inline-block', background: jaune ? NOIR : JAUNE, color: jaune ? JAUNE : NOIR, fontWeight: 800, fontSize: 44, padding: '10px 28px', transform: 'skewX(-8deg)'}}>RÈGLE {n}</div><div style={{marginTop: 26, fontWeight: 800, fontSize: 112, lineHeight: 0.98, letterSpacing: -5, whiteSpace: 'pre-line'}}>{t}</div></div>;
  return (
    <AbsoluteFill style={{background: fond, color: texte, overflow: 'hidden', fontFamily: SANS}}>
      <AbsoluteFill style={{transform: `scale(${coup})`}}>
        {k === 'defi' ? <>
          <div style={{position: 'absolute', top: 200, left: 70, background: JAUNE, color: NOIR, fontWeight: 800, fontSize: 58, padding: '14px 36px', transform: 'skewX(-8deg)'}}>DÉFI DU JOUR</div>
          <div style={{position: 'absolute', top: 400, left: 50, fontWeight: 800, fontSize: 620, lineHeight: 0.85, letterSpacing: -50, color: JAUNE, transform: `translateX(${(1 - va(f, 8, 22)) * -1100}px)`}}>24</div>
          <div style={{position: 'absolute', top: 960, left: 70, fontWeight: 800, fontSize: 176, lineHeight: 0.95, letterSpacing: -8, transform: `translateX(${(1 - va(f, 16, 30)) * 1100}px)`}}>HEURES</div>
          <div style={{position: 'absolute', top: 1190, left: 70, right: 70, fontWeight: 800, fontSize: 110, lineHeight: 1, letterSpacing: -4, opacity: va(f, quand(l, /sans/) - 3, quand(l, /sans/) + 5)}}>sans te <span style={{position: 'relative', whiteSpace: 'nowrap'}}>plaindre<span style={{position: 'absolute', left: -8, top: '56%', height: 16, background: ROUGE, width: `${va(f, quand(l, /plaindre/) + 4, quand(l, /plaindre/) + 14) * 104}%`}} /></span></div>
        </> : null}
        {k === 'r1' ? <>{regle(1, 'Un bracelet\nà gauche')}<div style={{position: 'absolute', top: 800, left: 90}}><Perso droite={0} f={f} fond={NOIR} /></div></> : null}
        {k === 'r2' ? <>{regle(2, droite > 0.5 ? 'Tu changes\nde côté' : 'Tu te\nplains ?')}<div style={{position: 'absolute', top: 800, left: 90}}><Perso droite={droite} f={f} fond={JAUNE} /></div>{f > zero - 4 ? <div style={{position: 'absolute', top: 1380, width: '100%', textAlign: 'center'}}><span style={{display: 'inline-block', background: ROUGE, color: BLANC, fontWeight: 800, fontSize: 130, letterSpacing: -4, padding: '10px 50px 20px', transform: `rotate(-6deg) scale(${surgit(f, zero - 4, 9)})`}}>RETOUR À 0</span></div> : null}</> : null}
        {k === 'r3' ? <>{regle(3, 'À la place :\nune bonne\nchose')}{['« Ça va aller. »', '« Bien joué ! »', '« Merci à toi. »'].map((t, n) => <div key={t} style={{position: 'absolute', top: 800 + n * 240, left: n % 2 ? undefined : 70, right: n % 2 ? 70 : undefined, background: NOIR, color: BLANC, borderRadius: 50, padding: '40px 52px', fontWeight: 800, fontSize: 72, transform: `scale(${surgit(f, l.debut + 16 + n * 14)})`}}>{t}</div>)}</> : null}
        {k === 'mais' ? <div style={{position: 'absolute', top: 480, left: 70, right: 70}}><Mots l={l} doux={0.12} fort={/^(demander|l'aide)$/} couleur={JAUNE} style={{fontWeight: 800, fontSize: 118, lineHeight: 1.06, letterSpacing: -4, textAlign: 'left'}} /></div> : null}
        {k === 'verset' ? <div style={{position: 'absolute', top: 420, left: 70, right: 70}}><div style={{width: 150, height: 22, background: JAUNE, marginBottom: 50}} /><Mots l={l} doux={0.12} fort={/^(murmures|toutes)$/} couleur={JAUNE} style={{fontWeight: 800, fontSize: 138, lineHeight: 1.04, letterSpacing: -6, textAlign: 'left', textWrap: 'wrap'} as React.CSSProperties} /><div style={{marginTop: 50, fontWeight: 800, fontSize: 48, color: JAUNE}}>{reference.toUpperCase()}</div></div> : null}
        {k === 'pret' ? <div style={{position: 'absolute', top: 430, left: 70, right: 70}}><div style={{fontWeight: 800, fontSize: 158, lineHeight: 0.95, letterSpacing: -7}}>Tu commences quand ?</div><div style={{marginTop: 90, display: 'inline-block', background: NOIR, color: JAUNE, fontWeight: 800, fontSize: 86, padding: '30px 50px 38px', transform: `skewX(-8deg) scale(${surgit(f, quand(l, /cris/)) * (1 + 0.025 * Math.sin(f / 5))})`}}>« Je commence »</div></div> : null}
        {k === 'duel' ? <><div style={{position: 'absolute', top: 210, left: 70, right: 70, fontWeight: 800, fontSize: 150, lineHeight: 0.95, letterSpacing: -7}}>Défie quelqu'un</div>{[['TOI', JAUNE, NOIR, -1], ['LUI, ELLE', ROUGE, BLANC, 1]].map(([t, c, d, s], n) => <div key={n} style={{position: 'absolute', top: 640 + n * 430, left: n ? 180 : 0, width: 900, height: 370, background: c as string, color: d as string, clipPath: n ? 'polygon(90px 0, 100% 0, 100% 100%, 0 100%)' : 'polygon(0 0, 100% 0, 810px 100%, 0 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: n ? 130 : 200, letterSpacing: -5, transform: `translateX(${(1 - va(f, l.debut + 8 + n * 10, l.debut + 26 + n * 10)) * (s as number) * 1100}px)`}}>{t}</div>)}<div style={{position: 'absolute', top: 950, left: 450, width: 180, height: 180, borderRadius: 90, background: BLANC, color: NOIR, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 82, transform: `scale(${surgit(f, l.debut + 34)}) rotate(-8deg)`}}>VS</div><div style={{position: 'absolute', top: 1530, width: '100%', textAlign: 'center', fontWeight: 800, fontSize: 60, opacity: va(f, quand(l, /comparez/) - 3, quand(l, /comparez/) + 8)}}>Comparez ce soir</div></> : null}
      </AbsoluteFill>
      <div style={{position: 'absolute', bottom: 130, left: 0, width: '100%', height: 10, background: '#8886'}}><div style={{height: 10, width: `${(f / (lignes[lignes.length - 1].debut + lignes[lignes.length - 1].duree)) * 100}%`, background: jaune ? NOIR : JAUNE}} /></div>
    </AbsoluteFill>
  );
};
