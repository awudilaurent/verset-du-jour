// Génère la vidéo du jour (ou d'un jour précis).
// Usage :
//   node scripts/rendu.mjs              → verset du jour (selon la date)
//   node scripts/rendu.mjs --jour 5     → 5e verset du fichier
//   node scripts/rendu.mjs --tous       → toutes les vidéos
//   node scripts/rendu.mjs --sans-voix  → sans voix off
//   node scripts/rendu.mjs --edition midi|soir → édition de midi (exhortation, déclaration, promesse, en alternance)
//                                                  ou du soir (bénédiction, prière, méditation, en alternance)
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {creerMoteur, genererVoix, lecturePerso, voixPerso} from './voix.mjs';
import {genererMusique} from './musique.mjs';
import {appelPersonnalise, styleDuJour} from './appel.mjs';
import {avecAbonnement, finSimple, styleFin} from './fins.mjs';
import {motsCles, seoVerset, titreVerset, NOM_TYPE} from './seo.mjs';
// Pas de tiret cadratin (« — ») dans les textes ni les descriptions : remplacé par une virgule
const sansTirets = (x) => (typeof x === 'string' ? x.replace(/\s*—\s*/g, ', ').replace(/\s+–\s+/g, ', ').replace(/^, /gm, '')
  : Array.isArray(x) ? x.map(sansTirets) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, sansTirets(v)])) : x);

const racine = path.resolve(import.meta.dirname, '..');
const argsEd = process.argv.slice(2);
const EDITION = argsEd.includes('--edition') ? argsEd[argsEd.indexOf('--edition') + 1] : 'matin';
if (!['matin', 'midi', 'soir', 'carte', 'serie', 'moment'].includes(EDITION)) throw new Error(`Édition inconnue : ${EDITION}`);
// « Moment clé » (Noël, fin d'année, Pâques…) : un Short en plus, écrit pour cette date dans data/moments.json. --date AAAA-MM-JJ pour un essai.
const DATE_MOMENT = argsEd.includes('--date') ? argsEd[argsEd.indexOf('--date') + 1] : new Date().toISOString().slice(0, 10);
const versets = EDITION === 'moment'
  ? JSON.parse(fs.readFileSync(path.join(racine, 'data', 'moments.json'), 'utf8')).map((m) => ({...m.court, date: m.date, nomMoment: m.nom}))
  : JSON.parse(fs.readFileSync(path.join(racine, 'data', EDITION === 'matin' ? 'versets.json' : `${EDITION}.json`), 'utf8'));
// Chaque type de contenu : ce qui est dit et écrit autour du verset
const TYPES = {
  exhortation: {etiquette: 'COURAGE POUR AUJOURD’HUI', intro: 'Lève la tête, et reçois ceci.', titre: 'Exhortation', moment: 'jour',
    cta: "Écris Amen si tu reçois cette parole. Et partage-la à quelqu'un qui a besoin de courage.", ctaSous: 'et partage à quelqu’un qui a besoin de courage'},
  declaration: {etiquette: 'DÉCLARE AVEC MOI', intro: 'Déclare avec moi, à voix haute.', titre: 'Déclaration', moment: 'jour',
    cta: "Écris : je le déclare. Et partage à quelqu'un qui doit l'entendre.", ctaMot: 'Je le déclare', ctaSous: 'et partage à quelqu’un qui doit l’entendre'},
  promesse: {etiquette: 'SA PROMESSE POUR TOI', intro: 'Pose la main sur ton cœur : cette promesse est pour toi.', titre: 'Promesse de Dieu', moment: 'jour',
    cta: "Écris Amen si tu crois cette promesse. Et partage-la."},
  benediction: {etiquette: 'BÉNÉDICTION DU SOIR', intro: 'Reçois cette bénédiction.', titre: 'Bénédiction du soir', moment: 'nuit',
    cta: 'Écris Amen, et bonne nuit dans la paix de Dieu.', ctaSous: 'et bonne nuit dans la paix de Dieu'},
  priere: {etiquette: 'PRIONS ENSEMBLE', intro: 'Ferme les yeux, et prie avec moi.', titre: 'Prière du soir', moment: 'nuit',
    cta: 'Écris Amen si tu as prié avec moi. Bonne nuit.', ctaSous: 'si tu as prié avec moi. Bonne nuit'},
  meditation: {etiquette: 'MÉDITE CE SOIR', intro: 'Respire un grand coup, et médite ceci.', titre: 'Méditation du soir', moment: 'crepuscule',
    cta: 'Écris Amen, et que la paix de Dieu garde ton cœur.', ctaSous: 'et que la paix de Dieu garde ton cœur'},
};
// soir : la bénédiction (la moins vue, 410 vues en moyenne) laisse la place à la prière guidée et à la méditation
const TYPES_EDITION = {midi: ['exhortation', 'declaration', 'promesse'], soir: ['priere', 'meditation']};
// matin : une action concrète avant l'application (les vidéos où l'on fait un geste sont les plus vues)
const GESTES_MATIN = ['Pose la main sur ton cœur, et reçois ceci.', 'Dis-le à voix haute avec moi.', 'Ferme les yeux un instant, et reçois ceci.', 'Respire un grand coup, et garde ceci pour aujourd\'hui.', 'Lève les mains, et reçois ceci.'];
// midi et soir : le geste avant l'application change aussi à chaque vidéo (avant : une seule phrase fixe par type)
const GESTES_TYPE = {
  exhortation: ['Lève la tête, et reçois ceci.', 'Tiens-toi debout, et écoute bien.', 'Prends une grande respiration, et garde ceci.', 'Regarde devant toi, et reçois ceci.'],
  declaration: ['Déclare avec moi, à voix haute.', 'Répète ces mots après moi.', 'Dis-le avec ta propre voix.', 'Prononce ceci avec foi.'],
  promesse: ['Pose la main sur ton cœur : cette promesse est pour toi.', 'Ouvre tes mains, et reçois cette promesse.', 'Ferme les yeux, et accueille cette promesse.', 'Garde bien cette promesse avec toi.'],
  priere: ['Ferme les yeux, et prie avec moi.', 'Joins les mains, et prions ensemble.', 'Baisse la tête un instant, et prie avec moi.', 'Parle à Dieu avec ces mots.'],
  meditation: ['Respire un grand coup, et médite ceci.', 'Fais silence un instant, et pense à ceci.', 'Installe-toi bien, et médite ces mots.', 'Ferme les yeux, et laisse ces mots descendre en toi.'],
};
// quand l'accroche demande déjà un geste, l'application commence simplement (pas deux gestes de suite)
const INTROS_SIMPLES = ["Pour aujourd'hui, garde ceci.", 'Voici ce que tu peux retenir.', 'Emporte cette parole avec toi.', 'Et pour toi, maintenant.'];
const config = JSON.parse(fs.readFileSync(path.join(racine, 'config.json'), 'utf8'));

const args = process.argv.slice(2);
// « Passe le cap » (data/passe-le-cap.json) : aux dates prévues, une vidéo écrite pour ce jour prend la place de l'édition
// du matin, de midi ou du soir. Les autres jours, rien ne change. Pour l'enlever : vider le fichier.
let special = null;
if (!args.some((a) => ['--tous', '--jour', '--bonus'].includes(a))) {
  try {
    special = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'passe-le-cap.json'), 'utf8')).find((x) => x.date === DATE_MOMENT && x.edition === EDITION && x.texte) ?? null;
  } catch { /* pas de vidéo spéciale */ }
}
const ECRIT = EDITION === 'moment' || !!special; // texte, photos et fin écrits à la main
const jourDeLAnnee = () => {
  const d = new Date();
  return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
};

// Nouveaux versets (écrits fin décembre 2026) : à partir de la date « des », chaque liste continue juste après les anciens,
// un cran par jour, sans jamais repartir de zéro au 1er janvier (l'ancien compteur du matin repassait les mêmes versets).
// Avant cette date, l'ancien calcul est gardé, sur les anciens versets seulement. Pour en ajouter d'autres : les mettre à la fin.
const SUITE = {
  matin: {des: '2027-01-02', anciens: 30},
  carte: {des: '2027-01-05', anciens: 24},
  midi: {des: '2027-01-05', anciens: {exhortation: 9, declaration: 8, promesse: 8}},
  soir: {des: '2027-01-08', anciens: {priere: 8, meditation: 8}},
};
// parTour : nombre de jours entre deux vidéos de la même liste (1 le matin, 3 par type à midi, 2 par type le soir)
const suivant = (edition, liste, ancienRang, parTour = 1, type = null) => {
  const {des, anciens} = SUITE[edition];
  const nAnciens = type ? anciens[type] : anciens;
  const jour = Math.floor(Date.now() / 86400000);
  const debut = Math.floor(Date.parse(des) / 86400000);
  if (jour < debut) return ancienRang % Math.min(nAnciens, liste.length);
  return (nAnciens + Math.floor(jour / parTour) - Math.floor(debut / parTour)) % liste.length;
};

// « La série » (data/serie.json) : le mercredi à la place de la carte du jour, et le samedi et le dimanche à 9 h en plus.
// Des séries de 6 versets sur un thème (Paix, Courage…) ; chaque jour de série prend le verset suivant.
const JOURS_SERIE = [0, 3, 6]; // dimanche, mercredi, samedi (jour UTC = heure de Lomé)
const rangSerie = (quand = new Date()) => {
  let r = 0;
  const aujourdhui = Date.UTC(quand.getUTCFullYear(), quand.getUTCMonth(), quand.getUTCDate());
  for (let d = Date.UTC(2026, 11, 7); d < aujourdhui; d += 86400000) if (JOURS_SERIE.includes(new Date(d).getUTCDay())) r++;
  return r; // nombre de jours de série déjà passés avant aujourd'hui
};
let serieDuJour = null;
let indices;
if (special) {
  versets.push(special);
  indices = [versets.length - 1];
  TYPES[special.type] = special.habillage;
  console.log(`🎆 Passe le cap : ${special.nom} — ${special.reference}`);
}
else if (args.includes('--tous')) indices = versets.map((_, i) => i);
else if (args.includes('--jour')) indices = [Number(args[args.indexOf('--jour') + 1]) - 1];
else if (EDITION === 'moment') {
  const k = versets.findIndex((v) => v.date === DATE_MOMENT && v.texte);
  if (k < 0) throw new Error(`Aucun moment clé prévu le ${DATE_MOMENT} (data/moments.json)`);
  indices = [k];
  TYPES.moment = versets[k].habillage; // étiquette, ciel et fin de la vidéo propres à ce moment
  console.log(`🎉 Moment clé : ${versets[k].nomMoment} — ${versets[k].reference}`);
}
else if (EDITION === 'serie') {
  const r = rangSerie();
  indices = [r % versets.length];
  const v = versets[indices[0]];
  const total = versets.filter((x) => x.serie === v.serie).length;
  const rang = versets.slice(0, indices[0] + 1).filter((x) => x.serie === v.serie).length;
  serieDuJour = {nom: v.serie, rang, total};
  console.log(`📖 Série « ${v.serie} » ${rang}/${total} : ${v.reference}`);
}
else if (EDITION === 'carte') {
  // « La carte du jour » : un verset à part (data/carte.json), le suivant chaque jour
  indices = [suivant('carte', versets, Math.floor(Date.now() / 86400000))];
  console.log(`🕊  Carte du jour : ${versets[indices[0]].reference}`);
}
else if (EDITION !== 'matin') {
  // un type différent chaque jour (exhortation, puis déclaration, puis promesse…), et dans ce type, le verset suivant
  const n = Math.floor(Date.now() / 86400000);
  const types = TYPES_EDITION[EDITION];
  const type = types[n % types.length];
  const duType = versets.map((v, k) => [v, k]).filter(([v]) => v.type === type);
  indices = [duType[suivant(EDITION, duType, Math.floor(n / types.length), types.length, type)][1]];
  console.log(`🕊  Édition ${EDITION} : ${TYPES[type].titre} — ${versets[indices[0]].reference}`);
}
else indices = [suivant('matin', versets, jourDeLAnnee() - 1)];
// Message de midi : un vrai encouragement qui part de l'image du verset (data/encouragements-midi.json), dit d'une traite.
// Pour revenir à l'ancien (deux phrases et un schéma) : "encouragementMidi": false dans config.json, ou --ancien-message pour un essai.
if (EDITION === 'midi' && !special && config.encouragementMidi !== false && !args.includes('--ancien-message')) {
  const messages = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'encouragements-midi.json'), 'utf8'));
  // Un midi sur trois, le message tient en deux phrases (encouragements-midi-courts.json) ; le jour change de type à chaque fois,
  // pour que les encouragements, les déclarations et les promesses y passent tous. --court ou --long pour forcer (essai).
  const j = Math.floor(Date.now() / 86400000);
  const court = args.includes('--court') || (!args.includes('--long') && (Math.floor(j / 3) + j) % 3 === 0);
  const courts = court ? JSON.parse(fs.readFileSync(path.join(racine, 'data', 'encouragements-midi-courts.json'), 'utf8')) : {};
  console.log(`💛 Message de midi : ${court ? 'court (2 phrases)' : 'long (5 phrases)'}`);
  versets.forEach((v, k) => {
    const phrases = courts[v.reference] ?? messages[v.reference];
    if (phrases?.length) versets[k] = {...v, encouragement: phrases, application: phrases.join(' ').replaceAll('*', '')};
  });
}
// Accroche du tout début : une vidéo sur deux ouvre avec un geste à faire (champ « accroche » de chaque verset, jamais deux fois
// les mêmes mots), l'autre garde la question. On pourra comparer les deux. --accroche geste|question pour forcer (essai).
const N_JOUR = Math.floor(Date.now() / 86400000);
const intro4 = (l) => l[Math.floor(N_JOUR / 3) % l.length];
const tourGeste = (EDITION === 'soir' ? Math.floor(N_JOUR / 2) : N_JOUR + Math.floor(N_JOUR / 30) + ({midi: 1, serie: 1}[EDITION] ?? 0)) % 2 === 0;
const forceAccroche = args.includes('--accroche') ? args[args.indexOf('--accroche') + 1] : null;
const ouvrir = (v) => (v?.accroche && (forceAccroche ? forceAccroche === 'geste' : tourGeste)
  ? {...v, questionTitre: v.question, question: v.accroche, geste: true} : v);
// textes propres au type (midi, soir) ajoutés au verset
const enrichir0 = (v) => (v.encouragement ? {...v, intro: '', cta: TYPES[v.type]?.cta} : v.type && TYPES[v.type] ? {...v, intro: v.geste ? intro4(INTROS_SIMPLES) : intro4(GESTES_TYPE[v.type] ?? [TYPES[v.type].intro]), cta: TYPES[v.type].cta}
  : v.geste && !v.intro ? {...v, intro: intro4(INTROS_SIMPLES)}
  : EDITION === 'matin' && !v.intro ? {...v, intro: GESTES_MATIN[Math.floor(Date.now() / 86400000) % GESTES_MATIN.length]} : v);
// Fin personnalisée selon le verset (--appel, ou "appelPersonnalise": true dans config.json) : voir scripts/appel.mjs
const appels = {};
// Fins variées : « Abonne-toi » une fois sur trois, et souvent un mot tout simple à écrire (scripts/fins.mjs)
const FINS_VARIEES = config.finsVariees !== false;
const abonner = !FINS_VARIEES || avecAbonnement(EDITION, N_JOUR);
const enrichir = (v, i) => (appels[i] ? {...enrichir0(v), cta: appels[i].voix} : enrichir0(v));

// --bonus : « un autre verset » (bouton de l'app). Un verset au hasard, d'un autre thème que celui du jour,
// avec un autre décor et une autre voix. Il ne remplace pas la vidéo du jour et n'est jamais publié.
const bonus = args.includes('--bonus');
if (bonus) {
  const duJour = versets[indices[0]];
  const autres = versets.map((_, k) => k).filter((k) => k !== indices[0] && versets[k].mot !== duJour.mot && versets[k].palette !== duJour.palette);
  const choix = autres.length ? autres : versets.map((_, k) => k).filter((k) => k !== indices[0]);
  indices = [choix[Math.floor(Math.random() * choix.length)]];
  console.log(`✨ Autre verset : ${versets[indices[0]].reference} (au lieu de ${duJour.reference})`);
}

if (EDITION !== 'carte' && !args.includes('--tous')) for (const i of indices) {
  versets[i] = ouvrir(versets[i]);
  console.log(`👉 Accroche (${versets[i]?.geste ? 'geste' : 'question'}) : ${versets[i]?.question}`);
}

// Musique : un fichier différent chaque jour parmi ceux de public/music (facultatif)
const dossierMusique = path.join(racine, 'public/music');
const musiques = fs.existsSync(dossierMusique)
  ? fs.readdirSync(dossierMusique).filter((f) => /\.(mp3|wav|m4a)$/i.test(f)).sort()
  : [];

// Rotation quotidienne (voix, fond, animation) : selon la date pour la vidéo du jour, selon le n° sinon
const modeJour = !args.includes('--tous') && !args.includes('--jour');
const decalage = bonus ? 1 + Math.floor(Math.random() * 997) : {matin: 0, midi: 1, soir: 2, serie: 3, moment: 4}[EDITION]; // bonus : autre décor, autre animation, autre voix ; midi et soir : décalés
const rang = (i) => (modeJour ? Math.floor(Date.now() / 86400000) : i) + decalage;

// Voix off (edge-tts ou Piper, gratuites) : générée AVANT l'assemblage, car Remotion copie public/ au moment du bundle
// la carte du jour n'a pas de voix : une musique douce créée par le code (aucun droit d'auteur)
const CARTE = EDITION === 'carte';
// un jour sur deux, la carte est une IMAGE fixe (Facebook, Instagram, TikTok) ; en alternance avec l'info choc de Tech en 60
const formatImpose = args.includes('--format') ? args[args.indexOf('--format') + 1] : null;
const IMAGE = CARTE && (formatImpose ? formatImpose === 'image' : config.carteImage === true && Math.floor(Date.now() / 86400000) % 2 === 0); // par défaut : toujours en vidéo avec une musique douce (pour aller aussi sur YouTube)
if (CARTE && !IMAGE) genererMusique('doux', 10.6, `${new Date().toISOString().slice(0, 10)}-carte`, path.join(racine, 'public', 'musique', 'carte.wav'));
const voixActive = !CARTE && config.voix?.active !== false && !args.includes('--sans-voix');
const voixParIndice = {};
if (voixActive) {
  // Plusieurs voix possibles dans config.json (edge.voix = liste) : elles alternent selon le jour.
  // Un verset peut imposer la sienne avec "voix": "fr-FR-HenriNeural" dans data/versets.json.
  const listeVoix = [config.voix?.edge?.voix ?? 'fr-FR-DeniseNeural'].flat();
  for (const nom of listeVoix) {
    if (/Multilingual/i.test(nom)) console.warn(`⚠ ${nom} est une voix multilingue : elle peut lire certains mots (ex. « Amen ») à l'anglaise.`);
  }
  const dossierPublic = path.join(racine, 'public');
  fs.rmSync(path.join(dossierPublic, 'voix'), {recursive: true, force: true});
  for (const i of indices) {
    if (!versets[i]) throw new Error(`Aucun verset n°${i + 1}`);
    const cle = `jour-${String(i + 1).padStart(3, '0')}`;
    const voixDuJour = versets[i].voix ?? listeVoix[rang(i) % listeVoix.length];
    const configDuJour = {...config, voix: {...config.voix, edge: {...config.voix?.edge, voix: voixDuJour}}};
    // voix Gemini : seulement avec --voix-gemini (essai) ; femme si la voix du jour est Denise, homme si c'est Henri
    // voix Gemini : avec --voix-gemini, ou une vidéo sur deux si config.voix.gemini.melange
    const avecGemini = args.includes('--voix-gemini') || (!ECRIT && config.voix?.gemini?.melange === true && rang(i) % 2 === 1);
    if (avecGemini) configDuJour.voix.gemini = {voix: /Henri/.test(voixDuJour) ? 'Algieba' : 'Sulafat', ...config.voix?.gemini};
    const moteur = await creerMoteur(configDuJour);
    // ta voix (enregistrée dans le Studio) : seulement avec --ma-voix (essai) ou une fois activée dans config.json
    let perso = args.includes('--ma-voix') || config.voix?.perso === true ? voixPerso(rang(i)) : null;
    // tes lectures (bouton « Refaire avec ma voix ») : --lecture <clé>, parties accroche, reference, verset, application, cta
    const lecture = args.includes('--lecture') ? lecturePerso(args[args.indexOf('--lecture') + 1]) : null;
    if (lecture) { perso = {...(perso ?? {}), lecture}; console.log(`🎙  Tes lectures : ${Object.keys(lecture).join(', ')}`); }
    if (perso) console.log(`🎙  Ta voix : ${[perso.debut && 'début', perso.fin && 'fin'].filter(Boolean).join(' et ')}`);
    if (FINS_VARIEES) {
      if (!abonner) configDuJour.voix = {...configDuJour.voix, abonnement: ''};
      console.log(abonner ? '🔔 Abonnement : demandé dans cette vidéo' : '🔕 Abonnement : pas dans cette vidéo');
    }
    if (!ECRIT && (args.includes('--appel') || config.appelPersonnalise === true)) {
      const moment = TYPES[versets[i].type]?.moment;
      const quand = moment === 'nuit' || moment === 'crepuscule' ? 'nuit' : moment === 'jour' ? 'jour' : 'matin';
      const style = args.includes('--style-fin') ? args[args.indexOf('--style-fin') + 1] : FINS_VARIEES ? styleFin(EDITION, N_JOUR) : styleDuJour({midi: 1, soir: 1, serie: 1}[EDITION] ?? 0);
      appels[i] = style === 'simple' ? finSimple(EDITION, N_JOUR, quand, versets[i].type) : await appelPersonnalise(versets[i], quand, style);
      console.log(appels[i] ? `💬 Fin personnalisée (${appels[i].style}) : « ${appels[i].mot} » · ${appels[i].sous}` : '💬 Fin habituelle');
    }
    voixParIndice[i] = await genererVoix(moteur, enrichir(versets[i], i), dossierPublic, cle, configDuJour, perso);
    console.log(`🎙  Voix prête : ${cle} (${moteur.nom() === 'edge' ? voixDuJour : moteur.nom().startsWith('Gemini') ? moteur.nom() : 'Piper, secours'})`);
  }
}

// Rotation des styles selon la date : 7 fonds × 6 animations → 42 combinaisons, et même quand la liste
// de versets recommence, un verset revient avec un autre fond et une autre animation.
// (à garder en accord avec FONDS dans src/Fond.tsx et ANIMATIONS dans src/VersetVideo.tsx)
// Un verset peut imposer son style avec "fond" et "animation" dans data/versets.json.
const FONDS = ['particules', 'aurore', 'rayons', 'bokeh', 'etoiles', 'vagues', 'nuages'];
const ANIMATIONS = ['monte', 'fondu', 'zoom', 'glisse', 'lumiere', 'descend'];

// vraies photos en fond : seulement avec --photos (essai). Cherchées AVANT la préparation du rendu (bundle),
// sinon elles ne font pas partie des fichiers de la vidéo.
const photosParIndice = {};
// photos : avec --photos, ou une vidéo sur deux si config.photos.melange (décalé par rapport à la voix)
const photosMelange = config.photos?.melange === true;
if ((args.includes('--photos') || photosMelange) && !CARTE) { // moment clé : toujours des photos
  const {chercherPhotos} = await import('./photos.mjs');
  for (const i of indices) {
    const v = versets[i];
    if (!v) continue;
    if (!ECRIT && !args.includes('--photos') && Math.floor(rang(i) / 2) % 2 !== 0) continue;
    photosParIndice[i] = await chercherPhotos({
      textes: [v.encouragement ? `${v.question} (début d'une vidéo sur ce verset : ${v.texte})` : v.question, v.texte,
        v.encouragement ? `Le lieu ou l'objet dont parle ce message : ${v.application}` : v.application, `${v.mot} — ${v.texte}`],
      ...(v.photos ? {requetes: v.photos} : {}),
      dossierPublic: path.join(racine, 'public'), cle: `jour-${String(i + 1).padStart(3, '0')}`, graine: rang(i), defaut: 'peaceful nature light',
      consigne: 'Vidéo chrétienne du verset du jour : photos paisibles et lumineuses (nature, ciel, lumière, mains, chemin, vie quotidienne simple), sans visage en gros plan, sans texte, sans symbole religieux d’une autre religion.' + (v.encouragement ? ' Jamais d’animal ni de bouche ouverte.' : ''),
    });
  }
}
// Pas de fichier dans public/music : une musique douce créée par le code (aucun droit d'auteur), différente chaque jour
// (« musiqueFond »: false dans config.json pour l'enlever)
let musiqueFond = null;
if (!CARTE && !musiques.length && config.musiqueFond !== false) {
  // ambiance qui change chaque jour (et entre le matin et le soir) : nappe douce, piano, harpe, orgue, aube
  const AMBIANCES = config.ambiances ?? ['doux', 'piano', 'harpe', 'orgue', 'aube'];
  const ambiance = AMBIANCES[(Math.floor(Date.now() / 86400000) + decalage) % AMBIANCES.length];
  console.log(`🎵 Ambiance : ${ambiance}`);
  genererMusique(ambiance, 120, `${new Date().toISOString().slice(0, 10)}-${EDITION}-${decalage}`, path.join(racine, 'public', 'musique', 'fond.wav'));
  musiqueFond = 'musique/fond.wav';
}
const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
fs.mkdirSync(path.join(racine, 'out'), {recursive: true});

for (const i of indices) {
  const v = versets[i];
  if (!v) throw new Error(`Aucun verset n°${i + 1}`);
  const ty = TYPES[v.type] ?? {};
  const inputProps = CARTE ? {...v, compte: config.compte, musique: IMAGE ? null : 'musique/carte.wav'} : {
    ...v, photos: undefined,
    etiquette: ty.etiquette ?? (serieDuJour ? `SÉRIE « ${serieDuJour.nom.toUpperCase()} » · ${serieDuJour.rang}/${serieDuJour.total}` : undefined), ctaMot: appels[i]?.mot ?? ty.ctaMot, ctaSous: appels[i]?.sous ?? ty.ctaSous, abonnement: abonner, moment: ty.moment,
    compte: config.compte,
    musique: musiques.length ? `music/${musiques[i % musiques.length]}` : musiqueFond,
    voix: voixParIndice[i] ?? null,
    fond: v.fond ?? FONDS[rang(i) % FONDS.length],
    animation: v.animation ?? ANIMATIONS[rang(i) % ANIMATIONS.length],
  };
  if (photosParIndice[i]) inputProps.photos = photosParIndice[i];
  const navigateur = process.env.CHROME_PATH || null;
  Object.assign(inputProps, sansTirets(inputProps)); // textes affichés sans tiret cadratin
  const composition = await selectComposition({serveUrl, id: IMAGE ? 'CarteImage' : CARTE ? 'Carte' : 'Verset', inputProps, browserExecutable: navigateur});
  const prefixe = EDITION === 'matin' ? 'jour' : EDITION;
  const sortie = path.join(racine, 'out', bonus ? 'bonus.mp4' : `${prefixe}-${String(i + 1).padStart(3, '0')}.${IMAGE ? 'jpg' : 'mp4'}`);
  if (IMAGE) {
    await renderStill({composition, serveUrl, output: sortie, frame: 290, inputProps, browserExecutable: navigateur, imageFormat: 'jpeg', jpegQuality: 92});
  } else {
    await renderMedia({
      composition, serveUrl, codec: 'h264', outputLocation: sortie, inputProps,
      browserExecutable: navigateur,
      x264Preset: 'veryfast',
    });
  }
  // Aperçu (miniature YouTube, couverture Instagram) : la question 4 fois sur 5, le verset 1 fois sur 5.
  // Tu peux en choisir un autre dans le Studio (bouton « Choisir l'aperçu »).
  let apercu = null;
  if (!IMAGE && !CARTE) {
    try {
      const img = (sec) => Math.ceil((sec ?? 0) * 30);
      const vx = voixParIndice[i];
      const dureeApp = vx ? Math.max(150, 9 + img(vx.application.duree) + 24) : 150;
      const dureeCta = vx ? Math.max(105, 9 + img(vx.cta.duree) + 24) : 105;
      const dureeAccroche = vx ? Math.max(105, 9 + img(vx.accroche.duree) + 15) : 105;
      const sorte = bonus || rang(i) % 5 !== 4 ? 'question' : 'verset';
      const frameQuestion = Math.min(45, dureeAccroche - 15);
      const frameVerset = composition.durationInFrames - dureeCta - dureeApp - 15; // tout le verset est affiché
      const frame = sorte === 'question' ? frameQuestion : frameVerset;
      const fichierApercu = `apercu-${path.basename(sortie, '.mp4')}.jpg`;
      await renderStill({composition, serveUrl, output: path.join(racine, 'out', fichierApercu), frame, inputProps, browserExecutable: navigateur, imageFormat: 'jpeg', jpegQuality: 90});
      const sec = (f) => Math.round((f / 30) * 10) / 10;
      apercu = {apercu: fichierApercu, apercuSorte: sorte, apercuSec: sec(frame), apercuQuestion: sec(frameQuestion), apercuVerset: sec(frameVerset)};
      console.log(`🖼  Aperçu : ${sorte} (${apercu.apercuSec} s)`);
    } catch (e) { console.warn(`⚠ Aperçu non créé : ${e.message}`); }
  }
  // Métadonnées pour la publication
  const seo = seoVerset({...v, question: v.questionTitre ?? v.question}, special ? 'matin' : EDITION); // « Passe le cap » : pas « Prière du soir » dans la description
  fs.writeFileSync(sortie.replace(/\.(mp4|jpg)$/, '.json'), JSON.stringify(sansTirets({
    ...(apercu ?? {}),
    titre: v.titreVideo ? v.titreVideo : CARTE ? titreVerset(v.meditation.split(/[.?!]/)[0].trim(), v.reference, 'Parole du jour')
      : ty.titre ? titreVerset(`${NOM_TYPE[v.type] ?? ty.titre} : ${v.questionTitre ?? v.question}`, v.reference)
      : titreVerset(v.questionTitre ?? v.question, v.reference, 'Verset du jour', serieDuJour ? `Série ${serieDuJour.nom} ${serieDuJour.rang}/${serieDuJour.total}` : null),
    description: [`${seo.entete}`, `« ${v.texte} » (Bible Louis Segond 1910)`, [CARTE ? v.meditation : v.application, seo.aide].filter(Boolean).join('\n'),
      appels[i] ? `Écris « ${appels[i].mot} »${appels[i].sous ? ` ${appels[i].sous}` : ''} 🙏` : `${ty.ctaMot ? `Écris « ${ty.ctaMot} »` : 'Écris « Amen »'} si cette parole te parle 🙏`,
      '🔔 Abonne-toi pour recevoir un verset de la Bible chaque jour et une prière chaque soir.',
      config.lienChaines ? `🔗 Toutes nos chaînes : ${config.lienChaines}` : null, v.hashtags ?? seo.hashtags].filter(Boolean).join('\n\n'),
    motsCles: v.motsCles ? motsCles([v.reference, ...v.motsCles, ...seo.motsCles]) : seo.motsCles,
    accroche: v.geste ? 'geste' : 'question', // pour comparer les deux dans les statistiques
    fichier: path.basename(sortie),
    edition: EDITION,
    ...(IMAGE ? {format: 'image'} : {}),
    type: v.type ?? 'verset',
  }), null, 2));
  console.log(`✔ ${sortie}${CARTE ? ' (carte du jour)' : ` (fond : ${inputProps.fond}, animation : ${inputProps.animation})`}`);
}
