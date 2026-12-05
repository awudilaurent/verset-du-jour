// « La carte du jour » (15 h) : une image apaisante, sans voix, en musique douce.
// Le verset en grand (les mots apparaissent doucement, le mot-clé s'illumine), la référence, puis une courte méditation.
import React from 'react';
import {AbsoluteFill, Audio, interpolate, interpolateColors, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/600-italic.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import {SceneIllustree} from './Scene';
import {getPalette} from './palettes';
import {decoupe} from './timing';

export const DUREE_CARTE = 315; // 10,5 s
export const IMAGE_CARTE = 290; // image fixe (1080×1350) : prise quand tout est affiché
const SERIF = '"Playfair Display", serif';
const SANS = 'Inter, sans-serif';
const normaliser = (m: string) => m.toLowerCase().replace(/[^\p{L}'’-]/gu, '').replace(/^(qu|[cdjlmnst])['’]/, '');

export type CarteProps = {reference: string; texte: string; mot: string; meditation: string; palette: string; compte: string; musique: string | null};

export const CarteVideo: React.FC<CarteProps> = ({reference, texte, mot, meditation, palette, compte, musique}) => {
  const f = useCurrentFrame();
  const {fps, durationInFrames, height} = useVideoConfig();
  const image = height < 1500; // publication en image fixe : mise en page plus compacte
  const p = getPalette(palette);
  const mots = decoupe(texte);
  const cle = normaliser(mot);
  const pas = Math.max(2, Math.min(5, 110 / mots.length));
  const finMots = 20 + mots.length * pas;
  const lueur = interpolate(f, [finMots, finMots + 25], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const taille = (mots.length <= 12 ? 78 : mots.length <= 22 ? 66 : mots.length <= 32 ? 56 : 48) * (image ? 0.88 : 1);
  const meditationArrive = interpolate(f, [finMots + 20, finMots + 45], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const sortie = image ? 1 : interpolate(f, [durationInFrames - 15, durationInFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <SceneIllustree texte={`${texte} ${mot}`} graine={`${reference}-carte`} plans={[0]} moment="crepuscule" />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,8,20,0.25) 0%, rgba(5,8,20,0.55) 45%, rgba(5,8,20,0.35) 100%)'}} />
      {musique ? <Audio src={staticFile(musique)} volume={(x) => interpolate(x, [0, 20, durationInFrames - 30, durationInFrames], [0, 0.85, 0.85, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /> : null}
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 90px', opacity: sortie}}>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 8, color: p.accent, marginBottom: 50, opacity: interpolate(f, [0, 15], [0, 1], {extrapolateRight: 'clamp'})}}>
          UNE PAROLE POUR TOI
        </div>
        <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: taille, lineHeight: 1.3, color: p.texte, textAlign: 'center', textShadow: '0 4px 30px rgba(0,0,0,0.6)'}}>
          {mots.map((m, i) => {
            const a = spring({frame: f - (20 + i * pas), fps, config: {damping: 18, mass: 0.6}});
            const estCle = normaliser(m) === cle;
            return (
              <span key={i} style={{display: 'inline-block', marginRight: '0.26em', opacity: a, transform: `translateY(${(1 - a) * 24}px)`, filter: `blur(${(1 - a) * 6}px)`,
                color: estCle ? interpolateColors(lueur, [0, 1], [p.texte, p.accent]) : p.texte, fontStyle: estCle && lueur > 0.3 ? 'italic' : 'normal',
                textShadow: estCle ? `0 0 ${16 + 30 * lueur}px ${p.accent}` : undefined}}>{m}</span>
            );
          })}
        </div>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 4, color: p.accent, marginTop: 40, opacity: interpolate(f, [finMots - 10, finMots + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          {reference.toUpperCase()}
        </div>
        <div style={{width: 200 * meditationArrive, height: 3, background: p.accent, borderRadius: 2, margin: image ? '36px 0 28px' : '50px 0 40px'}} />
        <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: image ? 40 : 46, lineHeight: 1.35, color: p.texte, textAlign: 'center', opacity: meditationArrive,
          transform: `translateY(${(1 - meditationArrive) * 20}px)`, textShadow: '0 3px 20px rgba(0,0,0,0.6)'}}>{meditation}</div>
        <div style={{position: 'absolute', bottom: image ? 60 : 210, fontFamily: SANS, fontWeight: 600, fontSize: image ? 30 : 34, color: p.accent, opacity: image ? 1 : interpolate(f, [durationInFrames - 80, durationInFrames - 60], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          Écris « Amen » · {compte}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
