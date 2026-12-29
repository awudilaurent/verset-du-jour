import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {clamp, ligne, Mots, StyleProps, surgit, va} from './commun';

// Style « Vrai ou faux ? » : papier clair, encre, tampon rouge et surligneur. Aucune photo, rien du décor habituel.
const PAPIER = '#f4ecdc', ENCRE = '#231a14', ROUGE = '#c63d2b', VERT = '#2f7a4d', GRIS = '#8d8071', JAUNE = '#ffd84d';
const SERIF = '"Playfair Display", serif', SANS = 'Inter, sans-serif';

const Papier: React.FC = () => (
  <AbsoluteFill style={{background: PAPIER}}>
    <svg width="1080" height="1920" style={{position: 'absolute', opacity: 0.35}}>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.36  0 0 0 0 0.25  0 0 0 0.35 0" /></filter>
      <rect width="1080" height="1920" filter="url(#grain)" />
    </svg>
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 42%, transparent 45%, rgba(120,85,40,0.22) 100%)'}} />
  </AbsoluteFill>
);

const Bouton: React.FC<{t: string; c: string; a: number; plein: number; efface: number}> = ({t, c, a, plein, efface}) => (
  <div style={{width: 390, height: 190, borderRadius: 34, border: `7px solid ${c}`, position: 'relative', overflow: 'hidden', transform: `scale(${a * (1 + plein * 0.06)})`, opacity: 1 - efface * 0.72,
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 78, letterSpacing: 3, color: plein > 0.5 ? PAPIER : c}}>
    <div style={{position: 'absolute', inset: 0, background: c, transform: `scaleX(${plein})`, transformOrigin: 'left', zIndex: 0}} />
    <span style={{position: 'relative'}}>{t}</span>
  </div>
);

// Quelqu'un pousse un rocher en montée ; puis une grande lumière se lève derrière lui et le rocher avance
const Rocher: React.FC<{f: number; aide: number}> = ({f, aide}) => {
  const peine = Math.sin(f / 5) * 5 * (1 - aide);
  const x = 300 + aide * 210 + peine, y = 560 - (x - 300) * 0.42;
  const marche = Math.sin(f / 4) * 16 * (0.35 + aide * 0.65);
  return (
    <svg width="920" height="760" viewBox="0 0 920 760">
      <defs><radialGradient id="lum"><stop offset="0" stopColor="#ffcf52" stopOpacity="0.95" /><stop offset="0.45" stopColor="#ffd97a" stopOpacity="0.5" /><stop offset="1" stopColor="#ffd97a" stopOpacity="0" /></radialGradient></defs>
      <circle cx={x - 70} cy={y - 70} r={aide * 400} fill="url(#lum)" />
      <path d="M0 700 L920 312 L920 760 L0 760 Z" fill={ENCRE} />
      <g transform={`translate(${x + 128} ${y - 86}) rotate(${(x - 300) * 0.9})`}>
        <path d="M-108 6 C-104 -66 -48 -108 14 -104 C78 -98 112 -46 106 14 C98 76 46 108 -14 104 C-72 98 -112 62 -108 6 Z" fill="#6d5f51" />
        <path d="M-50 -44 l34 22 l-12 40 M30 -64 l-10 34 l34 26 M-24 56 l40 -14" stroke="#4d4238" strokeWidth="7" fill="none" strokeLinecap="round" />
      </g>
      <g transform={`translate(${x} ${y})`} stroke={ENCRE} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={`M-66 -52 L${-92 + marche} 0 L${-118 + marche} 42`} strokeWidth="25" />
        <path d={`M-66 -52 L${-44 - marche} -10 L${-74 - marche} 28`} strokeWidth="25" />
        <path d="M-66 -52 L-14 -150" strokeWidth="44" />
        <path d="M-14 -146 L44 -120 M-22 -126 L36 -84" strokeWidth="20" />
        <circle cx="8" cy="-194" r="31" fill={ENCRE} stroke="none" />
      </g>
    </svg>
  );
};

export const VraiFaux: React.FC<StyleProps> = ({lignes, reference, total}) => {
  const f = useCurrentFrame();
  const [phrase, choix, tampon, bible, verset, part, envoi] = ['phrase', 'choix', 'tampon', 'bible', 'verset', 'part', 'envoi'].map((k) => ligne(lignes, k));
  const monte = va(f, choix.debut - 4, choix.debut + 16);
  const reponse = tampon.debut + tampon.avant;
  const coup = interpolate(f, [reponse - 2, reponse + 5], [0, 1], clamp);
  const choc = f > reponse + 4 ? Math.max(0, 1 - (f - reponse - 4) / 12) : 0;
  const page = va(f, bible.debut - 6, bible.debut + 18); // la page se tourne
  const sort = va(f, part.debut - 6, part.debut + 14);
  const finChoix = choix.debut + choix.duree, attente = choix.debut + choix.avant + choix.parle;
  const compte = interpolate(f, [attente, finChoix], [1, 0], clamp);
  const aide = va(f, part.debut + part.parle * 0.55, part.debut + part.parle * 0.95);
  const fin = va(f, envoi.debut - 4, envoi.debut + 16);
  const surligne = verset.mots;
  return (
    <AbsoluteFill style={{color: ENCRE, overflow: 'hidden'}}>
      <Papier />
      {page < 1 ? (
        <AbsoluteFill style={{transform: `translate(${Math.sin(f * 2.4) * choc * 14}px, ${Math.cos(f * 3.1) * choc * 14}px) translateX(${-page * 1180}px) rotate(${-page * 9}deg)`}}>
          <div style={{position: 'absolute', top: 300, width: '100%', textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 36, letterSpacing: 7, color: GRIS, opacity: va(f, 0, 10)}}>TU CONNAIS CETTE PHRASE ?</div>
          <div style={{position: 'absolute', left: 80, right: 80, top: 620 - monte * 190, height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 - monte * 0.14})`}}>
            <Mots l={phrase} guillemets doux={0.12} style={{fontFamily: SERIF, fontWeight: 600, fontStyle: 'italic', fontSize: 124, lineHeight: 1.16}} />
          </div>
          <div style={{position: 'absolute', top: 905, width: '100%', textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 48, opacity: monte}}>Est-ce que c'est dans la Bible ?</div>
          <div style={{position: 'absolute', top: 1040, width: '100%', display: 'flex', gap: 46, justifyContent: 'center'}}>
            <Bouton t="VRAI" c={VERT} a={surgit(f, choix.debut + 14)} plein={0} efface={coup} />
            <Bouton t="FAUX" c={ROUGE} a={surgit(f, choix.debut + 20)} plein={coup} efface={0} />
          </div>
          <div style={{position: 'absolute', top: 1310, left: 200, right: 200, height: 14, borderRadius: 7, background: '#dccfb8', opacity: f > attente - 6 && f < finChoix + 4 ? 1 : 0, overflow: 'hidden'}}>
            <div style={{height: '100%', width: `${compte * 100}%`, background: ENCRE, borderRadius: 7}} />
          </div>
          {f >= reponse - 2 ? <div style={{position: 'absolute', top: 440, width: '100%', display: 'flex', justifyContent: 'center', opacity: coup}}>
            <div style={{transform: `rotate(-13deg) scale(${3.2 - 2.2 * coup})`, border: `16px solid ${ROUGE}`, borderRadius: 26, padding: '4px 62px 14px', fontFamily: SANS, fontWeight: 800, fontSize: 210, letterSpacing: 8, color: ROUGE, mixBlendMode: 'multiply'}}>FAUX</div>
          </div> : null}
          <div style={{position: 'absolute', top: 1330, width: '100%', textAlign: 'center', opacity: va(f, reponse + 26, reponse + 40), fontFamily: SERIF, fontWeight: 600, fontSize: 56, lineHeight: 1.3}}>
            C'est dans une fable<br />de <span style={{color: ROUGE}}>La Fontaine</span>
          </div>
        </AbsoluteFill>
      ) : null}

      {page > 0 && sort < 1 ? (
        <AbsoluteFill style={{opacity: page * (1 - sort), transform: `translateX(${(1 - page) * 900}px) translateY(${-sort * 120}px)`}}>
          <div style={{position: 'absolute', left: 70, right: 70, top: 330, bottom: 420, background: '#fffdf6', borderRadius: 14, boxShadow: '0 30px 80px rgba(80,55,20,0.35)', overflow: 'hidden'}}>
            <div style={{position: 'absolute', top: 66, width: '100%', textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 62}}>{reference.split(':')[0]}</div>
            <div style={{position: 'absolute', top: 160, left: '50%', width: 180, height: 4, marginLeft: -90, background: ROUGE}} />
            {[230, 276, 322].map((y, i) => <div key={y} style={{position: 'absolute', top: y, left: 70, width: [800, 760, 520][i], height: 16, borderRadius: 8, background: '#e7dfd0'}} />)}
            <div style={{position: 'absolute', top: 390, left: 70, right: 60, fontFamily: SERIF, fontWeight: 600, fontSize: 88, lineHeight: 1.38}}>
              <span style={{color: ROUGE, fontSize: 50, verticalAlign: 'super', marginRight: 14}}>{reference.split(':')[1]}</span>
              {surligne.map((x, i) => {
                const g = f - verset.debut - verset.avant, o = interpolate(g, [x.t - 3, x.t + 6], [0, 1], clamp);
                const jaune = i < 6 ? interpolate(f, [verset.debut + verset.avant + verset.parle + i * 3, verset.debut + verset.avant + verset.parle + 8 + i * 3], [0, 100], clamp) : 0;
                return <React.Fragment key={i}><span style={{opacity: 0.1 + 0.9 * o, padding: '0 6px', margin: '0 -6px', background: `linear-gradient(90deg, ${JAUNE} ${jaune}%, transparent ${jaune}%)`}}>{x.m}</span>{' '}</React.Fragment>;
              })}
            </div>
            {[930, 976, 1022, 1068].map((y, i) => <div key={y} style={{position: 'absolute', top: y, left: 70, width: [780, 800, 740, 430][i], height: 16, borderRadius: 8, background: '#e7dfd0'}} />)}
          </div>
        </AbsoluteFill>
      ) : null}

      {sort > 0 && fin < 1 ? (
        <AbsoluteFill style={{opacity: sort * (1 - fin)}}>
          <div style={{position: 'absolute', top: 340, left: 80, right: 80}}><Mots l={part} doux={0.1} fort={/^(aide|droit)$/i} couleur={ROUGE} style={{fontFamily: SERIF, fontWeight: 600, fontSize: 72, lineHeight: 1.28}} /></div>
          <div style={{position: 'absolute', left: 80, top: 810}}><Rocher f={f} aide={aide} /></div>
        </AbsoluteFill>
      ) : null}

      {fin > 0 ? (
        <AbsoluteFill style={{opacity: fin}}>
          <div style={{position: 'absolute', top: 400, left: 110, right: 110, textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 88, lineHeight: 1.28}}>
            « Le secours me vient de <span style={{background: JAUNE, padding: '0 10px'}}>l'Éternel</span> »
            <div style={{fontFamily: SANS, fontSize: 38, letterSpacing: 4, color: GRIS, marginTop: 34}}>{reference.toUpperCase()}</div>
          </div>
          <div style={{position: 'absolute', top: 980, width: '100%', display: 'flex', justifyContent: 'center', transform: `translate(${va(f, total - 40, total - 8) * 700}px, ${-va(f, total - 40, total - 8) * 300}px)`}}>
            <svg width="300" height="210" viewBox="0 0 300 210" style={{transform: `rotate(${Math.sin(f / 9) * 4}deg)`}}><rect x="8" y="8" width="284" height="194" rx="16" fill="#fffdf6" stroke={ENCRE} strokeWidth="9" /><path d="M14 18 L150 122 L286 18" fill="none" stroke={ENCRE} strokeWidth="9" strokeLinejoin="round" /><path d="M150 176 c-34 -24 -50 -40 -34 -58 c12 -12 28 -6 34 8 c6 -14 22 -20 34 -8 c16 18 0 34 -34 58 z" fill={ROUGE} /></svg>
          </div>
          <div style={{position: 'absolute', top: 1270, left: 120, right: 120, textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 54, lineHeight: 1.35}}>Envoie-le à quelqu'un<br />qui porte tout, sans rien dire.</div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
