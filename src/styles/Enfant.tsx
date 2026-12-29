import '@fontsource/caveat/700.css';
import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {clamp, enCours, ligne, Ligne, Mots, quand, StyleProps, surgit, va} from './commun';

// Style « La question d'un enfant » : un dessin à la craie qui tremble un peu, comme fait à la main. Dialogue en bulles.
const CRAIE = '"Caveat", cursive';
const JAUNE = '#ffe08a', BLANC = '#f6f1e4', ROSE = '#ff9d8a', BLEU = '#9fc6ff', FOND = '#182145';
const trait = (c: string, w = 9) => ({stroke: c, strokeWidth: w, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round'} as const);

const Etoile: React.FC<{x: number; y: number; r: number; o: number}> = ({x, y, r, o}) => <path d={`M${x - r} ${y} L${x + r} ${y} M${x} ${y - r} L${x} ${y + r} M${x - r * 0.6} ${y - r * 0.6} L${x + r * 0.6} ${y + r * 0.6} M${x + r * 0.6} ${y - r * 0.6} L${x - r * 0.6} ${y + r * 0.6}`} {...trait(JAUNE, 5)} opacity={o} />;
const Lune: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M30 -84 C-46 -76 -84 -10 -52 46 C-24 94 46 98 82 54 C24 60 -14 10 30 -84 Z" {...trait(JAUNE)} fill="#ffe08a33" /></g>;

const Chambre: React.FC<{f: number; dort: number; parle: string; lampe: number; ronfle?: boolean}> = ({f, dort, parle, lampe, ronfle}) => {
  const bouche = (q: string) => (parle === q ? 7 + 9 * Math.abs(Math.sin(f / 2.6)) : 3);
  const cligne = f % 97 < 5 ? 1 : 0;
  return (
    <g>
      <circle cx="898" cy="1080" r="640" fill="url(#lueur)" opacity={0.75 * lampe} />
      {/* fenêtre */}
      <g transform="translate(0 34)"><rect x="120" y="640" width="330" height="360" rx="10" {...trait(BLANC)} fill="#0d1530" /><path d="M285 640 V1000 M120 820 H450" {...trait(BLANC, 7)} />
      <Lune x={360} y={735} s={0.62} /><Etoile x={190} y={720} r={15} o={0.9} /><Etoile x={210} y={910} r={12} o={0.8} /><Etoile x={385} y={920} r={14} o={0.9} /></g>
      {/* lampe */}
      <path d="M836 1120 L960 1120 L924 1010 L872 1010 Z M898 1120 V1236 M856 1240 H940" {...trait(JAUNE)} fill={lampe > 0.5 ? '#ffe08a66' : 'none'} />
      <path d="M800 1244 H1010 V1500" {...trait(BLANC)} />
      {/* sol : tapis, ballon, nounours et cubes */}
      <path d="M40 1552 H1040" {...trait(BLANC, 7)} />
      <path d="M300 1660 C300 1600 780 1600 780 1660 C780 1722 300 1722 300 1660 Z" {...trait(ROSE, 7)} strokeDasharray="30 18" />
      <g transform="translate(170 1640)"><circle cx="0" cy="0" r="52" {...trait(BLEU)} fill="#9fc6ff2e" /><path d="M-50 -12 C-20 14 20 14 50 -12 M-6 -52 C-24 -14 -24 18 -6 52" {...trait(BLEU, 6)} /></g>
      <g transform="translate(540 1620)"><circle cx="-32" cy="-86" r="16" {...trait(JAUNE, 7)} /><circle cx="32" cy="-86" r="16" {...trait(JAUNE, 7)} /><circle cx="0" cy="-58" r="42" {...trait(JAUNE, 8)} fill="#5a4a35" /><ellipse cx="0" cy="22" rx="46" ry="42" {...trait(JAUNE, 8)} fill="#5a4a35" /><circle cx="-14" cy="-64" r="5" fill={BLANC} /><circle cx="14" cy="-64" r="5" fill={BLANC} /><path d="M-8 -44 q8 8 16 0" {...trait(BLANC, 5)} /></g>
      <path d="M850 1600 h84 v84 h-84 Z M902 1600 v-70 h70 v70 M892 1642 h0" {...trait('#9adfa6', 8)} />
      {/* lit */}
      <path d="M90 1180 V1540 M90 1450 H760 M760 1330 V1540" {...trait(ROSE, 12)} />
      <path d="M112 1330 C120 1270 250 1262 290 1300 C300 1340 280 1372 240 1374 C180 1380 120 1372 112 1330 Z" {...trait(BLANC)} fill="#f6f1e41f" />
      <path d="M250 1400 C330 1330 480 1330 600 1356 C700 1372 752 1392 752 1444 L112 1444 C130 1410 190 1392 250 1400 Z" {...trait(BLEU)} fill="#9fc6ff3d" />
      {[330, 440, 550, 650].map((x, n) => <circle key={x} cx={x} cy={1398 + (n % 2) * 14} r="9" fill={JAUNE} />)}
      {/* enfant */}
      <g transform={`rotate(${-dort * 12} 210 1330)`}>
        <circle cx="222" cy="1300" r="68" {...trait(BLANC)} fill="#7a5238" />
        {[...Array(9)].map((_, n) => <circle key={n} cx={160 + n * 15.5} cy={1262 - Math.sin((n / 8) * Math.PI) * 32} r="17" fill="#0a0d1c" stroke={BLANC} strokeWidth="4" />)}
        {dort > 0.5 || cligne ? <path d="M194 1300 q12 10 22 0 M236 1300 q12 10 22 0" {...trait(BLANC, 6)} /> : <><circle cx="206" cy="1298" r="8" fill={BLANC} /><circle cx="248" cy="1298" r="8" fill={BLANC} /></>}
        {parle === 'enfant' ? <ellipse cx="228" cy="1332" rx="13" ry={bouche('enfant')} fill="#3a0f14" stroke={BLANC} strokeWidth="5" /> : <path d="M210 1328 q18 16 36 0" {...trait(BLANC, 6)} />}
      </g>
      {/* papa, assis au bord du lit */}
      <g>
        <path d="M548 1448 C530 1300 560 1206 640 1196 C730 1200 752 1300 744 1448 Z" {...trait(ROSE)} fill="#ff9d8a40" />
        <path d="M584 1258 C520 1310 470 1348 420 1352" {...trait(ROSE, 20)} /><circle cx="410" cy="1354" r="17" fill="#6a4530" stroke={BLANC} strokeWidth="5" />
        <g transform={ronfle ? `rotate(${15 + Math.sin(f / 15) * 3} 640 1190)` : undefined}>
        <circle cx="636" cy="1112" r="78" {...trait(BLANC)} fill="#6a4530" />
        <path d="M560 1098 C566 1020 704 1014 712 1098 C680 1066 600 1064 560 1098 Z" fill="#0a0d1c" stroke={BLANC} strokeWidth="6" />
        <path d="M582 1146 C590 1196 676 1200 692 1142" {...trait('#0a0d1c', 15)} />
        {ronfle || (f + 40) % 113 < 5 ? <path d="M596 1112 q12 8 22 0 M644 1112 q12 8 22 0" {...trait(BLANC, 6)} /> : <><circle cx="606" cy="1112" r="8" fill={BLANC} /><circle cx="652" cy="1112" r="8" fill={BLANC} /></>}
        {parle === 'henri' ? <ellipse cx="628" cy="1150" rx="15" ry={bouche('henri')} fill="#3a0f14" stroke={BLANC} strokeWidth="5" /> : ronfle ? <ellipse cx="628" cy="1150" rx="12" ry={7 + 5 * Math.sin(f / 15)} fill="#3a0f14" stroke={BLANC} strokeWidth="5" /> : <path d="M606 1146 q22 18 44 0" {...trait(BLANC, 6)} />}
        </g>
      </g>
    </g>
  );
};
const Maison: React.FC<{f: number; halo: number; allumee: number}> = ({f, halo, allumee}) => (
  <g>
    {[330, 430, 530].map((r, n) => <circle key={r} cx="540" cy="1250" r={r * halo + Math.sin(f / 16 + n) * 10} {...trait(JAUNE, 7)} strokeDasharray="38 30" strokeDashoffset={f * (n % 2 ? 1.2 : -1.2)} opacity={halo * (0.75 - n * 0.2)} />)}
    <circle cx="540" cy="1250" r={640 * halo} fill="url(#lueur)" opacity={0.7 * halo} />
    <path d="M60 1500 C300 1470 760 1476 1020 1500" {...trait(BLANC)} />
    <path d="M330 1490 V1200 H750 V1490 M280 1220 L540 1000 L800 1220" {...trait(BLANC, 12)} fill="#0d153088" />
    <path d="M490 1490 V1350 H590 V1490" {...trait(ROSE, 10)} />
    {[385, 625].map((x) => <g key={x}><rect x={x} y="1250" width="76" height="70" {...trait(BLANC, 7)} fill={`rgba(255,215,106,${allumee * 0.9})`} /><path d={`M${x + 38} 1250 v70`} {...trait(BLANC, 5)} /></g>)}
    <path d="M150 1490 V1370 M150 1380 C80 1380 90 1290 150 1280 C214 1290 220 1380 150 1380 Z M930 1494 V1390 M930 1400 C876 1396 880 1326 930 1318 C984 1326 986 1398 930 1400 Z" {...trait('#9adfa6')} />
  </g>
);
const Bulle: React.FC<{l: Ligne; f: number}> = ({l, f}) => {
  const e = l.qui === 'enfant', a = surgit(f, l.debut + l.avant - 3, 10);
  const c = e ? JAUNE : BLANC;
  return (
    <div style={{position: 'absolute', left: e ? 70 : 230, right: e ? 230 : 70, top: 300, height: 290, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', transform: `scale(${a})`, transformOrigin: e ? '20% 100%' : '70% 100%'}}>
      <div style={{position: 'relative', background: c, color: '#141a36', borderRadius: 54, padding: '26px 52px 34px', fontFamily: CRAIE, fontWeight: 700, fontSize: l.texte.length > 34 ? 82 : 104, lineHeight: 1.02, textAlign: 'center'}}>
        {l.texte}
        <svg width="70" height="64" style={{position: 'absolute', bottom: -52, left: e ? 90 : undefined, right: e ? undefined : 190}}><path d="M4 0 L66 0 L22 60 Z" fill={c} /></svg>
      </div>
    </div>
  );
};

export const Enfant: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k;
  const eteint = ligne(lignes, 'eteint'), fin = ligne(lignes, 'fin');
  const parle = f >= l.debut + l.avant && f < l.debut + l.avant + l.parle ? l.qui : '';
  const lieu = (x: string) => (x === 'eteint' || x === 'noir' ? 'chambre' : x);
  const chambre = lieu(k) === 'chambre';
  const lampe = 1 - interpolate(f, [eteint.debut + eteint.avant + eteint.parle * 0.5, eteint.debut + eteint.avant + eteint.parle * 0.5 + 4], [0, 1], clamp);
  const reveil = k === 'noir' && l.qui === 'enfant'; // il rouvre les yeux pour une dernière phrase
  const dort = reveil ? interpolate(f, [l.debut, l.debut + 5, l.debut + l.duree - 8, l.debut + l.duree], [1, 0, 0, 1], clamp) : va(f, eteint.debut + eteint.avant + eteint.parle * 0.7, eteint.debut + eteint.avant + eteint.parle + 6);
  const change = i > 0 && lieu(lignes[i - 1].k) !== lieu(k);
  const suiv = lignes[i + 1], ronfle = l.motif === 'ronfle', part = suiv && lieu(suiv.k) !== lieu(k);
  const voile = Math.max(change ? interpolate(f, [l.debut, l.debut + 8], [1, 0], clamp) : 0, part ? interpolate(f, [l.debut + l.duree - 6, l.debut + l.duree], [0, 1], clamp) : 0);
  const graine = 1 + (Math.floor(f / 6) % 4); // le trait tremble toutes les 6 images
  const plan = chambre ? 1.02 + 0.05 * Math.sin(f / 160) : 1 + (f - l.debut) * 0.0005;
  return (
    <AbsoluteFill style={{background: FOND, overflow: 'hidden'}}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position: 'absolute'}}>
        <defs>
          <filter id="tremble" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.021" numOctaves="2" seed={graine} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="9" /></filter>
          <radialGradient id="lueur"><stop offset="0" stopColor="#ffd76a" stopOpacity="0.55" /><stop offset="0.45" stopColor="#ffb95a" stopOpacity="0.2" /><stop offset="1" stopColor="#ffb95a" stopOpacity="0" /></radialGradient>
          <filter id="craie"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.5 -0.12" /></filter>
        </defs>
        <rect width="1080" height="1920" filter="url(#craie)" opacity="0.16" />
        <g filter="url(#tremble)" transform={`translate(540 1200) scale(${plan}) translate(-540 -1200)`}>
          {chambre ? <Chambre f={f} dort={dort} parle={parle} lampe={lampe} ronfle={ronfle} /> : null}
          {!chambre ? <>{new Array(34).fill(0).map((_, n) => <Etoile key={n} x={40 + random(`x${n}`) * 1000} y={260 + random(`y${n}`) * (k === 'ciel' ? 1450 : 620)} r={7 + random(`r${n}`) * 13} o={0.3 + 0.6 * Math.abs(Math.sin(f / 22 + n * 2))} />)}<Lune x={k === 'ciel' ? 540 : 850} y={k === 'ciel' ? 470 : 420} s={k === 'ciel' ? 1.5 : 1} /></> : null}
          {k === 'maison' || k === 'fin' ? <Maison f={f} halo={k === 'fin' ? 1 : va(f, l.debut + 6, l.debut + 46)} allumee={k === 'fin' ? 1 - va(f, fin.debut + 14, fin.debut + 26) : 1} /> : null}
        </g>
      </svg>
      {chambre ? <AbsoluteFill style={{background: '#050817', opacity: (1 - lampe) * 0.55}} /> : null}
      {chambre ? <Bulle key={i} l={l} f={f} /> : null}
      {ronfle ? [0, 1, 2].map((n) => { // Zzz qui montent au-dessus de papa
        const t = ((f + n * 22) % 66) / 66;
        return <div key={n} style={{position: 'absolute', left: 735 + t * 120 + Math.sin(t * 6) * 16, top: 1010 - t * 250, fontFamily: CRAIE, fontWeight: 700, fontSize: 70 + t * 70, color: JAUNE, opacity: Math.sin(t * Math.PI)}}>Z</div>;
      }) : null}
      {k === 'ciel' ? <AbsoluteFill><div style={{position: 'absolute', top: 740, left: 90, right: 90}}><Mots l={l} fort={/^(sommeille|dort)$/i} couleur={JAUNE} style={{fontFamily: CRAIE, fontWeight: 700, fontSize: 132, lineHeight: 1.08, color: BLANC, textShadow: '0 0 34px #182145, 0 0 34px #182145'}} /></div>
        <div style={{position: 'absolute', top: 1420, width: '100%', textAlign: 'center', fontFamily: CRAIE, fontWeight: 700, fontSize: 68, color: JAUNE, opacity: va(f, l.debut + 16, l.debut + 30)}}>{reference}</div></AbsoluteFill> : null}
      {k === 'maison' ? <div style={{position: 'absolute', top: 540, left: 80, right: 80}}><Mots l={l} style={{fontFamily: CRAIE, fontWeight: 700, fontSize: 108, lineHeight: 1.05, color: BLANC, textShadow: '0 0 30px #182145, 0 0 30px #182145'}} /></div> : null}
      {l.motif === 'avion' ? (() => { // un avion en papier part de la maison et sort par la droite, sous le texte
        const t = va(f, quand(l, /Envoie/), quand(l, /Envoie/) + 70), x = 540 - Math.sin(Math.min(1, t * 1.6) * Math.PI) * 330 + t * t * 720, y = 1240 - Math.sin(t * Math.PI * 0.75) * 330;
        return <svg width="1080" height="1920" style={{position: 'absolute', opacity: t > 0 ? 1 : 0}}><g transform={`translate(${x} ${y}) rotate(${-50 + t * 40}) scale(${1.25 - t * 0.5})`}><path d="M-70 34 L84 -8 L-58 -48 L-34 -8 Z M-34 -8 L84 -8 M-34 -8 L-34 30" {...trait(BLANC, 8)} fill={FOND} /></g></svg>; })() : null}
      {k === 'fin' ? <div style={{position: 'absolute', top: 520, width: '100%', textAlign: 'center', fontFamily: CRAIE, fontWeight: 700, color: BLANC, textShadow: '0 0 30px #182145'}}>
        <div style={{fontSize: (l.grand ?? '').length > 14 ? 118 : 150, lineHeight: 1.02, padding: '0 70px', textWrap: 'balance', opacity: va(f, l.debut, l.debut + 12)}}>{l.grand}</div>
        {l.petit ? <div style={{fontSize: 80, color: JAUNE, marginTop: 6, opacity: va(f, l.motif ? quand(l, /Envoie/) - 4 : l.debut + 34, l.motif ? quand(l, /Envoie/) + 10 : l.debut + 50)}}>{l.petit}</div> : null}
        {l.motif === 'amen' ? <div style={{position: 'relative', display: 'inline-block', marginTop: 14, fontSize: 190, lineHeight: 1, color: JAUNE, padding: '0 30px', clipPath: `inset(-20% ${100 - va(f, quand(l, /Amen/), quand(l, /Amen/) + 22) * 100}% -40% 0)`}}>Amen
          <svg width="430" height="40" style={{position: 'absolute', left: 10, bottom: -26}}><path d="M8 22 C120 4 300 4 420 20" {...trait(ROSE, 9)} /></svg></div> : null}
      </div> : null}
      <AbsoluteFill style={{background: '#0b1026', opacity: voile}} />
    </AbsoluteFill>
  );
};
