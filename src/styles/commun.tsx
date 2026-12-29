import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

export type Ligne = {k: string; qui: string; texte: string; audio: string | null; debut: number; avant: number; parle: number; duree: number; mots: {m: string; t: number}[]; grand?: string; petit?: string; motif?: string};
export type StyleProps = {style: string; reference: string; lignes: Ligne[]; total: number; musique: string | null; volume?: number};
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const va = (f: number, a: number, b: number, de = 0, vers = 1) => interpolate(f, [a, Math.max(a + 1, b)], [de, vers], {...clamp, easing: Easing.inOut(Easing.cubic)});
export const surgit = (f: number, a: number, d = 12) => interpolate(f, [a, a + d], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.7))});
export const ligne = (l: Ligne[], k: string) => l.find((x) => x.k === k)!;
// image où un mot est prononcé
export const quand = (l: Ligne, mot: RegExp) => l.debut + l.avant + (l.mots.find((x) => mot.test(x.m))?.t ?? 0);
export const enCours = (l: Ligne[], f: number) => { for (let i = l.length - 1; i >= 0; i--) if (f >= l[i].debut) return i; return 0; };

// Les mots apparaissent quand la voix les dit
export const Mots: React.FC<{l: Ligne; style?: React.CSSProperties; fort?: RegExp; couleur?: string; doux?: number; guillemets?: boolean}> = ({l, style, fort, couleur, doux = 0, guillemets}) => {
  const f = useCurrentFrame() - l.debut - l.avant;
  return (
    <div style={{textWrap: 'balance', textAlign: 'center', ...style} as React.CSSProperties}>
      {l.mots.map((x, i) => {
        const o = interpolate(f, [x.t - 3, x.t + 5], [doux, 1], clamp);
        const net = x.m.replace(/[^\p{L}']/gu, '');
        return <React.Fragment key={i}><span style={{opacity: o, display: 'inline-block', transform: `translateY(${(1 - o) * 12}px)`, color: fort?.test(net) ? couleur : undefined}}>
          {guillemets && i === 0 ? '«\u00a0' : ''}{x.m}{guillemets && i === l.mots.length - 1 ? '\u00a0»' : ''}</span>{' '}</React.Fragment>;
      })}
    </div>
  );
};
