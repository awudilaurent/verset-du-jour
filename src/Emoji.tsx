// Émojis animés (Lottie) : « Noto Animated Emoji » de Google, licence CC BY 4.0
// (https://googlefonts.github.io/noto-emoji-animation/). Fichiers dans public/lottie/<nom>.json.
import {Lottie, LottieAnimationData} from '@remotion/lottie';
import React from 'react';
import {cancelRender, continueRender, delayRender, spring, staticFile, useCurrentFrame} from 'remotion';

export type NomEmoji = 'colombe' | 'arcenciel' | 'prie' | 'coeur' | 'etincelles' | 'plante' | 'feuille' | 'vague' | 'pluie' | 'etoile' | 'mains';

const cache = new Map<string, Promise<LottieAnimationData>>();
const charger = (nom: string) => {
  if (!cache.has(nom)) cache.set(nom, fetch(staticFile(`lottie/${nom}.json`)).then((r) => r.json()));
  return cache.get(nom)!;
};

export const Emoji: React.FC<{nom: NomEmoji; taille: number; depart?: number}> = ({nom, taille, depart = 0}) => {
  const frame = useCurrentFrame();
  const [data, setData] = React.useState<LottieAnimationData | null>(null);
  const [handle] = React.useState(() => delayRender(`emoji ${nom}`));
  React.useEffect(() => {
    charger(nom).then((d) => { setData(d); continueRender(handle); }).catch((e) => cancelRender(e));
  }, [nom, handle]);
  const e = spring({frame: frame - depart, fps: 30, config: {damping: 10, stiffness: 140, mass: 0.7}});
  if (!data) return null;
  return (
    <div style={{width: taille, height: taille, transform: `scale(${e})`, opacity: frame < depart ? 0 : 1}}>
      <Lottie animationData={data} loop style={{width: '100%', height: '100%'}} />
    </div>
  );
};
