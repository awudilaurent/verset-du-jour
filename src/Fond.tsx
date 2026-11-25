import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {Palette} from './palettes';

// Fond animé 100 % généré en code : dégradé qui respire + particules lumineuses.
// La "graine" change chaque jour, donc les particules ne sont jamais au même endroit.
export const Fond: React.FC<{palette: Palette; graine: string}> = ({palette, graine}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const respiration = Math.sin(frame / 45) * 0.5 + 0.5; // 0 → 1, cycle ≈ 9 s
  const cx = 50 + Math.sin(frame / 120) * 12;
  const cy = 42 + Math.cos(frame / 150) * 8;
  const taille = 55 + respiration * 15;

  const particules = new Array(45).fill(0).map((_, i) => {
    const x = random(`${graine}-x-${i}`) * width;
    const vitesse = 0.4 + random(`${graine}-v-${i}`) * 1.2;
    const depart = random(`${graine}-y-${i}`) * height;
    const y = (depart - frame * vitesse + height * 10) % (height + 40);
    const r = 2 + random(`${graine}-r-${i}`) * 5;
    const oscill = Math.sin(frame / 30 + i) * 14;
    const opacite = 0.25 + 0.6 * random(`${graine}-o-${i}`) * (0.6 + 0.4 * Math.sin(frame / 20 + i));
    return {x: x + oscill, y, r, opacite};
  });

  const halo = interpolate(respiration, [0, 1], [0.18, 0.32]);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${cx}% ${cy}%, ${palette.fond1} 0%, ${palette.fond2} ${taille}%)`,
      }}
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 45%, ${palette.accent} 0%, transparent 40%)`,
          opacity: halo,
          filter: 'blur(60px)',
        }}
      />
      <svg width={width} height={height} style={{position: 'absolute'}}>
        {particules.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={palette.accent} opacity={p.opacite}
            style={{filter: `drop-shadow(0 0 ${p.r * 3}px ${palette.accent})`}} />
        ))}
      </svg>
      {/* Vignette pour la lisibilité */}
      <AbsoluteFill style={{background: 'radial-gradient(circle, transparent 50%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
