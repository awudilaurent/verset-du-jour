// Scènes illustrées animées, dessinées en code (aucune image externe) : un paysage différent chaque jour
// (moment de la journée, relief, ciel) et un élément qui rappelle le verset (berger, lampe, chemin…).
import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';

const tirer = <T,>(graine: string, liste: readonly T[]) => liste[Math.floor(random(graine) * liste.length) % liste.length];

// ---------- Moments de la journée ----------
const MOMENTS = {
  aube: {ciel: ['#1b1033', '#5b2a5e', '#e07a5f', '#f6bd60'], astre: '#ffd6a5', relief: ['#3d2a4f', '#2a1d3a', '#1a1226', '#0e0a16'], nuages: '#f4a7a0', soleil: true},
  jour: {ciel: ['#0b2447', '#19376d', '#3d6fb6', '#8fb9e8'], astre: '#fff4c2', relief: ['#2e5c6e', '#1f4552', '#14303a', '#0a1c22'], nuages: '#e8f1ff', soleil: true},
  crepuscule: {ciel: ['#0f0a1e', '#3a1c4a', '#a23e48', '#f28f3b'], astre: '#ffb36b', relief: ['#4a2440', '#33182e', '#21101f', '#120912'], nuages: '#f6a37d', soleil: true},
  nuit: {ciel: ['#02040d', '#071533', '#0f2a57', '#1d4580'], astre: '#e8eefc', relief: ['#16244a', '#101a36', '#0a1124', '#05080f'], nuages: '#5a6f99', soleil: false},
} as const;
type Moment = keyof typeof MOMENTS;
const RELIEFS = ['montagnes', 'collines', 'savane', 'mer', 'desert', 'foret'] as const;

// ---------- Élément principal selon les mots du verset ----------
const THEMES: [RegExp, string][] = [
  [/berger|brebis|troupeau|pâturage|agneau|paître/i, 'berger'],
  [/lampe|lumière|flambeau|éclaire|ténèbres|briller/i, 'lampe'],
  [/eau|fleuve|source|ruisseau|rivière|soif|courant/i, 'riviere'],
  [/paix|esprit|repos|calme/i, 'riviere'],
  [/chemin|voie|sentier|marche|pas |pieds|sentiers/i, 'chemin'],
  [/roc|rocher|forteresse|refuge|bouclier|force|fort/i, 'rocher'],
  [/semence|semer|fruit|moisson|blé|grain|récolte/i, 'champ'],
  [/aime|amour|charité|frère|prochain|famille|enfants/i, 'famille'],
  [/prie|prière|crie|invoque|demande|supplication|genoux/i, 'priere'],
  [/ciel|cieux|étoile|création|créé|gloire/i, 'etoiles'],
];
export const themeDuVerset = (texte: string, graine: string) => {
  for (const [re, t] of THEMES) if (re.test(texte)) return t;
  return tirer(`${graine}-theme`, ['chemin', 'priere', 'famille', 'riviere', 'etoiles', 'champ']);
};

// ---------- Silhouette humaine ----------
const Silhouette: React.FC<{x: number; y: number; h: number; pose?: 'debout' | 'bras' | 'genoux' | 'marche' | 'baton'; couleur: string; f: number; dir?: number}> = (
  {x, y, h, pose = 'debout', couleur, f, dir = 1},
) => {
  const s = h / 200;
  const pas = Math.sin(f / 7) * 14;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * dir} ${s})`} fill={couleur} stroke={couleur} strokeLinecap="round">
      {pose === 'genoux' ? (
        <g>
          <circle cx={0} cy={-110} r={17} />
          <path d="M-18 -92 Q0 -98 18 -92 L24 -30 Q0 -22 -24 -30 Z" />
          <path d="M-20 -30 L-30 0 L20 0 L22 -30 Z" />
          <path d="M14 -78 L32 -100 L28 -108" strokeWidth={10} fill="none" />
        </g>
      ) : (
        <g>
          <circle cx={0} cy={-182} r={18} />
          <path d="M-22 -160 Q0 -168 22 -160 L26 -80 Q0 -72 -26 -80 Z" />
          {pose === 'baton' ? <path d="M-8 -150 L28 -150 M30 -175 L30 0" strokeWidth={6} fill="none" /> : null}
          <path d={`M-12 -82 L${-14 + (pose === 'marche' ? pas : 0)} 0 M12 -82 L${14 - (pose === 'marche' ? pas : 0)} 0`} strokeWidth={16} fill="none" />
          {pose === 'bras'
            ? <path d={`M-20 -150 L-52 ${-212 + Math.sin(f / 15) * 4} M20 -150 L52 ${-212 + Math.sin(f / 15) * 4}`} strokeWidth={12} fill="none" />
            : <path d={`M-22 -150 L${-28 - (pose === 'marche' ? pas * 0.6 : 0)} -88 M22 -150 L${28 + (pose === 'marche' ? pas * 0.6 : 0)} -88`} strokeWidth={12} fill="none" />}
        </g>
      )}
    </g>
  );
};

const Brebis: React.FC<{x: number; y: number; s: number; f: number; i: number}> = ({x, y, s, f, i}) => (
  <g transform={`translate(${x + Math.sin(f / 40 + i) * 6} ${y}) scale(${s})`}>
    {[[-22, -30], [0, -38], [22, -30], [-12, -18], [12, -18]].map(([dx, dy], k) => <circle key={k} cx={dx} cy={dy} r={18} fill="#f4f1ea" />)}
    <ellipse cx={34} cy={-26 + Math.sin(f / 12 + i) * 3} rx={12} ry={9} fill="#2b2b2b" />
    <rect x={-20} y={-12} width={6} height={18} fill="#2b2b2b" /><rect x={14} y={-12} width={6} height={18} fill="#2b2b2b" />
  </g>
);

const Oiseau: React.FC<{x: number; y: number; s: number; f: number; couleur: string}> = ({x, y, s, f, couleur}) => {
  const a = Math.sin(f / 4) * 10;
  return <path d={`M${x - 18 * s} ${y - a * s} Q${x - 8 * s} ${y - 6 * s} ${x} ${y} Q${x + 8 * s} ${y - 6 * s} ${x + 18 * s} ${y - a * s}`} stroke={couleur} strokeWidth={4 * s} fill="none" strokeLinecap="round" />;
};


export const Colombe: React.FC<{x: number; y: number; s: number; f: number}> = ({x, y, s, f}) => {
  const aile = Math.sin(f / 5);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={0} rx={46} ry={20} fill="#ffffff" />
      <circle cx={44} cy={-10} r={15} fill="#ffffff" />
      <path d="M58 -10 l14 4 l-14 4 Z" fill="#f2a65a" />
      <path d={`M-10 -6 Q-30 ${-70 * aile} -70 ${-60 * aile - 10} Q-30 -10 10 -4 Z`} fill="#f1f5ff" />
      <path d="M-44 0 L-82 -14 L-78 10 Z" fill="#f1f5ff" />
      <path d="M50 4 q12 10 26 6" stroke="#7fb069" strokeWidth={4} fill="none" />
      <ellipse cx={70} cy={10} rx={7} ry={4} fill="#7fb069" />
    </g>
  );
};

const Arbre: React.FC<{x: number; y: number; s: number; couleur: string; f: number; type?: 'rond' | 'acacia' | 'pin'}> = ({x, y, s, couleur, f, type = 'rond'}) => {
  const vent = Math.sin(f / 25) * 2;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${vent})`} fill={couleur}>
      <path d="M-8 0 L-5 -120 L5 -120 L8 0 Z" />
      {type === 'acacia' ? <g><path d="M0 -110 L-50 -170 M0 -110 L55 -165" stroke={couleur} strokeWidth={9} /><ellipse cx={0} cy={-180} rx={120} ry={30} /></g>
        : type === 'pin' ? <path d="M0 -260 L-60 -90 L60 -90 Z" />
          : <g><circle cx={0} cy={-160} r={70} /><circle cx={-55} cy={-125} r={48} /><circle cx={55} cy={-125} r={48} /></g>}
    </g>
  );
};

// ====================================================================================
// Météo du jour (une ambiance différente chaque jour)
const METEOS = ['clair', 'brume', 'pluie', 'lucioles', 'petales', 'rayons'] as const;

// Caméra « plan par plan » : chaque partie de la vidéo (question, verset, application, fin) a son cadrage
type Cadre = {zoom: number; x: number; y: number};
const CADRES: Cadre[][] = [
  [{zoom: 1.0, x: 0, y: 0}, {zoom: 1.14, x: 0, y: -60}, {zoom: 1.2, x: -110, y: -90}, {zoom: 1.02, x: 0, y: 40}],
  [{zoom: 1.12, x: 90, y: -40}, {zoom: 1.0, x: 0, y: 0}, {zoom: 1.18, x: 120, y: -100}, {zoom: 1.06, x: -40, y: 20}],
  [{zoom: 1.05, x: -80, y: 0}, {zoom: 1.16, x: 60, y: -70}, {zoom: 1.0, x: 0, y: 0}, {zoom: 1.12, x: 0, y: -60}],
];

export const SceneIllustree: React.FC<{texte: string; graine: string; plans?: number[]; moment?: string}> = ({texte, graine, plans = [0], moment: imposé}) => {
  const frame = useCurrentFrame();
  const {width: W, height: H, durationInFrames} = useVideoConfig();
  // midi : plein jour ; soir : crépuscule ou nuit ; matin : au hasard
  const moment: Moment = (imposé && imposé in MOMENTS ? imposé : tirer(`${graine}-moment`, ['aube', 'jour', 'crepuscule', 'nuit'] as Moment[])) as Moment;
  const m = MOMENTS[moment];
  const relief = tirer(`${graine}-relief`, RELIEFS);
  const theme = themeDuVerset(texte, graine);
  const horizon = 1340;
  const f = frame;
  // Cadrage : on passe d'un cadre à l'autre en ~1 s à chaque changement de partie, avec une lente dérive
  const cadres = CADRES[Math.floor(random(`${graine}-cadres`) * CADRES.length) % CADRES.length];
  const k = Math.max(0, plans.filter((p) => p <= frame).length - 1);
  const avant = cadres[Math.max(0, k - 1) % cadres.length], apres = cadres[k % cadres.length];
  const tr = k === 0 ? 1 : interpolate(frame, [plans[k], plans[k] + 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lisse = tr * tr * (3 - 2 * tr);
  const derive = Math.sin(frame / 90) * 0.015;
  const zoom = avant.zoom + (apres.zoom - avant.zoom) * lisse + derive;
  const camX = avant.x + (apres.x - avant.x) * lisse;
  const camY = avant.y + (apres.y - avant.y) * lisse;
  const meteo = tirer(`${graine}-meteo`, METEOS);
  const couchesMeteo = () => {
    if (meteo === 'brume') return [0, 1, 2].map((i) => (
      <ellipse key={`b${i}`} cx={((frame * (0.6 + i * 0.3) + i * 400) % (W + 800)) - 400} cy={horizon + 40 + i * 70} rx={520} ry={60} fill="#ffffff" opacity={0.1} style={{filter: 'blur(30px)'}} />));
    if (meteo === 'pluie') return new Array(110).fill(0).map((_, i) => {
      const x0 = random(`${graine}-px${i}`) * (W + 300);
      const y = ((random(`${graine}-py${i}`) * H + frame * (28 + (i % 5) * 4)) % (H + 100)) - 100;
      return <line key={`p${i}`} x1={x0 - y * 0.18} y1={y} x2={x0 - y * 0.18 - 9} y2={y + 46} stroke="#cfe3ff" strokeWidth={2.5} opacity={0.35} />;
    });
    if (meteo === 'lucioles') return new Array(40).fill(0).map((_, i) => {
      const x = random(`${graine}-lx${i}`) * W + Math.sin(frame / 30 + i) * 40;
      const y = horizon - 120 + random(`${graine}-ly${i}`) * 560 + Math.cos(frame / 25 + i * 2) * 30;
      const o = 0.3 + 0.7 * Math.abs(Math.sin(frame / 14 + i));
      return <g key={`l${i}`}><circle cx={x} cy={y} r={14} fill="#fde68a" opacity={o * 0.25} /><circle cx={x} cy={y} r={4} fill="#fef3c7" opacity={o} /></g>;
    });
    if (meteo === 'petales') return new Array(32).fill(0).map((_, i) => {
      const x = ((random(`${graine}-fx${i}`) * W + frame * (1.2 + (i % 4) * 0.5)) % (W + 100)) - 50;
      const y = ((random(`${graine}-fy${i}`) * H + frame * (2 + (i % 3))) % (H + 100)) - 50;
      return <ellipse key={`f${i}`} cx={x} cy={y} rx={10} ry={5} fill={i % 2 ? '#fbcfe8' : '#fde68a'} opacity={0.7} transform={`rotate(${frame * 3 + i * 40} ${x} ${y})`} />;
    });
    return null;
  };
  const ombre = m.relief[3];

  // Relief en couches (du plus loin au plus proche)
  const couche = (k: number, base: number, amp: number, freq: number, pointu: boolean) => {
    const pts: string[] = [];
    for (let x = -40; x <= W + 40; x += 30) {
      const n = Math.sin(x / freq + random(`${graine}-r${k}`) * 10) * 0.6 + Math.sin(x / (freq / 2.7) + k) * 0.4;
      const y = base - (pointu ? Math.abs(n) ** 0.7 : (n + 1) / 2) * amp;
      pts.push(`${x},${y}`);
    }
    return <path d={`M-40 ${H} L${pts.join(' L')} L${W + 40} ${H} Z`} fill={m.relief[k]} />;
  };
  const reliefs: Record<string, React.ReactNode> = {
    montagnes: <>{couche(0, horizon, 420, 210, true)}{couche(1, horizon + 90, 260, 160, true)}{couche(2, horizon + 230, 140, 260, false)}</>,
    collines: <>{couche(0, horizon, 160, 300, false)}{couche(1, horizon + 110, 140, 240, false)}{couche(2, horizon + 250, 120, 330, false)}</>,
    savane: (
      <>
        {couche(0, horizon, 60, 400, false)}
        <rect x={0} y={horizon + 20} width={W} height={H} fill={m.relief[1]} />
        <Arbre x={W * 0.18} y={horizon + 120} s={1.1} couleur={ombre} f={f} type="acacia" />
        <Arbre x={W * 0.82} y={horizon + 60} s={0.7} couleur={m.relief[2]} f={f} type="acacia" />
        {couche(2, horizon + 300, 50, 300, false)}
      </>
    ),
    mer: (
      <>
        <rect x={0} y={horizon} width={W} height={H} fill={m.relief[0]} />
        {new Array(10).fill(0).map((_, k) => (
          <path key={k} d={`M0 ${horizon + 30 + k * 34} ${new Array(20).fill(0).map((__, j) => `Q${j * 60 + 30} ${horizon + 22 + k * 34 + Math.sin(f / 15 + j + k) * 6} ${(j + 1) * 60} ${horizon + 30 + k * 34}`).join(' ')}`}
            stroke={m.astre} strokeOpacity={0.12 + k * 0.012} strokeWidth={2} fill="none" />
        ))}
        <rect x={W / 2 - 60} y={horizon} width={120} height={300} fill={m.astre} opacity={0.12 + 0.05 * Math.sin(f / 10)} style={{filter: 'blur(18px)'}} />
        {couche(2, horizon + 360, 90, 260, false)}
      </>
    ),
    desert: <>{couche(0, horizon, 120, 380, false)}{couche(1, horizon + 120, 150, 300, false)}{couche(2, horizon + 280, 130, 420, false)}</>,
    foret: (
      <>
        {couche(0, horizon, 140, 260, false)}
        {new Array(14).fill(0).map((_, k) => <Arbre key={k} x={k * 85 + random(`${graine}-p${k}`) * 40} y={horizon + 90 + (k % 3) * 25} s={0.55 + (k % 3) * 0.12} couleur={m.relief[1 + (k % 2)]} f={f} type="pin" />)}
        {couche(2, horizon + 280, 90, 300, false)}
      </>
    ),
  };

  // Élément du verset, au premier plan
  const sol = horizon + 330;
  const elements: Record<string, React.ReactNode> = {
    berger: (
      <g>
        <path d={`M${W * 0.26} ${sol + 10} L${W * 0.26} ${sol - 230} q0 -50 40 -50 q40 0 40 40`} stroke={ombre} strokeWidth={12} fill="none" strokeLinecap="round" />
        {[0, 1, 2, 3].map((i) => <Brebis key={i} x={W * 0.45 + i * 120} y={sol - 10 + (i % 2) * 30} s={1 - (i % 2) * 0.15} f={f} i={i} />)}
      </g>
    ),
    lampe: (
      <g transform={`translate(${W * 0.5} ${sol - 40})`}>
        <circle r={260 + 20 * Math.sin(f / 8)} fill={m.astre} opacity={0.12} />
        <circle r={120 + 10 * Math.sin(f / 6)} fill="#ffd166" opacity={0.22} />
        <path d="M-90 30 Q-80 -20 0 -20 Q80 -20 90 30 Q0 60 -90 30 Z" fill="#8a5a2b" />
        <path d="M90 10 L150 -10 L140 20 Z" fill="#8a5a2b" />
        <path d={`M0 -20 Q${-18 + Math.sin(f / 3) * 4} -70 0 ${-110 - 8 * Math.sin(f / 4)} Q${18 + Math.sin(f / 3) * 4} -70 0 -20 Z`} fill="#ffb703" />
        <path d={`M0 -24 Q-8 -55 0 ${-78 - 5 * Math.sin(f / 4)} Q8 -55 0 -24 Z`} fill="#fff3b0" />
        <rect x={-180} y={40} width={360} height={60} rx={20} fill={ombre} />
      </g>
    ),
    riviere: (
      <g>
        <path d={`M${W * 0.55} ${horizon + 20} C ${W * 0.3} ${horizon + 200}, ${W * 0.9} ${horizon + 330}, ${W * 0.35} ${H}`} stroke={m.astre} strokeOpacity={0.35} strokeWidth={90} fill="none" />
        <path d={`M${W * 0.55} ${horizon + 20} C ${W * 0.3} ${horizon + 200}, ${W * 0.9} ${horizon + 330}, ${W * 0.35} ${H}`} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={8} fill="none" strokeDasharray="30 60" strokeDashoffset={-f * 3} />
        <Arbre x={W * 0.2} y={sol + 40} s={1.5} couleur={ombre} f={f} />
      </g>
    ),
    chemin: (
      <g>
        <path d={`M${W * 0.5 - 6} ${horizon + 40} Q${W * 0.62} ${horizon + 180} ${W * 0.2} ${H} L${W * 0.8} ${H} Q${W * 0.75} ${horizon + 180} ${W * 0.5 + 6} ${horizon + 40} Z`} fill={m.astre} opacity={0.22} />
        <circle cx={W * 0.5} cy={horizon + 40} r={60 + 8 * Math.sin(f / 10)} fill={m.astre} opacity={0.35} style={{filter: 'blur(10px)'}} />
      </g>
    ),
    rocher: (
      <g>
        <path d={`M${W * 0.25} ${H} L${W * 0.33} ${sol - 120} L${W * 0.5} ${sol - 190} L${W * 0.66} ${sol - 110} L${W * 0.78} ${H} Z`} fill={ombre} />
        <circle cx={W * 0.5} cy={sol - 200} r={90 + 10 * Math.sin(f / 12)} fill={m.astre} opacity={0.25} style={{filter: 'blur(14px)'}} />
      </g>
    ),
    champ: (
      <g>
        {new Array(46).fill(0).map((_, k) => {
          const x = (k * 24 + random(`${graine}-b${k}`) * 20) % W, base = sol + 60 + (k % 4) * 30;
          const v = Math.sin(f / 14 + k / 3) * 8;
          return <g key={k}><path d={`M${x} ${base} Q${x + v / 2} ${base - 80} ${x + v} ${base - 150}`} stroke="#e9c46a" strokeWidth={5} fill="none" /><ellipse cx={x + v} cy={base - 165} rx={9} ry={22} fill="#f4d58d" transform={`rotate(${v} ${x + v} ${base - 165})`} /></g>;
        })}
      </g>
    ),
    famille: (
      <g>
        {/* une maison aux fenêtres allumées */}
        <path d={`M${W * 0.36} ${sol} L${W * 0.36} ${sol - 170} L${W * 0.5} ${sol - 270} L${W * 0.64} ${sol - 170} L${W * 0.64} ${sol} Z`} fill={ombre} />
        {[[0.41, 140], [0.55, 140]].map(([fx, hy], k) => <rect key={k} x={W * fx} y={sol - hy} width={50} height={50} rx={6} fill="#ffd27a" opacity={0.75 + 0.2 * Math.sin(f / 15 + k)} />)}
        <rect x={W * 0.485} y={sol - 80} width={42} height={80} rx={6} fill="#ffb84d" opacity={0.8} />
      </g>
    ),
    priere: (
      <g>
        <path d={`M${W * 0.5} ${horizon - 900} L${W * 0.3} ${sol + 40} L${W * 0.7} ${sol + 40} Z`} fill={m.astre} opacity={0.1 + 0.04 * Math.sin(f / 12)} />
        {/* un livre ouvert sous la lumière */}
        <rect x={W * 0.34} y={sol - 30} width={W * 0.32} height={50} rx={14} fill={ombre} />
        <path d={`M${W * 0.5} ${sol - 40} Q${W * 0.42} ${sol - 80} ${W * 0.36} ${sol - 60} L${W * 0.36} ${sol - 30} Q${W * 0.42} ${sol - 50} ${W * 0.5} ${sol - 20} Q${W * 0.58} ${sol - 50} ${W * 0.64} ${sol - 30} L${W * 0.64} ${sol - 60} Q${W * 0.58} ${sol - 80} ${W * 0.5} ${sol - 40} Z`} fill="#f5ecd7" />
      </g>
    ),
    etoiles: <path d={`M${interpolate(f % 120, [0, 40], [W * 0.9, W * 0.5], {extrapolateRight: 'clamp'})} ${interpolate(f % 120, [0, 40], [300, 520], {extrapolateRight: 'clamp'})} l 120 -60`} stroke="#ffffff" strokeWidth={4} opacity={f % 120 < 40 ? 0.8 : 0} strokeLinecap="round" />,
  };

  const etoiles = moment === 'nuit' || theme === 'etoiles';
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${zoom}) translate(${camX * 0.15}px, ${camY * 0.15}px)`, transformOrigin: '50% 75%'}}>
        <AbsoluteFill style={{background: `linear-gradient(180deg, ${m.ciel[0]} 0%, ${m.ciel[1]} 35%, ${m.ciel[2]} 62%, ${m.ciel[3]} 72%)`}} />
        <svg width={W} height={H} style={{position: 'absolute'}}>
          {etoiles ? new Array(90).fill(0).map((_, k) => (
            <circle key={k} cx={random(`${graine}-ex${k}`) * W} cy={random(`${graine}-ey${k}`) * horizon * 0.9} r={1 + random(`${graine}-er${k}`) * 2.2}
              fill="#fff" opacity={0.3 + 0.7 * Math.abs(Math.sin(f / 20 + k))} />
          )) : null}
          {/* astre */}
          <g transform={`translate(${W * (0.25 + random(`${graine}-ax`) * 0.5)} ${horizon - 30 - interpolate(f, [0, durationInFrames], [0, 50])})`}>
            <circle r={220} fill={m.astre} opacity={0.1} />
            <circle r={130} fill={m.astre} opacity={0.16} />
            <circle r={m.soleil ? 90 : 70} fill={m.astre} />
            {!m.soleil ? <circle r={70} cx={26} cy={-14} fill={m.ciel[2]} /> : null}
          </g>
          {/* rayons */}
          {m.soleil || meteo === 'rayons' ? new Array(meteo === 'rayons' ? 11 : 7).fill(0).map((_, k) => (
            <path key={`r${k}`} d={`M${W / 2} ${horizon - 160} L${-200 + k * 300 + Math.sin(f / 60 + k) * 30} -100 L${-120 + k * 300 + Math.sin(f / 60 + k) * 30} -100 Z`} fill={m.astre} opacity={meteo === 'rayons' ? 0.07 : 0.04} />
          )) : null}
          {/* nuages */}
          {new Array(5).fill(0).map((_, k) => {
            const x = ((random(`${graine}-nx${k}`) * W + f * (0.3 + k * 0.12)) % (W + 600)) - 300;
            const y = 260 + random(`${graine}-ny${k}`) * (horizon - 600);
            return <g key={`n${k}`} fill={m.nuages} opacity={moment === 'nuit' ? 0.12 : 0.22}>
              <ellipse cx={x} cy={y} rx={160} ry={34} /><ellipse cx={x + 60} cy={y - 22} rx={90} ry={34} /><ellipse cx={x - 70} cy={y - 10} rx={70} ry={26} />
            </g>;
          })}
          {/* oiseaux */}
          {moment !== 'nuit' ? new Array(5).fill(0).map((_, k) => (
            <Oiseau key={`o${k}`} x={((f * 2.2 + k * 70) % (W + 300)) - 150} y={horizon - 420 + (k % 3) * 40 + Math.sin(f / 20 + k) * 10} s={0.9 - (k % 3) * 0.15} f={f + k * 5} couleur={ombre} />
          )) : null}
          <g transform={`translate(${camX * 0.5} ${camY * 0.4})`}>{reliefs[relief]}</g>
          {/* une colombe qui traverse doucement le bas de l'image (plus d'objets au premier plan) */}
          <g transform={`translate(${camX} ${camY * 0.8})`}>
            <Colombe x={interpolate(f, [0, durationInFrames], [W * 0.08, W * 0.92])} y={horizon + 230 + Math.sin(f / 18) * 22} s={1.25} f={f} />
          </g>
          {couchesMeteo()}
        </svg>
      </AbsoluteFill>
      {/* voile sombre en haut pour la lisibilité du texte */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.35) 45%, rgba(0,0,0,0.05) 70%, rgba(0,0,0,0) 100%)'}} />
    </AbsoluteFill>
  );
};
