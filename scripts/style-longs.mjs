// Écriture des vidéos paysage : captivante et spirituelle (demande du 22/12 : « le script n'accroche pas »).
// La consigne va à Gemini ; stylePb() signale ce qui sonne creux. Ces défauts font réécrire le texte, mais ne privent jamais de vidéo.
export const STYLE = `ÉCRITURE (c'est ce qui retient la personne et la rapproche de Dieu) :
- L'HISTOIRE, COMME UN FILM ("intro") : tu racontes au présent, en « tu », une petite scène que la personne reconnaît comme la sienne. 5 à 7 phrases courtes, chacune est UN PLAN de caméra : 1) un lieu, une heure ou un geste (3 à 12 mots) ; 2) un détail que l'on voit ou que l'on entend ; 3) la phrase qu'elle se répète tout bas ; 4) le moment où ça serre ; 5) la porte qui s'ouvre : ce que la Bible va lui dire, SANS le dévoiler ; puis la phrase d'annonce demandée. Une phrase directe comme « Tu traverses un moment difficile. » est bienvenue si une scène précise la suit aussitôt.
  Exemples de ton, à ne JAMAIS recopier : « Il est trois heures du matin, et tu ne dors pas. », « Tu as relu ce message dix fois. », « Tu souris à tout le monde, et le soir, tu craques. ». NEUTRE : la scène doit pouvoir se passer aussi bien en France, au Canada, aux Antilles qu'en Afrique. Prends des lieux que tout le monde connaît : la cuisine, le lit, la voiture, le bus, le bureau, la salle d'attente, l'hôpital, l'église, le téléphone qui ne sonne pas. AUCUN détail propre à un pays ou à un continent : ni ville, ni monnaie, ni plat, ni moyen de transport local (taxi-moto, zémidjan, métro), ni rue en terre ou poussière, ni neige. Jamais « Bienvenue » ni « Aujourd'hui, nous allons ».
- LE RETOUR ("retour") : à la fin, tu reviens dans la MÊME scène, 2 ou 3 phrases courtes. Les circonstances n'ont pas forcément changé (jamais de miracle promis), mais la personne, elle, n'est plus seule ou voit autrement, grâce à l'image du texte.
- LE TEXTE D'ABORD : la force vient de la Bible, pas des compliments. Pars d'un MOT ou d'une IMAGE précise du passage (une main tenue, un vermisseau, un berger, une porte) et montre ce qu'il change. Dis à qui Dieu parlait et ce que ces gens vivaient, seulement d'après le chapitre donné.
- VRAI AVEC DIEU : on peut dire la peur, la colère, le doute, la fatigue, comme dans les psaumes. Pas de leçon de morale, pas de culpabilité.
- UNE IDÉE PAR PHRASE, 6 à 18 mots, au présent. Varie : une phrase très courte après une longue. Une question directe de temps en temps.
- PAS DE REMPLISSAGE : supprime toute phrase qui irait dans n'importe quelle vidéo. INTERDIT : « ancre pour ton âme », « au milieu de la tempête », « ce poids que tu portes », « en ce moment précis », « installe-toi confortablement », « temps précieux », « sans jamais se lasser », « au fil des âges », « plus que jamais », « véritable », « profondément ».`;

const CREUX = /ancre pour (ton|notre|l')|(milieu|cœur) de la tempête|(ce|le) poids que tu portes|moment précis|installe-toi confortablement|temps précieux|sans jamais se lasser|au fil des (âges|temps)|plus que jamais|\bvéritables?\b|profondément|dans cette vidéo|bienvenue/i;
// Rien qui fixe la scène dans un seul pays (demande du 29/12 : beaucoup de spectateurs sont en France)
const LOCAL = /z[ée]mi(djan)?s?\b|(taxis?|motos?)[- ](motos?|taxis?)\b|nids?-de-poules?|\bcfa\b|\btontines?\b|\bpagnes?\b|\bmaquis\b|\bRER\b|métro\b|\bafri(que|cain)\p{L}*|\b(Lomé|Togo|Bénin|Cotonou|Abidjan|Dakar|Paris|Marseille|Lyon)\b/iu;
const toutesLesVoix = (o, cle = '') => (typeof o === 'string' ? (/^(voix|intro|retour|depot|priere|benediction|grand|sous)$/.test(cle) ? [o] : [])
  : Array.isArray(o) ? o.flatMap((x) => toutesLesVoix(x, cle)) : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, x]) => toutesLesVoix(x, k)) : []);
export const stylePb = (j) => {
  const pb = [];
  const premiere = String(j.intro ?? '').split(/[.!?…]/)[0].trim();
  const n = premiere.split(/\s+/).filter(Boolean).length;
  if (n > 14) pb.push(`accroche trop longue (« ${premiere.slice(0, 60)}… », ${n} mots) : une scène concrète en 3 à 12 mots`);
  if (/^(aujourd'hui|dans |nous |la vie|parfois|chers|bonjour)/i.test(premiere)) pb.push(`accroche générale (« ${premiere.slice(0, 50)} ») : montre une scène de la vie`);
  for (const t of toutesLesVoix(j)) { const m = t.match(CREUX); if (m) pb.push(`phrase toute faite « ${m[0]} » : dis quelque chose de précis, tiré du texte ou de la vie`);
    const l = t.match(LOCAL); if (l) pb.push(`détail d'un seul pays (« ${l[0]} ») : choisis un lieu ou un geste que tout le monde connaît`); }
  return [...new Set(pb)];
};

// Chaque vidéo a son histoire : on montre à Gemini les premières phrases déjà utilisées, et on refuse une accroche presque pareille
const premierePhrase = (t) => String(t ?? '').split(/[.!?…]/)[0].trim();
const mots = (t) => new Set(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/).filter((w) => w.length > 3));
export const dejaRacontees = (docs) => docs.filter((d) => d?.accroche).map((d) => premierePhrase(d.sections?.[0]?.plans?.[0]?.voix)).filter(Boolean);
export const memeHistoire = (j, vues) => {
  const a = mots(premierePhrase(j.intro));
  return vues.find((v) => { const b = mots(v); const m = Math.min(a.size, b.size); return m >= 2 && [...a].filter((w) => b.has(w)).length / m > 0.6; }) ?? null;
};
