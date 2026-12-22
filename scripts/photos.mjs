// Vraies photos en fond (ESSAI) : seulement avec --photos.
// 1. Gemini propose, pour chaque partie de la vidéo, une courte recherche de photo en anglais (concrète, sans marque ni logo).
// 2. Une banque de photos gratuites, utilisables commercialement sans citer l'auteur, donne une photo verticale,
//    téléchargée dans public/photos/<clé>/ : Pixabay (clé PIXABAY_API_KEY), sinon Pexels (PEXELS_API_KEY),
//    sinon Openverse (sans clé, seulement des photos du domaine public : licences CC0 et PDM).
// Si quelque chose échoue : la partie garde la photo précédente (ou le fond habituel).
import fs from 'node:fs';
import path from 'node:path';

const PEXELS = process.env.PEXELS_API_KEY ?? '';
const PIXABAY = process.env.PIXABAY_API_KEY ?? '';
const AGENT = {'User-Agent': 'StudioVideos/1.0 (generateur de videos)'};
const GEMINI = process.env.GEMINI_API_KEY ?? '';
const MODELES = ['gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];

const recherches = async (textes, consigne, defaut) => {
  if (!GEMINI) return textes.map(() => defaut);
  const prompt = `${consigne}\nPour chacun des ${textes.length} textes ci-dessous, donne UNE recherche de photo en anglais (2 à 4 mots), concrète et visuelle, sans nom de marque, de personne ni de logo. Réponds seulement par un tableau JSON de ${textes.length} chaînes, dans le même ordre.\n\n${textes.map((t, i) => `${i + 1}. ${t}`).join('\n')}`;
  for (const modele of MODELES) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(60000),
        headers: {'x-goog-api-key': GEMINI, 'Content-Type': 'application/json'},
        body: JSON.stringify({contents: [{parts: [{text: prompt}]}], generationConfig: {responseMimeType: 'application/json'}}),
      });
      if (!r.ok) continue;
      const j = await r.json();
      const liste = JSON.parse(j.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]');
      if (Array.isArray(liste) && liste.length >= textes.length) return liste.slice(0, textes.length).map((x) => String(x || defaut));
    } catch { /* modèle suivant */ }
  }
  return textes.map(() => defaut);
};

// Chaîne chrétienne : pas de photo d'une autre religion ni d'ésotérisme (des moines bouddhistes étaient sortis pour « prier », 22/12)
const HORS_SUJET = /budd?h|\bmonks?\b|\bbonze|hindu|krishna|shiva|ganesh|mosque|mosqu[ée]e|islam|muslim|quran|koran|ramadan|pagoda|\bzen\b|yoga|chakra|mantra|tarot|witch|occult|astrolog|zodiac|halloween|bikini|lingerie|\bnude/i;
const convient = (...textes) => !HORS_SUJET.test(textes.filter(Boolean).join(' ').replace(/[-_/]/g, ' '));

// Renvoie une liste de photos {id, url, auteur, banque}
const chercher = async (requete, paysage = false) => {
  const q = encodeURIComponent(requete);
  if (PIXABAY) {
    const r = await fetch(`https://pixabay.com/api/?key=${PIXABAY}&q=${q}&image_type=photo&orientation=${paysage ? 'horizontal' : 'vertical'}&safesearch=true&per_page=20`, {signal: AbortSignal.timeout(30000)});
    if (!r.ok) throw new Error(`Pixabay ${r.status}`);
    return ((await r.json()).hits ?? []).filter((x) => convient(x.tags, x.pageURL)).map((x) => ({id: `px${x.id}`, url: x.largeImageURL, auteur: x.user, banque: 'Pixabay'}));
  }
  if (PEXELS) {
    const r = await fetch(`https://api.pexels.com/v1/search?query=${q}&orientation=${paysage ? 'landscape' : 'portrait'}&per_page=15`, {headers: {Authorization: PEXELS}, signal: AbortSignal.timeout(30000)});
    if (!r.ok) throw new Error(`Pexels ${r.status}`);
    return ((await r.json()).photos ?? []).filter((x) => convient(x.alt, x.url)).map((x) => ({id: `pe${x.id}`, url: paysage ? (x.src.landscape ?? x.src.large2x ?? x.src.large) : (x.src.portrait ?? x.src.large), auteur: x.photographer, banque: 'Pexels'}));
  }
  const r = await fetch(`https://api.openverse.org/v1/images/?q=${q}&license=cc0,pdm&category=photograph&aspect_ratio=${paysage ? 'wide' : 'tall'}&mature=false&page_size=20`, {headers: AGENT, signal: AbortSignal.timeout(30000)});
  if (!r.ok) throw new Error(`Openverse ${r.status}`);
  return ((await r.json()).results ?? []).filter((x) => x.url && convient(x.title, ...(x.tags ?? []).map((t) => t.name)) && (paysage ? (x.width ?? 0) >= 1600 : (x.height ?? 0) >= 900))
    .map((x) => ({id: `ov${x.id}`, url: x.url, auteur: x.creator ?? '?', banque: `Openverse ${x.license}`}));
};

// textes : un texte par partie de la vidéo ; renvoie la liste des photos (chemins pour staticFile), ou null
export const chercherPhotos = async ({textes, dossierPublic, cle, consigne, defaut, graine = 0, paysage = false}) => {
  const dossier = path.join(dossierPublic, 'photos', cle);
  fs.rmSync(dossier, {recursive: true, force: true});
  fs.mkdirSync(dossier, {recursive: true});
  const req = await recherches(textes, consigne, defaut);
  const prises = new Set();
  const res = [];
  for (let i = 0; i < textes.length; i++) {
    try {
      let photos = await chercher(req[i], paysage);
      if (!photos.length) photos = await chercher(defaut, paysage);
      const libres = photos.filter((p) => !prises.has(p.id));
      const choix = libres[(graine + i) % Math.max(1, Math.min(5, libres.length))] ?? photos[0];
      if (!choix) throw new Error('aucune photo');
      prises.add(choix.id);
      const img = await fetch(choix.url, {headers: AGENT, signal: AbortSignal.timeout(60000)});
      if (!img.ok) throw new Error(`téléchargement ${img.status}`);
      const nom = `${String(i + 1).padStart(2, '0')}.jpg`;
      fs.writeFileSync(path.join(dossier, nom), Buffer.from(await img.arrayBuffer()));
      res.push(`photos/${cle}/${nom}`);
      console.log(`  📷 ${i + 1}. « ${req[i]} » → ${choix.auteur} (${choix.banque})`);
    } catch (e) {
      console.warn(`  ⚠ photo ${i + 1} (« ${req[i]} ») : ${e.message}`);
      res.push(res.at(-1) ?? null);
    }
  }
  return res.some(Boolean) ? res : null;
};
