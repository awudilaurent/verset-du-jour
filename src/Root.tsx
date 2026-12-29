import React from 'react';
import {Composition} from 'remotion';
import versets from '../data/versets.json';
import {VersetProps, VersetVideo} from './VersetVideo';
import {calculer, calculerVideo, FPS} from './timing';
import {BanniereVerset, LogoVerset} from './Marque';
import {CarteVideo, DUREE_CARTE} from './Carte';
import cartes from '../data/carte.json';
import {VersetLong} from './VersetLong';
import {StyleVideo} from './styles';

const exemple: VersetProps = {...versets[2], compte: '@versetdujour', musique: null, voix: null};

export const Root: React.FC = () => (
  <>
  <Composition id="Logo" component={LogoVerset} width={800} height={800} fps={FPS} durationInFrames={1} />
  <Composition id="Banniere" component={BanniereVerset} width={2048} height={1152} fps={FPS} durationInFrames={1} />
  <Composition id="CarteImage" component={CarteVideo} width={1080} height={1350} fps={FPS} durationInFrames={DUREE_CARTE}
    defaultProps={{...cartes[0], compte: '@versetdujourtg', musique: null}} />
  <Composition id="Carte" component={CarteVideo} width={1080} height={1920} fps={FPS} durationInFrames={DUREE_CARTE}
    defaultProps={{...cartes[0], compte: '@versetdujourtg', musique: null}} />
  <Composition id="VersetLong" component={VersetLong as any} width={1920} height={1080} fps={FPS} durationInFrames={300}
    defaultProps={{plans: [], sections: [], musique: null, compte: '@versetdujourtg', total: 300}}
    calculateMetadata={({props}: any) => ({durationInFrames: Math.max(30, props.total)})} />
  <Composition id="Style" component={StyleVideo as any} width={1080} height={1920} fps={FPS} durationInFrames={300}
    defaultProps={{style: '', reference: '', lignes: [], total: 300, musique: null}}
    calculateMetadata={({props}: any) => ({durationInFrames: Math.max(30, props.total)})} />
  <Composition
    id="Verset"
    component={VersetVideo}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={calculer(exemple.texte).total}
    defaultProps={exemple}
    calculateMetadata={({props}) => ({durationInFrames: calculerVideo(props).total})}
  />
  </>
);
