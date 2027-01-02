import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Fond} from './Fond';
import {FondPhotos} from './FondPhotos';
import {getPalette, Palette} from './palettes';

// Vidéo longue en paysage (1920×1080) : méditation ou étude d'un chapitre. Tout bouge en permanence :
// fond animé propre à chaque partie, mots qui s'allument avec la voix, cartes qui arrivent, transitions.

type Mot = {m: string; t: number};
type Vis = Record<string, any> & {k: string};
export type PlanLong = {section: number; audio: string; mots: Mot[]; debut: number; duree: number; vis: Vis; qui: string};
export type SectionLong = {nom: string; fond: string; palette: string; debut: number; duree: number};
export type LongProps = {plans: PlanLong[]; sections: SectionLong[]; musique: string | null; compte: string; total: number; format?: string;
  photos?: {debut: number; src: string}[] | null; coupes?: Coupe[]};

const SERIF = '"Playfair Display", serif';
const SANS = 'Inter, sans-serif';
const DEBUT_VOIX = 8;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Entrée et sortie de chaque plan
const useEntree = (duree: number, delai = 0) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const e = spring({frame: f - delai, fps, config: {damping: 18, stiffness: 90, mass: 0.8}});
  const s = interpolate(f, [duree - 10, duree], [1, 0], clamp);
  return {e, s, f};
};

// Mots qui s'allument au moment où la voix les dit
const Karaoke: React.FC<{mots: Mot[]; p: Palette; taille: number; police?: string; italique?: boolean; centre?: boolean}> = ({mots, p, taille, police = SERIF, italique, centre}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (f - DEBUT_VOIX) / fps;
  return (
    <div style={{fontFamily: police, fontStyle: italique ? 'italic' : 'normal', fontWeight: 600, fontSize: taille, lineHeight: 1.32, color: p.texte,
      textAlign: centre ? 'center' : 'left', textShadow: '0 4px 30px rgba(0,0,0,0.55)'}}>
      {mots.map((w, i) => {
        const dit = interpolate(t, [w.t - 0.05, w.t + 0.2], [0, 1], clamp);
        const courant = t >= w.t && (i === mots.length - 1 || t < mots[i + 1].t);
        return (
          <span key={i} style={{display: 'inline-block', marginRight: taille * 0.25, opacity: 0.28 + 0.72 * dit,
            transform: `translateY(${(1 - dit) * 10}px)`, color: courant ? p.accent : p.texte, transition: 'none'}}>{w.m}</span>
        );
      })}
    </div>
  );
};

// Le texte s'affiche en grand, puis descend en bas de l'écran : la photo occupe alors toute l'image (plans de 7 s et plus)
const recul = (f: number, duree: number) => (duree < 210 ? 0 : interpolate(f, [105, 129], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}));
const Recul: React.FC<{duree: number; echelle?: number; bas?: number; children: React.ReactNode}> = ({duree, echelle = 0.58, bas = 290, children}) => {
  const r = recul(useCurrentFrame(), duree);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 50%, rgba(0,0,0,0.82) 92%)', opacity: r}} />
      <AbsoluteFill style={{transform: `translateY(${r * bas}px) scale(${1 - r * (1 - echelle)})`}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- Nouveaux plans : toutes les 5 secondes environ, une autre photo et une autre mise en page (enchaînées en douceur) ----------
type Coupe = {section: number; debut: number; fin: number; src: string; type: string; mots: Mot[]; film?: boolean; prie?: boolean; ref?: string | null; suite?: boolean};
const ENCHAINE = 12;
const PlanCoupe: React.FC<{c: Coupe; p: Palette}> = ({c, p}) => {
  const f = useCurrentFrame();
  const q = interpolate(f, [0, c.fin - c.debut + ENCHAINE], [0, 1], clamp);
  const entree = interpolate(f, [0, ENCHAINE], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const mots = c.mots.map((m) => ({...m, t: m.t - (DEBUT_VOIX - 3) / 30})); // le plan arrive 3 images avant la voix
  const image = (de = 1.03, a = 1.11, style: React.CSSProperties = {}) => (
    <Img src={staticFile(c.src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${de + (a - de) * q})`, ...style}} />
  );
  const flou = <AbsoluteFill>{image(1.15, 1.2, {filter: 'blur(34px) brightness(0.4)'})}</AbsoluteFill>;
  const ref = c.ref ? <div style={{position: 'absolute', left: 120, top: 112, padding: '8px 22px', borderRadius: 40, border: `2px solid ${p.accent}`, background: 'rgba(0,0,0,0.6)',
    fontFamily: SANS, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: p.accent}}>{c.ref.toUpperCase()}</div> : null;
  // jamais deux textes l'un sur l'autre pendant le fondu : l'ancien s'efface, puis le nouveau arrive
  const fin = c.fin - c.debut;
  const lisible = interpolate(f, [6, 14], [0, 1], clamp) * (c.suite ? interpolate(f, [fin - 5, fin + 2], [1, 0], clamp) : 1);
  const texte = (taille: number, centre = false) => <div style={{opacity: lisible}}><Karaoke mots={mots} p={p} taille={taille} centre={centre} italique={c.prie && !c.film} /></div>;
  let corps: React.ReactNode;
  if (c.type === 'gauche' || c.type === 'droite') { // écran coupé en deux
    const g = c.type === 'gauche';
    corps = <>
      {flou}
      <div style={{position: 'absolute', top: 0, bottom: 0, width: '56%', [g ? 'left' : 'right']: 0, overflow: 'hidden', [g ? 'borderRight' : 'borderLeft']: `6px solid ${p.accent}`}}>{image()}</div>
      <div style={{position: 'absolute', top: 0, bottom: 0, width: '44%', [g ? 'right' : 'left']: 0, padding: '0 70px', display: 'flex', flexDirection: 'column', justifyContent: 'center', boxSizing: 'border-box'}}>
        <div style={{width: 130 * entree, height: 5, borderRadius: 3, background: p.accent, marginBottom: 34}} />{texte(62)}
      </div>
    </>;
  } else if (c.type === 'cadre') { // photo posée, légèrement penchée
    corps = <>
      {flou}
      <AbsoluteFill style={{alignItems: 'center', paddingTop: 110}}>
        <div style={{width: 1120, height: 630, overflow: 'hidden', borderRadius: 14, border: '14px solid #fbf7ee', boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
          transform: `rotate(${-2 + q}deg) scale(${0.94 + 0.06 * entree})`}}>{image()}</div>
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 150, right: 150, bottom: 95, height: 190, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{texte(54, true)}</div>
    </>;
  } else if (c.type === 'bande') { // image large en haut, texte sur fond uni en bas
    corps = <>
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 690, overflow: 'hidden', borderBottom: `6px solid ${p.accent}`}}>{image(1.1, 1.1, {objectPosition: '50% 40%', translate: `${(q - 0.5) * 3}% 0`})}</div>
      <div style={{position: 'absolute', left: 130, right: 130, top: 698, bottom: 70, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{texte(62, true)}</div>
    </>;
  } else { // plein écran qui avance, gros plan qui recule, ou scène de film (entre les bandes noires)
    corps = <>
      {c.type === 'loupe' ? image(1.4, 1.06) : image()}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.82) 90%)'}} />
      <div style={{position: 'absolute', left: 170, right: 170, bottom: c.film ? 190 : 110}}>{texte(c.film ? 72 : 68, c.type !== 'loupe')}</div>
    </>;
  }
  return <AbsoluteFill style={{background: p.fond2, opacity: entree}}>{corps}{ref}</AbsoluteFill>;
};

// ---------- Les différents plans ----------
const Titre: React.FC<{v: Vis; p: Palette; duree: number}> = ({v, p, duree}) => {
  const {f, s} = useEntree(duree);
  const {fps} = useVideoConfig();
  const lettres = [...v.titre];
  const trait = interpolate(f, [20, 50], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: s, transform: `scale(${1 + f / duree * 0.06})`}}>
      <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 34, letterSpacing: 18, color: p.accent, opacity: interpolate(f, [0, 15], [0, 1], clamp),
        transform: `translateY(${interpolate(f, [0, 15], [-20, 0], clamp)}px)`}}>{v.surtitre}</div>
      <div style={{display: 'flex', marginTop: 20}}>
        {lettres.map((l, i) => {
          const e = spring({frame: f - 8 - i * 3, fps, config: {damping: 12, stiffness: 110}});
          return <span key={i} style={{fontFamily: SERIF, fontWeight: 700, fontSize: 190, color: p.texte, whiteSpace: 'pre', display: 'inline-block',
            opacity: e, transform: `translateY(${(1 - e) * 80}px) scale(${0.6 + 0.4 * e})`, filter: `blur(${(1 - e) * 10}px)`,
            textShadow: `0 0 60px ${p.accent}55`}}>{l}</span>;
        })}
      </div>
      <div style={{width: 520 * trait, height: 4, borderRadius: 2, background: p.accent, margin: '18px 0 28px', boxShadow: `0 0 24px ${p.accent}`}} />
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 64, color: p.texte, opacity: interpolate(f, [35, 55], [0, 1], clamp),
        transform: `translateY(${interpolate(f, [35, 55], [30, 0], clamp)}px)`}}>{v.sous}</div>
    </AbsoluteFill>
  );
};

const Chapitre: React.FC<{v: Vis; p: Palette; duree: number}> = ({v, p, duree}) => {
  const {f, s} = useEntree(duree);
  const {fps} = useVideoConfig();
  const ligne = interpolate(f, [0, 22], [0, 1], {...clamp, easing: Easing.out(Easing.exp)});
  const n = spring({frame: f - 4, fps, config: {damping: 14}});
  const revele = interpolate(f, [14, 34], [100, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const flash = interpolate(f, [0, 6, 30], [0, 0.35, 0], clamp);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: s}}>
      <AbsoluteFill style={{background: `radial-gradient(circle, ${p.accent} 0%, transparent 60%)`, opacity: flash}} />
      {v.num ? <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 300, lineHeight: 1, color: 'transparent', WebkitTextStroke: `3px ${p.accent}`,
        opacity: 0.85 * n, transform: `scale(${0.5 + 0.5 * n}) rotate(${(1 - n) * -12}deg)`}}>{String(v.num).padStart(2, '0')}</div> : null}
      <div style={{width: 900 * ligne, height: 3, background: `linear-gradient(90deg, transparent, ${p.accent}, transparent)`, margin: '24px 0'}} />
      <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 120, color: p.texte, clipPath: `inset(0 ${revele}% 0 0)`, textShadow: '0 6px 40px rgba(0,0,0,0.5)',
        transform: `translateX(${interpolate(f, [0, duree], [-20, 20])}px)`}}>{v.titre}</div>
    </AbsoluteFill>
  );
};

const Verset: React.FC<{v: Vis; p: Palette; duree: number; mots: Mot[]}> = ({v, p, duree, mots}) => {
  const {e, s, f} = useEntree(duree);
  const longueur = v.texte.length;
  const taille = longueur > 230 ? 54 : longueur > 160 ? 62 : longueur > 100 ? 70 : 80;
  const sens = v.rang % 3; // trois façons d'arriver, pour ne jamais faire deux fois la même chose
  const dx = sens === 0 ? 120 : sens === 1 ? -120 : 0;
  const dy = sens === 2 ? 90 : 0;
  return (
    <AbsoluteFill style={{opacity: Math.min(e, s)}}>
      <div style={{position: 'absolute', left: 90, top: 140, fontFamily: SERIF, fontWeight: 700, fontSize: 420, lineHeight: 1, color: p.accent, opacity: 0.16,
        transform: `translateY(${interpolate(f, [0, duree], [30, -30])}px) scale(${0.9 + 0.1 * e})`}}>{v.n}</div>
      <div style={{position: 'absolute', left: 120, top: 120, display: 'flex', alignItems: 'center', gap: 18, fontFamily: SANS, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: p.accent}}>
        <div style={{padding: '8px 22px', borderRadius: 40, border: `2px solid ${p.accent}`}}>{`${v.ref.toUpperCase()} : ${v.n}`}</div>
      </div>
      <AbsoluteFill style={{justifyContent: 'center', padding: '0 170px 0 420px'}}>
        <div style={{transform: `translate(${(1 - e) * dx}px, ${(1 - e) * dy + interpolate(f, [0, duree], [8, -8])}px)`, filter: `blur(${(1 - e) * 6}px)`}}>
          <Karaoke mots={mots} p={p} taille={taille} />
        </div>
      </AbsoluteFill>
      {/* avancée dans la lecture */}
      <div style={{position: 'absolute', left: 420, right: 170, bottom: 150, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.15)'}}>
        <div style={{width: `${((v.rang + interpolate(f, [0, duree], [0, 1])) / v.total) * 100}%`, height: '100%', borderRadius: 2, background: p.accent}} />
      </div>
    </AbsoluteFill>
  );
};

const Citation: React.FC<{v: Vis; p: Palette; duree: number}> = ({v, p, duree}) => {
  const {e, s, f} = useEntree(duree);
  const {fps} = useVideoConfig();
  const mots = v.texte.replace(/«\s+/g, '«\u00a0').replace(/\s+([»?!:;])/g, '\u00a0$1').split(/[ \t\n]+/);
  const fin = Math.min(duree * 0.55, 12 + mots.length * 5);
  const chip = spring({frame: f - fin + 5, fps, config: {damping: 14}});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: s, padding: '0 220px'}}>
      <div style={{position: 'absolute', left: 150, top: 120, fontFamily: SERIF, fontSize: 420, lineHeight: 1, color: p.accent, opacity: 0.35 * e,
        transform: `scale(${0.4 + 0.6 * e}) rotate(${(1 - e) * -30 + Math.sin(f / 40) * 3}deg)`}}>“</div>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: v.texte.length > 70 ? 76 : 92, lineHeight: 1.3, color: p.texte, textAlign: 'center',
        textShadow: '0 4px 30px rgba(0,0,0,0.6)', transform: `scale(${1 + f / duree * 0.04})`}}>
        {mots.map((m: string, i: number) => {
          const a = interpolate(f, [8 + (i * (fin - 8)) / mots.length, 14 + (i * (fin - 8)) / mots.length], [0, 1], clamp);
          return <span key={i} style={{display: 'inline-block', marginRight: 22, opacity: a, transform: `translateY(${(1 - a) * 24}px)`, filter: `blur(${(1 - a) * 6}px)`}}>{m}</span>;
        })}
      </div>
      <div style={{marginTop: 50, padding: '12px 34px', borderRadius: 50, background: p.accent, color: '#111', fontFamily: SANS, fontWeight: 800, fontSize: 36,
        opacity: chip, transform: `translateX(${(1 - chip) * 200}px)`}}>{v.ref}</div>
    </AbsoluteFill>
  );
};

const Idee: React.FC<{v: Vis; p: Palette; duree: number}> = ({v, p, duree}) => {
  const {s, f} = useEntree(duree);
  const {fps} = useVideoConfig();
  const mots = v.grand.replace(/«\s+/g, '«\u00a0').replace(/\s+([»?!:;])/g, '\u00a0$1').split(/[ \t\n]+/);
  const anneau = interpolate(f, [0, duree], [0.6, 1.4]);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: s}}>
      {[0, 1, 2].map((k) => (
        <div key={k} style={{position: 'absolute', width: 700 + k * 260, height: 700 + k * 260, borderRadius: '50%', border: `2px solid ${p.accent}`,
          opacity: 0.18 - k * 0.05, transform: `scale(${anneau + Math.sin(f / 25 + k) * 0.03})`}} />
      ))}
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 1500, rowGap: 6}}>
        {mots.map((m: string, i: number) => {
          const e = spring({frame: f - 6 - i * 5, fps, config: {damping: 11, stiffness: 120}});
          const rot = (random(`${v.grand}-${i}`) - 0.5) * 16;
          const dernier = i === mots.length - 1;
          return <span key={i} style={{fontFamily: SERIF, fontWeight: 700, fontSize: mots.length > 7 ? 96 : 118, color: dernier ? p.accent : p.texte, display: 'inline-block',
            margin: '0 18px', opacity: Math.min(1, e * 1.4), transform: `scale(${e}) rotate(${(1 - e) * rot}deg)`, textShadow: '0 6px 40px rgba(0,0,0,0.55)'}}>{m}</span>;
        })}
      </div>
      {v.petit ? <div style={{marginTop: 46, padding: '10px 30px', borderRadius: 40, border: `2px solid ${p.accent}`, fontFamily: SANS, fontWeight: 700, fontSize: 34,
        color: p.accent, opacity: interpolate(f, [mots.length * 5 + 10, mots.length * 5 + 25], [0, 1], clamp)}}>{v.petit}</div> : null}
    </AbsoluteFill>
  );
};

const Liste: React.FC<{v: Vis; p: Palette; duree: number}> = ({v, p, duree}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = v.items.length;
  const dernier = v.actif === n - 1;
  const s = dernier ? interpolate(f, [duree - 10, duree], [1, 0], clamp) : 1;
  const titre = v.actif === 0 ? spring({frame: f, fps, config: {damping: 16}}) : 1;
  const deuxCol = n > 4;
  return (
    <AbsoluteFill style={{padding: '120px 140px', opacity: s}}>
      <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 76, color: p.texte, opacity: titre, transform: `translateX(${(1 - titre) * -80}px)`}}>{v.titre}</div>
      <div style={{width: 160 * titre, height: 4, background: p.accent, borderRadius: 2, margin: '14px 0 46px'}} />
      <div style={{display: 'grid', gridTemplateColumns: deuxCol ? '1fr 1fr' : '1fr', gap: deuxCol ? '26px 40px' : 22, maxWidth: deuxCol ? 1640 : 1300}}>
        {v.items.map((it: {t: string; s?: string}, i: number) => {
          if (i > v.actif) return <div key={i} />;
          const actif = i === v.actif;
          const e = actif ? spring({frame: f - 2, fps, config: {damping: 13, stiffness: 110}}) : 1;
          const lueur = actif ? 0.5 + 0.5 * Math.sin(f / 12) : 0;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 28, padding: deuxCol ? '22px 30px' : '20px 34px', borderRadius: 26,
              background: actif ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)', border: `2px solid ${actif ? p.accent : 'rgba(255,255,255,0.12)'}`,
              boxShadow: actif ? `0 0 ${20 + 25 * lueur}px ${p.accent}66` : 'none', opacity: actif ? e : 0.6,
              transform: `translateX(${(1 - e) * 160}px) scale(${0.85 + 0.15 * e})`}}>
              <div style={{flex: 'none', width: 84, height: 84, borderRadius: '50%', background: actif ? p.accent : 'rgba(255,255,255,0.15)', color: actif ? '#111' : p.texte,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 40,
                transform: `rotate(${(1 - e) * -180}deg)`}}>{v.numeros ? i + 1 : (it.t.replace(/^(Le |La |Les |L')/, '').match(/\p{L}/u)?.[0] ?? '•').toUpperCase()}</div>
              <div>
                <div style={{fontFamily: SANS, fontWeight: 800, fontSize: deuxCol ? 44 : 52, color: p.texte, lineHeight: 1.1}}>{it.t}</div>
                {it.s ? <div style={{fontFamily: SANS, fontWeight: 500, fontSize: deuxCol ? 30 : 34, color: p.texte, opacity: 0.75, marginTop: 6}}>{it.s}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Priere: React.FC<{p: Palette; duree: number; mots: Mot[]}> = ({p, duree, mots}) => {
  const {e, s, f} = useEntree(duree);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: Math.min(e, s)}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 85%, ${p.accent} 0%, transparent 45%)`, opacity: 0.25 + 0.08 * Math.sin(f / 6) + 0.05 * Math.sin(f / 2.3)}} />
      <div style={{maxWidth: 1400, transform: `translateY(${(1 - e) * 40}px) scale(${1 + f / duree * 0.03})`}}>
        <Karaoke mots={mots} p={p} taille={78} italique centre />
      </div>
    </AbsoluteFill>
  );
};

// Scène racontée comme un film : la photo est bien visible, la phrase est posée en bas, entre les bandes noires
const Scene: React.FC<{p: Palette; duree: number; mots: Mot[]}> = ({p, duree, mots}) => {
  const {e, s} = useEntree(duree);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', opacity: Math.min(e, s)}}>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.78) 88%)'}} />
      <div style={{maxWidth: 1500, marginBottom: 190, padding: '0 60px', transform: `translateY(${(1 - e) * 24}px)`}}>
        <Karaoke mots={mots} p={p} taille={72} centre />
      </div>
    </AbsoluteFill>
  );
};

const Question: React.FC<{v: Vis; p: Palette; duree: number}> = ({v, p, duree}) => {
  const {e, s, f} = useEntree(duree);
  const pouls = 1 + 0.06 * Math.sin(f / 7);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: s, padding: '0 200px'}}>
      <div style={{position: 'relative', width: 170, height: 130, marginBottom: 50, transform: `scale(${e * pouls}) rotate(${(1 - e) * 40}deg)`}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 34, background: p.accent, boxShadow: `0 0 50px ${p.accent}99`}} />
        <div style={{position: 'absolute', left: 30, bottom: -34, width: 0, height: 0, borderLeft: '22px solid transparent', borderRight: '22px solid transparent', borderTop: `40px solid ${p.accent}`}} />
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16}}>
          {[0, 1, 2].map((k) => <div key={k} style={{width: 20, height: 20, borderRadius: '50%', background: '#111', opacity: 0.4 + 0.6 * Math.max(0, Math.sin(f / 5 - k))}} />)}
        </div>
      </div>
      <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 92, lineHeight: 1.2, color: p.texte, textAlign: 'center', opacity: e, transform: `translateY(${(1 - e) * 50}px)`}}>{v.texte}</div>
      <div style={{marginTop: 40, fontFamily: SANS, fontWeight: 700, fontSize: 40, color: p.accent, opacity: interpolate(f, [30, 45], [0, 1], clamp)}}>Réponds en commentaire</div>
    </AbsoluteFill>
  );
};

const Fin: React.FC<{p: Palette; duree: number; compte: string; sansAbonnement?: boolean}> = ({p, duree, compte, sansAbonnement}) => {
  const {e, f} = useEntree(duree);
  const s = interpolate(f, [duree - 20, duree], [1, 0], clamp);
  const cloche = Math.sin(f / 3) * interpolate((f % 60), [0, 20, 60], [18, 0, 0], clamp);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: s}}>
      <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 110, color: p.texte, opacity: e, transform: `translateY(${(1 - e) * -40}px)`}}>Verset du jour</div>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 50, color: p.texte, opacity: 0.85 * e, marginTop: 10}}>Une parole de vie pour chaque jour</div>
      {sansAbonnement ? null : <div style={{display: 'flex', alignItems: 'center', gap: 24, marginTop: 60, padding: '24px 60px', borderRadius: 60, background: '#e53935', color: '#fff',
        fontFamily: SANS, fontWeight: 800, fontSize: 52, transform: `scale(${spring({frame: f - 15, fps: 30, config: {damping: 10}}) * (1 + 0.04 * Math.sin(f / 8))})`}}>
        <span style={{display: "inline-block", transform: `rotate(${cloche}deg)`}}>▶</span> Abonne-toi
      </div>}
      <div style={{marginTop: 40, fontFamily: SANS, fontWeight: 600, fontSize: 36, color: p.accent, opacity: interpolate(f, [30, 45], [0, 1], clamp)}}>{compte}</div>
    </AbsoluteFill>
  );
};

// ---------- Habillage permanent ----------
const Habillage: React.FC<{sections: SectionLong[]; total: number; p: Palette}> = ({sections, total, p}) => {
  const f = useCurrentFrame();
  const cour = sections.findIndex((s) => f >= s.debut && f < s.debut + s.duree);
  const sec = sections[Math.max(0, cour)];
  const change = interpolate(f - sec.debut, [0, 15], [0, 1], clamp);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 60, top: 46, display: 'flex', alignItems: 'center', gap: 14, fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: 5, color: p.texte, opacity: 0.85}}>
        <div style={{width: 14, height: 14, borderRadius: '50%', background: p.accent, boxShadow: `0 0 ${10 + 8 * Math.sin(f / 10)}px ${p.accent}`}} /> VERSET DU JOUR
      </div>
      <div style={{position: 'absolute', right: 60, top: 42, fontFamily: SANS, fontWeight: 700, fontSize: 28, color: p.accent, opacity: change,
        transform: `translateY(${(1 - change) * -20}px)`}}>{sec.nom}</div>
      {/* barre d'avancée avec les parties */}
      <div style={{position: 'absolute', left: 60, right: 60, bottom: 40, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.14)'}}>
        <div style={{width: `${(f / total) * 100}%`, height: '100%', borderRadius: 3, background: p.accent}} />
        {sections.slice(1).map((s, i) => (
          <div key={i} style={{position: 'absolute', left: `${(s.debut / total) * 100}%`, top: -5, width: 16, height: 16, borderRadius: '50%', marginLeft: -8,
            background: f >= s.debut ? p.accent : 'rgba(255,255,255,0.35)', border: '3px solid rgba(0,0,0,0.4)'}} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const VersetLong: React.FC<LongProps> = ({plans, sections, musique, compte, total, photos, coupes = []}) => {
  const f = useCurrentFrame();
  const cour = Math.max(0, sections.findIndex((s) => f >= s.debut && f < s.debut + s.duree));
  // effet film : bandes noires, image plus claire et musique plus présente pendant les scènes racontées
  const scenes: [number, number][] = [];
  for (const pl of plans) if (pl.vis.accroche) { const d = scenes[scenes.length - 1]; if (d && d[1] === pl.debut) d[1] = pl.debut + pl.duree; else scenes.push([pl.debut, pl.debut + pl.duree]); }
  const filmA = (x: number) => Math.max(0, ...scenes.map(([a, b]) => Math.min(a === 0 ? 1 : interpolate(x, [a - 12, a + 10], [0, 1], clamp), interpolate(x, [b - 8, b + 14], [1, 0], clamp))));
  const film = filmA(f);
  // durée du premier plan d'un écran : jusqu'au plan suivant
  const tenue = (pl: PlanLong) => (coupes.find((c) => c.debut > pl.debut && c.debut < pl.debut + pl.duree)?.debut ?? pl.debut + pl.duree) - pl.debut;
  // l'écran de départ ne montre que ce qu'il dit, et s'efface juste avant le plan suivant
  const dits = (pl: PlanLong) => { const fin = tenue(pl); return fin < pl.duree ? pl.mots.filter((m) => m.t * 30 + DEBUT_VOIX - 3 < fin - 1) : pl.mots; };
  const cache = (pl: PlanLong) => {
    const entier = coupes.find((c) => c.debut === pl.debut);
    if (entier) return 0;
    const fin = tenue(pl);
    return fin < pl.duree ? interpolate(f - pl.debut, [fin - 5, fin + 2], [1, 0], clamp) : 1;
  };
  const enCours = photos?.length ? plans.find((pl) => f >= pl.debut && f < pl.debut + pl.duree) : undefined;
  const clair = enCours && ['titre', 'idee', 'citation'].includes(enCours.vis.k) ? recul(f - enCours.debut, tenue(enCours)) * interpolate(f, [enCours.debut + enCours.duree - 12, enCours.debut + enCours.duree], [1, 0], clamp) : 0;
  const long = (pl: PlanLong) => (photos?.length ? tenue(pl) : 0); // sans photo, le texte reste au centre
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {sections.map((s, i) => {
        const p = getPalette(s.palette);
        return (
          <Sequence key={i} from={Math.max(0, s.debut - 20)} durationInFrames={s.duree + 40}>
            <AbsoluteFill style={{opacity: interpolate(f, [s.debut - 20, s.debut + 10, s.debut + s.duree, s.debut + s.duree + 20], [0, 1, 1, 0], clamp)}}>
              <Fond palette={p} graine={`${s.nom}-${i}`} style={s.fond} />
            </AbsoluteFill>
          </Sequence>
        );
      })}
      {photos?.length ? (
        <FondPhotos photos={photos.map((x) => x.src)} plans={photos.map((x) => x.debut)} voile={getPalette(sections[cour]?.palette ?? 'nuit').fond2}
          teinte={getPalette(sections[cour]?.palette ?? 'nuit').accent} leger film={film} clair={clair} />
      ) : null}
      {plans.map((pl, i) => {
        const p = getPalette(sections[pl.section].palette);
        const v = pl.vis;
        return (
          <Sequence key={i} from={pl.debut} durationInFrames={pl.duree}>
            <Sequence from={DEBUT_VOIX}><Audio src={staticFile(pl.audio)} /></Sequence>
            <AbsoluteFill style={{opacity: cache(pl)}}>{v.k === 'titre' ? <Recul duree={long(pl)} echelle={0.5} bas={270}><Titre v={v} p={p} duree={pl.duree} /></Recul>
              : v.k === 'chapitre' ? <Chapitre v={v} p={p} duree={pl.duree} />
              : v.k === 'verset' ? <Verset v={v} p={p} duree={pl.duree} mots={dits(pl)} />
              : v.k === 'citation' ? <Recul duree={long(pl)} echelle={0.62} bas={250}><Citation v={v} p={p} duree={pl.duree} /></Recul>
              : v.k === 'idee' ? <Recul duree={long(pl)}><Idee v={v} p={p} duree={pl.duree} /></Recul>
              : v.k === 'liste' ? <Liste v={v} p={p} duree={pl.duree} />
              : v.k === 'priere' && v.accroche ? <Scene p={p} duree={pl.duree} mots={dits(pl)} />
              : v.k === 'priere' ? <Priere p={p} duree={pl.duree} mots={dits(pl)} />
              : v.k === 'question' ? <Question v={v} p={p} duree={pl.duree} />
              : v.k === 'fin' ? <Fin p={p} duree={pl.duree} compte={compte} sansAbonnement={v.sansAbonnement} /> : null}</AbsoluteFill>
          </Sequence>
        );
      })}
      {coupes.map((c, i) => (
        <Sequence key={`c${i}`} from={c.debut} durationInFrames={c.fin - c.debut + (c.suite ? ENCHAINE : 0)}><PlanCoupe c={c} p={getPalette(sections[c.section].palette)} /></Sequence>
      ))}
      <AbsoluteFill style={{opacity: 1 - film}}><Habillage sections={sections} total={total} p={getPalette(sections[cour].palette)} /></AbsoluteFill>
      {film > 0 ? <><div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 125 * film, background: '#000'}} /><div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 125 * film, background: '#000'}} /></> : null}
      {musique ? <Audio src={staticFile(musique)} volume={(x) => interpolate(x, [0, 60, total - 90, total], [0, 0.09, 0.09, 0], clamp) * (1 + 0.7 * filmA(x))} /> : null}
    </AbsoluteFill>
  );
};
