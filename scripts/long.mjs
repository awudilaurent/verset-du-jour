// Vidéo longue en paysage (16:9) : méditation ou étude d'un chapitre.
//   node scripts/long.mjs psaume-22        → out/long-psaume-22.mp4
// Le contenu est dans data/longs/<id>.json (sections → plans). Les plans « lecture » sont remplis avec le texte
// Louis Segond 1910 (domaine public) gardé dans data/longs/bible/<livre>-<chapitre>.json.
// Deux voix : Henri lit la Bible, Denise parle. Musique douce créée par le code.
import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {creerMoteur, memeVoix, piste} from './voix.mjs';
import {genererMusique} from './musique.mjs';
import {INFOS_COURTS} from './formats-courts.mjs';
import {motsClesLong} from './seo.mjs';
import {decouper} from './coupes.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--'));
if (!id) throw new Error('Donne l’identifiant : node scripts/long.mjs psaume-22');
const config = JSON.parse(fs.readFileSync(path.join(racine, 'config.json'), 'utf8'));
const doc = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'longs', `${id}.json`), 'utf8'));
const FPS = 30;
const dossierPublic = path.join(racine, 'public');
const sansTirets = (t) => t.replace(/\s*[—–]\s*/g, ', ').replace(/\s+/g, ' ').trim();

// ---------- Texte biblique ----------
const chapitreBible = async (livre, chap) => {
  const f = path.join(racine, 'data', 'longs', 'bible', `${livre}-${chap}.json`);
  if (!fs.existsSync(f)) {
    const r = await fetch(`https://api.getbible.net/v2/ls1910/${livre}/${chap}.json`, {signal: AbortSignal.timeout(30000)});
    if (!r.ok) throw new Error(`Texte biblique introuvable (${r.status})`);
    fs.writeFileSync(f, await r.text());
  }
  return JSON.parse(fs.readFileSync(f, 'utf8')).verses.map((v) => ({n: v.verse, texte: v.text.replace(/\s+/g, ' ').replace(/\s*-\s*$/, '').trim()}));
};

// ---------- Plans à plat ----------
// Accroche à l'écran : les premières phrases s'affichent en grand, mot à mot, sur des photos qui changent ; le titre vient après
// (avant : un écran de titre figé pendant 20 secondes). Seulement pour les textes écrits avec ces nouvelles règles.
const decouperIntro = (p) => {
  const ph = phrases(p.voix);
  const fin = [];
  while (ph.length > 1 && fin.join(' ').length < 40) fin.unshift(ph.pop());
  return fin.length ? [...enPlans(ph), {...p, voix: fin.join(' ')}] : [p];
};
// Comme au cinéma : une phrase = un plan, avec sa photo (deux phrases très courtes restent ensemble)
const enPlans = (ph) => {
  const l = [];
  for (const x of ph) { if (l.length && (l.at(-1).length < 28 || x.length < 28) && l.at(-1).length + x.length < 80) l[l.length - 1] += ` ${x}`; else l.push(x); }
  return l.map((voix) => ({k: 'priere', voix, accroche: true}));
};
const phrases = (t) => (t.match(/[^.!?…]+[.!?…]+["»\s]*/g) ?? [t]).map((x) => x.trim()).filter(Boolean);
const introEntiere = doc.sections[0].plans[0].voix;
if (doc.accroche && doc.sections[0].plans[0].k === 'titre') doc.sections[0].plans.splice(0, 1, ...decouperIntro(doc.sections[0].plans[0]));
for (const s of doc.sections) s.plans = s.plans.flatMap((p) => (p.k === 'retour' ? (p.voix ? enPlans(phrases(p.voix)) : []) : [p])); // la fin revient dans la scène du début

const plans = [];
const sections = [];
for (const [si, s] of doc.sections.entries()) {
  sections.push({nom: s.nom, fond: s.fond, palette: s.palette});
  for (const p of s.plans) {
    if (p.k === 'lecture') {
      const vs = (await chapitreBible(p.livre, p.chapitre)).filter((v) => v.n >= p.de && v.n <= p.a);
      vs.forEach((v, i) => plans.push({section: si, qui: 'henri', pause: i === vs.length - 1 ? p.pause : 0, voix: v.texte, vis: {k: 'verset', n: v.n, texte: v.texte, ref: `${p.nomLivre} ${p.chapitre}`, rang: i, total: vs.length}}));
    } else if (p.k === 'liste') {
      p.items.forEach((it, i) => plans.push({section: si, qui: p.qui ?? 'denise', voix: it.voix, vis: {k: 'liste', titre: p.titre, numeros: !!p.numeros, items: p.items.map(({t, s: st}) => ({t, s: st})), actif: i}}));
    } else {
      const {voix, qui, pause, ...vis} = p; // pause : silence en plus après la phrase (secondes), la musique continue
      plans.push({section: si, qui: qui ?? 'denise', pause, voix, vis: p.k === 'priere' ? {...vis, texte: voix} : vis});
    }
  }
}
for (const p of plans) p.voix = sansTirets(p.voix).replace(/^(voix( off)?|voice|narrateur|narratrice)\s*:\s*/i, ''); // jamais d'étiquette lue à voix haute

// ---------- Voix ----------
const moteurs = {
  denise: await creerMoteur({voix: {...config.voix, gemini: undefined, edge: {...config.voix.edge, voix: 'fr-FR-DeniseNeural', debit: '-6%'}}}),
  // la prière se dit plus lentement : on doit pouvoir répéter
  priere: await creerMoteur({voix: {...config.voix, gemini: undefined, edge: {...config.voix.edge, voix: 'fr-FR-DeniseNeural', debit: '-13%'}}}),
  henri: await creerMoteur({voix: {...config.voix, gemini: undefined, edge: {...config.voix.edge, voix: 'fr-FR-HenriNeural', debit: '-10%'}}}),
};
const pauses = {virgule: 0, pointVirgule: 0.45, point: 0.7, ...(config.voix?.pauses ?? {})};
const dossierVoix = path.join(dossierPublic, 'voix', `long-${id}`);
fs.rmSync(dossierVoix, {recursive: true, force: true});
// Moment où chaque mot est dit (réparti selon la longueur des mots dans chaque phrase)
const motsDatés = (segments) => segments.flatMap((s) => {
  const mots = s.texte.replace(/«\s+/g, '«\u00a0').replace(/\s+([»?!:;])/g, '\u00a0$1').split(/[ \t\n]+/).filter(Boolean);
  const total = mots.reduce((a, m) => a + m.length + 1, 0);
  let c = 0;
  return mots.map((m) => { const t = s.debut + ((s.fin - s.debut) * c) / total; c += m.length + 1; return {m, t}; });
});
const MARGE = {verset: 0.45, chapitre: 1.2, titre: 1.4, liste: 0.6, priere: 1.0, fin: 2.5, question: 1.5};
const DEBUT_VOIX = 8; // images avant la voix
let t = 0;
await memeVoix(Object.values(moteurs), async () => { t = 0; for (const [i, p] of plans.entries()) {
  const rel = `voix/long-${id}/${String(i).padStart(3, '0')}.wav`;
  const {duree, segments} = await piste(p.vis.k === 'priere' && !p.vis.accroche && p.qui === 'denise' ? moteurs.priere : moteurs[p.qui], p.voix, path.join(dossierPublic, rel), pauses);
  p.audio = rel;
  p.mots = motsDatés(segments);
  p.debut = t;
  p.duree = Math.ceil((duree + (MARGE[p.vis.k] ?? 0.8) + (p.pause || 0)) * FPS) + DEBUT_VOIX;
  if (p.vis.k === 'chapitre') p.duree = Math.max(p.duree, 3 * FPS);
  t += p.duree;
  process.stdout.write(`\r🎙  Voix ${i + 1}/${plans.length}`);
} });
console.log(`\n⏱  Durée : ${(t / FPS / 60).toFixed(1)} min`);
for (const [si, s] of sections.entries()) {
  const ps = plans.filter((p) => p.section === si);
  s.debut = ps[0].debut;
  s.duree = ps.at(-1).debut + ps.at(-1).duree - s.debut;
}

// ---------- Photos en fond ----------
// Une photo par moment de la vidéo (un plan, 3 versets lus, ou une liste entière), fondu enchaîné et lent zoom.
// Pixabay (clé PIXABAY_API_KEY), sinon Pexels, sinon Openverse ; si rien ne marche, on garde les fonds animés.
let photos = null;
let coupes = []; // plans qui remplacent l'écran toutes les 5 secondes environ
const MISES = ['plein', 'gauche', 'cadre', 'bande', 'plein', 'droite', 'loupe'];
const A_COUPER = ['titre', 'idee', 'citation', 'liste', 'verset', 'priere'];
const cible = t / FPS > 420 ? 7.5 : 5; // étude de plus de 7 minutes : plans un peu plus longs
if (!process.env.SANS_PHOTOS) {
  const groupes = [];
  for (const [i, p] of plans.entries()) {
    // un nouveau plan à la fin d'une phrase ou à une virgule : autre photo, autre mise en page (sauf photos choisies à la main)
    if (!doc.photosChoisies && A_COUPER.includes(p.vis.k)) {
      const debuts = decouper(p.mots, p.duree / FPS, cible);
      const image = (k) => p.debut + DEBUT_VOIX + Math.round(p.mots[k].t * FPS) - 3; // 3 images avant la voix
      for (const [n, k] of debuts.entries()) {
        const mots = p.mots.slice(k, debuts[n + 1] ?? p.mots.length);
        const texte = mots.map((m) => m.m).join(' ');
        // prière : une phrase sur deux change aussi de mise en page dès son premier mot
        const entier = !n && p.vis.k === 'priere' && !p.vis.accroche && i % 2 === 1;
        groupes.push({debut: n ? image(k) : p.debut, k: p.vis.k, n: 9, texte: `${p.vis.accroche ? '[FILM] ' : ''}${p.vis.k === 'liste' && !n ? `${p.vis.titre} : ` : ''}${texte}`,
          ...(n || entier ? {coupe: {section: p.section, film: !!p.vis.accroche, prie: p.vis.k === 'priere', ref: p.vis.k === 'verset' ? `${p.vis.ref} : ${p.vis.n}` : p.vis.k === 'citation' ? p.vis.ref : null,
            mots: mots.map((m) => ({m: m.m, t: Math.max(0, m.t - p.mots[k].t) + (n ? 0 : (DEBUT_VOIX - 3) / FPS)})), fin: debuts[n + 1] ? image(debuts[n + 1]) : p.debut + p.duree, suite: !!debuts[n + 1]}} : {})});
      }
      continue;
    }
    const prec = groupes.at(-1);
    const memeListe = prec && p.vis.k === 'liste' && plans[i - 1].vis.k === 'liste' && plans[i - 1].section === p.section && p.vis.actif > 0;
    const memeLecture = prec && p.vis.k === 'verset' && prec.k === 'verset' && prec.n < 3;
    if (memeListe || memeLecture) { prec.texte += ` ${p.voix}`; prec.n++; continue; }
    groupes.push({debut: p.debut, k: p.vis.k, n: 1, texte: p.vis.k === 'liste' ? `${p.vis.titre} : ${p.voix}` : p.vis.accroche ? `[FILM] ${p.voix}` : p.voix});
  }
  try {
    const {chercherPhotos} = await import('./photos.mjs');
    const srcs = await chercherPhotos({
      textes: groupes.map((g) => g.texte.slice(0, 260)), requetes: doc.photosChoisies ?? null, dossierPublic, cle: `long-${id}`, paysage: true, graine: Math.floor(Date.now() / 864e5), defaut: 'peaceful nature light',
      epoqueBible: doc.format === 'personnage',
      consigne: `Vidéo chrétienne ${doc.photos ? `(${doc.photos})` : doc.format === 'etude' ? `d'étude biblique sur ${doc.titreYoutube}` : INFOS_COURTS[doc.format] ? `(${INFOS_COURTS[doc.format].photos}) : ${doc.titreYoutube}` : 'de méditation d’un verset'} : photos paysage belles et lumineuses qui évoquent le texte (paysages de la Bible : désert, collines, mer, berger et moutons, chemin, village ancien, ciel, lumière, mains, prière), sans visage en gros plan, sans texte, sans symbole d’une autre religion, sans alcool (ni bière, ni vin dans un verre moderne), sans objet moderne qui jure avec la Bible (montgolfière, voiture, avion, écran). EXCEPTION : les textes marqués [FILM] racontent une scène comme au cinéma ; donne pour chacun le plan de film qui montre cette phrase (cadre serré sur un objet ou des mains, fenêtre la nuit, personne de dos, rue, lit, cuisine, voiture sous la pluie…) ; personnes et lieux variés, sans insister sur un seul pays ou continent, ambiance de film, sans visage en gros plan ; là, les objets de la vie d'aujourd'hui sont permis, sauf horloge et réveil (pour une heure de la nuit : chambre sombre, fenêtre la nuit, lampe). Si la scène est biblique, reste dans l'époque de la Bible.` + (doc.format === 'personnage' ? ' IMPORTANT, même pour les textes [FILM] : c’est une histoire de la Bible. Aucune personne en habits d’aujourd’hui, aucune rue ni aucun objet moderne. Préfère un lieu ou un détail à une personne : chemin de terre, collines, champ de blé, puits, pain, lampe à huile, mur de pierre, tente, silhouette au loin, mains ridées, étoffe simple.' : '') + (doc.photos ? ' IMPORTANT, même pour les textes [FILM] : le récit se passe au temps de la Bible, rien de moderne (ni rue, ni voiture, ni électricité).' : ''),
    });
    if (srcs) coupes = groupes.map((g, k) => ({...g.coupe, debut: g.debut, src: srcs[k]})).filter((c) => c.mots && c.src).map((c, k) => ({...c, type: c.film ? 'film' : MISES[k % MISES.length]}));
    if (srcs) photos = groupes.map((g, k) => ({debut: g.debut, src: srcs[k]})).filter((x) => x.src);
  } catch (e) { console.warn(`⚠ photos : ${e.message} (on garde les fonds animés)`); }
}

// ---------- Musique ----------
const style = doc.musique ?? (doc.format === 'etude' ? 'harpe' : 'piano');
genererMusique(style, t / FPS + 2, `${id}-${style}`, path.join(dossierPublic, 'musique', `long-${id}.wav`));
console.log(`🎵 Musique : ${style}`);

// ---------- Rendu ----------
const inputProps = {plans: plans.map(({section, audio, mots, debut, duree, vis, qui}) => ({section, audio, mots, debut, duree, vis, qui})),
  sections, musique: `musique/long-${id}.wav`, compte: config.compte, total: t, format: doc.format, photos, coupes};
const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'VersetLong', inputProps, browserExecutable: process.env.CHROME_PATH || null});
fs.mkdirSync(path.join(racine, 'out'), {recursive: true});
const sortie = path.join(racine, 'out', `long-${id}.mp4`);
let dernier = -1;
await renderMedia({composition, serveUrl, codec: 'h264', outputLocation: sortie, inputProps, browserExecutable: process.env.CHROME_PATH || null,
  x264Preset: 'veryfast', onProgress: ({progress}) => { const p = Math.floor(progress * 100); if (p !== dernier && p % 5 === 0) { dernier = p; console.log(`🎬 ${p} %`); } }});
// Miniature : l'écran de titre une fois affiché en entier (sinon YouTube prend une image au hasard)
const miniature = `long-${id}.jpg`;
const titre = plans.find((p) => p.vis.k === 'titre') ?? plans[0];
let avecMiniature = false;
try {
  await renderStill({composition, serveUrl, output: path.join(racine, 'out', miniature), frame: titre.debut + Math.min(titre.duree - 14, 130, coupes.length ? 100 : 130, ...coupes.filter((c) => c.debut > titre.debut).map((c) => c.debut - titre.debut - 2)), inputProps,
    browserExecutable: process.env.CHROME_PATH || null, imageFormat: 'jpeg', jpegQuality: 88});
  avecMiniature = true;
} catch (e) { console.warn(`⚠ Miniature non créée : ${e.message}`); }
const chapitres = sections.map((s) => `${new Date((s.debut / FPS) * 1000).toISOString().slice(14, 19)} ${s.nom}`);
const intro = sansTirets(introEntiere).replace(/^(voix( off)?|voice)\s*:\s*/i, '');
const question = plans.find((p) => p.vis.k === 'question');
const hashtags = doc.hashtags ?? INFOS_COURTS[doc.format]?.hashtags ?? (doc.format === 'etude' ? '#bible #étudebiblique #parolededieu #foi #jésus #versetdujour' : '#méditation #bible #prière #foi #parolededieu #versetdujour');
const description = `${intro}\n\n${chapitres.join('\n')}\n\n${question ? `💬 ${question.vis.texte} Réponds en commentaire.\n\n` : ''}Texte biblique : Louis Segond 1910.\n\n${config.lienChaines ? `🔗 Toutes nos chaînes : ${config.lienChaines}\n\n` : ''}${hashtags}`;
fs.writeFileSync(path.join(racine, 'out', `long-${id}.json`), JSON.stringify({id, format: doc.format, ...(doc.heure ? {heure: doc.heure} : {}), titre: doc.titreYoutube, fichier: `long-${id}.mp4`, duree: t / FPS,
  chapitres, description, motsCles: motsClesLong(doc), ...(avecMiniature ? {miniature} : {})}, null, 2));
console.log(`✅ ${sortie}`);
