import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {Palette} from './palettes';

// Fonds animés 100 % générés en code. Chaque vidéo en reçoit un différent (rotation quotidienne),
// et la "graine" change chaque jour : les éléments ne sont jamais au même endroit.
export const FONDS = ['particules', 'aurore', 'rayons', 'bokeh', 'etoiles', 'vagues', 'nuages'] as const;
export type NomFond = (typeof FONDS)[number];

type P = {palette: Palette; graine: string};

const Degrade: React.FC<P> = ({palette}) => {
  const frame = useCurrentFrame();
  const respiration = Math.sin(frame / 45) * 0.5 + 0.5;
  const cx = 50 + Math.sin(frame / 120) * 12;
  const cy = 42 + Math.cos(frame / 150) * 8;
  return (
    <AbsoluteFill style={{
      background: `radial-gradient(circle at ${cx}% ${cy}%, ${palette.fond1} 0%, ${palette.fond2} ${55 + respiration * 15}%)`,
    }} />
  );
};

const Halo: React.FC<P & {y?: number; force?: number}> = ({palette, y = 45, force = 1}) => {
  const frame = useCurrentFrame();
  const r = Math.sin(frame / 45) * 0.5 + 0.5;
  return (
    <AbsoluteFill style={{
      background: `radial-gradient(circle at 50% ${y}%, ${palette.accent} 0%, transparent 40%)`,
      opacity: interpolate(r, [0, 1], [0.16, 0.3]) * force, filter: 'blur(60px)',
    }} />
  );
};

const Particules: React.FC<P> = ({palette, graine}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <>
      <Halo palette={palette} graine={graine} />
      <svg width={width} height={height} style={{position: 'absolute'}}>
        {new Array(45).fill(0).map((_, i) => {
          const x = random(`${graine}-x-${i}`) * width + Math.sin(frame / 30 + i) * 14;
          const vitesse = 0.4 + random(`${graine}-v-${i}`) * 1.2;
          const y = (random(`${graine}-y-${i}`) * height - frame * vitesse + height * 10) % (height + 40);
          const r = 2 + random(`${graine}-r-${i}`) * 5;
          const o = 0.25 + 0.6 * random(`${graine}-o-${i}`) * (0.6 + 0.4 * Math.sin(frame / 20 + i));
          return <circle key={i} cx={x} cy={y} r={r} fill={palette.accent} opacity={o}
            style={{filter: `drop-shadow(0 0 ${r * 3}px ${palette.accent})`}} />;
        })}
      </svg>
    </>
  );
};

// Voiles de lumière colorée qui ondulent lentement (aurore boréale)
const Aurore: React.FC<P> = ({palette, graine}) => {
  const frame = useCurrentFrame();
  const voiles = [palette.accent, palette.fond1, palette.accent, palette.texte];
  return (
    <>
      {voiles.map((c, i) => {
        const ph = random(`${graine}-a-${i}`) * Math.PI * 2;
        const x = 50 + Math.sin(frame / (90 + i * 25) + ph) * 25;
        const y = 25 + i * 14 + Math.cos(frame / (110 + i * 20) + ph) * 8;
        const rot = Math.sin(frame / 160 + ph) * 25 - 15 + i * 10;
        return (
          <AbsoluteFill key={i} style={{
            background: `radial-gradient(ellipse 80% 18% at ${x}% ${y}%, ${c} 0%, transparent 70%)`,
            transform: `rotate(${rot}deg) scale(1.4)`, filter: 'blur(35px)',
            opacity: (i === 3 ? 0.2 : 0.65) * (0.75 + 0.25 * Math.sin(frame / 35 + i * 2)),
            mixBlendMode: 'screen',
          }} />
        );
      })}
      <Poussiere palette={palette} graine={graine} n={25} />
    </>
  );
};

// Rayons de lumière qui tombent du haut, comme à travers un vitrail
const Rayons: React.FC<P> = ({palette, graine}) => {
  const frame = useCurrentFrame();
  const angle = Math.sin(frame / 140 + random(graine) * 6) * 6;
  const o = 0.22 + 0.1 * Math.sin(frame / 40);
  return (
    <>
      <AbsoluteFill style={{
        background: `repeating-conic-gradient(from ${180 + angle}deg at 50% -10%, ${palette.accent} 0deg 2.5deg, transparent 2.5deg 9deg)`,
        opacity: o, filter: 'blur(18px)',
        maskImage: 'linear-gradient(to bottom, black 0%, transparent 85%)',
        WebkitMaskImage: 'linear-gradient(to bottom, black 0%, transparent 85%)',
      }} />
      <Halo palette={palette} graine={graine} y={5} force={1.4} />
      <Poussiere palette={palette} graine={graine} n={40} />
    </>
  );
};

// Grands cercles flous qui dérivent (effet d'objectif photo)
const Bokeh: React.FC<P> = ({palette, graine}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <>
      <Halo palette={palette} graine={graine} />
      {new Array(16).fill(0).map((_, i) => {
        const r = 50 + random(`${graine}-br-${i}`) * 150;
        const x = random(`${graine}-bx-${i}`) * width + Math.sin(frame / (80 + i * 7)) * 60;
        const y = random(`${graine}-by-${i}`) * height + Math.cos(frame / (90 + i * 5)) * 50 - frame * 0.25;
        const c = i % 3 === 0 ? palette.texte : palette.accent;
        return (
          <div key={i} style={{
            position: 'absolute', left: x - r, top: ((y % height) + height) % height - r, width: r * 2, height: r * 2,
            borderRadius: '50%', background: `radial-gradient(circle, ${c} 0%, ${c}88 55%, transparent 72%)`,
            opacity: 0.1 + 0.18 * random(`${graine}-bo-${i}`) * (0.7 + 0.3 * Math.sin(frame / 25 + i)),
            filter: `blur(${6 + random(`${graine}-bb-${i}`) * 18}px)`,
          }} />
        );
      })}
    </>
  );
};

// Ciel étoilé qui scintille, avec des étoiles filantes
const Etoiles: React.FC<P> = ({palette, graine}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const rot = frame * 0.01;
  const filantes = [0, 1, 2].map((k) => {
    const periode = 150;
    const t = (frame + k * 50 + Math.floor(random(`${graine}-f-${k}`) * 100)) % periode;
    const cycle = Math.floor((frame + k * 50) / periode);
    const x0 = random(`${graine}-fx-${k}-${cycle}`) * width;
    const y0 = random(`${graine}-fy-${k}-${cycle}`) * height * 0.5;
    return {t, x: x0 + t * 22, y: y0 + t * 9, visible: t < 28};
  });
  return (
    <>
      <Halo palette={palette} graine={graine} force={0.7} />
      <svg width={width} height={height} style={{position: 'absolute', transform: `rotate(${rot}deg) scale(1.15)`}}>
        {new Array(140).fill(0).map((_, i) => {
          const r = 0.8 + random(`${graine}-er-${i}`) ** 3 * 3.5;
          const o = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(frame / (8 + random(`${graine}-et-${i}`) * 20) + i));
          return <circle key={i} cx={random(`${graine}-ex-${i}`) * width} cy={random(`${graine}-ey-${i}`) * height}
            r={r} fill={i % 5 === 0 ? palette.accent : palette.texte} opacity={o} />;
        })}
      </svg>
      <svg width={width} height={height} style={{position: 'absolute'}}>
        {filantes.filter((f) => f.visible).map((f, i) => (
          <line key={i} x1={f.x} y1={f.y} x2={f.x - 160} y2={f.y - 65} stroke={palette.texte} strokeWidth={3}
            strokeLinecap="round" opacity={Math.sin((f.t / 28) * Math.PI) * 0.8}
            style={{filter: `drop-shadow(0 0 8px ${palette.accent})`}} />
        ))}
      </svg>
    </>
  );
};

// Vagues lumineuses superposées en bas de l'écran
const Vagues: React.FC<P> = ({palette, graine}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const couche = (k: number) => {
    const amp = 40 + k * 18;
    const base = height * (0.62 + k * 0.1);
    const ph = frame / (40 + k * 15) * (k % 2 ? -1 : 1) + random(`${graine}-w-${k}`) * 6;
    let d = `M 0 ${height} L 0 ${base}`;
    for (let x = 0; x <= width; x += 30) d += ` L ${x} ${base + Math.sin(x / (180 + k * 40) + ph) * amp}`;
    return `${d} L ${width} ${height} Z`;
  };
  return (
    <>
      <Halo palette={palette} graine={graine} y={35} />
      <svg width={width} height={height} style={{position: 'absolute'}}>
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d={couche(k)} fill={k % 2 ? palette.accent : palette.fond1}
            opacity={0.12 + k * 0.06} style={{filter: `blur(${4 + k * 2}px)`}} />
        ))}
      </svg>
      <Poussiere palette={palette} graine={graine} n={20} />
    </>
  );
};

// Nuages doux qui passent lentement
const Nuages: React.FC<P> = ({palette, graine}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <>
      <Halo palette={palette} graine={graine} y={40} force={1.2} />
      {new Array(9).fill(0).map((_, i) => {
        const w = 500 + random(`${graine}-nw-${i}`) * 600;
        const h = w * 0.45;
        const v = 0.3 + random(`${graine}-nv-${i}`) * 0.6;
        const x = ((random(`${graine}-nx-${i}`) * (width + w) + frame * v) % (width + w)) - w;
        const y = random(`${graine}-ny-${i}`) * height - h / 2;
        return (
          <div key={i} style={{
            position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: '50%',
            background: `radial-gradient(ellipse, ${i % 2 ? palette.texte : palette.accent} 0%, transparent 70%)`,
            opacity: 0.16 + random(`${graine}-no-${i}`) * 0.16, filter: 'blur(30px)',
          }} />
        );
      })}
    </>
  );
};

const Poussiere: React.FC<P & {n: number}> = ({palette, graine, n}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <svg width={width} height={height} style={{position: 'absolute'}}>
      {new Array(n).fill(0).map((_, i) => {
        const x = random(`${graine}-px-${i}`) * width + Math.sin(frame / 50 + i) * 25;
        const y = (random(`${graine}-py-${i}`) * height - frame * (0.2 + random(`${graine}-pv-${i}`) * 0.5) + height * 10) % height;
        const o = 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(frame / 18 + i));
        return <circle key={i} cx={x} cy={y} r={1.5 + random(`${graine}-pr-${i}`) * 2.5} fill={palette.accent} opacity={o} />;
      })}
    </svg>
  );
};

const STYLES: Record<NomFond, React.FC<P>> = {
  particules: Particules, aurore: Aurore, rayons: Rayons, bokeh: Bokeh, etoiles: Etoiles, vagues: Vagues, nuages: Nuages,
};

export const Fond: React.FC<P & {style?: string}> = ({palette, graine, style}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const Style = STYLES[(style as NomFond) ?? 'particules'] ?? Particules;
  // Lent mouvement de caméra (zoom avant ou arrière selon le jour)
  const sens = random(`${graine}-cam`) > 0.5 ? 1 : -1;
  const zoom = interpolate(frame, [0, durationInFrames], sens > 0 ? [1, 1.1] : [1.1, 1]);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${zoom})`}}>
        <Degrade palette={palette} graine={graine} />
        <Style palette={palette} graine={graine} />
      </AbsoluteFill>
      {/* Vignette pour la lisibilité */}
      <AbsoluteFill style={{background: 'radial-gradient(circle, transparent 50%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
