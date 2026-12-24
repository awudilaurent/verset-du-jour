import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import type {Palette} from './palettes';
import type {Piste} from './timing';
import {FPS, MARGE_VOIX} from './timing';

// Message de midi : une phrase à la fois, au rythme de la voix. Les mots s'allument quand ils sont dits,
// et chaque phrase glisse doucement vers la suivante. *mot* dans le texte = mot mis en couleur.
const bloque = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const lettres = (t: string) => t.replace(/[^\p{L}\d]/gu, '').length;
const decouper = (phrase: string) => {
  let fort = false;
  return phrase.split(/\s+(?![;:!?])/).map((brut) => {
    if (brut.startsWith('*')) fort = true;
    const m = {texte: brut.replace(/\*/g, '').replace(/\s+/g, '\u00a0'), fort};
    if (/\*[^*]*$/.test(brut.slice(brut.startsWith('*') ? 1 : 0))) fort = false;
    return m;
  });
};
// début et fin (en secondes) de chaque phrase affichée, d'après le minutage de la voix
export const fenetres = (phrases: string[], piste?: Piste | null, dureeSec = 15) => {
  const segs = piste?.segments?.length ? piste.segments : [{texte: phrases.join(' '), debut: 0, fin: piste?.duree ?? dureeSec}];
  const total = segs.reduce((a, s) => a + lettres(s.texte), 0) || 1;
  const cible = phrases.reduce((a, p) => a + lettres(p), 0) || 1;
  const temps = (x: number, fin: boolean) => { // position (en lettres) → seconde
    let c = 0;
    for (const s of segs) {
      const n = lettres(s.texte);
      if (fin ? x <= c + n + 0.5 : x < c + n - 0.5) return s.debut + (Math.max(0, x - c) / (n || 1)) * (s.fin - s.debut);
      c += n;
    }
    return segs[segs.length - 1].fin;
  };
  let pos = 0;
  return phrases.map((p) => {
    const a = (pos / cible) * total;
    pos += lettres(p);
    return {debut: temps(a, false), fin: temps((pos / cible) * total, true)};
  });
};

export const Encouragement: React.FC<{phrases: string[]; p: Palette; duree: number; piste?: Piste | null; etiquette?: string; reference: string}> = ({phrases, p, duree, piste, etiquette, reference}) => {
  const f = useCurrentFrame();
  const w = fenetres(phrases, piste, (duree - 40) / FPS);
  const debuts = w.map((x) => MARGE_VOIX + x.debut * FPS);
  const o = interpolate(f, [0, 14, duree - 14, duree], [0, 1, 1, 0], bloque);
  return (
    <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', top: 330, left: 80, right: 80, textAlign: 'center', fontFamily: 'Inter, sans-serif', fontWeight: 600, letterSpacing: 7, color: p.accent, textShadow: '0 2px 14px rgba(0,0,0,0.7)'}}>
        <div style={{fontSize: 32}}>{etiquette ?? "POUR AUJOURD'HUI"}</div>
        <div style={{width: 200, height: 3, borderRadius: 2, background: p.accent, margin: '24px auto', opacity: 0.8}} />
        <div style={{fontSize: 28, letterSpacing: 4, color: p.texte, opacity: 0.8}}>{reference}</div>
      </div>
      {phrases.map((ph, i) => {
        const entree = i ? debuts[i] - 9 : 0;
        const sortie = i < phrases.length - 1 ? debuts[i + 1] - 5 : Infinity;
        if (f < entree || f > sortie + 10) return null;
        const a = interpolate(f, [entree, entree + 12], [0, 1], bloque);
        const s = sortie === Infinity ? 0 : interpolate(f, [sortie - 4, sortie + 8], [0, 1], bloque);
        const mots = decouper(ph);
        const poids = mots.map((m) => m.texte.length + 2);
        const total = poids.reduce((x, y) => x + y, 0);
        const long = (w[i].fin - w[i].debut) * FPS * 0.94;
        let c = 0;
        const taille = ph.length > 78 ? 66 : ph.length > 55 ? 74 : 84;
        return (
          <AbsoluteFill key={i} style={{justifyContent: 'center', alignItems: 'center', padding: '0 90px', opacity: a * (1 - s), transform: `translateY(${(1 - a) * 34 - s * 34}px)`}}>
            <div style={{fontFamily: '"Playfair Display", serif', fontWeight: 600, fontSize: taille, lineHeight: 1.32, textAlign: 'center', color: p.texte, textShadow: '0 4px 28px rgba(0,0,0,0.7)', textWrap: 'balance'} as React.CSSProperties}>
              {mots.map((m, k) => {
                const d = debuts[i] + (c / total) * long; c += poids[k];
                const lu = interpolate(f, [d - 4, d + 6], [0, 1], bloque);
                return <React.Fragment key={k}><span style={{opacity: 0.32 + 0.68 * lu, color: m.fort ? p.accent : p.texte, textShadow: m.fort ? `0 0 ${34 * lu}px ${p.accent}88, 0 4px 28px rgba(0,0,0,0.7)` : undefined}}>{m.texte}</span>{' '}</React.Fragment>;
              })}
            </div>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};
