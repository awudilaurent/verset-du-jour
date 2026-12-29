import React from 'react';
import {
  AbsoluteFill, Audio, interpolateColors, continueRender, delayRender, Easing, interpolate, Sequence, spring, staticFile,
  useCurrentFrame, useVideoConfig, random,
} from 'remotion';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/600-italic.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/800.css';
import {Fond} from './Fond';
import {SceneIllustree} from './Scene';
import {FondPhotos} from './FondPhotos';
import {etapesVerset} from './DessinsVerset';
import {Encouragement} from './Encouragement';
import {Narration, STYLES_NARRATION, StyleNarration} from './Narrations';
import type {Etape} from './FilNarratif';
import type {Piste} from './timing';
import {getPalette, Palette} from './palettes';
import {calculer, calculerVideo, decoupe, MARGE_VOIX, Voix} from './timing';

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
  narration?: string; // style d'illustration du conseil (fil, carte, frise, tableau), sinon tiré au sort chaque jour
  // Éditions de midi et du soir (exhortation, déclaration, promesse, bénédiction, prière, méditation)
  encouragement?: string[] | null; // midi : phrases du message, affichées une à une au rythme de la voix (à la place du schéma)
  etiquette?: string; // titre de la partie « message » (sinon « POUR AUJOURD'HUI »)
  ctaMot?: string; // mot à écrire en commentaire (sinon « Amen »)
  abonnement?: boolean; // false : la vidéo se termine sans « Abonne-toi »
  ctaSous?: string; // phrase sous l'appel (sinon « et partage à quelqu'un qui en a besoin »)
  moment?: string; // ciel imposé : jour, crepuscule, nuit
  photos?: (string | null)[] | null; // vraies photos en fond, une par partie (essai)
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
  // la question est lisible dès la toute première image (accroche : 2 premières secondes décisives dans le fil Shorts)
  const o = interpolate(f, [duree - 14, duree], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const s = spring({frame: f, fps, config: {damping: 14}});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: 110, opacity: o}}>
      <div style={{
        fontFamily: SERIF, fontWeight: 600, fontSize: 96, lineHeight: 1.15, color: p.texte,
        textAlign: 'center', transform: `scale(${0.94 + s * 0.06})`,
        textShadow: '0 6px 40px rgba(0,0,0,0.5)',
      }}>
        {question.replace(/ ([?!:;»])/g, "\u00a0$1")}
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

const Application: React.FC<{texte: string; p: Palette; duree: number; etapes: Etape[]; style: StyleNarration; piste?: Piste | null; etiquette?: string}> = ({texte, p, duree, etapes, style, piste, etiquette}) => {
  const f = useCurrentFrame();
  const o = useFondu(duree, 14, 14);
  const ligne = interpolate(f, [5, 35], [0, 260], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const panneau = style !== 'tableau'; // le tableau blanc a déjà son propre fond
  return (
    <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', top: 250, left: 90, right: 90, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 8, color: p.accent, marginBottom: 22}}>{etiquette ?? "POUR AUJOURD'HUI"}</div>
        <div style={{width: ligne, height: 3, background: p.accent, marginBottom: 30, borderRadius: 2}} />
        <div style={{fontFamily: SANS, fontWeight: 500, fontSize: texte.length > 90 ? 44 : 52, lineHeight: 1.3, color: p.texte, textAlign: 'center',
          transform: `translateY(${interpolate(f, [0, 20], [25, 0], {extrapolateRight: 'clamp'})}px)`, textShadow: '0 3px 16px rgba(0,0,0,0.6)'}}>
          {texte}
        </div>
      </div>
      <div style={{position: 'absolute', top: 640, left: 80, width: 920, height: 720}}>
        {panneau ? <div style={{position: 'absolute', inset: -20, borderRadius: 40, background: 'linear-gradient(180deg, rgba(5,8,20,0.62), rgba(5,8,20,0.5))', border: '1px solid rgba(255,255,255,0.08)'}} /> : null}
        <Narration style={style} etapes={etapes} couleur={p.accent} duree={duree} piste={piste} titre={texte} />
      </div>
    </AbsoluteFill>
  );
};

const Cta: React.FC<{compte: string; p: Palette; duree: number; mot?: string; sous?: string; abonnement?: boolean}> = ({compte, p, duree, mot = 'Amen', sous = "et partage à quelqu'un qui en a besoin", abonnement = true}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = useFondu(duree, 12, 1);
  const s = spring({frame: f - 8, fps, config: {damping: 10}});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: 100, opacity: o}}>
      {mot.length > 22 ? (
        // phrase entière (« Sa fidélité est grande dans ma vie. Amen ») : « Écris » au-dessus, la phrase sur plusieurs lignes
        <div style={{fontFamily: SERIF, fontWeight: 600, color: p.texte, textAlign: 'center', lineHeight: 1.25}}>
          <div style={{fontSize: 58, marginBottom: 18}}>Écris</div>
          <div style={{fontSize: mot.length > 38 ? 64 : 70, color: p.accent, fontStyle: 'italic'}}>«&nbsp;{mot}&nbsp;»</div>
        </div>
      ) : (
        <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: (mot.length > 16 ? 60 : mot.length > 11 ? 68 : mot.length > 6 ? 76 : 92) * (sous ? 1 : 1.15), color: p.texte, textAlign: 'center', lineHeight: 1.2}}>
          Écris <span style={{color: p.accent, fontStyle: 'italic', whiteSpace: 'nowrap'}}>«&nbsp;{mot}&nbsp;»</span>
        </div>
      )}
      <div style={{
        fontFamily: SANS, fontSize: 48, color: p.texte, opacity: 0.85, marginTop: 40, textAlign: 'center',
        transform: `scale(${s})`,
      }}>
        {sous}
      </div>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 44, color: p.texte, marginTop: 80, textAlign: 'center', opacity: interpolate(f, [30, 45], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
        {abonnement ? '🔔 Abonne-toi pour ton verset chaque jour' : null}
      </div>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 38, color: p.accent, marginTop: 30, letterSpacing: 2}}>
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
      document.fonts.load('700 60px "Caveat"'),
      document.fonts.load('800 60px Inter'),
    ]).then(() => continueRender(handle)).catch(() => continueRender(handle));
  }, [handle]);

  const p = getPalette(props.palette);
  const enc = props.encouragement?.length ? props.encouragement : null;
  const t = calculerVideo(props);
  const voix = props.voix;
  const volumeMusique = voix ? 0.09 : 0.35; // fond plus discret (demande du 13/12)
  const graine = props.reference;
  return (
    <AbsoluteFill>
      {/* Scène illustrée différente chaque jour (paysage + élément lié au verset) ; « fond: classique » garde l'ancien fond */}
      {props.photos?.length
        ? <FondPhotos photos={props.photos} plans={[0, t.debutVerset, t.debutApplication, t.debutCta]} voile={p.fond2} teinte={p.accent} />
        : props.fond === 'classique'
        ? <Fond palette={p} graine={graine} style="particules" />
        : <SceneIllustree texte={`${props.texte} ${props.mot}`} graine={`${props.reference}-${props.fond}-${props.animation}`} plans={[0, t.debutVerset, t.debutApplication, t.debutCta]} moment={props.moment} />}
      {props.musique ? <Audio src={staticFile(props.musique)} volume={(f) =>
        interpolate(f, [0, 30, t.total - 45, t.total], [0, volumeMusique, volumeMusique, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /> : null}
      <Sequence durationInFrames={t.dureeAccroche}>
        <Accroche question={props.question} p={p} duree={t.dureeAccroche} />
        {voix ? <Sequence from={2}><Audio src={staticFile(voix.accroche.src)} /></Sequence> : null}
      </Sequence>
      <Sequence from={t.debutVerset} durationInFrames={t.debutApplication - t.debutVerset}>
        <Verset props={props} p={p} duree={t.debutApplication - t.debutVerset} t={t} />
        {voix ? <Sequence from={t.debutReference}><Audio src={staticFile(voix.reference.src)} /></Sequence> : null}
        {voix ? <Sequence from={t.debutMots}><Audio src={staticFile(voix.verset.src)} /></Sequence> : null}
      </Sequence>
      <Sequence from={t.debutApplication} durationInFrames={t.dureeApplication}>
        {enc ? <Encouragement phrases={enc} p={p} duree={t.dureeApplication} piste={voix?.application} etiquette={props.etiquette} reference={props.reference} />
        : <Application texte={props.application} p={p} duree={t.dureeApplication} piste={voix?.application} etiquette={props.etiquette}
          etapes={etapesVerset(props.question, props.texte, props.application, props.mot)}
          style={(props.narration as StyleNarration | undefined) ?? STYLES_NARRATION[Math.floor(random(`${graine}-${props.fond}-${props.animation}-style`) * STYLES_NARRATION.length) % STYLES_NARRATION.length]} />}
        {voix ? <Sequence from={MARGE_VOIX}><Audio src={staticFile(voix.application.src)} /></Sequence> : null}
      </Sequence>
      <Sequence from={t.debutCta} durationInFrames={t.dureeCta}>
        <Cta compte={props.compte} p={p} duree={t.dureeCta} mot={props.ctaMot} sous={props.ctaSous} abonnement={props.abonnement} />
        {voix ? <Sequence from={MARGE_VOIX}><Audio src={staticFile(voix.cta.src)} /></Sequence> : null}
      </Sequence>
    </AbsoluteFill>
  );
};
