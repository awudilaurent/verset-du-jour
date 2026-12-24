export const FPS = 30;

// Durées minimales en images (30 images = 1 seconde)
export const ACCROCHE = 3.5 * FPS;
export const PAR_MOT = 9; // 0,3 s par mot (sans voix)
export const PAUSE_VERSET = 3 * FPS; // le verset reste affiché, le mot-clé s'illumine
export const PAUSE_VERSET_VOIX = 2 * FPS;
export const APPLICATION = 5 * FPS;
export const CTA = 3.5 * FPS;
export const MARGE_VOIX = Math.round(0.3 * FPS); // silence avant chaque prise de parole

export type Segment = {texte: string; debut: number; fin: number}; // une phrase, en secondes
export type Piste = {src: string; duree: number; segments?: Segment[]}; // durée en secondes
export type Voix = {accroche: Piste; reference: Piste; verset: Piste; application: Piste; cta: Piste};

// Découpe en mots, en gardant la ponctuation française (« ; : ! ? ») collée au mot voisin
export const decoupe = (texte: string) => texte.split(/(?<!«)\s+(?![;:!?»])/).filter(Boolean);

const img = (s: number) => Math.ceil(s * FPS);

// Minutage d'une vidéo : le message de midi (« encouragement ») enchaîne plus vite après la question et après le verset
export const calculerVideo = (v: {texte: string; voix?: Voix | null; encouragement?: string[] | null}) =>
  v.encouragement?.length ? calculer(v.texte, v.voix, 33, 72) : calculer(v.texte, v.voix);

export const calculer = (texte: string, voix?: Voix | null, pauseVerset = PAUSE_VERSET_VOIX, accrocheMin = ACCROCHE) => {
  const mots = decoupe(texte);

  if (!voix) {
    const debutVerset = ACCROCHE;
    const debutMots = 0;
    const departs = mots.map((_, i) => debutMots + i * PAR_MOT);
    const finRevelation = mots.length * PAR_MOT;
    const debutApplication = debutVerset + finRevelation + PAUSE_VERSET;
    const dureeApplication = APPLICATION;
    const debutCta = debutApplication + dureeApplication;
    const dureeCta = CTA;
    return {
      dureeAccroche: ACCROCHE, debutVerset, debutReference: 0, debutMots, departs, finRevelation,
      debutApplication, dureeApplication, debutCta, dureeCta, total: debutCta + dureeCta,
    };
  }

  // Avec voix : chaque section dure au moins le temps de la parole
  const dureeAccroche = Math.max(accrocheMin, MARGE_VOIX + img(voix.accroche.duree) + 15);
  const debutVerset = dureeAccroche;
  const debutReference = MARGE_VOIX; // relatif au début de la section verset
  const debutMots = debutReference + img(voix.reference.duree) + Math.round(0.6 * FPS); // respiration après la référence
  const dureeMots = img(voix.verset.duree);

  // Les mots apparaissent au rythme de la voix : chaque phrase est révélée pendant qu'elle est prononcée
  const segs = voix.verset.segments ?? [];
  const parSegment = segs.map((s) => decoupe(s.texte));
  const alignes = segs.length > 0 && parSegment.reduce((a, m) => a + m.length, 0) === mots.length;
  const fenetres = alignes
    ? segs.map((s, k) => ({mots: parSegment[k], debut: s.debut, fin: s.fin}))
    : [{mots, debut: 0, fin: voix.verset.duree}];
  const departs: number[] = [];
  for (const w of fenetres) {
    const poids = w.mots.map((m) => m.length + 2);
    const total = poids.reduce((a, b) => a + b, 0);
    let cumul = 0;
    for (const p of poids) {
      departs.push(debutMots + Math.round((w.debut + (cumul / total) * (w.fin - w.debut) * 0.92) * FPS));
      cumul += p;
    }
  }
  const finRevelation = debutMots + dureeMots;

  const debutApplication = debutVerset + finRevelation + pauseVerset;
  const dureeApplication = Math.max(APPLICATION, MARGE_VOIX + img(voix.application.duree) + 24);
  const debutCta = debutApplication + dureeApplication;
  const dureeCta = Math.max(CTA, MARGE_VOIX + img(voix.cta.duree) + 24);
  return {
    dureeAccroche, debutVerset, debutReference, debutMots, departs, finRevelation,
    debutApplication, dureeApplication, debutCta, dureeCta, total: debutCta + dureeCta,
  };
};
