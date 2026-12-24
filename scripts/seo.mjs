// Référencement YouTube : titres, descriptions, hashtags et mots-clés avec les mots que les gens tapent vraiment
// (relevés le 21/12/2026 dans les suggestions de recherche YouTube : « prière du soir pour dormir », « verset contre la peur »,
// « verset d'encouragement dans l'épreuve », « psaume 23 expliqué », « parole de dieu du jour »…).
const THEMES = [
  {re: /peur|crain|effra|trembl|sans protection/i, theme: 'à la peur', cles: ['verset contre la peur', 'verset biblique sur la peur'], tag: 'peur'},
  {re: /inqui|souci|troubl|boucle|agit|contrôler|demain/i, theme: "à l'anxiété", cles: ["verset contre l'anxiété", 'verset contre le stress et la peur', 'verset sur la paix'], tag: 'paix'},
  {re: /fatigu|épuis|force|faible|s'effondr|tempête|difficile|pèse|vacill/i, theme: "à l'épreuve", cles: ["verset d'encouragement dans l'épreuve", 'parole de dieu pour remonter le moral'], tag: 'encouragement'},
  {re: /bris|pleur|larme|chagrin|abatt|abandonn|seul/i, theme: 'à la tristesse', cles: ['verset contre la tristesse', 'verset de consolation'], tag: 'consolation'},
  {re: /lâcher|espoir|espér|déçu|stagner|issue|vaincu/i, theme: 'au découragement', cles: ['verset contre le decouragement', "verset d'encouragement"], tag: 'espérance'},
  {re: /merci|remerci|bienfait|louange/i, theme: null, cles: ['verset biblique pour remercier dieu'], tag: 'gratitude'},
  {re: /paix/i, theme: null, cles: ['verset sur la paix', 'verset pour la paix du coeur'], tag: 'paix'},
  {re: /foi|confi/i, theme: null, cles: ['verset biblique sur la foi'], tag: 'foi'},
  {re: /chemin|décision|avenir|direction/i, theme: null, cles: ['verset biblique du jour'], tag: 'espérance'},
];
const PAR_EDITION = {
  matin: {cles: ['verset du jour', 'parole de dieu du jour', 'méditation biblique du jour', 'prière du matin'], tags: ['versetdujour', 'paroledujour']},
  midi: {cles: ['verset du jour', 'parole de dieu du jour', 'encouragement biblique'], tags: ['versetdujour', 'encouragement']},
  serie: {cles: ['verset du jour', 'verset biblique du jour', 'parole de dieu du jour'], tags: ['versetdujour', 'paroledujour']},
  carte: {cles: ['verset du jour', 'parole du jour', 'parole de dieu du jour'], tags: ['versetdujour', 'paroledujour']},
  soir: {cles: ['prière du soir', 'prière du soir avant de dormir', 'prière du soir pour dormir', 'parole de dieu pour dormir'], tags: ['prièredusoir', 'versetdujour']},
};
const PAR_TYPE = {
  exhortation: ["verset d'encouragement", 'exhortation biblique'], declaration: ['déclaration de foi', 'déclaration biblique'],
  promesse: ['promesses de dieu', 'promesses de dieu dans la bible'], meditation: ['méditation biblique du soir', 'méditation du soir pour dormir'],
};
// Nom du type dans le titre : celui que les gens cherchent (personne ne tape « Exhortation : »)
export const NOM_TYPE = {exhortation: "Verset d'encouragement", declaration: 'Déclaration de foi'};

// Mots-clés YouTube : sans doublon, 450 caractères au plus (la limite est 500, et un mot-clé avec espace compte 2 de plus)
export const motsCles = (liste) => {
  const res = []; const vus = new Set(); let n = 0;
  for (const x of liste) {
    const c = String(x || '').replace(/[<>,"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); const k = c.toLowerCase();
    if (!c || vus.has(k) || n + c.length + 3 > 450) continue;
    vus.add(k); res.push(c); n += c.length + 3;
  }
  return res;
};
const livreChapitre = (ref) => String(ref).split(':')[0].trim();
const diese = (l) => [...new Set(l.filter(Boolean))].slice(0, 8).map((x) => `#${x}`).join(' ');

export const seoVerset = (v, edition) => {
  const texte = `${v.question ?? ''} ${v.mot ?? ''} ${v.application ?? v.meditation ?? ''}`;
  // un besoin précis (peur, tristesse…) seulement si la question en parle ; sinon un thème général (paix, foi, merci)
  const theme = THEMES.find((t) => t.re.test(v.question ?? '')) ?? THEMES.find((t) => !t.theme && t.re.test(texte));
  const ed = PAR_EDITION[edition] ?? PAR_EDITION.matin;
  const lc = livreChapitre(v.reference);
  return {
    motsCles: motsCles([v.reference, lc, ...(theme?.cles ?? []), ...(PAR_TYPE[v.type] ?? []), ...ed.cles, 'verset biblique', 'bible louis segond', 'jésus', 'foi']),
    hashtags: diese([...ed.tags, theme?.tag, /^Psaume /.test(v.reference) ? 'psaume' : null, 'bible', 'jésus', 'foi', 'shorts']),
    entete: `${edition === 'soir' ? (v.type === 'meditation' ? 'Méditation biblique du soir' : 'Prière du soir') : edition === 'carte' ? 'Parole de Dieu du jour' : 'Verset du jour'} : ${v.reference}`,
    aide: theme?.theme ? `Un verset de la Bible pour t'aider face ${theme.theme}.` : '',
  };
};
export const titreVerset = (debut, ...fins) => { // ajoute les fins tant que ça tient dans les 100 caractères de YouTube
  let t = debut;
  for (const f of fins) if (f && t.length + f.length + 3 <= 100) t += ` | ${f}`;
  return t;
};

// Vidéos paysage
const LONGS = {
  semaine: ['verset de la semaine', "verset d'encouragement", 'verset biblique expliqué', 'parole de dieu'],
  priere: ['prière guidée', 'prière chrétienne', 'prie avec moi', 'prière puissante'],
  personnage: ['personnage de la bible', 'personnages de la bible expliqués', 'histoire de la bible'],
  promesses: ['promesses de dieu', 'promesses de dieu dans la bible', 'versets bibliques'],
  psaume: ['psaume', 'psaume expliqué', 'lecture de la bible audio', 'psaume pour dormir'],
  meditation: ['méditation biblique', 'méditation biblique du jour', 'verset biblique expliqué'],
  etude: ['étude biblique', 'étude biblique expliquée', 'enseignement biblique'],
};
export const motsClesLong = (doc) => {
  const [debut] = String(doc.titreYoutube).split('|');
  const psaume = debut.match(/Psaume \d+/)?.[0];
  const refs = debut.match(/(?:[123] )?\p{Lu}[\p{L}]+ \d+(?::\d+(?:-\d+)?)?/gu) ?? [];
  const surtitre = doc.format === 'personnage' || doc.format === 'priere' ? doc.id.replace(/^[a-z]+-/, '').replace(/-/g, ' ') : null;
  return motsCles([...(doc.motsCles ?? []), ...refs, psaume && `${psaume} expliqué`, doc.format === 'personnage' && `histoire de ${surtitre} bible`, doc.format === 'priere' && `prière pour ${surtitre}`,
    ...(LONGS[doc.format] ?? []), 'bible', 'bible louis segond', 'verset du jour', 'jésus', 'foi chrétienne']);
};
