import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/600-italic.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/800.css';
import '@fontsource/caveat/700.css';
import React from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, interpolate, Sequence, staticFile} from 'remotion';
import {clamp, StyleProps} from './commun';
import {Enfant} from './Enfant';
import {Personnage} from './Personnage';
import {VraiFaux} from './VraiFaux';
import {Message} from './Message';
import {Souffle} from './Souffle';
import {Devinette} from './Devinette';
import {Chemins} from './Chemins';
import {Objet} from './Objet';
import {UnMot} from './UnMot';
import {Sortir} from './Sortir';
import {Lettre} from './Lettre';
import {Contexte} from './Contexte';
import {Chiffre} from './Chiffre';
import {Merci} from './Merci';
import {Defi} from './Defi';

// Un style = un univers complet. Pour en ajouter un : un fichier, et une ligne ici.
const STYLES: Record<string, React.FC<StyleProps>> = {'vrai-faux': VraiFaux, personnage: Personnage, enfant: Enfant, message: Message, souffle: Souffle, devinette: Devinette, chemins: Chemins, objet: Objet, mot: UnMot, sortir: Sortir, lettre: Lettre, contexte: Contexte, chiffre: Chiffre, merci: Merci, defi: Defi};

export const StyleVideo: React.FC<StyleProps> = (p) => {
  const [h] = React.useState(() => delayRender('polices'));
  React.useEffect(() => {
    Promise.all(['600 80px "Playfair Display"', 'italic 600 80px "Playfair Display"', '600 40px Inter', '800 40px Inter', '700 80px Caveat'].map((x) => document.fonts.load(x))).finally(() => continueRender(h));
  }, [h]);
  const S = STYLES[p.style];
  if (!S) return <AbsoluteFill />;
  return (
    <AbsoluteFill>
      <S {...p} />
      {p.lignes.filter((l) => l.audio).map((l) => <Sequence key={l.audio} from={l.debut + l.avant} durationInFrames={l.duree}><Audio src={staticFile(l.audio!)} /></Sequence>)}
      {p.musique ? <Audio src={staticFile(p.musique)} volume={(x) => interpolate(x, [0, 25, p.total - 40, p.total], [0, p.volume ?? 0.1, p.volume ?? 0.1, 0], clamp)} /> : null}
    </AbsoluteFill>
  );
};
