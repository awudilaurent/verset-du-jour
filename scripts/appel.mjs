// Fin de vidéo personnalisée selon le verset (au lieu de « Écris Amen et partage à quelqu'un qui en a besoin ») :
// Gemini (gratuit) propose ce que la personne écrit en commentaire et à qui elle envoie la vidéo,
// en lien avec le verset du jour. Si Gemini ne répond pas, ou si sa réponse ne respecte pas les règles : fin habituelle.
// Trois styles qui alternent d'une vidéo à l'autre :
//  - « court »       : Écris « Je ne crains pas »                          et envoie-la à …
//  - « declaration » : Écris « Sa fidélité est grande dans ma vie. Amen »   et partage-la à …
//  - « question »    : Qu'est-ce qui te fait peur ce soir ? Réponds en commentaire, et partage-la à …
// Activé avec --appel (essai) ou "appelPersonnalise": true dans config.json.
// Usage seul (pour voir les propositions) : node scripts/appel.mjs [édition] [nombre] [court|declaration]
import fs from 'node:fs';
import path from 'node:path';

const GEMINI = process.env.GEMINI_API_KEY ?? '';
const MODELES = ['gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];

const consigneMot = {
  court: `- "mot" : ce que la personne écrit en commentaire, 1 à 4 mots, 22 caractères au plus, une courte déclaration de foi tirée du verset
  (exemples de forme : « Il pourvoit », « Je ne crains pas », « Ma force », « Je suis gardé »). Pas d'emoji, pas de guillemets, pas de point final.`,
  declaration: `- "mot" : la phrase que la personne écrit en commentaire : une déclaration personnelle, à la première personne, qui applique CE verset
  à sa propre vie, 4 à 8 mots, 38 caractères au plus, SANS « Amen » (il sera ajouté), sans point final
  (exemples de forme : « Sa fidélité est grande dans ma vie », « L'Éternel est mon berger », « Dieu renouvelle ma force », « Je ne suis jamais seul »).
  Elle doit contenir « je », « j' », « me », « moi », « ma », « mon » ou « mes ». Pas d'emoji, pas de guillemets.`,
  question: `- "mot" : une question personnelle posée au spectateur, 5 à 14 mots, avec « tu », « te » ou « ton/ta/tes », qui finit par « ? ».
  Elle porte sur LA difficulté précise dont parle ce verset (la peur, la fatigue, l'attente, le pardon, la solitude…) et on y répond
  en une phrase avec sa propre vie (exemples de forme : « Quelle peur veux-tu confier à Dieu aujourd'hui ? », « Qui as-tu du mal à pardonner ? »,
  « Dans quel domaine attends-tu une réponse de Dieu ? »). Jamais une question générale (« tu en penses quoi ? »), pas de oui ou non.
  Délicate et respectueuse : rien qui oblige à révéler un secret. Pas d'emoji, pas de guillemets.`,
};

const consigne = (v, moment, style) => `Tu écris la toute fin d'une courte vidéo chrétienne en français (verset biblique du jour, public d'Afrique francophone, tutoiement).
Verset : « ${v.texte} » (${v.reference})
Question du début : ${v.question ?? ''}
Message : ${v.application ?? v.meditation ?? ''}
Moment : ${moment}

Propose un appel à l'action engageant et chaleureux, directement lié à CE verset :
${consigneMot[style]}
- "sous" : à qui envoyer la vidéo, 60 caractères au plus, commence par « et envoie-la à » ou « et partage-la à », puis une personne précise
  qui a besoin de ce verset (ex. « et envoie-la à quelqu'un qui se sent seul »). ${moment === 'nuit' ? 'Ton doux du soir.' : ''}
Règles : simple, respectueux, fidèle au sens du verset, aucune promesse de miracle, d'argent ou de guérison, pas de « lien en bio », pas de « abonne-toi ».
Écris en français correct, avec tous les accents (é, è, à, ê…).
Jamais de tiret cadratin (« — »).
Réponds seulement par un objet JSON : {"mot": "...", "sous": "..."}`;

const propre = (x) => String(x ?? '').replace(/[«»"“”]/g, '').replace(/\s+/g, ' ').trim();
const sousValide = (s) => /^et (envoie|partage)-la à /i.test(s) && s.length <= 60 && !/\p{Extended_Pictographic}|abonne|lien/iu.test(s);
const motValide = {
  question: (m) => m && m.endsWith('?') && m.length <= 90 && m.split(' ').length >= 5 && m.split(' ').length <= 15
    && /(^|[\s'’-])(tu|te|t|ton|ta|tes|toi)([\s'’-]|$)/i.test(m) && !/\p{Extended_Pictographic}|en penses quoi|ton avis/iu.test(m),
  court: (m) => m && m.length <= 22 && m.split(' ').length <= 4 && !/\p{Extended_Pictographic}|[.!?:;]$/u.test(m),
  declaration: (m) => m && m.length <= 38 && m.split(' ').length >= 3 && m.split(' ').length <= 8 && !/\p{Extended_Pictographic}|amen|[!?:;]/iu.test(m)
    && /(^|[\s'’])(je|j|me|m|moi|ma|mon|mes)([\s'’]|$)/i.test(m),
};

// Style de la fin : alterne d'un jour à l'autre, et le soir prend l'autre style que le matin
export const STYLES_FIN = ['court', 'declaration', 'question'];
export const styleDuJour = (decalage = 0, date = new Date()) => STYLES_FIN[(Math.floor(date.getTime() / 86400000) + decalage) % STYLES_FIN.length];

// Renvoie {mot, sous, voix, style} ou null (fin habituelle)
export const appelPersonnalise = async (v, moment = 'jour', style = 'court') => {
  if (!GEMINI) return null;
  for (const modele of MODELES) {
    for (let essai = 0; essai < 2; essai++) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
          method: 'POST', signal: AbortSignal.timeout(45000),
          headers: {'x-goog-api-key': GEMINI, 'Content-Type': 'application/json'},
          body: JSON.stringify({contents: [{parts: [{text: consigne(v, moment, style)}]}], generationConfig: {responseMimeType: 'application/json', temperature: 0.9}}),
        });
        if (!r.ok) { console.warn(`  ⚠ fin personnalisée : ${modele} → ${r.status}`); break; } // modèle suivant
        const j = JSON.parse((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text ?? '{}');
        const a = {mot: style === 'question' ? propre(j.mot).replace(/\s*\?*$/, ' ?') : propre(j.mot).replace(/[.!]+$/, ''), sous: propre(j.sous).replace(/[.!]+$/, '')};
        a.sous = a.sous.charAt(0).toLowerCase() + a.sous.slice(1);
        if (style !== 'court') a.mot = a.mot.charAt(0).toUpperCase() + a.mot.slice(1);
        if (!motValide[style](a.mot) || !sousValide(a.sous)) { console.warn(`  ⚠ fin proposée refusée : « ${a.mot} » / « ${a.sous} »`); continue; }
        if (style === 'declaration') a.mot = `${a.mot}. Amen`;
        if (style === 'question') return {...a, style, voix: `${a.mot} Réponds en commentaire. ${a.sous.charAt(0).toUpperCase()}${a.sous.slice(1)}.`};
        return {...a, style, voix: `Écris : ${a.mot}. ${a.sous.charAt(0).toUpperCase()}${a.sous.slice(1)}.`};
      } catch (e) { console.warn(`  ⚠ fin personnalisée : ${modele} → ${e.message.slice(0, 120)}`); }
    }
  }
  return null;
};

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [edition = 'matin', nombre = '7', styleForce] = process.argv.slice(2);
  const racine = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
  const liste = JSON.parse(fs.readFileSync(path.join(racine, 'data', edition === 'matin' ? 'versets.json' : `${edition}.json`), 'utf8'));
  const debut = Math.floor(Date.now() / 86400000) % liste.length;
  for (let k = 0; k < Number(nombre); k++) {
    const v = liste[(debut + k) % liste.length];
    const a = await appelPersonnalise(v, edition === 'soir' ? 'nuit' : 'jour', styleForce ?? STYLES_FIN[k % STYLES_FIN.length]);
    console.log(`${v.reference} → ${a ? `[${a.style}] « ${a.mot} » · ${a.sous}` : '(fin habituelle)'}`);
  }
}
