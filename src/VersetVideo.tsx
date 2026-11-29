import React from 'react';
import {
  AbsoluteFill, Audio, interpolateColors, continueRender, delayRender, Easing, interpolate, Sequence, spring, staticFile,
  useCurrentFrame, useVideoConfig, random,
} from 'remotion';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/600-italic.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import {Fond} from './Fond';
import {SceneIllustree} from './Scene';
import {Emoji, NomEmoji} from './Emoji';
import {getPalette, Palette} from './palettes';
import {calculer, decoupe, MARGE_VOIX, Voix} from './timing';

export type VersetProps = {
  reference: string;
  texte: string;
  mot: string;
  question: string;
  application: string;
  palette: string;
  compte: string; // ex. @versetdujour
  musique: string | null; // ex. "music/ambiance.mp3" dans /public
  voix?: Voix | null; // pistes de voix off générées par scripts/voix.mjs
  fond?: string; // style de fond (voir FONDS dans Fond.tsx)
  animation?: string; // apparition des mots (voir ANIMATIONS)
};

// Façons de faire apparaître les mots du verset (une par vidéo, en rotation)
export const ANIMATIONS = ['monte', 'fondu', 'zoom', 'glisse', 'lumiere', 'descend'] as const;

type AnimMot = {opacity: number; transform: string; filter: string; color?: string; textShadow?: string};

const animerMot = (style: string | undefined, a: number, accent: string, texte: string): AnimMot => {
  const r = 1 - a; // reste à parcourir (1 → 0)
  switch (style) {
    case 'fondu': return {opacity: a, transform: 'none', filter: `blur(${r * 3}px)`};
    case 'zoom': return {opacity: a, transform: `scale(${1 + r * 0.6})`, filter: `blur(${r * 10}px)`};
    case 'glisse': return {opacity: a, transform: `translateX(${-r * 50}px)`, filter: `blur(${r * 4}px)`};
    case 'descend': return {opacity: a, transform: `translateY(${-r * 40}px) rotate(${-r * 6}deg)`, filter: `blur(${r * 5}px)`};
    case 'lumiere': return {
      opacity: a, transform: `scale(${1 + r * 0.15})`, filter: `blur(${r * 6}px)`,
      color: interpolateColors(a, [0, 0.6, 1], [accent, accent, texte]),
      textShadow: `0 0 ${30 * r + 4}px ${accent}`,
    };
    default: return {opacity: a, transform: `translateY(${r * 30}px)`, filter: `blur(${r * 8}px)`};
  }
};

const SERIF = '"Playfair Display", serif';
const SANS = 'Inter, sans-serif';

const normaliser = (m: string) =>
  m.toLowerCase().replace(/[^\p{L}'’-]/gu, '').replace(/^(qu|[cdjlmnst])['’]/, '');

// Fondu d'entrée + de sortie d'une section
const useFondu = (duree: number, entree = 12, sortie = 12) => {
  const f = useCurrentFrame();
  return interpolate(f, [0, entree, duree - sortie, duree], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
};

const Accroche: React.FC<{question: string; p: Palette; duree: number}> = ({question, p, duree}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = useFondu(duree, 8, 14);
  const s = spring({frame: f, fps, config: {damping: 14}});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: 110, opacity: o}}>
      <div style={{
        fontFamily: SERIF, fontWeight: 600, fontSize: 96, lineHeight: 1.15, color: p.texte,
        textAlign: 'center', transform: `scale(${0.85 + s * 0.15})`,
        textShadow: '0 6px 40px rgba(0,0,0,0.5)',
      }}>
        {question}
      </div>
    </AbsoluteFill>
  );
};

type Temps = ReturnType<typeof calculer>;

const Verset: React.FC<{props: VersetProps; p: Palette; duree: number; t: Temps}> = ({props, p, duree, t}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const mots = decoupe(props.texte);
  const cle = normaliser(props.mot);
  const finRevelation = t.finRevelation;
  const o = useFondu(duree, 10, 14);
  const taille = mots.length <= 10 ? 86 : mots.length <= 18 ? 72 : mots.length <= 28 ? 62 : 54;

  const lueur = interpolate(f, [finRevelation, finRevelation + 25], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic),
  });
  const pulse = 1 + Math.sin((f - finRevelation) / 8) * 0.04 * lueur;

  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 95px', opacity: o}}>
      <div style={{
        fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 8, textTransform: 'uppercase',
        color: p.accent, marginBottom: 60,
        opacity: interpolate(f, [0, 15], [0, 1], {extrapolateRight: 'clamp'}),
      }}>
        {props.reference}
      </div>
      <div style={{
        fontFamily: SERIF, fontWeight: 600, fontSize: taille, lineHeight: 1.32, color: p.texte,
        textAlign: 'center', textShadow: '0 4px 30px rgba(0,0,0,0.55)',
      }}>
        {mots.map((m, i) => {
          const debut = t.departs[i];
          const apparition = spring({frame: f - debut, fps, config: {damping: 18, mass: 0.6}});
          const estCle = normaliser(m) === cle;
          const anim = animerMot(props.animation, Math.min(1, Math.max(0, apparition)), p.accent, p.texte);
          return (
            <span key={i} style={{
              display: 'inline-block', marginRight: '0.28em',
              ...anim,
              transform: `${anim.transform === 'none' ? '' : anim.transform} scale(${estCle ? pulse : 1})`,
              color: estCle ? interpolateColors(lueur, [0, 1], [anim.color ?? p.texte, p.accent]) : anim.color ?? p.texte,
              fontStyle: estCle && lueur > 0.3 ? 'italic' : 'normal',
              textShadow: estCle
                ? `0 0 ${20 + 40 * lueur}px ${p.accent}, 0 4px 30px rgba(0,0,0,0.55)`
                : anim.textShadow,
            }}>
              {m}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Application: React.FC<{texte: string; p: Palette; duree: number}> = ({texte, p, duree}) => {
  const f = useCurrentFrame();
  const o = useFondu(duree, 14, 14);
  const ligne = interpolate(f, [5, 35], [0, 260], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: 110, opacity: o}}>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 8, color: p.accent, marginBottom: 30}}>
        POUR AUJOURD'HUI
      </div>
      <div style={{width: ligne, height: 3, background: p.accent, marginBottom: 55, borderRadius: 2}} />
      <div style={{
        fontFamily: SANS, fontWeight: 400, fontSize: 64, lineHeight: 1.35, color: p.texte, textAlign: 'center',
        transform: `translateY(${interpolate(f, [0, 20], [25, 0], {extrapolateRight: 'clamp'})}px)`,
      }}>
        {texte}
      </div>
    </AbsoluteFill>
  );
};

const Cta: React.FC<{compte: string; p: Palette; duree: number; emoji: NomEmoji}> = ({compte, p, duree, emoji}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = useFondu(duree, 12, 1);
  const s = spring({frame: f - 8, fps, config: {damping: 10}});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: 100, opacity: o}}>
      <div style={{marginBottom: 30}}><Emoji nom={emoji} taille={190} depart={4} /></div>
      <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 92, color: p.texte, textAlign: 'center', lineHeight: 1.2}}>
        Écris <span style={{color: p.accent, fontStyle: 'italic'}}>« Amen »</span>
      </div>
      <div style={{
        fontFamily: SANS, fontSize: 48, color: p.texte, opacity: 0.85, marginTop: 40, textAlign: 'center',
        transform: `scale(${s})`,
      }}>
        et partage à quelqu'un qui en a besoin
      </div>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 38, color: p.accent, marginTop: 90, letterSpacing: 2}}>
        {compte}
      </div>
    </AbsoluteFill>
  );
};

export const VersetVideo: React.FC<VersetProps> = (props) => {
  // Attend le chargement des polices avant de rendre la première image
  const [handle] = React.useState(() => delayRender('polices'));
  React.useEffect(() => {
    Promise.all([
      document.fonts.load('600 80px "Playfair Display"'),
      document.fonts.load('italic 600 80px "Playfair Display"'),
      document.fonts.load('400 60px Inter'),
      document.fonts.load('600 60px Inter'),
    ]).then(() => continueRender(handle)).catch(() => continueRender(handle));
  }, [handle]);

  const p = getPalette(props.palette);
  const t = calculer(props.texte, props.voix);
  const voix = props.voix;
  const volumeMusique = voix ? 0.15 : 0.5;
  const graine = props.reference;
  return (
    <AbsoluteFill>
      {/* Scène illustrée différente chaque jour (paysage + élément lié au verset) ; « fond: classique » garde l'ancien fond */}
      {props.fond === 'classique'
        ? <Fond palette={p} graine={graine} style="particules" />
        : <SceneIllustree texte={`${props.texte} ${props.mot}`} graine={`${props.reference}-${props.fond}-${props.animation}`} plans={[0, t.debutVerset, t.debutApplication, t.debutCta]} />}
      {props.musique ? <Audio src={staticFile(props.musique)} volume={(f) =>
        interpolate(f, [0, 30, t.total - 45, t.total], [0, volumeMusique, volumeMusique, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /> : null}
      <Sequence durationInFrames={t.dureeAccroche}>
        <Accroche question={props.question} p={p} duree={t.dureeAccroche} />
        {voix ? <Sequence from={MARGE_VOIX}><Audio src={staticFile(voix.accroche.src)} /></Sequence> : null}
      </Sequence>
      <Sequence from={t.debutVerset} durationInFrames={t.debutApplication - t.debutVerset}>
        <Verset props={props} p={p} duree={t.debutApplication - t.debutVerset} t={t} />
        {voix ? <Sequence from={t.debutReference}><Audio src={staticFile(voix.reference.src)} /></Sequence> : null}
        {voix ? <Sequence from={t.debutMots}><Audio src={staticFile(voix.verset.src)} /></Sequence> : null}
      </Sequence>
      <Sequence from={t.debutApplication} durationInFrames={t.dureeApplication}>
        <Application texte={props.application} p={p} duree={t.dureeApplication} />
        {voix ? <Sequence from={MARGE_VOIX}><Audio src={staticFile(voix.application.src)} /></Sequence> : null}
      </Sequence>
      <Sequence from={t.debutCta} durationInFrames={t.dureeCta}>
        <Cta compte={props.compte} p={p} duree={t.dureeCta} emoji={(['prie', 'coeur', 'mains', 'etincelles', 'colombe'] as const)[Math.floor(random(`${graine}-${props.fond}-${props.animation}-cta`) * 5) % 5]} />
        {voix ? <Sequence from={MARGE_VOIX}><Audio src={staticFile(voix.cta.src)} /></Sequence> : null}
      </Sequence>
    </AbsoluteFill>
  );
};
