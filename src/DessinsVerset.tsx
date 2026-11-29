// Dessins au trait reliés par une ligne (même esprit que Tech en 60) : pendant le conseil du jour, les idées clés
// du texte deviennent des dessins qui se tracent l'un après l'autre, reliés par un fil lumineux.
// Dessins : icônes Tabler (licence MIT, voir LICENCES.md), vocabulaire dans data/vocabulaire-icones.json.
import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import ICONES from './icones.json';

type Trait = [string, Record<string, string>];
const DESSINS = ICONES as unknown as Record<string, {mots: string; libelle?: string; traits: Trait[]}>;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const Dessin: React.FC<{nom: string; taille: number; progres: number; couleur: string}> = ({nom, taille, progres, couleur}) => {
  const traits = DESSINS[nom]?.traits ?? DESSINS.sun.traits;
  return (
    <svg viewBox="0 0 24 24" width={taille} height={taille} fill="none" stroke={couleur} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={{overflow: 'visible'}}>
      {traits.map(([tag, attrs], i) => {
        const p = Math.max(0, Math.min(1, progres * traits.length - i));
        return React.createElement(tag, {key: i, ...attrs, pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p, opacity: p > 0 ? 1 : 0});
      })}
    </svg>
  );
};

// Les idées clés, dans l'ordre où elles apparaissent dans le texte (3 au plus, sans doublon)
export const ideesCles = (textes: string[], max = 3) => {
  const trouvees: {nom: string; mot: string; pos: number; rang: number}[] = [];
  textes.forEach((texte, rang) => {
    for (const [nom, d] of Object.entries(DESSINS)) {
      const m = new RegExp(`(?<![\\p{L}])((?:${d.mots})[\\p{L}'-]*)`, 'iu').exec(texte);
      if (m) trouvees.push({nom, mot: m[1], pos: m.index, rang});
    }
  });
  trouvees.sort((a, b) => a.rang - b.rang || a.pos - b.pos);
  const res: {nom: string; mot: string}[] = [];
  const pris = new Set<string>();
  for (const t of trouvees) {
    const cle = `${t.rang}-${t.pos}`; // un même mot ne donne qu'un seul dessin
    if (res.length < max && !res.some((r) => r.nom === t.nom) && !pris.has(cle)) { res.push(t); pris.add(cle); }
  }
  for (const repli of ['heart', 'sun', 'star']) if (res.length < 2 && !res.some((r) => r.nom === repli)) res.push({nom: repli, mot: ''});
  return res;
};
const motAffiche = (m: string) => (m ? m.charAt(0).toUpperCase() + m.slice(1).replace(/[^\p{L}'-]+$/u, '') : '');

export const FilVerset: React.FC<{idees: {nom: string; mot: string}[]; accent: string; texte: string; duree: number; y?: number}> = (
  {idees, accent, texte, duree, y = 1150},
) => {
  const frame = useCurrentFrame();
  const {width} = useVideoConfig();
  const n = idees.length;
  const xs = idees.map((_, i) => width * ((i + 1) / (n + 1)));
  const ys = idees.map((_, i) => y + (i % 2 ? 40 : -30));
  const t = idees.map((_, i) => Math.round(10 + (i / n) * duree * 0.7));
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width, height: 1920, pointerEvents: 'none'}}>
      <svg width={width} height={1920} style={{position: 'absolute', overflow: 'visible'}}>
        {xs.slice(1).map((x, i) => {
          const p = interpolate(frame, [t[i + 1] - 16, t[i + 1]], [0, 1], clamp);
          const x0 = xs[i] + 80, y0 = ys[i], x1 = x - 80, y1 = ys[i + 1];
          return <path key={i} d={`M${x0} ${y0} C ${x0 + 70} ${y0 - 70}, ${x1 - 70} ${y1 + 70}, ${x1} ${y1}`} fill="none" stroke={accent} strokeWidth={5}
            strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} opacity={0.9} />;
        })}
      </svg>
      {idees.map((d, i) => {
        const s = spring({frame: frame - t[i], fps: 30, config: {damping: 13, stiffness: 140}});
        return (
          <div key={i} style={{position: 'absolute', left: xs[i] - 78, top: ys[i] - 78, width: 156, opacity: frame < t[i] ? 0 : 1, textAlign: 'center'}}>
            <div style={{width: 156, height: 156, borderRadius: '50%', border: `4px solid ${accent}`, background: 'rgba(0,0,0,0.35)', transform: `scale(${s})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 30px ${accent}55`}}>
              <Dessin nom={d.nom} taille={92} progres={interpolate(frame, [t[i] + 2, t[i] + 26], [0, 1], clamp)} couleur={texte} />
            </div>
            <div style={{marginTop: 12, marginLeft: -40, marginRight: -40, fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 34, color: texte,
              opacity: interpolate(frame, [t[i] + 14, t[i] + 26], [0, 1], clamp), textShadow: '0 2px 10px rgba(0,0,0,0.8)'}}>{motAffiche(d.mot)}</div>
          </div>
        );
      })}
    </div>
  );
};

// Étapes illustrées pour les styles de narration (fil, carte mentale, frise, tableau blanc) :
// la question du jour → les idées du verset → le conseil, en 3 ou 4 dessins avec leur mot.
const REPLIS: Record<string, string> = {sun: 'Lumière', heart: 'Amour', star: 'Espérance', peace: 'Paix', anchor: 'Confiance'};
export const etapesVerset = (question: string, texte: string, application: string, mot: string) => {
  const idees = ideesCles([question, `${mot} ${texte}`, application], 4);
  const etapes = idees.map((d) => ({icone: d.nom, texte: DESSINS[d.nom]?.libelle ?? (motAffiche(d.mot) || REPLIS[d.nom] || '')}));
  for (const [nom, libelle] of Object.entries(REPLIS)) {
    if (etapes.length >= 3) break;
    if (!etapes.some((e) => e.icone === nom)) etapes.push({icone: nom, texte: libelle});
  }
  return etapes;
};

