import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';

// Vraies photos en fond (ESSAI, seulement si la vidéo reçoit des photos) : une photo par partie, fondu enchaîné,
// lent zoom, et un voile de la couleur du thème pour que les textes restent lisibles.
const FONDU = 15;
const bloque = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const alpha = (hex: string, a: number) => (/^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}` : `rgba(0,0,0,${a})`);

export const FondPhotos: React.FC<{photos: (string | null)[]; plans: number[]; voile: string; teinte?: string}> = ({photos, plans, voile, teinte}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: voile}}>
      {photos.map((src, i) => {
        if (!src) return null;
        const debut = plans[i] ?? 0;
        const fin = plans[i + 1] ?? Number.MAX_SAFE_INTEGER;
        if (frame < debut - FONDU || frame > fin) return null;
        const o = i === 0 ? 1 : interpolate(frame, [debut - FONDU, debut], [0, 1], bloque);
        const p = interpolate(frame, [debut, Math.min(fin, debut + 600)], [0, 1], bloque);
        const sens = i % 2 ? -1 : 1;
        return (
          <AbsoluteFill key={i} style={{opacity: o}}>
            <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover',
              transform: `scale(${1.05 + p * 0.08}) translateX(${sens * (p * 2 - 1)}%)`}} />
          </AbsoluteFill>
        );
      })}
      <AbsoluteFill style={{background: `linear-gradient(180deg, ${alpha(voile, 0.82)} 0%, ${alpha(voile, 0.55)} 38%, ${alpha(voile, 0.62)} 65%, ${alpha(voile, 0.9)} 100%)`}} />
      {teinte ? <AbsoluteFill style={{backgroundColor: teinte, opacity: 0.1, mixBlendMode: 'color'}} /> : null}
    </AbsoluteFill>
  );
};
