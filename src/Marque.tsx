// Identité visuelle de la chaîne : logo (800×800) et bannière YouTube (2048×1152).
// Même univers que les vidéos : lever de soleil, collines, colombe dessinée.
// Rendu : node scripts/marque.mjs → out/marque/
import '@fontsource/inter/600.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/600-italic.css';
import React from 'react';
import {AbsoluteFill, continueRender, delayRender} from 'remotion';
import {Colombe} from './Scene';

const CIEL = ['#1b1033', '#5b2a5e', '#e07a5f', '#f6bd60'];
const COLLINES = ['#3d2a4f', '#2a1d3a', '#1a1226'];
const OR = '#ffd6a5';

const usePolices = () => {
  const [h] = React.useState(() => delayRender('polices'));
  React.useEffect(() => {
    Promise.all([document.fonts.load('600 80px "Playfair Display"'), document.fonts.load('italic 600 80px "Playfair Display"'), document.fonts.load('600 40px Inter')])
      .finally(() => continueRender(h));
  }, [h]);
};

const collines = (w: number, base: number, amp: number, freq: number, couleur: string, dec: number) => {
  const pts: string[] = [];
  for (let x = -20; x <= w + 20; x += 20) pts.push(`${x},${base - ((Math.sin(x / freq + dec) * 0.6 + Math.sin(x / (freq / 2.7) + dec * 2) * 0.4 + 1) / 2) * amp}`);
  return <path d={`M-20 ${base + 2000} L${pts.join(' L')} L${w + 20} ${base + 2000} Z`} fill={couleur} />;
};

const Paysage: React.FC<{w: number; h: number; horizon: number; soleil: {x: number; r: number}}> = ({w, h, horizon, soleil}) => (
  <svg width={w} height={h} style={{position: 'absolute'}}>
    <defs>
      <linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={CIEL[0]} /><stop offset="0.45" stopColor={CIEL[1]} /><stop offset="0.75" stopColor={CIEL[2]} /><stop offset="0.9" stopColor={CIEL[3]} />
      </linearGradient>
    </defs>
    <rect width={w} height={h} fill="url(#ciel)" />
    {new Array(9).fill(0).map((_, k) => (
      <path key={k} d={`M${soleil.x} ${horizon} L${soleil.x - w * 0.9 + k * w * 0.22} -50 L${soleil.x - w * 0.84 + k * w * 0.22} -50 Z`} fill={OR} opacity={0.06} />
    ))}
    <circle cx={soleil.x} cy={horizon} r={soleil.r * 2.6} fill={OR} opacity={0.12} />
    <circle cx={soleil.x} cy={horizon} r={soleil.r * 1.7} fill={OR} opacity={0.18} />
    <circle cx={soleil.x} cy={horizon} r={soleil.r} fill={OR} />
    {collines(w, horizon + h * 0.02, h * 0.1, w / 6, COLLINES[0], 1.3)}
    {collines(w, horizon + h * 0.1, h * 0.08, w / 5, COLLINES[1], 2.1)}
    {collines(w, horizon + h * 0.2, h * 0.06, w / 7, COLLINES[2], 0.4)}
  </svg>
);

export const LogoVerset: React.FC = () => {
  usePolices();
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <Paysage w={800} h={800} horizon={520} soleil={{x: 400, r: 120}} />
      <svg width={800} height={800} style={{position: 'absolute'}}>
        <Colombe x={400} y={300} s={2.6} f={6} />
      </svg>
      <div style={{position: 'absolute', bottom: 70, width: '100%', textAlign: 'center', fontFamily: '"Playfair Display"', fontWeight: 600, fontSize: 96, color: '#fff6ee',
        textShadow: '0 4px 20px rgba(0,0,0,0.5)'}}>
        Verset
      </div>
    </AbsoluteFill>
  );
};

// Bannière : la zone visible sur tous les écrans est le centre 1235×338
export const BanniereVerset: React.FC = () => {
  usePolices();
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <Paysage w={2048} h={1152} horizon={700} soleil={{x: 1420, r: 110}} />
      <svg width={2048} height={1152} style={{position: 'absolute'}}>
        <Colombe x={1560} y={470} s={1.5} f={6} />
      </svg>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(15,8,30,0.55) 0%, rgba(15,8,30,0.2) 45%, transparent 70%)'}} />
      <div style={{position: 'absolute', left: (2048 - 1235) / 2, top: (1152 - 338) / 2, width: 1235, height: 338, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <div style={{fontFamily: '"Playfair Display"', fontWeight: 600, fontSize: 118, lineHeight: 1, color: '#fff6ee', textShadow: '0 4px 24px rgba(0,0,0,0.5)'}}>
          Verset <span style={{fontStyle: 'italic', color: OR}}>du jour</span>
        </div>
        <div style={{fontFamily: 'Inter', fontWeight: 600, fontSize: 40, color: '#fde7d4', marginTop: 18}}>Une parole de vie pour chaque jour</div>
        <div style={{fontFamily: 'Inter', fontWeight: 600, fontSize: 28, letterSpacing: 6, color: OR, marginTop: 14}}>NOUVEAU VERSET CHAQUE MATIN</div>
      </div>
    </AbsoluteFill>
  );
};
