// Écriture des vidéos paysage : captivante et spirituelle (demande du 22/12 : « le script n'accroche pas »).
// La consigne va à Gemini ; stylePb() signale ce qui sonne creux. Ces défauts font réécrire le texte, mais ne privent jamais de vidéo.
export const STYLE = `ÉCRITURE (c'est ce qui retient la personne et la rapproche de Dieu) :
- ACCROCHE : la première phrase de "intro" fait 3 à 12 mots et montre UNE SCÈNE VRAIE de la vie de quelqu'un, que l'on voit tout de suite (une heure, un lieu, un geste, une phrase qu'on se répète). Exemples de ton, à ne pas recopier : « Il est trois heures du matin, et tu ne dors pas. », « Tu as relu ce message dix fois. », « Tu souris à tout le monde, et le soir, tu craques. ». Jamais de généralité (« Tu traverses une période difficile »), jamais « Bienvenue » ni « Aujourd'hui, nous allons ».
- LA PROMESSE DE LA VIDÉO : avant la fin de l'intro, dis ce que la personne va recevoir si elle reste (une parole précise de ce texte), sans la dévoiler.
- LE TEXTE D'ABORD : la force vient de la Bible, pas des compliments. Pars d'un MOT ou d'une IMAGE précise du passage (une main tenue, un vermisseau, un berger, une porte) et montre ce qu'il change. Dis à qui Dieu parlait et ce que ces gens vivaient, seulement d'après le chapitre donné.
- VRAI AVEC DIEU : on peut dire la peur, la colère, le doute, la fatigue, comme dans les psaumes. Pas de leçon de morale, pas de culpabilité.
- UNE IDÉE PAR PHRASE, 6 à 18 mots, au présent. Varie : une phrase très courte après une longue. Une question directe de temps en temps.
- PAS DE REMPLISSAGE : supprime toute phrase qui irait dans n'importe quelle vidéo. INTERDIT : « tu traverses une période », « ancre pour ton âme », « au milieu de la tempête », « ce poids que tu portes », « en ce moment précis », « installe-toi confortablement », « temps précieux », « sans jamais se lasser », « au fil des âges », « plus que jamais », « véritable », « profondément ».`;

const CREUX = /travers\w* une (période|saison|épreuve)|ancre pour (ton|notre|l')|(milieu|cœur) de la tempête|(ce|le) poids que tu portes|moment précis|installe-toi confortablement|temps précieux|sans jamais se lasser|au fil des (âges|temps)|plus que jamais|\bvéritables?\b|profondément|dans cette vidéo|bienvenue/i;
const toutesLesVoix = (o, cle = '') => (typeof o === 'string' ? (/^(voix|intro|depot|priere|benediction|grand|sous)$/.test(cle) ? [o] : [])
  : Array.isArray(o) ? o.flatMap((x) => toutesLesVoix(x, cle)) : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, x]) => toutesLesVoix(x, k)) : []);
export const stylePb = (j) => {
  const pb = [];
  const premiere = String(j.intro ?? '').split(/[.!?…]/)[0].trim();
  const n = premiere.split(/\s+/).filter(Boolean).length;
  if (n > 14) pb.push(`accroche trop longue (« ${premiere.slice(0, 60)}… », ${n} mots) : une scène concrète en 3 à 12 mots`);
  if (/^(aujourd'hui|dans |nous |la vie|parfois|chers|bonjour)/i.test(premiere)) pb.push(`accroche générale (« ${premiere.slice(0, 50)} ») : montre une scène de la vie`);
  for (const t of toutesLesVoix(j)) { const m = t.match(CREUX); if (m) pb.push(`phrase toute faite « ${m[0]} » : dis quelque chose de précis, tiré du texte ou de la vie`); }
  return [...new Set(pb)];
};
