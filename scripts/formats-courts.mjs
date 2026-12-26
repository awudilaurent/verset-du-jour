// Les vidéos paysage de 3 minutes (une par jour, sauf jeudi = méditation et samedi = étude) :
//   lundi    semaine     « Un verset pour ta semaine » : le verset, ce qu'il veut dire, comment le vivre
//   mardi    priere      « Prie avec moi » : une prière guidée sur un besoin (peur, famille, travail…)
//   mercredi personnage  « Un personnage de la Bible » : son histoire (d'après un chapitre) et la leçon
//   vendredi promesses   « 3 promesses de Dieu pour… » : 3 versets sur un thème
//   dimanche psaume      « Un psaume lu et médité »
// Chaque format dit : quel passage prendre (data/longs/programme.json), quelle consigne donner à Gemini,
// quels contrôles faire sur sa réponse, et comment en faire la fiche de la vidéo (mêmes plans que la méditation).
import {finLongue} from './fins.mjs';
export const FORMATS_COURTS = ['semaine', 'priere', 'personnage', 'promesses', 'psaume'];
export const HEURE_COURTS = 18; // heure de Lomé, juste avant le pic d'audience (18 h – 21 h)

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const maj = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : x);

// Identifiant de la vidéo (sert aussi à savoir si un passage a déjà été fait, dans historique-longs.txt)
export const idCourt = (format, p) => `${format}-${slug(
  format === 'semaine' ? `${p.nom} ${p.chapitre} ${p.verset}`
    : format === 'priere' ? p.theme
      : format === 'personnage' ? p.personnage
        : format === 'promesses' ? p.theme
          : `psaume ${p.chapitre}`)}`;

// Les passages à charger : [{livre, nom, chapitre, verset?}]
export const passagesDe = (format, p) => (format === 'promesses' ? p.versets : format === 'psaume' ? [{livre: 19, nom: 'Psaume', chapitre: p.chapitre}] : [p]);

const refDe = (v) => `${v.nom} ${v.chapitre}${v.verset ? `:${v.verset}` : ''}`;
const DUREE = 'La vidéo dure environ 3 minutes : tous les champs "voix" ensemble font 440 à 520 mots.';
const DUREE_LECTURE = 'La vidéo dure environ 3 minutes, lecture comprise : tous les champs "voix" ensemble font 330 à 400 mots.';

// textes : [{p, versets: [{n, texte}], chapitre: "1 texte\n2 texte…"}] (un par passage)
export const consigneCourte = (format, p, textes, commun) => {
  const [t0] = textes;
  const leVerset = (t) => t.versets.find((v) => v.n === t.p.verset)?.texte;
  const priere = '"priere": [ 3 ou 4 phrases courtes de prière à la première personne, la dernière finit par « Au nom de Jésus. Amen. » ]';
  const question = '"retour": "2 ou 3 phrases : le retour dans la scène du début (voir LE RETOUR)",\n "question": {"texte": "question de 5 à 12 mots pour les commentaires", "voix": "la question + invitation à commenter + « Écris Amen si cette parole te parle. »"}';
  if (format === 'semaine') return `Tu écris une vidéo YouTube de 3 minutes, « Un verset pour ta semaine », sur ${refDe(p)}.
Verset : « ${leVerset(t0)} »
Contexte (le chapitre entier) :
${t0.chapitre}

${commun}
${DUREE}
Réponds seulement par un objet JSON :
{
 "titreYoutube": "titre accrocheur, 90 caractères au plus, avec la référence ${refDe(p)}, finit par « | Un verset pour ta semaine »",
 "sous": "sous-titre de 3 à 7 mots",
 "intro": "5 à 7 phrases courtes : l'HISTOIRE d'un début de semaine, puis « Voici ton verset pour cette semaine. »",
 "sens": {"grand": "4 à 9 mots", "voix": "2 ou 3 phrases : ce que dit ce verset, d'après le chapitre"},
 "vivre": [ 3 éléments {"t": "action concrète de 2 à 6 mots, à l'impératif", "voix": "1 ou 2 phrases : comment le vivre cette semaine"} ],
 "defi": {"grand": "le défi de la semaine, 4 à 10 mots", "voix": "2 phrases"},
 ${priere},
 ${question}
}`;
  if (format === 'priere') return `Tu écris une vidéo YouTube de 3 minutes, « Prie avec moi » : une prière guidée pour quelqu'un qui vit ${p.theme}.
Le verset d'appui : ${refDe(p)} : « ${leVerset(t0)} »
Contexte (le chapitre entier) :
${t0.chapitre}

${commun}
${DUREE}
Réponds seulement par un objet JSON :
{
 "titreYoutube": "titre qui parle directement à la personne, 90 caractères au plus, commence par « Prière pour » ou « Prière contre » + le besoin (c'est ce que les gens cherchent), finit par « | Prie avec moi »",
 "sous": "sous-titre de 3 à 7 mots",
 "intro": "5 à 7 phrases courtes : l'HISTOIRE de quelqu'un qui vit ${p.theme}, puis « Reste avec moi trois minutes, et prions. »",
 "appui": {"grand": "l'IMAGE du verset en 4 à 9 mots", "voix": "4 à 6 phrases : à qui Dieu disait cela et ce que ces gens vivaient (d'après le chapitre), le mot ou l'image qui change tout, puis ce que cela dit à celui qui vit ${p.theme}"},
 "priere": [ 9 à 13 phrases courtes à la première personne, à répéter, qui AVANCENT : d'abord dire la vérité à Dieu (ce que je ressens, concrètement), puis lui remettre, puis recevoir SA parole en reprenant les mots du verset, puis remercier. Aucune phrase qui irait dans n'importe quelle prière. La dernière finit par « Au nom de Jésus. Amen. » ],
 "depot": "1 ou 2 phrases qui invitent à nommer à Dieu, en silence, ce qui pèse (un silence de quelques secondes suit)",
 "declaration": {"grand": "phrase de foi de 4 à 10 mots, à la première personne, avec les mots du verset", "voix": "« Maintenant, dis-le avec moi : » + la phrase + 1 phrase"},
 "benediction": "2 phrases qui bénissent la personne avec l'image du verset, puis « Écoute encore une fois. » (le verset est relu juste après)",
 ${question}
}`;
  if (format === 'personnage') return `Tu écris une vidéo YouTube de 3 minutes, « Un personnage de la Bible », sur ${p.personnage}, d'après ${refDe(p)}.
Texte (Louis Segond 1910) :
${t0.chapitre}

${commun}
Raconte UNIQUEMENT ce que dit ce chapitre (n'ajoute aucun fait pris ailleurs).
${DUREE}
Réponds seulement par un objet JSON :
{
 "titreYoutube": "titre accrocheur, 90 caractères au plus, commence par le nom ${p.personnage} (c'est ce que les gens cherchent), finit par « | Un personnage de la Bible »",
 "sous": "sous-titre de 3 à 7 mots",
 "intro": "5 à 7 phrases courtes : l'HISTOIRE, mais ici UNIQUEMENT une scène de ${p.personnage} : LE moment le plus fort du chapitre, au présent, à la troisième personne, comme si la caméra était à côté de ${p.personnage} (seulement ce que dit le texte). Pas de scène d'aujourd'hui, pas de « tu » avant la dernière phrase. Coupe juste avant la suite, puis UNE phrase qui relie à la vie de la personne. Le RETOUR revient dans cette même scène biblique, puis se tourne vers « toi »",
 "qui": {"grand": "qui est ${p.personnage}, 3 à 8 mots", "voix": "2 phrases : sa situation au début du chapitre"},
 "moments": [ 3 éléments, dans l'ordre du récit {"t": "3 à 7 mots", "s": "3 à 8 mots", "voix": "2 ou 3 phrases qui racontent ce moment"} ],
 "citation": {"citation": "extrait EXACT du texte, 4 à 14 mots, recopié mot pour mot", "verset": numéro, "voix": "2 phrases : ce que cette parole révèle"},
 "lecons": [ 3 éléments {"t": "3 à 7 mots", "voix": "1 ou 2 phrases, commence par « Première leçon », « Deuxième leçon », « Troisième leçon »"} ],
 ${question}
}`;
  if (format === 'promesses') return `Tu écris une vidéo YouTube de 3 minutes, « 3 promesses de Dieu pour ${p.theme} ».
Les 3 versets, dans cet ordre :
${textes.map((t, i) => `${i + 1}. ${refDe(t.p)} : « ${leVerset(t)} »`).join('\n')}

${commun}
${DUREE_LECTURE} Les versets sont lus en plus, ne les recopie pas dans les "voix".
Réponds seulement par un objet JSON :
{
 "titreYoutube": "titre accrocheur, 90 caractères au plus, commence par « Promesses de Dieu » + le thème, finit par « | 3 promesses de Dieu »",
 "sous": "sous-titre de 3 à 7 mots",
 "intro": "5 à 7 phrases courtes : l'HISTOIRE de quelqu'un qui a besoin de ${p.theme}, puis « Voici trois promesses de Dieu pour toi. »",
 "promesses": [ 3 éléments, un par verset, dans l'ordre {"grand": "la promesse en 4 à 9 mots", "voix": "2 phrases : ce que cette promesse veut dire pour toi"} ],
 "conclusion": {"grand": "5 à 10 mots", "voix": "2 phrases"},
 ${priere},
 ${question}
}`;
  return `Tu écris une vidéo YouTube de 3 minutes, « Un psaume lu et médité » : le Psaume ${p.chapitre}, lu en entier puis médité.
Texte (Louis Segond 1910) :
${t0.chapitre}

${commun}
${DUREE_LECTURE} Le psaume est lu en plus, ne le recopie pas dans les "voix".
Réponds seulement par un objet JSON :
{
 "titreYoutube": "titre accrocheur, 90 caractères au plus, commence par « Psaume ${p.chapitre} » (c'est ce que les gens cherchent), finit par « | Psaume lu et médité »",
 "sous": "sous-titre de 3 à 7 mots",
 "intro": "5 à 7 phrases courtes : l'HISTOIRE de quelqu'un qui a besoin des mots de ce psaume, puis « Écoute le Psaume ${p.chapitre}. »",
 "idees": [ 3 éléments {"grand": "4 à 9 mots", "voix": "2 phrases qui appliquent le psaume à la vie"} ],
 ${priere},
 ${question}
}`;
};

// Contrôles de la réponse de Gemini (err : ajoute une erreur ; court : texte présent et pas trop long)
export const verifierCourt = (format, p, textes, j, {err, court, norm, dansTexte}) => {
  const [t0] = textes;
  const voix = [];
  const v = (x, max, nom) => { court(x, max, nom); if (typeof x === 'string') voix.push(x); };
  v(j.intro, 720, 'intro');
  v(j.question?.voix, 640, 'question (voix)');
  v(j.retour, 420, 'retour');
  const lignes = (l, min, max) => { if (!(l?.length >= min && l.length <= max)) err(`prière : ${min} à ${max} phrases`); for (const x of l ?? []) v(x, 200, 'ligne de prière'); };
  if (format === 'semaine') {
    if (!j.titreYoutube?.includes(`${p.chapitre}:${p.verset}`)) err('titre sans la référence');
    court(j.sens?.grand, 70, 'sens'); v(j.sens?.voix, 720, 'sens (voix)');
    if (j.vivre?.length !== 3) err('vivre : 3 éléments');
    for (const x of j.vivre ?? []) { court(x.t, 45, 'action'); v(x.voix, 480, 'action (voix)'); }
    court(j.defi?.grand, 80, 'défi'); v(j.defi?.voix, 560, 'défi (voix)');
    lignes(j.priere, 3, 5);
  } else if (format === 'priere') {
    court(j.appui?.grand, 70, 'appui'); v(j.appui?.voix, 640, 'appui (voix)');
    lignes(j.priere, 8, 14);
    v(j.depot, 220, 'dépôt en silence'); v(j.benediction, 360, 'bénédiction');
    court(j.declaration?.grand, 80, 'déclaration'); v(j.declaration?.voix, 560, 'déclaration (voix)');
  } else if (format === 'personnage') {
    if (!norm(j.titreYoutube).includes(norm(p.personnage))) err('titre sans le nom du personnage');
    if (!norm(t0.chapitre).includes(norm(p.personnage))) err('personnage absent du chapitre');
    const debutIntro = String(j.intro ?? '').split(/(?<=[.!?…])\s+/).slice(0, 3).join(' ');
    if (!norm(debutIntro).includes(norm(p.personnage)) || /\b(tu|toi|ton|ta|tes)\b/i.test(debutIntro)) err(`intro : commence par une scène de ${p.personnage} dans le chapitre (nomme-le dans les trois premières phrases, sans « tu »)`);
    court(j.qui?.grand, 60, 'qui'); v(j.qui?.voix, 640, 'qui (voix)');
    if (j.moments?.length !== 3) err('moments : 3 éléments');
    for (const x of j.moments ?? []) { court(x.t, 50, 'moment'); court(x.s, 60, 'moment (sous)'); v(x.voix, 720, 'moment (voix)'); }
    court(j.citation?.citation, 110, 'citation'); v(j.citation?.voix, 560, 'citation (voix)');
    if (!dansTexte(j.citation?.citation ?? '')) err(`citation introuvable dans le texte : « ${j.citation?.citation} »`);
    else {
      const debut = norm(String(j.citation.citation).split(/…|\.\.\./)[0]);
      const bon = t0.versets.find((x) => norm(x.texte).includes(debut));
      if (bon) j.citation.verset = bon.n; else err('numéro de verset de la citation introuvable');
    }
    if (j.lecons?.length !== 3) err('leçons : 3 éléments');
    for (const x of j.lecons ?? []) { court(x.t, 50, 'leçon'); v(x.voix, 480, 'leçon (voix)'); }
  } else if (format === 'promesses') {
    if (j.promesses?.length !== 3) err('promesses : 3 éléments');
    for (const x of j.promesses ?? []) { court(x.grand, 70, 'promesse'); v(x.voix, 560, 'promesse (voix)'); }
    court(j.conclusion?.grand, 80, 'conclusion'); v(j.conclusion?.voix, 560, 'conclusion (voix)');
    lignes(j.priere, 3, 5);
  } else {
    if (!j.titreYoutube?.includes(`Psaume ${p.chapitre}`)) err('titre sans « Psaume N »');
    if (j.idees?.length !== 3) err('idées : 3 éléments');
    for (const x of j.idees ?? []) { court(x.grand, 70, 'idée'); v(x.voix, 640, 'idée (voix)'); }
    lignes(j.priere, 3, 5);
  }
  // durée : environ 3 minutes en tout (paroles + versets lus)
  const lus = format === 'psaume' ? t0.chapitre : format === 'promesses' ? textes.map((t) => t.versets.find((x) => x.n === t.p.verset)?.texte ?? '').join(' ')
    : t0.versets.find((x) => x.n === p.verset)?.texte ?? '';
  const mots = `${voix.join(' ')} ${format === 'personnage' ? '' : lus}`.split(/\s+/).filter(Boolean).length;
  if (mots < 360) err(`texte trop court (${mots} mots) : la vidéo doit durer environ 3 minutes, développe les "voix"`);
  if (mots > 680) err(`texte trop long (${mots} mots) : la vidéo doit durer environ 3 minutes, raccourcis les "voix"`);
};

// Le silence vient au tiers de la prière : après avoir dit la vérité à Dieu, avant de recevoir sa parole
const MOITIE = (l) => Math.max(2, Math.round(l.length / 3));

// Fiche de la vidéo (sections → plans), lue par scripts/long.mjs
export const ficheCourte = (format, p, textes, r, id) => {
  const [t0] = textes;
  const lecture = (t) => ({k: 'lecture', livre: t.p.livre, chapitre: t.p.chapitre, nomLivre: t.p.nom, de: t.p.verset ?? t.versets[0].n, a: t.p.verset ?? t.versets.at(-1).n});
  const priere = (titre = 'Prions ensemble') => ({nom: 'La prière', fond: 'bokeh', palette: 'or', plans: [{k: 'chapitre', num: 3, titre, voix: 'Prions ensemble.'}, ...r.priere.map((l) => ({k: 'priere', voix: l}))]});
  const fin = (palette) => ({nom: 'Et toi ?', fond: 'particules', palette, plans: [{k: 'retour', voix: r.retour}, {k: 'question', texte: r.question.texte, voix: r.question.voix},
    finLongue('Abonne-toi pour recevoir chaque jour une parole de vie. À bientôt.')]});
  const base = {id, format, titreYoutube: r.titreYoutube, accroche: true};
  if (format === 'semaine') return {...base, sections: [
    {nom: 'Introduction', fond: 'rayons', palette: 'aube', plans: [{k: 'titre', surtitre: 'UN VERSET POUR TA SEMAINE', titre: refDe(p), sous: r.sous, voix: r.intro}]},
    {nom: 'Le verset', fond: 'etoiles', palette: 'nuit', plans: [lecture(t0), {k: 'idee', grand: r.sens.grand, voix: r.sens.voix}]},
    {nom: 'Cette semaine', fond: 'aurore', palette: 'aube', plans: [
      {k: 'liste', titre: 'Cette semaine', items: r.vivre.map((x) => ({t: x.t, voix: x.voix}))},
      {k: 'idee', grand: r.defi.grand, voix: r.defi.voix}]},
    priere(), fin('aube')]};
  if (format === 'priere') return {...base, musique: 'piano', sections: [
    {nom: 'Introduction', fond: 'rayons', palette: 'nuit', plans: [{k: 'titre', surtitre: 'PRIE AVEC MOI', titre: maj(p.theme), sous: r.sous, voix: r.intro}]},
    {nom: 'La parole', fond: 'etoiles', palette: 'nuit', plans: [lecture(t0), {k: 'idee', grand: r.appui.grand, voix: r.appui.voix}]},
    {nom: 'La prière', fond: 'bokeh', palette: 'or', plans: [{k: 'chapitre', num: 1, titre: 'Prie avec moi', voix: 'Répète après moi, dans ton cœur.'},
      ...r.priere.flatMap((l, i) => [{k: 'priere', voix: l}, ...(i === MOITIE(r.priere) ? [{k: 'priere', voix: r.depot, pause: 6}] : [])])]},
    {nom: 'Déclare', fond: 'aurore', palette: 'aube', plans: [{k: 'idee', grand: r.declaration.grand, voix: r.declaration.voix, pause: 1.5}]},
    {nom: 'Reçois', fond: 'etoiles', palette: 'nuit', plans: [{k: 'priere', voix: r.benediction}, {...lecture(t0), pause: 2.5}]},
    fin('aube')]};
  if (format === 'personnage') return {...base, musique: 'harpe', sections: [
    {nom: 'Introduction', fond: 'rayons', palette: 'mer', plans: [{k: 'titre', surtitre: 'UN PERSONNAGE DE LA BIBLE', titre: p.personnage, sous: r.sous, voix: r.intro},
      {k: 'idee', grand: r.qui.grand, voix: r.qui.voix}]},
    {nom: 'Son histoire', fond: 'vagues', palette: 'mer', plans: [
      {k: 'chapitre', num: 1, titre: 'Son histoire', voix: `Son histoire est racontée dans ${p.nom}, chapitre ${p.chapitre}.`},
      {k: 'liste', titre: 'Son histoire', numeros: true, items: r.moments.map((x) => ({t: x.t, s: x.s, voix: x.voix}))},
      {k: 'citation', texte: r.citation.citation, ref: `${p.nom} ${p.chapitre}:${r.citation.verset}`, voix: r.citation.voix}]},
    {nom: 'Les leçons', fond: 'aurore', palette: 'or', plans: [
      {k: 'chapitre', num: 2, titre: 'Les leçons', voix: `Ce que ${p.personnage} nous apprend.`},
      {k: 'liste', titre: `Ce que ${p.personnage} nous apprend`, numeros: true, items: r.lecons.map((x) => ({t: x.t, voix: x.voix}))}]},
    fin('mer')]};
  if (format === 'promesses') return {...base, sections: [
    {nom: 'Introduction', fond: 'rayons', palette: 'aube', plans: [{k: 'titre', surtitre: '3 PROMESSES DE DIEU', titre: `Pour ${p.theme}`, sous: r.sous, voix: r.intro}]},
    ...textes.map((t, i) => ({nom: `Promesse ${i + 1}`, fond: ['etoiles', 'aurore', 'vagues'][i], palette: ['nuit', 'aube', 'mer'][i], plans: [
      {k: 'chapitre', num: i + 1, titre: `Promesse ${i + 1}`, voix: ['Première promesse.', 'Deuxième promesse.', 'Troisième promesse.'][i]},
      lecture(t), {k: 'idee', grand: r.promesses[i].grand, voix: r.promesses[i].voix}]})),
    {nom: 'Pour toi', fond: 'aurore', palette: 'aube', plans: [{k: 'idee', grand: r.conclusion.grand, voix: r.conclusion.voix}]},
    priere(), fin('aube')]};
  return {...base, musique: 'harpe', sections: [
    {nom: 'Introduction', fond: 'rayons', palette: 'aube', plans: [{k: 'titre', surtitre: 'UN PSAUME LU ET MÉDITÉ', titre: `Psaume ${p.chapitre}`, sous: r.sous, voix: r.intro}]},
    {nom: 'La lecture', fond: 'etoiles', palette: 'nuit', plans: [lecture(t0)]},
    {nom: 'La méditation', fond: 'aurore', palette: 'aube', plans: [{k: 'chapitre', num: 2, titre: 'Méditons', voix: 'Méditons ce psaume.'},
      ...r.idees.map((x) => ({k: 'idee', grand: x.grand, voix: x.voix}))]},
    priere(), fin('aube')]};
};

// Pour la description et les photos de la vidéo
export const INFOS_COURTS = {
  semaine: {hashtags: '#versetdujour #bible #parolededieu #foi #semaine #encouragement', photos: 'verset biblique pour la semaine'},
  priere: {hashtags: '#prière #prieavecmoi #bible #foi #paix #versetdujour', photos: 'prière guidée'},
  personnage: {hashtags: '#bible #histoirebiblique #parolededieu #foi #jésus #versetdujour', photos: 'histoire d’un personnage de la Bible'},
  promesses: {hashtags: '#promessesdedieu #bible #parolededieu #foi #espérance #versetdujour', photos: 'promesses de Dieu'},
  psaume: {hashtags: '#psaume #bible #méditation #prière #foi #versetdujour', photos: 'psaume lu et médité'},
};
