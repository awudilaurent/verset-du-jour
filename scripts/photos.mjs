// Vraies photos en fond (ESSAI) : seulement avec --photos.
// 1. Gemini propose, pour chaque partie de la vidéo, une courte recherche de photo en anglais (concrète, sans marque ni logo).
// 2. Pexels (photos libres de droits, gratuites) donne une photo verticale, téléchargée dans public/photos/<clé>/.
// Sans clé PEXELS_API_KEY, ou si quelque chose échoue : pas de photo, la vidéo garde son fond habituel.
import fs from 'node:fs';
import path from 'node:path';

const PEXELS = process.env.PEXELS_API_KEY ?? '';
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

const chercher = async (requete) => {
  const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(requete)}&orientation=portrait&per_page=15`, {
    headers: {Authorization: PEXELS}, signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error(`Pexels ${r.status}`);
  return (await r.json()).photos ?? [];
};

// textes : un texte par partie de la vidéo ; renvoie la liste des photos (chemins pour staticFile), ou null
export const chercherPhotos = async ({textes, dossierPublic, cle, consigne, defaut, graine = 0}) => {
  if (!PEXELS) { console.warn('⚠ Pas de clé PEXELS_API_KEY : pas de photos, fond habituel.'); return null; }
  const dossier = path.join(dossierPublic, 'photos', cle);
  fs.rmSync(dossier, {recursive: true, force: true});
  fs.mkdirSync(dossier, {recursive: true});
  const req = await recherches(textes, consigne, defaut);
  const prises = new Set();
  const res = [];
  for (let i = 0; i < textes.length; i++) {
    try {
      let photos = await chercher(req[i]);
      if (!photos.length) photos = await chercher(defaut);
      const libres = photos.filter((p) => !prises.has(p.id));
      const choix = libres[(graine + i) % Math.max(1, Math.min(5, libres.length))] ?? photos[0];
      if (!choix) throw new Error('aucune photo');
      prises.add(choix.id);
      const img = await fetch(choix.src.portrait ?? choix.src.large2x ?? choix.src.large, {signal: AbortSignal.timeout(60000)});
      if (!img.ok) throw new Error(`téléchargement ${img.status}`);
      const nom = `${String(i + 1).padStart(2, '0')}.jpg`;
      fs.writeFileSync(path.join(dossier, nom), Buffer.from(await img.arrayBuffer()));
      res.push(`photos/${cle}/${nom}`);
      console.log(`  📷 ${i + 1}. « ${req[i]} » → ${choix.photographer} (Pexels)`);
    } catch (e) {
      console.warn(`  ⚠ photo ${i + 1} (« ${req[i]} ») : ${e.message}`);
      res.push(res.at(-1) ?? null);
    }
  }
  return res.some(Boolean) ? res : null;
};
