// « Fil narratif » : chaque idée dite par la voix devient un dessin au trait qui se dessine sous tes yeux,
// et une ligne relie les dessins les uns aux autres, dans l'ordre du récit. La caméra suit le crayon.
// Dessins : icônes Tabler (licence MIT, voir LICENCES.md), choisies dans src/icones.json.
import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame} from 'remotion';
import ICONES from './icones.json';
import {C, CORPS} from './theme';
import {FPS, MARGE_VOIX, Piste} from './timing';

type Trait = [string, Record<string, string>];
const DESSINS = ICONES as unknown as Record<string, {desc?: string; mots: string; traits: Trait[]}>;
export type Etape = {icone: string; texte: string};

// ---------- Un dessin qui se trace trait par trait ----------
export const Dessin: React.FC<{nom: string; taille: number; progres: number; couleur?: string; epaisseur?: number}> = (
  {nom, taille, progres, couleur = C.texte, epaisseur = 1.5},
) => {
  const traits = DESSINS[nom]?.traits ?? (DESSINS.bulb ?? DESSINS.sun ?? Object.values(DESSINS)[0]).traits;
  const n = traits.length;
  return (
    <svg viewBox="0 0 24 24" width={taille} height={taille} style={{overflow: 'visible'}} fill="none" stroke={couleur}
      strokeWidth={epaisseur} strokeLinecap="round" strokeLinejoin="round">
      {traits.map(([tag, attrs], i) => {
        const p = Math.max(0, Math.min(1, progres * n - i));
        const {key: _k, ...reste} = attrs as Record<string, string>;
        return React.createElement(tag, {key: i, ...reste, pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p, opacity: p > 0 ? 1 : 0});
      })}
    </svg>
  );
};

// ---------- Choix d'un dessin selon les mots ----------
const REGLES = Object.entries(DESSINS).map(([nom, d]) => [nom, new RegExp(d.mots, 'i')] as const);
export const choisirDessin = (texte: string, deja: Set<string> = new Set()) => {
  const candidats = REGLES.filter(([nom, re]) => re.test(texte) && !deja.has(nom)).map(([nom]) => nom);
  return candidats[0] ?? (['bulb', 'sun', 'sparkles', 'target', 'star', 'heart'].find((n) => DESSINS[n] && !deja.has(n)) ?? Object.keys(DESSINS)[0]);
};

// Sans étapes écrites par l'IA : on découpe la voix en idées courtes
const ORDINAL = /^(première|deuxième|troisième|quatrième|autre)\s+info(\s*,\s*chez nous)?\s*:\s*/i;
const VIDES = /^(la|le|les|l'|un|une|des|et|cela|ce|cette|il|elle|ils|elles|on|qui|que|dont|mais|ou|donc|or|car|à|a|en|de|du|pour|avec|sur|par)$/i;
const libelle = (phrase: string) => {
  let p = phrase.replace(ORDINAL, '').replace(/[.!?…]+$/, '').trim();
  const debut = p.split(/\s+/);
  while (debut.length > 3 && VIDES.test(debut[0])) debut.shift();
  p = debut.join(' ');
  const chiffre = p.match(/\d[\d\s.,]*\s*(%|millions?|milliards?|dollars?|euros?|fcfa|pays|ans?|jours?|utilisateurs?|langues?)?(\s+de\s+(dollars|euros|fcfa|personnes|utilisateurs))?/i);
  if (chiffre && chiffre[0].trim().length > 2) return chiffre[0].trim();
  // de préférence les noms propres (OpenAI, Apple, SavanePay…) et le mot qui suit
  const mots = p.split(/\s+/);
  const propres = mots.filter((m, i) => i > 0 && /^\p{Lu}/u.test(m)).slice(0, 3);
  if (propres.length >= 2) return propres.join(' · ').replace(/[,;:]/g, '');
  return mots.length <= 4 ? p : `${mots.slice(0, 4).join(' ').replace(/[,;:]$/, '')}…`;
};
export const etapesDepuisVoix = (voix: string, titre: string): Etape[] => {
  const phrases = (voix.match(/[^.!?…]+[.!?…]*/g) ?? [voix]).map((s) => s.trim()).filter(Boolean);
  let morceaux = phrases;
  if (morceaux.length < 3) morceaux = phrases.flatMap((ph) => ph.split(/,\s+|\s+et\s+/)).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 2);
  morceaux = morceaux.slice(0, 4);
  const deja = new Set<string>();
  const etapes = morceaux.map((m, i) => {
    const icone = choisirDessin(i === 0 ? `${titre} ${m}` : m, deja);
    deja.add(icone);
    return {icone, texte: libelle(m)};
  });
  return etapes.length ? etapes : [{icone: choisirDessin(titre), texte: titre}];
};

// Moments où chaque étape apparaît : au début de la phrase correspondante (sinon répartis sur la scène)
export const moments = (n: number, duree: number, piste?: Piste | null) => {
  const segs = piste?.segments ?? [];
  const limite = (i: number) => 6 + Math.round((i / Math.max(1, n)) * duree * 0.55); // au plus tard : tout est dessiné à un peu plus de la moitié de la scène
  if (segs.length) {
    const fin = piste!.duree;
    return new Array(n).fill(0).map((_, i) => {
      const t = segs.length >= n ? segs[Math.floor((i * segs.length) / n)].debut : (i / n) * fin;
      return Math.min(MARGE_VOIX + Math.round(t * FPS) + 4, limite(i));
    });
  }
  return new Array(n).fill(0).map((_, i) => limite(i));
};

// Récapitulatif bref : dans la dernière seconde de la scène (sans l'allonger), la caméra recule sur tout le tracé
export const recap = (frame: number, duree: number, t: number[]) => {
  const debut = Math.max((t[t.length - 1] ?? 0) + 24, duree - 40);
  return interpolate(frame, [debut, debut + 16], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
};

// ---------- Le fil ----------
const HAUTEUR = 720, LARGEUR = 920, PAS = 200;
export const FilNarratif: React.FC<{etapes: Etape[]; couleur: string; duree: number; piste?: Piste | null}> = ({etapes, couleur, duree, piste}) => {
  const frame = useCurrentFrame();
  const t = moments(etapes.length, duree, piste);
  const pos = etapes.map((_, i) => ({x: i % 2 === 0 ? 170 : LARGEUR - 170, y: 110 + i * PAS}));
  // Caméra : on garde l'étape en cours vers le milieu du cadre
  const actif = Math.max(0, t.filter((x) => x <= frame + 10).length - 1);
  const cibles = pos.map((p) => Math.min(0, HAUTEUR - 130 - p.y)); // les étapes restent toutes visibles ; on descend seulement s'il n'y a plus de place
  // la caméra reste posée sur chaque étape, puis glisse vers la suivante juste avant qu'elle apparaisse
  const cles: number[] = [], valeurs: number[] = [];
  t.forEach((x, i) => {
    const debut = Math.max(x - 14, (cles[cles.length - 1] ?? -100) + 1);
    cles.push(debut, Math.max(debut + 1, x + 2));
    valeurs.push(cibles[i], cibles[i]);
  });
  const camY = interpolate(frame, cles, valeurs, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  // récap : on recule jusqu'à voir toutes les étapes
  const r = recap(frame, duree, t);
  const hauteurTrace = pos[pos.length - 1].y + 150;
  const echelleRecap = Math.min(1, (HAUTEUR - 30) / hauteurTrace);

  const courbe = (a: {x: number; y: number}, b: {x: number; y: number}) =>
    `M${a.x} ${a.y + 92} C ${a.x} ${a.y + 92 + PAS * 0.55}, ${b.x} ${b.y - 92 - PAS * 0.55}, ${b.x} ${b.y - 92}`;
  const pointBezier = (a: {x: number; y: number}, b: {x: number; y: number}, u: number) => {
    const p0 = [a.x, a.y + 92], p1 = [a.x, a.y + 92 + PAS * 0.55], p2 = [b.x, b.y - 92 - PAS * 0.55], p3 = [b.x, b.y - 92];
    const m = (k: number) => (1 - u) ** 3 * p0[k] + 3 * (1 - u) ** 2 * u * p1[k] + 3 * (1 - u) * u ** 2 * p2[k] + u ** 3 * p3[k];
    return [m(0), m(1)];
  };

  return (
    <div style={{position: 'relative', width: LARGEUR, height: HAUTEUR, overflow: 'hidden',
      maskImage: 'linear-gradient(to bottom, transparent 0%, black 8%, black 88%, transparent 100%)',
      WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 8%, black 88%, transparent 100%)'}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 0%',
        transform: `translateY(${camY * (1 - r)}px) scale(${1 - r * (1 - echelleRecap)})`}}>
        <svg width={LARGEUR} height={110 + etapes.length * PAS + 200} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          {/* ligne d'entrée, depuis le haut */}
          <path d={`M${LARGEUR / 2} -60 C ${LARGEUR / 2} 10, ${pos[0].x} -20, ${pos[0].x} ${pos[0].y - 92}`} fill="none" stroke={couleur} strokeWidth={7}
            strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - interpolate(frame, [0, t[0]], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
          {pos.slice(1).map((b, i) => {
            const a = pos[i];
            const p = interpolate(frame, [t[i + 1] - 18, t[i + 1]], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
            const [px, py] = pointBezier(a, b, p);
            return (
              <g key={i}>
                <path d={courbe(a, b)} fill="none" stroke={couleur} strokeOpacity={0.18} strokeWidth={7} strokeDasharray="4 18" strokeLinecap="round" />
                <path d={courbe(a, b)} fill="none" stroke={couleur} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
                {p > 0 && p < 1 ? <circle cx={px} cy={py} r={13} fill="#fff" style={{filter: `drop-shadow(0 0 14px ${couleur})`}} /> : null}
              </g>
            );
          })}
          {/* ligne de sortie, vers le bas (relie à l'info suivante) */}
          <path d={`M${pos[pos.length - 1].x} ${pos[pos.length - 1].y + 92} C ${pos[pos.length - 1].x} ${pos[pos.length - 1].y + 200}, ${LARGEUR / 2} ${pos[pos.length - 1].y + 160}, ${LARGEUR / 2} ${pos[pos.length - 1].y + 420}`}
            fill="none" stroke={couleur} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={1}
            strokeDashoffset={1 - interpolate(frame, [duree - 24, duree - 4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
        </svg>
        {etapes.map((e, i) => {
          const d = t[i];
          const s = spring({frame: frame - d, fps: FPS, config: {damping: 12, stiffness: 150}});
          const trace = interpolate(frame, [d + 2, d + 26], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          const lettres = Math.round(interpolate(frame, [d + 8, d + 8 + e.texte.length * 0.9], [0, e.texte.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
          const gauche = pos[i].x < LARGEUR / 2;
          const enCours = r > 0.5 ? Math.floor(frame / 8) % etapes.length === i : i === actif;
          return (
            <div key={i} style={{position: 'absolute', left: pos[i].x - 92, top: pos[i].y - 92, width: 184, height: 184, opacity: frame < d - 1 ? 0 : 1}}>
              <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `${couleur}22`, border: `5px solid ${couleur}`, transform: `scale(${s})`,
                boxShadow: enCours ? `0 0 ${30 + 10 * Math.sin(frame / 6)}px ${couleur}` : 'none'}} />
              <div style={{position: 'absolute', inset: 30, transform: `scale(${0.6 + 0.4 * s})`}}>
                <Dessin nom={e.icone} taille={124} progres={trace} />
              </div>
              <div style={{position: 'absolute', top: 50, width: 480, [gauche ? 'left' : 'right']: 210, textAlign: gauche ? 'left' : 'right',
                fontFamily: CORPS, fontWeight: 800, fontSize: 46, lineHeight: 1.15, color: C.texte, transform: `translateX(${(1 - s) * (gauche ? 40 : -40)}px)`}}>
                {e.texte.slice(0, lettres)}
                <span style={{color: couleur, opacity: lettres < e.texte.length ? 1 : 0}}>|</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
