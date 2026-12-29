import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {clamp, enCours, ligne, Mots, StyleProps, surgit, va} from './commun';

// Style « Le chiffre » : la ville vue du ciel comme un plateau de jeu, un compteur de tours, et le mur qui finit par tomber.
const SANS = 'Inter, sans-serif', SERIF = '"Playfair Display", serif';
const SABLE = '#f0cf95', TERRE = '#b0532c', BRIQUE = '#c96a3a', NOIR = '#2b1710', CREME = '#fff5e0', VERT = '#2c7a63';

export const Chiffre: React.FC<StyleProps> = ({lignes, reference}) => {
  const f = useCurrentFrame(), i = enCours(lignes, f), l = lignes[i], k = l.k;
  const g = (n: string) => ligne(lignes, n), six = g('six'), sept = g('sept'), douze = g('douze'), treize = g('treize'), v = g('verset');
  const tours = interpolate(f, [six.debut, six.debut + six.duree - 6, sept.debut + 8, douze.debut + 14, treize.debut, v.debut], [0, 6, 6, 12, 12, 13], clamp);
  const chute = va(f, v.debut + v.avant + v.parle * 0.55, v.debut + v.avant + v.parle * 0.55 + 26), tremble = f > v.debut && chute < 1 ? Math.sin(f * 2.3) * 7 : 0;
  const n = Math.max(1, Math.ceil(tours - 0.02)), jeu = f >= six.debut && f < g('toi').debut, fin = k === 'tour' || k === 'lire';
  const blocs = [...Array(36)].map((_, q) => { const c = Math.floor(q / 9), t = (q % 9) * 52 - 208; return [[t, -208], [208, t], [-t, 208], [-208, -t]][c]; });
  return (
    <AbsoluteFill style={{background: fin || k === 'chiffre' ? TERRE : SABLE, overflow: 'hidden', fontFamily: SANS, color: NOIR}}>
      {k === 'chiffre' ? <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 820, lineHeight: 1, color: CREME, letterSpacing: -40, transform: `scale(${0.8 + 0.2 * surgit(f, 0, 14) + f * 0.001})`}}>13</div></AbsoluteFill> : null}
      {k !== 'chiffre' && !fin ? <svg width="1080" height="1920" style={{position: 'absolute', transform: `translate(${tremble}px, ${tremble * 0.6}px)`}}>
        {[...Array(46)].map((_, q) => <ellipse key={q} cx={random(`x${q}`) * 1080} cy={random(`y${q}`) * 1920} rx={8 + random(`r${q}`) * 26} ry={5 + random(`r${q}`) * 8} fill="#e2b974" />)}
        <g transform="translate(540 1060)">
          {[...Array(13)].map((_, q) => <circle key={q} r={318 + q * 11} fill="none" stroke={TERRE} strokeOpacity={q === n - 1 ? 0.95 : 0.4} strokeWidth="5" strokeDasharray={2 * Math.PI * (318 + q * 11)} strokeDashoffset={2 * Math.PI * (318 + q * 11) * (1 - Math.max(0, Math.min(1, tours - q)))} transform="rotate(-90)" />)}
          <rect x="-182" y="-182" width="364" height="364" fill="#dca765" />
          {[[-110, -100, 90, 70], [30, -120, 100, 84], [-130, 20, 80, 100], [10, 10, 120, 70], [-20, 110, 90, 54]].map(([x, y, a, b], q) => <g key={q}><rect x={x} y={y} width={a} height={b} fill="#f7e3bd" /><rect x={x} y={y + b - 14} width={a} height="14" fill="#cf9a5a" /><rect x={x + a / 2 - 8} y={y + b - 38} width="16" height="24" fill={TERRE} /></g>)}
          {blocs.map(([x, y], q) => { const d = Math.max(0, Math.min(1, chute * 1.5 - random(`d${q}`) * 0.5)), s = 1 + d * 0.5; return <g key={q} transform={`translate(${x * s + (random(`a${q}`) - 0.5) * 90 * d} ${y * s + (random(`b${q}`) - 0.5) * 90 * d}) rotate(${(random(`c${q}`) - 0.5) * 220 * d}) scale(${1 - d * 0.35})`}><rect x="-27" y="-27" width="54" height="54" rx="4" fill={q % 9 === 0 ? TERRE : BRIQUE} stroke={NOIR} strokeOpacity="0.35" strokeWidth="4" />{q % 9 === 0 ? <rect x="-15" y="-15" width="30" height="30" fill={BRIQUE} /> : null}</g>; })}
          {chute > 0 ? [...Array(18)].map((_, q) => <circle key={q} cx={Math.cos(q) * (210 + chute * 130)} cy={Math.sin(q * 1.0) * (210 + chute * 130)} r={30 + chute * 46} fill={CREME} opacity={0.6 * (1 - chute)} />) : null}
          {/* le peuple en marche */}
          {[...Array(9)].map((_, q) => { const a = (tours * 360 - q * 7 - 90) * Math.PI / 180, r = 312 + n * 11; return <g key={q} transform={`translate(${Math.cos(a) * r} ${Math.sin(a) * r})`}><circle r={q ? 15 : 21} fill={q ? VERT : '#ffcf3f'} stroke={NOIR} strokeWidth="4" /></g>; })}
          {k === 'treize' || (k === 'verset' && chute < 1) ? [0, 1, 2].map((q) => <circle key={q} r={470 + ((f * 7 + q * 60) % 180)} fill="none" stroke="#ffcf3f" strokeWidth="10" opacity={0.8 - ((f * 7 + q * 60) % 180) / 225} />) : null}
        </g>
      </svg> : null}
      {jeu ? <div style={{position: 'absolute', top: 120, left: 60, display: 'flex', alignItems: 'flex-end', gap: 22}}><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 230, lineHeight: 0.9, color: TERRE}}>{n}</div><div style={{fontWeight: 800, fontSize: 46, paddingBottom: 34}}>{n > 1 ? 'tours' : 'tour'}</div></div> : null}
      {jeu ? <div style={{position: 'absolute', top: 190, right: 60, display: 'grid', gridTemplateColumns: 'repeat(7, 46px)', gap: 12}}>{[...Array(13)].map((_, q) => <div key={q} style={{width: 46, height: 46, borderRadius: 12, background: q < n ? (q === 12 ? '#ffcf3f' : TERRE) : '#ffffff80', gridColumn: q === 6 ? 1 : undefined}} />)}</div> : null}
      {['six', 'sept', 'douze', 'treize', 'toi'].includes(k) ? <div key={i} style={{position: 'absolute', ...(k === 'toi' ? {top: 190} : {bottom: 170}), left: 70, right: 70, background: CREME, borderRadius: 36, padding: '30px 40px 36px'}}><Mots l={l} doux={0.1} fort={/^(toujours|treize|debout|trompette|douzième|Continue)$/} couleur={TERRE} style={{fontWeight: 800, fontSize: 58, lineHeight: 1.22}} /></div> : null}
      {k === 'verset' ? <div style={{position: 'absolute', bottom: 120, left: 60, right: 60, background: NOIR, color: CREME, borderRadius: 36, padding: '38px 40px'}}><Mots l={l} doux={0.12} fort={/^(muraille|s'écroula)$/} couleur="#ffcf3f" style={{fontFamily: SERIF, fontWeight: 600, fontSize: 76, lineHeight: 1.2}} /><div style={{textAlign: 'center', marginTop: 16, fontWeight: 600, fontSize: 34, letterSpacing: 5, color: '#ffcf3f'}}>{reference.toUpperCase()}</div></div> : null}
      {k === 'tour' ? <AbsoluteFill style={{color: CREME, alignItems: 'center'}}><div style={{marginTop: 330, fontFamily: SERIF, fontWeight: 600, fontSize: 116, lineHeight: 1.1, textAlign: 'center'}}>Tu en es à<br />quel tour ?</div><div style={{marginTop: 80, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 24, width: 900}}>{[...Array(13)].map((_, q) => <div key={q} style={{width: 152, height: 152, borderRadius: 34, background: q === 12 ? '#ffcf3f' : CREME, color: NOIR, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 72, transform: `scale(${surgit(f, l.debut + 8 + q * 3)})`}}>{q + 1}</div>)}</div><div style={{marginTop: 70, fontWeight: 800, fontSize: 60}}>Écris ton chiffre</div></AbsoluteFill> : null}
      {k === 'lire' ? <AbsoluteFill style={{color: CREME, alignItems: 'center', textAlign: 'center'}}><div style={{marginTop: 440, fontWeight: 800, fontSize: 56}}>Toute l'histoire, ce soir</div><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 230, lineHeight: 1.1, marginTop: 20}}>Josué</div><div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 480, lineHeight: 0.95, color: '#ffcf3f', transform: `scale(${surgit(f, l.debut + 14, 14)})`}}>6</div></AbsoluteFill> : null}
    </AbsoluteFill>
  );
};
