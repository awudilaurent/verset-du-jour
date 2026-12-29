// Écrit la prochaine vidéo longue avec Gemini (gratuit) : méditation d'un verset ou étude d'un chapitre (4 questions).
//   node scripts/ecrire-long.mjs meditation|etude      → data/longs/<id>.json, et affiche l'id
// Le texte biblique vient de la Louis Segond 1910. Contrôles avant d'accepter la réponse de Gemini :
//  - chaque citation doit se trouver telle quelle dans le chapitre (pas de verset inventé) ;
//  - chaque personnage cité doit apparaître dans le texte ;
//  - références limitées au chapitre étudié, longueurs maîtrisées, pas de tiret cadratin.
// Si aucune réponse ne passe les contrôles, le script s'arrête en erreur : rien n'est fabriqué ni publié.
import {finLongue} from './fins.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {STYLE, stylePb, dejaRacontees, memeHistoire} from './style-longs.mjs';
import {FORMATS_COURTS, consigneCourte, ficheCourte, idCourt, passagesDe, verifierCourt} from './formats-courts.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const format = process.argv[2];
const COURT = FORMATS_COURTS.includes(format);
if (!['meditation', 'etude', ...FORMATS_COURTS].includes(format)) throw new Error(`Usage : node scripts/ecrire-long.mjs ${['meditation', 'etude', ...FORMATS_COURTS].join('|')}`);
const GEMINI = process.env.GEMINI_API_KEY ?? '';
if (!GEMINI) throw new Error('Clé GEMINI_API_KEY absente');
const MODELES = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];

// ---------- Prochain passage ----------
const programme = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'longs', 'programme.json'), 'utf8'))[format];
const fHisto = path.join(racine, 'historique-longs.txt');
const histo = fs.existsSync(fHisto) ? fs.readFileSync(fHisto, 'utf8') : '';
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const idDe = (p) => (COURT ? idCourt(format, p) : slug(format === 'meditation' ? `${p.nom} ${p.chapitre} ${p.verset}` : `${p.nom} ${p.chapitre}`));
const faits = programme.filter((p) => histo.includes(` ${idDe(p)} `));
// une fois la liste finie, on recommence au début (les plus anciennes d'abord)
const p = programme.find((x) => !faits.includes(x)) ?? programme[0];
const id = idDe(p);

const lireChapitre = async (livre, chap) => {
  const fBible = path.join(racine, 'data', 'longs', 'bible', `${livre}-${chap}.json`);
  if (!fs.existsSync(fBible)) {
    const r = await fetch(`https://api.getbible.net/v2/ls1910/${livre}/${chap}.json`, {signal: AbortSignal.timeout(30000)});
    if (!r.ok) throw new Error(`Texte biblique introuvable (${r.status})`);
    fs.writeFileSync(fBible, await r.text());
  }
  return JSON.parse(fs.readFileSync(fBible, 'utf8')).verses.map((v) => ({n: v.verse, texte: v.text.replace(/\s+/g, ' ').replace(/\s*-\s*$/, '').trim()}));
};
// vidéos de 3 minutes : un ou plusieurs passages (3 versets pour « promesses »)
const textes = [];
for (const q of COURT ? passagesDe(format, p) : [p]) {
  const vs = await lireChapitre(q.livre, q.chapitre);
  if (q.verset && !vs.some((v) => v.n === q.verset)) throw new Error(`Verset ${q.nom} ${q.chapitre}:${q.verset} introuvable`);
  textes.push({p: q, versets: vs, chapitre: vs.map((v) => `${v.n} ${v.texte}`).join('\n')});
}
const versets = textes[0].versets;
// pour « promesses », le « texte » dans lequel on vérifie les citations : les 3 chapitres
const chapitre = textes.map((x) => x.chapitre).join('\n');
const leVerset = format === 'meditation' ? versets.find((v) => v.n === p.verset) : null;
if (format === 'meditation' && !leVerset) throw new Error(`Verset ${p.nom} ${p.chapitre}:${p.verset} introuvable`);
const ref = COURT ? id : format === 'meditation' ? `${p.nom} ${p.chapitre}:${p.verset}` : `${p.nom} ${p.chapitre}`;
console.error(`📖 ${format} : ${ref}`);

// ---------- Consignes ----------
const commun = `Public : chrétiens francophones de partout (France, Belgique, Suisse, Canada, Antilles, Afrique), tutoiement, mots simples, ton chaleureux et respectueux.
Texte biblique : Louis Segond 1910 (donné ci-dessous). Ne cite JAMAIS un mot qui n'est pas dans ce texte quand tu cites.
Les champs "voix" sont lus à voix haute : phrases courtes, naturelles, sans abréviation, références écrites en toutes lettres (« chapitre 22, verset 2 »).
Fidèle au sens du texte, aucune promesse de miracle, d'argent ou de guérison, aucune doctrine propre à une dénomination.
Français correct avec tous les accents. Jamais de tiret cadratin (« — »). Pas d'emoji.

${STYLE}`;

const consigneMeditation = `Tu écris une vidéo YouTube de méditation sur UN SEUL verset : ${ref}.
Verset : « ${leVerset?.texte} »
Contexte (le chapitre entier) :
${chapitre}

${commun}
Réponds seulement par un objet JSON :
{
 "titreYoutube": "titre accrocheur, 90 caractères au plus, avec la référence ${ref}, finit par « | Méditation »",
 "sous": "sous-titre de 3 à 7 mots",
 "intro": "5 à 7 phrases courtes : l'HISTOIRE, puis « Aujourd'hui, on médite ensemble un seul verset : … »",
 "echo": {"grand": "4 à 8 mots", "voix": "2 phrases : qui parle, à qui, dans quelle situation (d'après le chapitre)"},
 "motAMot": [ 3 éléments {"t": "extrait EXACT du verset, 1 à 6 mots", "s": "explication en 3 à 8 mots", "voix": "2 phrases"} ],
 "idees": [ 3 éléments {"grand": "phrase-choc de 4 à 9 mots", "voix": "2 à 4 phrases qui appliquent le verset à la vie"} ],
 "encouragements": {"titre": "2 à 5 mots", "items": [ 3 éléments {"t": "2 à 5 mots, à l'impératif", "voix": "1 à 2 phrases"} ]},
 "conclusion": {"grand": "5 à 10 mots", "voix": "2 phrases d'espérance"},
 "priere": [ 5 à 7 phrases courtes de prière à la première personne, la dernière finit par « Au nom de Jésus. Amen. » ],
 "retour": "2 ou 3 phrases : le retour dans la scène du début (voir LE RETOUR)",
 "question": {"texte": "question de 5 à 12 mots pour les commentaires", "voix": "la question + invitation à commenter + « Écris Amen si cette parole te parle. »"}
}`;

const consigneEtude = `Tu écris une étude biblique YouTube d'un chapitre entier : ${ref}, avec 4 questions :
1. Quels sont les acteurs de ce texte ? 2. Quelles sont les actions menées par chaque personnage ? 3. Quels sont les détails particuliers ? 4. Quelles leçons ce texte enseigne-t-il ?
Texte :
${chapitre}

${commun}
Réponds seulement par un objet JSON :
{
 "titreYoutube": "titre accrocheur, 90 caractères au plus, commence par « ${ref} : », finit par « | Étude biblique en 4 questions »",
 "sous": "sous-titre de 2 à 5 mots",
 "intro": "5 à 7 phrases courtes : l'HISTOIRE, mais ici c'est une scène du chapitre racontée comme si on y était à la troisième personne, sans « tu » (seulement ce que dit le texte), puis une phrase qui donne envie de l'étudier",
 "acteurs": [ 3 à 6 éléments {"nom": "nom tel qu'il est écrit dans le texte, 1 à 4 mots", "role": "3 à 7 mots", "voix": "1 phrase"} ],
 "actions": [ 3 à 5 éléments {"qui": "nom tel qu'il est écrit dans le texte", "quoi": "3 à 8 mots", "voix": "1 à 3 phrases"} ],
 "details": [ 3 à 5 éléments {"citation": "extrait EXACT du texte, 3 à 14 mots, recopié mot pour mot", "verset": numéro, "voix": "2 à 3 phrases : ce que ce détail révèle"} ],
 "lecons": [ 3 ou 4 éléments {"t": "3 à 7 mots", "s": "4 à 9 mots (ou vide)", "voix": "1 à 3 phrases, commence par « Première leçon », « Deuxième leçon »…"} ],
 "retour": "2 ou 3 phrases : le retour dans la scène du début (voir LE RETOUR)",
 "question": {"texte": "question de 5 à 12 mots pour les commentaires", "voix": "la question + invitation à commenter + « Et partage cette étude à quelqu'un qui en a besoin. »"}
}`;

// ---------- Contrôles ----------
const norm = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').replace(/\s+/g, ' ').trim();
const texteNorm = norm(chapitre.replace(/^\d+ /gm, ''));
const OUTILS = new Set(['le', 'la', 'les', 'de', 'des', 'du', 'et', 'un', 'une', 'son', 'sa', 'ses', 'deux', 'trois', 'au', 'aux', "l'", 'fils', 'homme', 'femme']);
const dansTexte = (extrait) => extrait.split(/…|\.\.\./).map(norm).filter((x) => x.length >= 3).every((x) => texteNorm.includes(x));
const nomDansTexte = (nom) => norm(nom).split(' ').filter((m) => m.length >= 3 && !OUTILS.has(m)).some((m) => texteNorm.includes(m.replace(/s$/, '')));
const erreurs = [];
const verifier = (j) => {
  erreurs.length = 0;
  const err = (m) => erreurs.push(m);
  const tout = JSON.stringify(j);
  if (/—/.test(tout)) err('tiret cadratin');
  if (/\p{Extended_Pictographic}/u.test(tout)) err('emoji');
  const court = (x, max, nom) => { if (typeof x !== 'string' || !x.trim() || x.length > max) err(`${nom} manquant ou trop long`); };
  court(j.titreYoutube, 100, 'titre'); court(j.sous, 60, 'sous-titre'); court(j.intro, 720, 'intro'); court(j.retour, 420, 'retour');
  court(j.question?.texte, 90, 'question'); court(j.question?.voix, COURT ? 640 : 400, 'question (voix)');
  if (COURT) verifierCourt(format, p, textes, j, {err, court, norm, dansTexte});
  else if (format === 'meditation') {
    if (!j.titreYoutube?.includes(`${p.chapitre}:${p.verset}`)) err('titre sans la référence');
    court(j.echo?.grand, 60, 'écho'); court(j.echo?.voix, 400, 'écho (voix)');
    if (j.motAMot?.length !== 3) err('mot à mot : 3 éléments attendus');
    for (const m of j.motAMot ?? []) { if (!norm(leVerset.texte).includes(norm(m.t))) err(`mot à mot absent du verset : « ${m.t} »`); court(m.voix, 350, 'mot à mot (voix)'); }
    if (!(j.idees?.length >= 2 && j.idees.length <= 4)) err('idées : 3 attendues');
    for (const x of j.idees ?? []) { court(x.grand, 70, 'idée'); court(x.voix, 500, 'idée (voix)'); }
    if (j.encouragements?.items?.length !== 3) err('encouragements : 3 attendus');
    for (const x of j.encouragements?.items ?? []) { court(x.t, 40, 'encouragement'); court(x.voix, 300, 'encouragement (voix)'); }
    court(j.conclusion?.grand, 80, 'conclusion'); court(j.conclusion?.voix, 400, 'conclusion (voix)');
    if (!(j.priere?.length >= 4 && j.priere.length <= 8)) err('prière : 5 à 7 phrases');
    for (const x of j.priere ?? []) court(x, 160, 'ligne de prière');
  } else {
    if (!j.titreYoutube?.startsWith(ref)) err('titre sans la référence au début');
    if (!(j.acteurs?.length >= 3 && j.acteurs.length <= 6)) err('acteurs : 3 à 6');
    for (const a of j.acteurs ?? []) { court(a.nom, 40, 'acteur'); if (!nomDansTexte(a.nom)) err(`acteur absent du texte : « ${a.nom} »`); court(a.voix, 250, 'acteur (voix)'); }
    if (!(j.actions?.length >= 3 && j.actions.length <= 6)) err('actions : 3 à 5');
    for (const a of j.actions ?? []) { court(a.qui, 40, 'action (qui)'); if (!nomDansTexte(a.qui)) err(`personnage absent du texte : « ${a.qui} »`); court(a.quoi, 60, 'action'); court(a.voix, 400, 'action (voix)'); }
    if (!(j.details?.length >= 3 && j.details.length <= 5)) err('détails : 3 à 5');
    for (const d of j.details ?? []) {
      court(d.citation, 110, 'détail'); court(d.voix, 450, 'détail (voix)');
      if (!dansTexte(d.citation ?? '')) err(`citation introuvable dans le texte : « ${d.citation} »`);
      const v = versets.find((x) => x.n === Number(d.verset));
      if (!v || !norm(v.texte).includes(norm(String(d.citation).split(/…|\.\.\./)[0]))) {
        const bon = versets.find((x) => norm(x.texte).includes(norm(String(d.citation).split(/…|\.\.\./)[0])));
        if (bon) d.verset = bon.n; else err(`numéro de verset faux pour « ${d.citation} »`);
      }
    }
    if (!(j.lecons?.length >= 3 && j.lecons.length <= 4)) err('leçons : 3 ou 4');
    for (const l of j.lecons ?? []) { court(l.t, 50, 'leçon'); court(l.voix, 400, 'leçon (voix)'); }
  }
  return erreurs.length === 0;
};

// ---------- Gemini ----------
// L'IA recopie parfois l'étiquette du modèle (« voix : Tu traverses… », lu à voix haute le 22/12) : on l'enlève partout
const ETIQUETTE = /^\s*[«"']?\s*(voix( off)?|voice|narrat(eur|rice)|intro(duction)?|texte|prière|question|réponse)\s*:\s*/i;
const sansEtiquette = (o) => (typeof o === 'string' ? o.replace(ETIQUETTE, '') : Array.isArray(o) ? o.map(sansEtiquette)
  : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, x]) => [k, sansEtiquette(x)])) : o);
const demander = async (modele, consigne) => {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
    method: 'POST', signal: AbortSignal.timeout(180000), headers: {'x-goog-api-key': GEMINI, 'Content-Type': 'application/json'},
    body: JSON.stringify({contents: [{parts: [{text: consigne}]}], generationConfig: {responseMimeType: 'application/json', temperature: 0.7}}),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Gemini ${r.status} : ${(j.error?.message ?? '').slice(0, 100)}`);
  return sansEtiquette(JSON.parse(j.candidates?.[0]?.content?.parts?.map((x) => x.text ?? '').join('') ?? '{}'));
};

let res = null;
let reserve = null; // texte juste mais avec des phrases toutes faites : gardé si rien de mieux ne vient
let secours = null; // texte bon sur tout, sauf un peu court : gardé si aucun autre ne passe (vidéo d'environ 2 min 20)
const dossierLongs = path.join(racine, 'data', 'longs');
const vues = dejaRacontees(fs.readdirSync(dossierLongs).filter((f) => f.endsWith('.json') && f !== `${id}.json`).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(dossierLongs, f), 'utf8')); } catch { return null; } }));
const base = (vues.length ? `Histoires déjà racontées dans les autres vidéos, trouve une scène différente : ${vues.slice(-25).map((v) => `« ${v} »`).join(', ')}\n\n` : '') + (COURT ? consigneCourte(format, p, textes, commun) : format === 'meditation' ? consigneMeditation : consigneEtude);
recherche: for (const modele of MODELES) {
  let consigne = base;
  for (let essai = 1; essai <= 3; essai++) {
    try {
      const j = await demander(modele, consigne);
      const bon = verifier(j);
      const style = stylePb(j);
      const pareille = memeHistoire(j, vues);
      if (pareille) style.push(`histoire déjà racontée (« ${pareille} ») : autre lieu, autre heure, autre geste`);
      if (bon && !style.length) { res = j; console.error(`✔ Texte accepté (${modele}, essai ${essai})`); break recherche; }
      if (bon) { // texte juste mais plat : gardé en réserve, et on demande mieux
        if (!reserve || style.length < reserve.n) reserve = {n: style.length, j};
        console.error(`⚠ ${modele}, essai ${essai} : texte juste mais plat : ${style.slice(0, 5).join(' ; ')}`);
        consigne = `${base}\n\nVoici ta réponse précédente :\n${JSON.stringify(j)}\n\nElle est juste, mais elle n'accroche pas. Corrige ces points et rends le même JSON complet : ${style.join(' ; ')}`;
        continue;
      }
      console.error(`⚠ ${modele}, essai ${essai} refusé : ${erreurs.slice(0, 5).join(' ; ')}`);
      const n = Number(erreurs.length === 1 && erreurs[0].match(/trop court \((\d+) mots\)/)?.[1]);
      if (n >= 290 && n > (secours?.n ?? 0)) secours = {n, j};
      consigne = n ? `${base}\n\nVoici ta réponse précédente. Elle est bonne mais trop courte (${n} mots, il en faut au moins 420) :\n${JSON.stringify(j)}\n\nRends le même JSON complet, en ajoutant 1 ou 2 phrases utiles à CHAQUE champ "voix", sans rien inventer et sans répéter.`
        : `${base}\n\nTa réponse précédente a été refusée pour ces raisons, corrige-les : ${erreurs.join(' ; ')}`;
    } catch (e) {
      console.error(`⚠ ${modele} : ${e.message}`);
      if (/Gemini (400|404|429)/.test(e.message)) continue recherche;
    }
  }
}
if (!res && reserve) { res = reserve.j; console.error(`✔ Texte gardé malgré ${reserve.n} défaut(s) de style`); }
if (!res && secours) { res = secours.j; console.error(`✔ Texte un peu court accepté faute de mieux (${secours.n} mots)`); }
if (!res) throw new Error('Aucun texte n’a passé les contrôles : pas de vidéo longue cette fois.');

// ---------- Fiche de la vidéo (même forme que les fiches écrites à la main) ----------
const sansTiret = (o) => JSON.parse(JSON.stringify(o).replace(/\s*—\s*/g, ', '));
const r = sansTiret(res);
const maj = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : x);
const doc = COURT ? ficheCourte(format, p, textes, r, id) : format === 'meditation' ? {
  id, format, titreYoutube: r.titreYoutube, accroche: true,
  sections: [
    {nom: 'Introduction', fond: 'rayons', palette: 'aube', plans: [{k: 'titre', surtitre: 'MÉDITATION', titre: `${p.nom} ${p.chapitre}:${p.verset}`, sous: r.sous, voix: r.intro}]},
    {nom: 'Le verset', fond: 'etoiles', palette: 'nuit', plans: [
      {k: 'chapitre', num: 1, titre: 'Le verset', voix: 'Prends un moment, respire, et écoute.'},
      {k: 'lecture', livre: p.livre, chapitre: p.chapitre, nomLivre: p.nom, de: p.verset, a: p.verset},
      {k: 'idee', grand: r.echo.grand, voix: r.echo.voix},
      {k: 'liste', titre: 'Mot à mot', items: r.motAMot.map((m) => ({t: `« ${m.t.replace(/[«»"]/g, '').trim()} »`, s: m.s, voix: m.voix}))},
    ]},
    {nom: 'La méditation', fond: 'aurore', palette: 'aube', plans: [
      {k: 'chapitre', num: 2, titre: 'La méditation', voix: 'Maintenant, méditons.'},
      ...r.idees.map((x) => ({k: 'idee', grand: x.grand, voix: x.voix})),
      {k: 'liste', titre: r.encouragements.titre, items: r.encouragements.items.map((x) => ({t: x.t, voix: x.voix}))},
      {k: 'idee', grand: r.conclusion.grand, voix: r.conclusion.voix},
    ]},
    {nom: 'La prière', fond: 'bokeh', palette: 'or', plans: [{k: 'chapitre', num: 3, titre: 'Prions ensemble', voix: 'Prions ensemble.'}, ...r.priere.map((l) => ({k: 'priere', voix: l}))]},
    {nom: 'Et toi ?', fond: 'particules', palette: 'aube', plans: [{k: 'retour', voix: r.retour}, {k: 'question', texte: r.question.texte, voix: r.question.voix},
      finLongue('Abonne-toi pour recevoir chaque jour une parole de vie. À bientôt.')]},
  ],
} : {
  id, format, titreYoutube: r.titreYoutube, accroche: true,
  sections: [
    {nom: 'Introduction', fond: 'rayons', palette: 'mer', plans: [
      {k: 'titre', surtitre: 'ÉTUDE BIBLIQUE', titre: ref, sous: r.sous, voix: r.intro},
      {k: 'liste', titre: 'Les 4 questions', numeros: true, items: [
        {t: 'Qui sont les acteurs ?', voix: 'On va le lire avec quatre questions simples. Un : quels sont les acteurs de ce texte ?'},
        {t: 'Que fait chacun ?', voix: 'Deux : quelles sont les actions menées par chaque personnage ?'},
        {t: 'Quels détails particuliers ?', voix: 'Trois : quels sont les détails particuliers ?'},
        {t: 'Quelles leçons ?', voix: 'Et quatre : quelles leçons ce texte nous enseigne-t-il ?'}]},
    ]},
    {nom: 'La lecture', fond: 'etoiles', palette: 'nuit', plans: [
      {k: 'chapitre', num: 0, titre: 'La lecture', voix: `Commençons par lire le texte. ${p.nom}, chapitre ${p.chapitre}.`},
      {k: 'lecture', livre: p.livre, chapitre: p.chapitre, nomLivre: p.nom, de: versets[0].n, a: versets.at(-1).n},
    ]},
    {nom: 'Les acteurs', fond: 'vagues', palette: 'mer', plans: [
      {k: 'chapitre', num: 1, titre: 'Les acteurs', voix: 'Première question : qui sont les acteurs de ce texte ?'},
      {k: 'liste', titre: 'Les acteurs', items: r.acteurs.map((a) => ({t: maj(a.nom), s: a.role, voix: a.voix}))},
    ]},
    {nom: 'Les actions', fond: 'aurore', palette: 'foret', plans: [
      {k: 'chapitre', num: 2, titre: 'Les actions', voix: 'Deuxième question : que fait chaque personnage ?'},
      {k: 'liste', titre: 'Qui fait quoi ?', items: r.actions.map((a) => ({t: maj(a.qui), s: a.quoi, voix: a.voix}))},
    ]},
    {nom: 'Les détails', fond: 'bokeh', palette: 'nuit', plans: [
      {k: 'chapitre', num: 3, titre: 'Les détails', voix: 'Troisième question : quels sont les détails particuliers ?'},
      ...r.details.map((d) => ({k: 'citation', texte: d.citation, ref: `${p.nom} ${p.chapitre}:${d.verset}`, voix: d.voix})),
    ]},
    {nom: 'Les leçons', fond: 'rayons', palette: 'or', plans: [
      {k: 'chapitre', num: 4, titre: 'Les leçons', voix: 'Quatrième question : quelles leçons ce texte nous enseigne-t-il ?'},
      {k: 'liste', titre: `Ce que ${ref} nous enseigne`, numeros: true, items: r.lecons.map((l) => ({t: l.t, ...(l.s ? {s: l.s} : {}), voix: l.voix}))},
    ]},
    {nom: 'Et toi ?', fond: 'particules', palette: 'mer', plans: [{k: 'retour', voix: r.retour}, {k: 'question', texte: r.question.texte, voix: r.question.voix},
      finLongue('Abonne-toi pour ne rater aucune étude. À bientôt.')]},
  ],
};
fs.writeFileSync(path.join(racine, 'data', 'longs', `${id}.json`), JSON.stringify(doc, null, 2));
console.log(id);
