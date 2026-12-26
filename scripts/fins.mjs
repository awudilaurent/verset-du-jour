// Fins de vidéo variées (demande du 26/12) :
//  - « Abonne-toi » n'est plus dit à chaque fois : une seule des trois vidéos du jour (matin, midi, soir), jamais la même d'un jour à l'autre ;
//  - une vidéo sur deux demande un mot tout simple à écrire (« Amen », « Je reçois »…), les autres gardent la fin tirée du verset.
// Pour revenir à avant : "finsVariees": false dans config.json.
export const RANG_EDITION = {matin: 0, midi: 1, soir: 2, serie: 3, moment: 4};

export const avecAbonnement = (edition, jour) => RANG_EDITION[edition] < 3 && (jour + Math.floor(jour / 3) + RANG_EDITION[edition]) % 3 === 0;

// simple | court | declaration
export const styleFin = (edition, jour) => {
  const k = jour + (RANG_EDITION[edition] ?? 0);
  return (k + Math.floor(k / 6)) % 2 === 0 ? 'simple' : Math.floor(k / 2) % 2 ? 'declaration' : 'court';
};

const SIMPLES = {
  jour: [
    {mot: 'Amen', sous: 'si tu reçois cette parole'}, {mot: 'Je reçois', sous: ''}, {mot: 'Amen, je reçois', sous: ''},
    {mot: "J'y crois", sous: "et partage à quelqu'un que tu aimes"}, {mot: 'Amen', sous: ''}, {mot: 'Merci Seigneur', sous: "et partage à quelqu'un"},
  ],
  nuit: [
    {mot: 'Amen', sous: 'et bonne nuit'}, {mot: 'Je reçois', sous: 'et dors en paix'}, {mot: 'Merci Seigneur', sous: 'pour cette journée'},
    {mot: 'Amen, je reçois', sous: ''}, {mot: 'Amen', sous: 'et dors en paix'},
  ],
};
export const finSimple = (edition, jour, moment, type) => {
  const l = SIMPLES[moment === 'nuit' ? 'nuit' : 'jour'];
  const a = type === 'declaration' ? {mot: 'Je le déclare', sous: ''} : l[(Math.floor(jour / 2) + (RANG_EDITION[edition] ?? 0) * 2) % l.length];
  // « Écris : Amen, et bonne nuit. » se dit d'une traite ; « et partage… » fait une deuxième phrase
  const voix = !a.sous ? `Écris : ${a.mot}.` : a.sous.startsWith('et partage') ? `Écris : ${a.mot}. Et${a.sous.slice(2)}.` : `Écris : ${a.mot}${a.sous.startsWith('et ') ? ',' : ''} ${a.sous}.`;
  return {...a, style: 'simple', voix};
};

// Vidéos paysage : l'abonnement est demandé une fois sur trois, sinon une phrase calme
const ADIEUX = ['Que cette parole reste avec toi. À bientôt.', 'Garde cette parole dans ton cœur. À bientôt.', "Que Dieu t'accompagne aujourd'hui. À bientôt.", 'Prends cette parole avec toi, et avance en paix. À bientôt.'];
export const finLongue = (voixAbonnement, jour = Math.floor(Date.now() / 86400000)) => (jour % 3 === 0
  ? {k: 'fin', voix: voixAbonnement}
  : {k: 'fin', voix: ADIEUX[jour % ADIEUX.length], sansAbonnement: true});
