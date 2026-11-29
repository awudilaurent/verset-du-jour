// Génère la vidéo du jour (ou d'un jour précis).
// Usage :
//   node scripts/rendu.mjs              → verset du jour (selon la date)
//   node scripts/rendu.mjs --jour 5     → 5e verset du fichier
//   node scripts/rendu.mjs --tous       → toutes les vidéos
//   node scripts/rendu.mjs --sans-voix  → sans voix off
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {creerMoteur, genererVoix} from './voix.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const versets = JSON.parse(fs.readFileSync(path.join(racine, 'data/versets.json'), 'utf8'));
const config = JSON.parse(fs.readFileSync(path.join(racine, 'config.json'), 'utf8'));

const args = process.argv.slice(2);
const jourDeLAnnee = () => {
  const d = new Date();
  return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
};

let indices;
if (args.includes('--tous')) indices = versets.map((_, i) => i);
else if (args.includes('--jour')) indices = [Number(args[args.indexOf('--jour') + 1]) - 1];
else indices = [(jourDeLAnnee() - 1) % versets.length];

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

// Musique : un fichier différent chaque jour parmi ceux de public/music (facultatif)
const dossierMusique = path.join(racine, 'public/music');
const musiques = fs.existsSync(dossierMusique)
  ? fs.readdirSync(dossierMusique).filter((f) => /\.(mp3|wav|m4a)$/i.test(f)).sort()
  : [];

// Rotation quotidienne (voix, fond, animation) : selon la date pour la vidéo du jour, selon le n° sinon
const modeJour = !args.includes('--tous') && !args.includes('--jour');
const decalage = bonus ? 1 + Math.floor(Math.random() * 997) : 0; // bonus : autre décor, autre animation, autre voix
const rang = (i) => (modeJour ? Math.floor(Date.now() / 86400000) : i) + decalage;

// Voix off (edge-tts ou Piper, gratuites) : générée AVANT l'assemblage, car Remotion copie public/ au moment du bundle
const voixActive = config.voix?.active !== false && !args.includes('--sans-voix');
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
    const moteur = await creerMoteur(configDuJour);
    voixParIndice[i] = await genererVoix(moteur, versets[i], dossierPublic, cle, configDuJour);
    console.log(`🎙  Voix prête : ${cle} (${moteur.nom() === 'edge' ? voixDuJour : 'Piper, secours'})`);
  }
}

// Rotation des styles selon la date : 7 fonds × 6 animations → 42 combinaisons, et même quand la liste
// de versets recommence, un verset revient avec un autre fond et une autre animation.
// (à garder en accord avec FONDS dans src/Fond.tsx et ANIMATIONS dans src/VersetVideo.tsx)
// Un verset peut imposer son style avec "fond" et "animation" dans data/versets.json.
const FONDS = ['particules', 'aurore', 'rayons', 'bokeh', 'etoiles', 'vagues', 'nuages'];
const ANIMATIONS = ['monte', 'fondu', 'zoom', 'glisse', 'lumiere', 'descend'];

const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
fs.mkdirSync(path.join(racine, 'out'), {recursive: true});

for (const i of indices) {
  const v = versets[i];
  if (!v) throw new Error(`Aucun verset n°${i + 1}`);
  const inputProps = {
    ...v,
    compte: config.compte,
    musique: musiques.length ? `music/${musiques[i % musiques.length]}` : null,
    voix: voixParIndice[i] ?? null,
    fond: v.fond ?? FONDS[rang(i) % FONDS.length],
    animation: v.animation ?? ANIMATIONS[rang(i) % ANIMATIONS.length],
  };
  const navigateur = process.env.CHROME_PATH || null;
  const composition = await selectComposition({serveUrl, id: 'Verset', inputProps, browserExecutable: navigateur});
  const sortie = path.join(racine, 'out', bonus ? 'bonus.mp4' : `jour-${String(i + 1).padStart(3, '0')}.mp4`);
  await renderMedia({
    composition, serveUrl, codec: 'h264', outputLocation: sortie, inputProps,
    browserExecutable: navigateur,
    x264Preset: 'veryfast',
  });
  // Métadonnées pour la publication
  fs.writeFileSync(sortie.replace('.mp4', '.json'), JSON.stringify({
    titre: `${v.question} | ${v.reference} #versetdujour`,
    description: `« ${v.texte} »\n— ${v.reference} (Louis Segond 1910)\n\n${v.application}\n\nÉcris « Amen » si ce verset te parle 🙏\n\n${config.hashtags}`,
    fichier: path.basename(sortie),
  }, null, 2));
  console.log(`✔ ${sortie} (fond : ${inputProps.fond}, animation : ${inputProps.animation})`);
}
