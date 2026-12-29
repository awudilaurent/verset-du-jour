import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {clamp, enCours, Ligne, Mots, StyleProps, surgit, va} from './commun';

// Style « Le message » : une conversation du soir entre deux amis (une histoire, pas une vraie capture d'écran).
const SANS = 'Inter, sans-serif', SERIF = '"Playfair Display", serif';
const AMI = '#2b3357', MOI = '#6c5ce7', OR = '#ffd08a', BLANC = '#f5f3ff';

const Points: React.FC<{f: number; moi: boolean}> = ({f, moi}) => (
  <div style={{alignSelf: moi ? 'flex-end' : 'flex-start', background: moi ? MOI : AMI, borderRadius: 44, padding: '34px 44px', display: 'flex', gap: 16, marginTop: 26}}>
    {[0, 1, 2].map((n) => <div key={n} style={{width: 20, height: 20, borderRadius: 10, background: BLANC, opacity: 0.35 + 0.65 * Math.max(0, Math.sin(f / 4 - n * 0.9))}} />)}
  </div>
);
const Bulle: React.FC<{l: Ligne; f: number; reference: string}> = ({l, f, reference}) => {
  const moi = l.qui === 'henri', a = surgit(f, l.debut + l.avant - 4, 10), v = l.k === 'verset';
  return (
    <div style={{alignSelf: moi ? 'flex-end' : 'flex-start', maxWidth: v ? 860 : 740, marginTop: 26, transform: `scale(${a})`, transformOrigin: moi ? '100% 100%' : '0% 100%', opacity: Math.min(1, a),
      background: v ? 'linear-gradient(150deg, #3a2a63, #7a4a6a)' : moi ? MOI : AMI, color: BLANC, borderRadius: 46, borderBottomRightRadius: moi ? 12 : 46, borderBottomLeftRadius: moi ? 46 : 12,
      padding: v ? '48px 52px 40px' : '30px 44px 34px', border: v ? `3px solid ${OR}66` : 'none', boxShadow: v ? `0 0 70px ${OR}33` : 'none'}}>
      {v ? <><Mots l={l} doux={0.14} fort={/^(lui-?même|lui|soucis)$/i} couleur={OR} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 68, lineHeight: 1.28, textAlign: 'left'}} />
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 4, color: OR, marginTop: 28}}>{reference.toUpperCase()}</div></>
        : <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 56, lineHeight: 1.25}}>{l.texte}</div>}
    </div>
  );
};

export const Message: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], suiv = lignes[i + 1];
  const fin = l.k === 'envoi' || l.k === 'confie', aF = fin ? va(f, l.debut, l.debut + 16) : 0;
  const chat = lignes.filter((x) => (x.k === 'msg' || x.k === 'verset') && f >= x.debut + x.avant - 4);
  const ecrit = suiv && (suiv.k === 'msg' || suiv.k === 'verset') && f > l.debut + l.avant + l.parle + 5 && l.duree - l.avant - l.parle > 14;
  const tape = "Seigneur, je te confie…", n = Math.round(interpolate(f, [l.debut + 20, l.debut + 20 + tape.length * 3], [0, tape.length], clamp));
  return (
    <AbsoluteFill style={{background: 'linear-gradient(170deg, #0b1024 0%, #17142f 55%, #241637 100%)', overflow: 'hidden', color: BLANC, fontFamily: SANS}}>
      <AbsoluteFill style={{opacity: 1 - aF * 0.94, transform: `scale(${1 - aF * 0.05})`, filter: aF ? `blur(${aF * 9}px)` : undefined}}>
        <div style={{position: 'absolute', top: 150, width: '100%', textAlign: 'center', fontWeight: 600, fontSize: 128, letterSpacing: 2, color: '#ffffffd9'}}>23:47</div>
        <div style={{position: 'absolute', top: 330, left: 60, right: 60, display: 'flex', alignItems: 'center', gap: 28, borderBottom: '2px solid #ffffff1f', paddingBottom: 28}}>
          <div style={{width: 100, height: 100, borderRadius: 50, background: 'linear-gradient(140deg, #ff9d8a, #b35c9e)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 52}}>S</div>
          <div><div style={{fontWeight: 800, fontSize: 50}}>Sarah</div><div style={{fontWeight: 600, fontSize: 32, color: '#9fe3b4', marginTop: 4}}>en ligne</div></div>
        </div>
        <div style={{position: 'absolute', top: 480, bottom: 400, left: 60, right: 60, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', maskImage: 'linear-gradient(180deg, transparent 0, black 90px)', WebkitMaskImage: 'linear-gradient(180deg, transparent 0, black 90px)'}}>
          {chat.map((x) => <Bulle key={x.debut} l={x} f={f} reference={reference} />)}
          {ecrit ? <Points f={f} moi={suiv.qui === 'henri'} /> : null}
        </div>
      </AbsoluteFill>
      {l.k === 'envoi' ? <AbsoluteFill style={{opacity: aF}}>
        <div style={{position: 'absolute', top: 470, left: 90, right: 90, textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 112, lineHeight: 1.16}}>À qui vas-tu <span style={{color: OR}}>l'envoyer</span> ce soir ?</div>
        <div style={{position: 'absolute', top: 960, left: 110, right: 110, display: 'flex', flexDirection: 'column', gap: 30}}>
          {['Une amie', 'Ton frère', "Quelqu'un au travail"].map((t, k) => <div key={t} style={{background: AMI, borderRadius: 40, padding: '28px 36px', display: 'flex', alignItems: 'center', gap: 28, fontWeight: 600, fontSize: 50, transform: `translateX(${(1 - va(f, l.debut + 14 + k * 9, l.debut + 32 + k * 9)) * 900}px)`}}>
            <div style={{width: 84, height: 84, borderRadius: 42, background: ['#ff9d8a', '#7fc8ff', '#9fe3b4'][k]}} /><div style={{flex: 1}}>{t}</div>
            <svg width="62" height="62" viewBox="0 0 62 62"><path d="M4 8 L58 31 L4 54 L14 31 Z" fill={OR} opacity={0.5 + 0.5 * Math.sin(f / 8 - k)} /></svg></div>)}
        </div>
      </AbsoluteFill> : null}
      {l.k === 'confie' ? <AbsoluteFill style={{opacity: aF}}>
        <div style={{position: 'absolute', top: 430, left: 90, right: 90, textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 104, lineHeight: 1.18}}>Qu'est-ce qui tourne<br />dans <span style={{color: OR}}>ta tête</span> ?</div>
        <div style={{position: 'absolute', top: 860, left: 70, right: 70, background: '#ffffff14', border: `3px solid ${OR}88`, borderRadius: 54, padding: '46px 50px', minHeight: 200, fontWeight: 600, fontSize: 58, lineHeight: 1.35}}>
          {tape.slice(0, n)}<span style={{display: 'inline-block', width: 6, height: 58, background: OR, marginLeft: 8, verticalAlign: 'middle', opacity: Math.floor(f / 14) % 2 ? 0 : 1}} />
        </div>
        <div style={{position: 'absolute', top: 1190, width: '100%', textAlign: 'center', fontWeight: 600, fontSize: 46, color: '#d9d2f5', opacity: va(f, l.debut + l.avant + l.parle - 20, l.debut + l.avant + l.parle)}}>Un seul mot suffit</div>
      </AbsoluteFill> : null}
    </AbsoluteFill>
  );
};
