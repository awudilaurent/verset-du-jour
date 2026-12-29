import React from 'react';
import {AbsoluteFill, interpolate, interpolateColors, random, useCurrentFrame} from 'remotion';
import {clamp, enCours, ligne, Mots, quand, StyleProps, surgit, va} from './commun';

// Style « Le personnage à bout » : un conte dessiné en silhouettes. Le ciel passe du soir à la nuit, puis à l'aube.
const SERIF = '"Playfair Display", serif', SANS = 'Inter, sans-serif';
const dunes = (base: number, amp: number, freq: number, dec: number, c: string, dx: number) => {
  let d = `M-40 2000`;
  for (let x = -40; x <= 1120; x += 20) d += ` L${x} ${base - (Math.sin((x + dx) / freq + dec) * 0.7 + Math.sin((x + dx) / (freq * 0.43) + dec * 2) * 0.3) * amp}`;
  return <path d={`${d} L1120 2000 Z`} fill={c} />;
};
const Arbre: React.FC<{f: number; c: string}> = ({f, c}) => (
  <g stroke={c} strokeLinecap="round" fill="none">
    <path d="M0 0 C-6 -90 14 -150 2 -240" strokeWidth="30" /><path d="M4 -130 C40 -190 90 -220 130 -270 M2 -170 C-40 -220 -80 -240 -130 -270 M2 -230 C10 -290 20 -320 24 -370" strokeWidth="16" />
    {new Array(230).fill(0).map((_, i) => { // le genêt : un buisson de fines tiges
      const a = random(`a${i}`) * Math.PI * 2, r = Math.sqrt(random(`r${i}`)), x = Math.cos(a) * r * 200, y = -322 + Math.sin(a) * r * 105;
      const v = Math.sin(f / 28 + x / 90) * 7;
      return <path key={i} d={`M${x} ${y} q${x * 0.05 + v} ${-26} ${x * 0.2 + 22 * (random(`s${i}`) - 0.5) + v} ${-50 - 24 * random(`h${i}`)}`} strokeWidth={4 + random(`w${i}`) * 5} />;
    })}
  </g>
);
const Marcheur: React.FC<{f: number; c: string; courbe: number}> = ({f, c, courbe}) => {
  const p = Math.sin(f / 7) * 26;
  return (
    <g transform={`rotate(${courbe * 9})`} fill={c} stroke={c} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M-12 -84 L${-12 + p} -2 M12 -84 L${12 - p} -2`} strokeWidth="19" />
      <path d={`M-30 -232 C-54 -160 ${-58 - p * 0.3} -90 ${-50 - p * 0.4} -44 L${50 + p * 0.3} -44 C46 -120 40 -180 24 -232 Z`} strokeWidth="8" />
      <g transform={`rotate(${courbe * 15} 0 -232)`}><circle cx="4" cy="-262" r="29" /><path d="M-26 -270 C-36 -232 -40 -214 -36 -196 L2 -226 Z" /></g>
      <path d={`M14 -206 L66 -150`} strokeWidth="17" /><path d="M66 -262 L74 -2" strokeWidth="9" />
    </g>
  );
};
const Assis: React.FC<{c: string; leve: number}> = ({c, leve}) => (
  <g fill={c} stroke={c} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-62 0 C-78 -70 -62 -142 -20 -160 C10 -158 26 -130 34 -96 L86 -104 C100 -70 104 -30 104 0 Z" strokeWidth="8" />
    <path d="M6 -134 C34 -110 58 -100 86 -98" strokeWidth="19" />
    <g transform={`rotate(${34 - leve * 40} -8 -160)`}><circle cx="2" cy="-190" r="29" /><path d="M-28 -198 C-38 -164 -40 -146 -36 -130 L2 -156 Z" /></g>
  </g>
);
const Genoux: React.FC<{c: string}> = ({c}) => (
  <g fill={c} stroke={c} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-86 0 C-60 -30 -52 -70 -46 -120 C-40 -166 -10 -186 16 -176 C36 -150 40 -80 44 0 Z" strokeWidth="8" />
    <path d="M10 -146 L62 -128 L70 -176" fill="none" strokeWidth="18" />
    <g transform="rotate(20 6 -180)"><circle cx="16" cy="-208" r="28" /><path d="M-14 -216 C-26 -182 -28 -160 -24 -142 L14 -172 Z" /></g>
  </g>
);
const ICONES: Record<string, React.ReactNode> = {
  repos: <path d="M52 -34 C6 -30 -16 10 4 44 C20 72 60 74 80 48 C44 52 22 8 52 -34 Z" transform="translate(-38 -20)" />,
  force: <path d="M10 -60 L-34 10 H-4 L-14 60 L36 -14 H4 Z" />,
  parler: <path d="M-56 -40 H56 V26 H-6 L-34 56 V26 H-56 Z" />,
};
const Carte: React.FC<{f: number; t: number; icone: string; mot: string; penche: number}> = ({f, t, icone, mot, penche}) => (
  <div style={{width: 286, height: 350, borderRadius: 34, background: 'rgba(255,248,232,0.95)', color: '#3b1d2b', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22,
    opacity: va(f, t - 4, t + 4), transform: `scale(${surgit(f, t - 4)}) rotate(${penche}deg)`, boxShadow: '0 24px 60px rgba(30,10,20,0.45)'}}>
    <svg width="140" height="150" viewBox="-70 -75 140 150" fill="#e58a4e" stroke="#e58a4e" strokeWidth="6" strokeLinejoin="round">{ICONES[icone]}</svg>
    <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 50, lineHeight: 1.05, textAlign: 'center'}}>{mot}</div>
  </div>
);
const Couche: React.FC<{c: string; f: number}> = ({c, f}) => {
  const s = Math.sin(f / 26) * 5; // il respire
  return (
    <g fill={c}><path d={`M-120 0 C-126 -40 -96 -62 -56 ${-66 - s} C0 ${-84 - s} 70 -58 130 -44 C160 -36 172 -16 172 0 Z`} /><circle cx="-140" cy="-26" r="28" /><path d="M-164 0 L-108 0 L-108 -16 L-164 -14 Z" /></g>
  );
};
const Repas: React.FC = () => (
  <g>
    <ellipse cx="0" cy="6" rx="210" ry="30" fill="#000" opacity="0.35" />
    <path d="M-170 -6 C-170 -84 -120 -108 -66 -108 C-8 -108 36 -84 36 -6 C-30 12 -110 12 -170 -6 Z" fill="#d9954a" /><path d="M-160 -34 C-150 -84 -110 -98 -66 -98 C-24 -98 12 -84 24 -40" fill="none" stroke="#f4c57e" strokeWidth="10" strokeLinecap="round" /><path d="M-118 -86 l22 46 M-72 -98 l18 52 M-24 -90 l14 44" stroke="#a9662a" strokeWidth="8" strokeLinecap="round" />
    <path d="M92 0 C64 -40 68 -112 108 -138 L108 -168 L164 -168 L164 -138 C204 -112 208 -40 180 0 Z" fill="#a5532f" /><path d="M164 -150 C214 -156 218 -92 188 -78" fill="none" stroke="#a5532f" strokeWidth="14" /><path d="M96 -40 C84 -70 92 -104 114 -122" stroke="#d98a5c" strokeWidth="9" fill="none" strokeLinecap="round" /><ellipse cx="136" cy="-168" rx="30" ry="8" fill="#5d2b16" />
  </g>
);

export const Personnage: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame();
  const L = (k: string) => ligne(lignes, k);
  const i = enCours(lignes, f), cur = lignes[i], k = cur.k;
  const jalons = [0, L('assis').debut, L('dort').debut + 30, L('pain').debut + L('pain').duree - 20, L('route').debut + 40, L('toi').debut + 60];
  const col = (a: string[]) => interpolateColors(f, jalons, a);
  const haut = col(['#2b1740', '#241640', '#050a1f', '#081233', '#3a4f86', '#4a6aa8']);
  const mil = col(['#8c3b4a', '#6d2f52', '#101c44', '#16295a', '#c9808a', '#e7a48a']);
  const bas = col(['#f08a4b', '#c9583f', '#22356a', '#2c4378', '#ffc27a', '#ffdc9c']);
  const sable = [col(['#8a3f3a', '#5f2c3e', '#16244c', '#182a55', '#a86a62', '#c98a6a']), col(['#5e2a30', '#401f33', '#0d1836', '#0f1d40', '#7a4a4c', '#96604e']), col(['#2a1420', '#1f101f', '#060c1e', '#070e24', '#3a2530', '#4a2e2e'])];
  const ombre = col(['#160a14', '#120812', '#02050f', '#030716', '#24141f', '#2c1a20']);
  const nuit = interpolate(f, [jalons[1], jalons[2], jalons[3], jalons[4]], [0.1, 1, 1, 0], clamp);
  const lum = interpolate(f, [L('ange').debut, L('ange').debut + 30, L('pain').debut + L('pain').duree - 30, L('route').debut + 10], [0, 1, 0.75, 0], clamp);
  const marche1 = k === 'assez' || k === 'marche', route = f >= L('route').debut;
  const sol = Math.min(f, (L('priere') ?? L('reste'))?.debut ?? f) * 2.2; // le paysage s'arrête quand il s'agenouille
  const pres = va(f, L('dort').debut, L('dort').debut + 50) * (1 - va(f, L('route').debut - 10, L('route').debut + 4));
  const repas = f >= L('verset').debut && f < L('route').debut;
  const debutPain = L('pain').debut, mange = f > debutPain - 4 && f < debutPain + L('pain').parle * 0.75;
  const fondu = Math.max(...['assis', 'route', 'priere', 'reste'].map((x) => (L(x) ? interpolate(f, [L(x).debut - 9, L(x).debut, L(x).debut + 9], [0, 1, 0], clamp) : 0)));
  const titre = k === 'assez', verset = k === 'verset', toi = k === 'toi', lis = k === 'lis', choix = k === 'choix', priere = k === 'priere', amen = k === 'amen', reste = k === 'reste' || k === 'reste2';
  const apres = f - L('verset').debut;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${1 + pres * 0.42}) translateY(${-120 - pres * 60}px)`, transformOrigin: '50% 72%'}}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{overflow: 'visible'}}>
          <defs>
            <linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={haut} /><stop offset="0.45" stopColor={mil} /><stop offset="0.7" stopColor={bas} /></linearGradient>
            <radialGradient id="ange"><stop offset="0" stopColor="#fff3cf" stopOpacity="1" /><stop offset="0.3" stopColor="#ffdf94" stopOpacity="0.65" /><stop offset="1" stopColor="#ffcf6a" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width="1080" height="1920" fill="url(#ciel)" /><rect y="1500" width="1080" height="700" fill={sable[2]} />
          {new Array(120).fill(0).map((_, n) => <circle key={n} cx={random(`x${n}`) * 1080} cy={random(`y${n}`) * 1050} r={1.2 + random(`r${n}`) ** 3 * 4} fill="#fff" opacity={nuit * (0.35 + 0.6 * Math.abs(Math.sin(f / (18 + random(`t${n}`) * 30) + n)))} />)}
          {marche1 || k === 'assis' ? <circle cx="760" cy={1110 + f * 0.75} r="92" fill="#ffd9a0" opacity="0.95" /> : null}
          {route ? <><circle cx="700" cy={1330 - va(f, L('route').debut, L('route').debut + 260) * 230} r="250" fill="#ffe7b0" opacity="0.28" /><circle cx="700" cy={1330 - va(f, L('route').debut, L('route').debut + 260) * 230} r="104" fill="#fff0c8" /></> : null}
          <circle cx="290" cy="800" r="46" fill="#f3efe0" opacity={interpolate(nuit, [0.35, 1], [0, 1], clamp)} />
          {dunes(1230, 46, 240, 0.6, sable[0], marche1 || route ? sol * 0.25 : 0)}
          {dunes(1340, 40, 190, 2.1, sable[1], marche1 || route ? sol * 0.6 : 0)}
          {(!marche1 && !route) || reste ? <g transform={reste ? 'translate(170 1470) scale(1.3)' : 'translate(700 1440) scale(1.25)'}><Arbre f={f} c={ombre} /></g> : null}
          <circle cx="420" cy="1290" r={lum * (460 + Math.sin(f / 14) * 16)} fill="url(#ange)" />
          {reste ? <g transform={`translate(${800 + (f - L('reste').debut) * 0.32} 1362) scale(0.4)`}><Marcheur f={f} c={ombre} courbe={0.1} /></g> : null}
          {lum > 0 ? <path d="M330 1440 L395 300 L445 300 L510 1440 Z" fill="#fff3cf" opacity={lum * 0.34} style={{filter: 'blur(22px)'}} /> : null}
          {dunes(1470, 16, 330, 1.2, sable[2], marche1 || route ? sol : 0)}
          {reste ? <g transform="translate(560 1520) scale(1.12)"><circle cx="0" cy="-90" r={330 + Math.sin(f / 16) * 14} fill="url(#ange)" opacity="0.55" /><Repas /></g> : null}
          <g transform="translate(540 1476)">
            {reste ? null : priere || amen ? <Genoux c={ombre} /> : marche1 ? <Marcheur f={f} c={ombre} courbe={1} /> : route ? <Marcheur f={f} c={ombre} courbe={0.1} /> : null}
            {!marche1 && !route ? <g transform="translate(-20 0)">{k === 'assis' || mange ? <Assis c={ombre} leve={mange ? 1 : 0} /> : <Couche c={ombre} f={f} />}</g> : null}
            {repas ? <g transform={`translate(-262 14) scale(${0.62 * va(f, L('verset').debut + 6, L('verset').debut + 26)})`}><Repas /></g> : null}
          </g>
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.5) 0%, transparent 30%, transparent 60%, rgba(0,0,0,0.72) 86%, rgba(0,0,0,0.85) 100%)'}} />
      <AbsoluteFill style={{background: '#2a0f18', opacity: (toi || lis || choix || priere || amen ? 0.26 : reste ? 0.12 : 0) * va(f, L('toi').debut, L('toi').debut + 20)}} />

      {titre ? <div style={{position: 'absolute', top: 430, width: '100%', textAlign: 'center', color: '#fff6e6'}}>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 36, letterSpacing: 9, color: '#ffd59a', opacity: va(f, 0, 12)}}>UN JOUR, ÉLIE DIT À DIEU :</div>
        <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 168, lineHeight: 1.05, marginTop: 40, opacity: va(f, 2, 18), transform: `scale(${interpolate(f, [0, cur.duree], [0.96, 1.05])})`, textShadow: '0 8px 50px rgba(0,0,0,0.6)'}}>« C'est<br />assez ! »</div>
      </div> : null}
      {verset ? <div style={{position: 'absolute', top: 400, width: '100%', textAlign: 'center', color: '#fffaf0', fontFamily: SERIF, fontWeight: 600, textShadow: '0 0 60px #ffcf6a, 0 6px 40px rgba(0,0,0,0.8)'}}>
        <Mots l={cur} guillemets style={{fontSize: 176, lineHeight: 1.12}} />
        <div style={{fontFamily: SANS, fontSize: 40, letterSpacing: 7, marginTop: 40, color: '#ffe0a0', opacity: va(apres, 34, 48)}}>{reference.toUpperCase()}</div>
      </div> : null}
      {toi ? <div style={{position: 'absolute', top: 420, left: 90, right: 90}}><Mots l={cur} fort={/^(Mange|Dors|parles-en|parlesen)$/i} couleur="#ffd27d" style={{fontFamily: SERIF, fontWeight: 600, fontSize: 88, lineHeight: 1.26, color: '#fffaf0', textShadow: '0 6px 40px rgba(0,0,0,0.7)'}} /></div> : null}
      {lis ? <div style={{position: 'absolute', top: 520, width: '100%', textAlign: 'center', color: '#fffaf0', opacity: va(f, cur.debut, cur.debut + 14)}}>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 38, letterSpacing: 8, color: '#ffd27d'}}>LIS LA SUITE CE SOIR</div>
        <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 170, marginTop: 24, textShadow: '0 6px 40px rgba(0,0,0,0.7)'}}>{reference.split(':')[0]}</div>
        <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 52, marginTop: 20, color: '#ffe9c6'}}>L'histoire d'Élie</div>
      </div> : null}
      {choix ? <div style={{position: 'absolute', top: 350, width: '100%'}}>
        <div style={{textAlign: 'center', fontFamily: SERIF, fontWeight: 600, fontSize: 92, lineHeight: 1.18, color: '#fffaf0', textShadow: '0 6px 40px rgba(0,0,0,0.6)', opacity: va(f, cur.debut, cur.debut + 12)}}>Et ce soir,<br />il te manque quoi ?</div>
        <div style={{display: 'flex', justifyContent: 'center', gap: 30, marginTop: 64}}>
          <Carte f={f} t={quand(cur, /repos/)} icone="repos" mot="Du repos" penche={-3} /><Carte f={f} t={quand(cur, /force/)} icone="force" mot="De la force" penche={1.5} /><Carte f={f} t={quand(cur, /quelqu/)} icone="parler" mot="Quelqu'un" penche={3} />
        </div>
      </div> : null}
      {choix ? <div style={{position: 'absolute', bottom: 340, width: '100%', textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 50, color: '#fff3dc', opacity: va(f, quand(cur, /cris/) - 2, quand(cur, /cris/) + 10)}}>Écris-le en commentaire</div> : null}
      {priere ? <div style={{position: 'absolute', top: 390, left: 90, right: 90}}><Mots l={cur} fort={/^(force|Seigneur)$/i} couleur="#ffd27d" style={{fontFamily: SERIF, fontWeight: 600, fontSize: 86, lineHeight: 1.27, color: '#fffaf0', textShadow: '0 6px 40px rgba(0,0,0,0.7)'}} /></div> : null}
      {amen ? <div style={{position: 'absolute', top: 430, width: '100%', textAlign: 'center', color: '#fffaf0'}}>
        <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 260, lineHeight: 1, textShadow: '0 0 80px #ffcf6a, 0 8px 40px rgba(0,0,0,0.5)', opacity: va(f, cur.debut + cur.avant - 2, cur.debut + cur.avant + 10), transform: `scale(${0.94 + 0.06 * va(f, cur.debut, cur.debut + cur.duree)})`}}>Amen.</div>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 48, marginTop: 46, color: '#ffe9c6', opacity: va(f, cur.debut + cur.avant + cur.parle + 4, cur.debut + cur.avant + cur.parle + 18)}}>Écris-le si tu as prié avec moi</div>
      </div> : null}
      {reste ? <div style={{position: 'absolute', top: 400, width: '100%', textAlign: 'center', fontFamily: SERIF, fontWeight: 600, color: '#fffaf0', textShadow: '0 6px 40px rgba(0,0,0,0.6)'}}>
        <div style={{fontSize: 118, lineHeight: 1.14, opacity: va(f, quand(L('reste'), /^Il$/) - 4, quand(L('reste'), /^Il$/) + 14)}}>Il y en a<br /><span style={{color: '#ffd27d'}}>pour toi</span> aussi.</div>
        <div style={{fontFamily: SANS, fontSize: 38, letterSpacing: 6, marginTop: 34, color: '#ffe9c6', opacity: va(f, quand(L('reste'), /^Il$/) + 30, quand(L('reste'), /^Il$/) + 44)}}>{reference.toUpperCase()}</div>
      </div> : null}
      {k === 'reste2' ? <div style={{position: 'absolute', bottom: 250, width: '100%', textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 48, color: '#fff3dc', opacity: va(f, cur.debut + 2, cur.debut + 14)}}>Partage-le à quelqu'un de fatigué</div> : null}
      {!titre && !verset && !reste && !toi && !lis && !choix && !priere && !amen ? <div key={i} style={{position: 'absolute', bottom: 330, left: 100, right: 100}}><Mots l={cur} style={{fontFamily: SERIF, fontWeight: 600, fontStyle: 'italic', fontSize: 62, lineHeight: 1.3, color: '#fff8ea', textShadow: '0 3px 24px #000'}} /></div> : null}
      <AbsoluteFill style={{background: '#000', opacity: fondu}} />
    </AbsoluteFill>
  );
};
