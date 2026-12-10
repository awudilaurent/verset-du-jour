// Fin de vidéo personnalisée selon le verset (au lieu de « Écris Amen et partage à quelqu'un qui en a besoin ») :
// Gemini (gratuit) propose ce que la personne écrit en commentaire et à qui elle envoie la vidéo,
// en lien avec le verset du jour. Si Gemini ne répond pas, ou si sa réponse ne respecte pas les règles : fin habituelle.
// Activé avec --appel (essai) ou "appelPersonnalise": true dans config.json.
// Usage seul (pour voir les propositions) : node scripts/appel.mjs [édition] [nombre]
import fs from 'node:fs';
import path from 'node:path';

const GEMINI = process.env.GEMINI_API_KEY ?? '';
const MODELES = ['gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];

const consigne = (v, moment) => `Tu écris la toute fin d'une courte vidéo chrétienne en français (verset biblique du jour, public d'Afrique francophone, tutoiement).
Verset : « ${v.texte} » (${v.reference})
Question du début : ${v.question ?? ''}
Message : ${v.application ?? v.meditation ?? ''}
Moment : ${moment}

Propose un appel à l'action engageant et chaleureux, directement lié à CE verset :
- "mot" : ce que la personne écrit en commentaire, 1 à 4 mots, 22 caractères au plus, une courte déclaration de foi tirée du verset
  (exemples de forme : « Il pourvoit », « Je ne crains pas », « Ma force », « Je suis gardé »). Pas d'emoji, pas de guillemets, pas de point final.
- "sous" : à qui envoyer la vidéo, 60 caractères au plus, commence par « et envoie-la à » ou « et partage-la à », puis une personne précise
  qui a besoin de ce verset (ex. « et envoie-la à quelqu'un qui se sent seul »). ${moment === 'nuit' ? 'Ton doux du soir.' : ''}
Règles : simple, respectueux, fidèle au sens du verset, aucune promesse de miracle, d'argent ou de guérison, pas de « lien en bio », pas de « abonne-toi ».
Réponds seulement par un objet JSON : {"mot": "...", "sous": "..."}`;

const propre = (x) => String(x ?? '').replace(/[«»"“”]/g, '').replace(/\s+/g, ' ').trim();
const valide = (a) => a.mot && a.mot.length <= 22 && a.mot.split(' ').length <= 4 && !/\p{Extended_Pictographic}|[.!?:;]$/u.test(a.mot)
  && /^et (envoie|partage)-la à /i.test(a.sous) && a.sous.length <= 60 && !/\p{Extended_Pictographic}|abonne|lien/iu.test(a.sous);

// Renvoie {mot, sous, voix} ou null (fin habituelle)
export const appelPersonnalise = async (v, moment = 'jour') => {
  if (!GEMINI) return null;
  for (const modele of MODELES) {
    for (let essai = 0; essai < 2; essai++) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
          method: 'POST', signal: AbortSignal.timeout(45000),
          headers: {'x-goog-api-key': GEMINI, 'Content-Type': 'application/json'},
          body: JSON.stringify({contents: [{parts: [{text: consigne(v, moment)}]}], generationConfig: {responseMimeType: 'application/json', temperature: 0.9}}),
        });
        if (!r.ok) break; // modèle suivant
        const j = JSON.parse((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text ?? '{}');
        const a = {mot: propre(j.mot).replace(/[.!]+$/, ''), sous: propre(j.sous).replace(/[.!]+$/, '')};
        a.sous = a.sous.charAt(0).toLowerCase() + a.sous.slice(1);
        if (!valide(a)) { console.warn(`  ⚠ fin proposée refusée : « ${a.mot} » / « ${a.sous} »`); continue; }
        return {...a, voix: `Écris : ${a.mot}. ${a.sous.charAt(0).toUpperCase()}${a.sous.slice(1)}.`};
      } catch { /* nouvel essai */ }
    }
  }
  return null;
};

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [edition = 'matin', nombre = '7'] = process.argv.slice(2);
  const racine = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
  const liste = JSON.parse(fs.readFileSync(path.join(racine, 'data', edition === 'matin' ? 'versets.json' : `${edition}.json`), 'utf8'));
  const debut = Math.floor(Date.now() / 86400000) % liste.length;
  for (let k = 0; k < Number(nombre); k++) {
    const v = liste[(debut + k) % liste.length];
    const a = await appelPersonnalise(v, edition === 'soir' ? 'nuit' : 'jour');
    console.log(`${v.reference} → ${a ? `« ${a.mot} » · ${a.sous}` : '(fin habituelle)'}`);
  }
}
