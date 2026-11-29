// Styles de narration qui changent chaque jour. Ils racontent les mêmes « étapes » (un dessin + quelques mots)
// au rythme de la voix, mais avec une mise en scène différente :
//   carte   : carte mentale, l'idée au centre et des branches qui poussent vers chaque dessin ;
//   frise   : frise horizontale qui défile, les étapes s'allument au-dessus et au-dessous de la ligne ;
//   tableau : tableau blanc, dessins au feutre et flèches tracées à la main.
// (le style « fil » est dans FilNarratif.tsx)
import '@fontsource/caveat/700.css';
import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame} from 'remotion';
import {choisirDessin, Dessin, Etape, FilNarratif, moments, recap} from './FilNarratif';
import {C, CORPS} from './theme';
import {FPS, Piste} from './timing';

export const STYLES_NARRATION = ['fil', 'carte', 'frise', 'tableau'] as const;
export type StyleNarration = (typeof STYLES_NARRATION)[number];
type P = {etapes: Etape[]; couleur: string; duree: number; piste?: Piste | null; titre?: string};

const LARGEUR = 920, HAUTEUR = 720;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ecrit = (frame: number, d: number, texte: string) =>
  texte.slice(0, Math.round(interpolate(frame, [d + 8, d + 8 + texte.length * 0.9], [0, texte.length], clamp)));

// ====================================================================================
// CARTE MENTALE
// ====================================================================================
const CarteMentale: React.FC<P> = ({etapes, couleur, duree, piste, titre = ''}) => {
  const frame = useCurrentFrame();
  const t = moments(etapes.length, duree, piste);
  const cx = LARGEUR / 2, cy = HAUTEUR / 2 - 10;
  const ANGLES: Record<number, number[]> = {1: [90], 2: [200, -20], 3: [-90, 150, 30], 4: [-145, -35, 145, 35]};
  const angles = ANGLES[etapes.length] ?? ANGLES[4];
  const R = 270;
  const pos = angles.map((a) => ({x: cx + Math.cos((a * Math.PI) / 180) * R * 1.1, y: cy + Math.sin((a * Math.PI) / 180) * R}));
  const centre = spring({frame, fps: FPS, config: {damping: 12, stiffness: 120}});
  const iconeCentre = choisirDessin(titre, new Set(etapes.map((e) => e.icone)));
  const r = recap(frame, duree, t);
  return (
    <div style={{position: 'relative', width: LARGEUR, height: HAUTEUR, transform: `scale(${1 - r * 0.06 + r * 0.02 * Math.sin(frame / 6)})`}}>
      <svg width={LARGEUR} height={HAUTEUR} style={{position: 'absolute', overflow: 'visible'}}>
        {pos.map((p, i) => {
          const pr = interpolate(frame, [t[i] - 16, t[i]], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
          const mx = (cx + p.x) / 2 + (p.y - cy) * 0.25, my = (cy + p.y) / 2 - (p.x - cx) * 0.25;
          return <path key={i} d={`M${cx} ${cy} Q${mx} ${my} ${p.x} ${p.y}`} fill="none" stroke={couleur} strokeWidth={8} strokeLinecap="round"
            pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pr} />;
        })}
        {/* ondes autour de l'idée centrale */}
        {[0, 1].map((k) => <circle key={k} cx={cx} cy={cy} r={120 + ((frame * 1.5 + k * 60) % 120)} fill="none" stroke={couleur}
          strokeWidth={3} opacity={0.35 * (1 - ((frame * 1.5 + k * 60) % 120) / 120)} />)}
      </svg>
      <div style={{position: 'absolute', left: cx - 115, top: cy - 115, width: 230, height: 230, borderRadius: '50%', background: couleur,
        transform: `scale(${centre})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 60px ${couleur}88`}}>
        <Dessin nom={iconeCentre} taille={140} progres={interpolate(frame, [2, 30], [0, 1], clamp)} couleur={C.nuit} epaisseur={1.8} />
      </div>
      {etapes.map((e, i) => {
        const s = spring({frame: frame - t[i], fps: FPS, config: {damping: 12, stiffness: 150}});
        return (
          <div key={i} style={{position: 'absolute', left: pos[i].x - 150, top: pos[i].y - 80, width: 300, textAlign: 'center', opacity: frame < t[i] - 1 ? 0 : 1}}>
            <div style={{width: 150, height: 150, margin: '0 auto', borderRadius: 40, background: `${C.nuit}ee`, border: `5px solid ${couleur}`, transform: `scale(${s}) rotate(${(1 - s) * -20}deg)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <Dessin nom={e.icone} taille={100} progres={interpolate(frame, [t[i] + 2, t[i] + 26], [0, 1], clamp)} />
            </div>
            <div style={{marginTop: 12, fontFamily: CORPS, fontWeight: 800, fontSize: 36, lineHeight: 1.1, color: C.texte, textShadow: '0 3px 12px rgba(0,0,0,0.8)'}}>
              {ecrit(frame, t[i], e.texte)}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ====================================================================================
// FRISE
// ====================================================================================
const Frise: React.FC<P> = ({etapes, couleur, duree, piste}) => {
  const frame = useCurrentFrame();
  const t = moments(etapes.length, duree, piste);
  const PAS = 360, ligneY = HAUTEUR / 2;
  const xs = etapes.map((_, i) => 200 + i * PAS);
  const finLigne = xs[xs.length - 1] + 260;
  // caméra horizontale : l'étape en cours vers 60 % de la largeur
  const cles: number[] = [], valeurs: number[] = [];
  t.forEach((x, i) => {
    const debut = Math.max(x - 14, (cles[cles.length - 1] ?? -100) + 1);
    cles.push(debut, Math.max(debut + 1, x + 2));
    const v = Math.min(0, LARGEUR * 0.6 - xs[i]);
    valeurs.push(v, v);
  });
  const camX = interpolate(frame, cles, valeurs, {...clamp, easing: Easing.inOut(Easing.cubic)});
  const r = recap(frame, duree, t);
  const echelleRecap = Math.min(1, (LARGEUR - 40) / (finLigne + 40));
  const avance = interpolate(frame, [0, ...t], [0, ...xs], clamp);
  return (
    <div style={{position: 'relative', width: LARGEUR, height: HAUTEUR, overflow: 'hidden',
      maskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)'}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: '0% 50%', transform: `translateX(${camX * (1 - r) + r * 20}px) scale(${1 - r * (1 - echelleRecap)})`}}>
        <svg width={finLigne + 200} height={HAUTEUR} style={{position: 'absolute', overflow: 'visible'}}>
          <line x1={-100} y1={ligneY} x2={finLigne} y2={ligneY} stroke={couleur} strokeOpacity={0.2} strokeWidth={10} strokeLinecap="round" />
          <line x1={-100} y1={ligneY} x2={avance} y2={ligneY} stroke={couleur} strokeWidth={10} strokeLinecap="round" />
          <circle cx={avance} cy={ligneY} r={16} fill="#fff" style={{filter: `drop-shadow(0 0 14px ${couleur})`}} />
          {xs.map((x, i) => {
            const haut = i % 2 === 0;
            const p = interpolate(frame, [t[i], t[i] + 10], [0, 1], clamp);
            return <g key={i}>
              <circle cx={x} cy={ligneY} r={22 * p} fill={couleur} />
              <line x1={x} y1={ligneY} x2={x} y2={ligneY + (haut ? -1 : 1) * 90 * p} stroke={couleur} strokeWidth={5} />
            </g>;
          })}
        </svg>
        {etapes.map((e, i) => {
          const haut = i % 2 === 0;
          const s = spring({frame: frame - t[i] - 4, fps: FPS, config: {damping: 12, stiffness: 140}});
          return (
            <div key={i} style={{position: 'absolute', left: xs[i] - 160, top: haut ? ligneY - 90 - 250 : ligneY + 90, width: 320, height: 250, opacity: frame < t[i] ? 0 : 1,
              transform: `translateY(${(1 - s) * (haut ? -40 : 40)}px) scale(${0.8 + 0.2 * s})`, display: 'flex', flexDirection: haut ? 'column-reverse' : 'column', alignItems: 'center', gap: 14}}>
              <div style={{width: 130, height: 130, borderRadius: '50%', border: `5px solid ${couleur}`, background: `${couleur}22`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Dessin nom={e.icone} taille={86} progres={interpolate(frame, [t[i] + 4, t[i] + 26], [0, 1], clamp)} />
              </div>
              <div style={{fontFamily: CORPS, fontWeight: 800, fontSize: 38, lineHeight: 1.1, color: C.texte, textAlign: 'center'}}>{ecrit(frame, t[i], e.texte)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ====================================================================================
// TABLEAU BLANC
// ====================================================================================
const ENCRE = '#1f2937';
const MAIN = '"Caveat", cursive';
const TableauBlanc: React.FC<P> = ({etapes, couleur, duree, piste}) => {
  const frame = useCurrentFrame();
  const t = moments(etapes.length, duree, piste);
  const tableau = spring({frame, fps: FPS, config: {damping: 14, stiffness: 110}});
  // positions en grille (lecture en Z) : haut gauche, haut droite, bas gauche, bas droite
  const POS = [{x: 230, y: 190}, {x: 690, y: 190}, {x: 230, y: 520}, {x: 690, y: 520}];
  const pos = etapes.map((_, i) => POS[i % 4]);
  // flèche « à main levée » : courbe légèrement tremblée + pointe
  const fleche = (a: {x: number; y: number}, b: {x: number; y: number}, i: number) => {
    const ax = a.x + (b.x > a.x ? 110 : b.x < a.x ? -110 : 0), ay = a.y + (b.y > a.y ? 120 : 0);
    const bx = b.x + (b.x > a.x ? -120 : b.x < a.x ? 120 : 0), by = b.y + (b.y > a.y ? -110 : 0);
    const mx = (ax + bx) / 2 + (i % 2 ? 30 : -30), my = (ay + by) / 2 + (b.y > a.y ? 0 : -50);
    const ang = Math.atan2(by - my, bx - mx);
    const pointe = `M${bx - 26 * Math.cos(ang - 0.45)} ${by - 26 * Math.sin(ang - 0.45)} L${bx} ${by} L${bx - 26 * Math.cos(ang + 0.45)} ${by - 26 * Math.sin(ang + 0.45)}`;
    return {corps: `M${ax} ${ay} Q${mx} ${my} ${bx} ${by}`, pointe};
  };
  return (
    <div style={{position: 'relative', width: LARGEUR, height: HAUTEUR, opacity: tableau,
      transform: `scale(${(0.9 + 0.1 * tableau) * (1 - recap(frame, duree, t) * 0.06)}) rotate(${(1 - tableau) * -3 + recap(frame, duree, t) * 1.5}deg)`}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 26, background: '#f8f5ec', boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        backgroundImage: 'linear-gradient(rgba(31,41,55,0.06) 2px, transparent 2px)', backgroundSize: '100% 56px'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 22, borderRadius: '26px 26px 0 0', background: couleur}} />
      <svg width={LARGEUR} height={HAUTEUR} style={{position: 'absolute', overflow: 'visible'}}>
        {pos.slice(1).map((b, i) => {
          const {corps, pointe} = fleche(pos[i], b, i);
          const p = interpolate(frame, [t[i + 1] - 16, t[i + 1] - 2], [0, 1], clamp);
          return <g key={i} fill="none" stroke={couleur} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
            <path d={corps} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
            <path d={pointe} opacity={p > 0.95 ? 1 : 0} />
          </g>;
        })}
        {/* entourage au feutre autour de chaque dessin */}
        {pos.map((p, i) => {
          const pr = interpolate(frame, [t[i] + 18, t[i] + 34], [0, 1], clamp);
          return <ellipse key={i} cx={p.x} cy={p.y - 10} rx={112} ry={98} fill="none" stroke={couleur} strokeWidth={4} strokeOpacity={0.8}
            pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pr} transform={`rotate(${-8 + i * 5} ${p.x} ${p.y})`} />;
        })}
      </svg>
      {etapes.map((e, i) => (
        <div key={i} style={{position: 'absolute', left: pos[i].x - 200, top: pos[i].y - 90, width: 400, textAlign: 'center', opacity: frame < t[i] ? 0 : 1}}>
          <div style={{display: 'flex', justifyContent: 'center'}}>
            <Dessin nom={e.icone} taille={130} progres={interpolate(frame, [t[i], t[i] + 22], [0, 1], clamp)} couleur={ENCRE} epaisseur={1.7} />
          </div>
          <div style={{fontFamily: MAIN, fontWeight: 700, fontSize: 52, lineHeight: 1, color: ENCRE, marginTop: 6}}>{ecrit(frame, t[i] + 6, e.texte)}</div>
        </div>
      ))}
    </div>
  );
};

export const Narration: React.FC<P & {style: StyleNarration}> = ({style, ...p}) => {
  if (style === 'carte') return <CarteMentale {...p} />;
  if (style === 'frise') return <Frise {...p} />;
  if (style === 'tableau') return <TableauBlanc {...p} />;
  return <FilNarratif etapes={p.etapes} couleur={p.couleur} duree={p.duree} piste={p.piste} />;
};
