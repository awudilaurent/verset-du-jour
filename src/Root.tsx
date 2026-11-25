import React from 'react';
import {Composition} from 'remotion';
import versets from '../data/versets.json';
import {VersetProps, VersetVideo} from './VersetVideo';
import {calculer, FPS} from './timing';

const exemple: VersetProps = {...versets[2], compte: '@versetdujour', musique: null, voix: null};

export const Root: React.FC = () => (
  <Composition
    id="Verset"
    component={VersetVideo}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={calculer(exemple.texte).total}
    defaultProps={exemple}
    calculateMetadata={({props}) => ({durationInFrames: calculer(props.texte, props.voix).total})}
  />
);
