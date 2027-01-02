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
const HORS_SUJET = /handcuff|prison|\bjail|fantasy|vector|illustration|clip ?art|cartoon|\bstatue|sculpture|\bbelly|\bnavel|abdomen|stomach|banknote|currency|credit card|subscribe|instagram|facebook|youtube|twitter|tik ?tok|whats ?app|\blogos?\b|\bbanner|website|budd?h|\bmonks?\b|\bbonze|hindu|krishna|shiva|ganesh|mosque|mosqu[ée]e|islam|muslim|quran|koran|ramadan|pagoda|\bzen\b|yoga|chakra|mantra|tarot|witch|occult|astrolog|zodiac|halloween|bikini|lingerie|\bnude/i;
const convient = (...textes) => !HORS_SUJET.test(textes.filter(Boolean).join(' ').replace(/[-_/]/g, ' '));

// Renvoie une liste de photos {id, url, auteur, banque}
const chercher = async (requete, paysage = false) => {
  const q = encodeURIComponent(requete);
  // photo choisie à la main : « id:12345 » (numéro Pixabay)
  if (/^id:\d+$/.test(requete)) {
    if (!PIXABAY) return [];
    const r = await fetch(`https://pixabay.com/api/?key=${PIXABAY}&id=${requete.slice(3)}`, {signal: AbortSignal.timeout(30000)});
    if (!r.ok) throw new Error(`Pixabay ${r.status}`);
    return ((await r.json()).hits ?? []).map((x) => ({id: `px${x.id}`, url: x.largeImageURL, auteur: x.user, banque: 'Pixabay', sujet: x.tags, petite: x.previewURL}));
  }
  if (PIXABAY) {
    const r = await fetch(`https://pixabay.com/api/?key=${PIXABAY}&q=${q}&image_type=photo&orientation=${paysage ? 'horizontal' : 'vertical'}&safesearch=true&per_page=20`, {signal: AbortSignal.timeout(30000)});
    if (!r.ok) throw new Error(`Pixabay ${r.status}`);
    return ((await r.json()).hits ?? []).filter((x) => convient(x.tags, x.pageURL)).map((x) => ({id: `px${x.id}`, url: x.largeImageURL, auteur: x.user, banque: 'Pixabay', sujet: x.tags, petite: x.previewURL}));
  }
  if (PEXELS) {
    const r = await fetch(`https://api.pexels.com/v1/search?query=${q}&orientation=${paysage ? 'landscape' : 'portrait'}&per_page=15`, {headers: {Authorization: PEXELS}, signal: AbortSignal.timeout(30000)});
    if (!r.ok) throw new Error(`Pexels ${r.status}`);
    return ((await r.json()).photos ?? []).filter((x) => convient(x.alt, x.url)).map((x) => ({id: `pe${x.id}`, url: paysage ? (x.src.landscape ?? x.src.large2x ?? x.src.large) : (x.src.portrait ?? x.src.large), auteur: x.photographer, banque: 'Pexels', sujet: x.alt, petite: x.src.tiny}));
  }
  const r = await fetch(`https://api.openverse.org/v1/images/?q=${q}&license=cc0,pdm&category=photograph&aspect_ratio=${paysage ? 'wide' : 'tall'}&mature=false&page_size=20`, {headers: AGENT, signal: AbortSignal.timeout(30000)});
  if (!r.ok) throw new Error(`Openverse ${r.status}`);
  return ((await r.json()).results ?? []).filter((x) => x.url && convient(x.title, ...(x.tags ?? []).map((t) => t.name)) && (paysage ? (x.width ?? 0) >= 1600 : (x.height ?? 0) >= 900))
    .map((x) => ({id: `ov${x.id}`, url: x.url, auteur: x.creator ?? '?', banque: `Openverse ${x.license}`, sujet: x.title}));
};

// Vidéos paysage : Gemini lit les mots-clés des photos trouvées et garde celle qui montre vraiment la phrase
// (sinon : une voiture de sport pour « ton cœur bat vite », un chat noir pour « quelqu'un tient ta main », 22/12)
const trier = async (textes, listes) => {
  if (!GEMINI) return null;
  const prompt = `Tu es monteur d'une vidéo chrétienne filmée comme au cinéma. Pour chaque PHRASE, choisis la photo (par son numéro) dont les mots-clés montrent le mieux ce qui est dit, avec une émotion juste. Refuse toute photo hors sujet : voiture, animal (sauf brebis, berger, colombe), logo, icône, dessin, couple amoureux, mannequin, visage en gros plan, fête, ordinateur (sauf si la phrase en parle), horloge ou réveil qui affiche une heure. Si AUCUNE ne convient, réponds -1.
Réponds seulement par un tableau JSON de ${textes.length} nombres.\n\n${textes.map((t, i) => `PHRASE ${i + 1} : ${t.slice(0, 200)}\n${listes[i].map((p, k) => `  ${k}. ${String(p.sujet ?? '').slice(0, 110)}`).join('\n')}`).join('\n')}`;
  for (const modele of MODELES) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(90000), headers: {'x-goog-api-key': GEMINI, 'Content-Type': 'application/json'},
        body: JSON.stringify({contents: [{parts: [{text: prompt}]}], generationConfig: {responseMimeType: 'application/json', temperature: 0}}),
      });
      if (!r.ok) continue;
      const l = JSON.parse((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text ?? '[]');
      if (Array.isArray(l) && l.length === textes.length) return l.map(Number);
    } catch { /* modèle suivant */ }
  }
  return null;
};
// Mieux que les mots-clés : Gemini REGARDE les petites images (5 par phrase, par paquets de 6 phrases) et choisit
// (les mots-clés laissaient passer une figurine pour David, des chevaliers du Moyen Âge pour Saül, un visage de mode, 22/12)
const regarder = async (textes, listes, consigne) => {
  if (!GEMINI) return null;
  const res = [];
  for (let d = 0; d < textes.length; d += 6) {
    const lot = textes.slice(d, d + 6);
    const parts = [{text: `Tu es directeur photo d'une vidéo chrétienne filmée comme au cinéma. ${consigne}
Pour chaque PHRASE, regarde ses photos et choisis celle que tu mettrais dans le film : elle montre ce que dit la phrase, ou une ambiance qui lui va, avec dignité. Le texte de la vidéo sera posé dessus.
REFUSE : figurine, jouet, statue ou dessin enfantin, montage ou effet fantastique, chevalier ou objet du Moyen Âge, objet moderne dans une scène de la Bible, visage en gros plan ou photo de mode, voiture, micro, scène de fête, animal hors sujet, autre religion, heure visible qui contredit la phrase, image ridicule. Au moindre doute, refuse : une image calme sera mise à la place.
Réponds seulement par un tableau JSON de ${lot.length} nombres : le numéro de la photo choisie pour chaque phrase, ou -1 si aucune ne convient.`}];
    for (const [i, t] of lot.entries()) {
      parts.push({text: `PHRASE ${i + 1} : ${t.slice(0, 200)}`});
      const petites = await Promise.all(listes[d + i].slice(0, 5).map(async (p) => {
        try { const r = await fetch(p.petite, {headers: AGENT, signal: AbortSignal.timeout(20000)}); return r.ok ? Buffer.from(await r.arrayBuffer()).toString('base64') : null; } catch { return null; }
      }));
      petites.forEach((data, k) => { if (data) parts.push({text: `photo ${k} :`}, {inlineData: {mimeType: 'image/jpeg', data}}); });
      await dormir(200);
    }
    let choix = null;
    for (const modele of [...MODELES, MODELES[0]]) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
          method: 'POST', signal: AbortSignal.timeout(120000), headers: {'x-goog-api-key': GEMINI, 'Content-Type': 'application/json'},
          body: JSON.stringify({contents: [{parts}], generationConfig: {responseMimeType: 'application/json', temperature: 0}}),
        });
        if (!r.ok) { await dormir(3000); continue; }
        const l = JSON.parse((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text ?? '[]').map(Number);
        if (l.length === lot.length && l.every((x) => Number.isInteger(x) && x < 5)) { choix = l; break; }
      } catch { /* modèle suivant */ }
    }
    if (!choix) return null;
    res.push(...choix);
  }
  return res;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
// La banque freine parfois (429) : on attend et on réessaie, au lieu de laisser un écran sans photo
const telecharger = async (url) => {
  for (const attente of [0, 5000, 15000, 40000, 80000]) {
    if (attente) await dormir(attente);
    const r = await fetch(url, {headers: AGENT, signal: AbortSignal.timeout(60000)});
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (r.status !== 429 && r.status < 500) throw new Error(`téléchargement ${r.status}`);
  }
  throw new Error('téléchargement refusé (429)');
};

// Images de remplacement : seulement des paysages sûrs, vérifiés sur leurs mots-clés
// (« peaceful nature light » ramenait un chat, un chien et une cafetière, 22/12)
const PAYSAGES = ['sunrise hills landscape', 'desert dunes sunrise', 'sea horizon sunset', 'starry night sky mountains'];
const PAS_CALME = /\b(cats?|kittens?|dogs?|pupp(y|ies)|pets?|animals?|birds?|horses?|cows?|insects?|coffee|tea|cups?|mugs?|food|drinks?|wom[ae]n|m[ae]n|girls?|boys?|people|persons?|couples?|portraits?|models?|cars?|vehicles?|city|buildings?|clocks?|snow|winter|christmas|fantasy|toys?|dolls?)\b/i;
const HORLOGE = /\b(clocks?|watch(es)?|alarm)\b/i; // une horloge montre presque toujours une autre heure que celle du texte
const imagesCalmes = async (graine) => {
  const listes = [];
  for (const q of PAYSAGES) { listes.push((await chercher(q, true).catch(() => [])).filter((p) => p.sujet && !PAS_CALME.test(p.sujet))); await dormir(150); }
  const l = [];
  for (let k = 0; k < Math.max(0, ...listes.map((x) => x.length)); k++) for (const x of listes) if (x[k]) l.push(x[k]);
  const d = l.length ? graine % Math.min(12, l.length) : 0;
  return [...l.slice(d), ...l.slice(0, d)];
};

// Mots-clés refusés d'office, même si l'IA choisit la photo : des chatons pour « Orpa embrasse sa belle-mère » (essai du 29/12)
const ANIMAL = /\b(cats?|kittens?|kitty|dogs?|pupp(y|ies)|pets?|monkeys?|squirrels?|rabbits?|hamsters?|parrots?)\b/i;
// histoire de la Bible : ni rue, ni habits, ni objets d'aujourd'hui
const MODERNE = /\b(street|city|urban|shopping|fashion|jeans|denim|shirt|t-shirt|jacket|hoodie|sneakers?|backpack|smartphone|phone|laptop|computer|office|business|cars?|traffic|road ?trip|asphalt|highway|freeway|motorway|train|bus|airport|light ?bulbs?|bulbs?|electric|neon|glasses|sunglasses|manicure|nails|coffee|cafe|tattoos?|selfie|students?|school|wedding|bride|hospital)\b/i;
// textes : un texte par partie de la vidéo ; renvoie la liste des photos (chemins pour staticFile), ou null
export const chercherPhotos = async ({textes, dossierPublic, cle, consigne, defaut, graine = 0, paysage = false, requetes = null, epoqueBible = false}) => { // requetes : recherches déjà choisies (moments clés)
  const dossier = path.join(dossierPublic, 'photos', cle);
  fs.rmSync(dossier, {recursive: true, force: true});
  fs.mkdirSync(dossier, {recursive: true});
  const req = requetes?.length === textes.length ? requetes : await recherches(textes, consigne, defaut);
  const prises = new Set();
  const res = [];
  // paysage : toutes les recherches d'abord, puis un tri d'un seul coup ; les photos refusées sont remplacées par une image calme
  let candidats = null, choisies = null, calmes = [];
  if (paysage) {
    candidats = [];
    for (const q of req) { candidats.push((await chercher(q, true).catch(() => [])).filter((p) => /^id:/.test(q) || (!HORLOGE.test(p.sujet ?? '') && !ANIMAL.test(p.sujet ?? '') && !(epoqueBible && MODERNE.test(p.sujet ?? '')))).slice(0, 10)); await dormir(150); }
    calmes = await imagesCalmes(graine);
    if (!calmes.length) calmes = await chercher(defaut, true).catch(() => []);
    choisies = await regarder(textes, candidats, consigne);
    // deuxième chance : une recherche plus simple pour les phrases restées sans photo
    const vides = (choisies ?? []).flatMap((x, k) => (x < 0 || !candidats[k][x] ? [k] : [])).filter((k) => !/^id:/.test(req[k]));
    if (vides.length) {
      const autres = await recherches(vides.map((k) => textes[k]), `${consigne} ATTENTION : les premières recherches (${vides.map((k) => req[k]).join(', ')}) n'ont rien donné de bon. Donne pour chacune une recherche DIFFÉRENTE et très simple, 2 mots : un lieu, une lumière, des mains, un objet simple.`, defaut);
      const l2 = [];
      for (const q of autres) { l2.push((await chercher(q, true).catch(() => [])).filter((p) => !HORLOGE.test(p.sujet ?? '') && !ANIMAL.test(p.sujet ?? '') && !(epoqueBible && MODERNE.test(p.sujet ?? ''))).slice(0, 10)); await dormir(150); }
      const c2 = await regarder(vides.map((k) => textes[k]), l2, consigne);
      if (c2) vides.forEach((k, n) => { if (l2[n][c2[n]]) { candidats[k] = l2[n]; choisies[k] = c2[n]; req[k] = autres[n]; } });
      console.log(`  🔁 Deuxième recherche pour ${vides.length} phrase(s)`);
    }
    if (choisies) console.log('  👁  Photos regardées une par une'); else choisies = await trier(textes, candidats);
    console.log(choisies ? `  🎞  Photos triées : ${choisies.filter((x) => x < 0).length} refusée(s) sur ${textes.length}` : '  ⚠ tri des photos impossible : premières photos trouvées');
  }
  for (let i = 0; i < textes.length; i++) {
    try {
      let photos = candidats ? candidats[i] : await chercher(req[i], paysage);
      const n = /^id:/.test(req[i]) && photos.length ? 0 : choisies?.[i]; // choisie à la main : jamais refusée
      if (n >= 0 && photos[n]) photos = [photos[n], ...calmes]; else if (n < 0) photos = calmes;
      if (!photos.length) photos = candidats ? calmes : await chercher(defaut, paysage);
      const libres = photos.filter((p) => !prises.has(p.id));
      const choix = (choisies ? libres[0] : libres[(graine + i) % Math.max(1, Math.min(5, libres.length))]) ?? photos[0];
      if (!choix) throw new Error('aucune photo');
      prises.add(choix.id);
      const img = await telecharger(choix.url);
      if (paysage) await dormir(1200); // doucement : Pixabay refuse les demandes trop rapprochées (24/12 : 7 photos de Noël perdues)
      const nom = `${String(i + 1).padStart(2, '0')}.jpg`;
      fs.writeFileSync(path.join(dossier, nom), img);
      res.push(`photos/${cle}/${nom}`);
      console.log(`  📷 ${i + 1}. « ${req[i]} » → ${choix.auteur} (${choix.banque})`);
    } catch (e) {
      console.warn(`  ⚠ photo ${i + 1} (« ${req[i]} ») : ${e.message}`);
      res.push(res.at(-1) ?? null);
    }
  }
  // le début ne reste jamais sans image : on y met la première photo obtenue
  const premiere = res.find(Boolean);
  return premiere ? res.map((x) => x ?? premiere) : null;
};
