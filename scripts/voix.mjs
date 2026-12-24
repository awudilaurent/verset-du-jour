// Voix off gratuite, sans clé d'API.
//  - moteur "edge"  : voix neuronales Microsoft Edge via edge-tts (très naturelles, nécessite Internet)
//  - moteur "piper" : synthèse hors ligne (https://github.com/OHF-Voice/piper1-gpl), utilisée aussi en secours
// Le texte est découpé en phrases ; chaque phrase est synthétisée à part puis recollée avec de vraies pauses
// (plus longues après un point qu'après un point-virgule), ce qui donne un rythme posé et naturel.
// Prérequis : `pip install -r requirements.txt`
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const DOSSIER_MODELES = path.join(racine, '.voix');
const TAUX = 24000; // Hz, mono, 16 bits

// Python : variable PYTHON, sinon "python3" (Linux/Mac) ou "python" (Windows)
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

// ---------- ffmpeg (celui livré avec Remotion, sinon celui du système) ----------
const trouverFfmpeg = () => {
  if (process.env.FFMPEG) return {bin: process.env.FFMPEG, dossier: null};
  const base = path.join(racine, 'node_modules', '@remotion');
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  if (fs.existsSync(base)) {
    for (const d of fs.readdirSync(base).filter((n) => n.startsWith('compositor-'))) {
      const bin = path.join(base, d, exe);
      if (fs.existsSync(bin)) return {bin, dossier: path.join(base, d)};
    }
  }
  return {bin: 'ffmpeg', dossier: null};
};
const FFMPEG = trouverFfmpeg();

const versPcm = (entree, filtre = null) => {
  const sortie = `${entree}.pcm.wav`;
  const env = {...process.env};
  if (FFMPEG.dossier) env.LD_LIBRARY_PATH = [FFMPEG.dossier, env.LD_LIBRARY_PATH].filter(Boolean).join(':');
  const r = spawnSync(FFMPEG.bin, ['-v', 'error', '-y', '-i', entree, ...(filtre ? ['-af', filtre] : []), '-ar', String(TAUX), '-ac', '1', '-c:a', 'pcm_s16le', sortie], {env, encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`ffmpeg a échoué : ${r.stderr || r.error}`);
  const echantillons = lireWav(sortie);
  fs.rmSync(sortie, {force: true});
  return echantillons;
};

// ---------- WAV ----------
const lireWav = (fichier) => {
  const b = fs.readFileSync(fichier);
  let pos = 12;
  while (pos < b.length - 8) {
    const id = b.toString('ascii', pos, pos + 4);
    const taille = b.readUInt32LE(pos + 4);
    if (id === 'data') {
      const n = Math.floor(Math.min(taille, b.length - pos - 8) / 2);
      const out = new Int16Array(n);
      for (let i = 0; i < n; i++) out[i] = b.readInt16LE(pos + 8 + i * 2);
      return out;
    }
    pos += 8 + taille + (taille % 2);
  }
  throw new Error(`WAV invalide : ${fichier}`);
};

const ecrireWav = (fichier, ech) => {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + ech.length * 2, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(TAUX, 24); h.writeUInt32LE(TAUX * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(ech.length * 2, 40);
  fs.mkdirSync(path.dirname(fichier), {recursive: true});
  fs.writeFileSync(fichier, Buffer.concat([h, Buffer.from(ech.buffer, ech.byteOffset, ech.byteLength)]));
};

// Retire le silence au début et à la fin d'une phrase (les pauses sont ensuite maîtrisées)
const rogner = (ech, seuil = 400) => {
  let a = 0, b = ech.length - 1;
  while (a < b && Math.abs(ech[a]) < seuil) a++;
  while (b > a && Math.abs(ech[b]) < seuil) b--;
  const marge = Math.round(TAUX * 0.08);
  return ech.subarray(Math.max(0, a - marge), Math.min(ech.length, b + marge));
};

// La voix Gemini ajoute souvent un « clac » bref et fort (~80 ms) après un silence, à la fin (parfois au début) d'un paragraphe.
// On repère les moments de voix (fenêtres de 10 ms) : un morceau isolé de moins de 300 ms, séparé du reste par 150 ms de silence
// ou plus, au début ou à la fin, est retiré.
const retirerClaquementsIsoles = (ech) => {
  const f = Math.round(TAUX * 0.01);
  const n = Math.floor(ech.length / f);
  const groupes = [];
  for (let k = 0; k < n; k++) {
    let m = 0;
    for (let i = k * f; i < (k + 1) * f; i++) m = Math.max(m, Math.abs(ech[i]));
    if (m <= 1200) continue;
    const g = groupes.at(-1);
    if (g && k - g[1] < 5) { g[1] = k + 1; g[2] += m; g[3]++; } else groupes.push([k, k + 1, m, 1]);
  }
  // moins de 300 ms (souvent deux « clacs » collés) et fort de façon presque constante (un mot court, lui, varie)
  const court = (g) => g[1] - g[0] < 30 && g[2] / g[3] >= 15000;
  let retires = 0;
  while (groupes.length > 1 && court(groupes.at(-1)) && groupes.at(-1)[0] - groupes.at(-2)[1] >= 15) { groupes.pop(); retires++; }
  while (groupes.length > 1 && court(groupes[0]) && groupes[1][0] - groupes[0][1] >= 15) { groupes.shift(); retires++; }
  if (!retires || !groupes.length) return ech;
  return ech.subarray(Math.max(0, (groupes[0][0] - 5) * f), Math.min(ech.length, (groupes.at(-1)[1] + 10) * f));
};

// Autre forme du « clac » : collé au dernier (ou premier) mot, sans silence entre les deux. Bloc très fort et presque constant
// de 30 à 250 ms qui surgit d'un coup (une voix ne fait pas ça : elle monte et retombe).
const clacColle = (ech, sens = 1) => {
  const f = Math.round(TAUX * 0.01);
  const n = Math.floor(ech.length / f);
  const m = new Array(n);
  for (let k = 0; k < n; k++) { let x = 0; for (let i = k * f; i < (k + 1) * f; i++) x = Math.max(x, Math.abs(ech[i])); m[k] = x; }
  const at = (j) => (sens > 0 ? m[n - 1 - j] : m[j]); // j : distance depuis le bord
  let j = 0;
  while (j < n && at(j) <= 1200) j++;
  for (let s = 0; s < 6 && j < n && at(j) < 12000; s++) j++; // petite traîne du clac (60 ms au plus)
  const debut = j; let fin = j; let creux = 0;
  for (; j < n; j++) {
    if (at(j) >= 12000) { fin = j; creux = 0; } else if (++creux > 3) break;
  }
  const bloc = []; for (let x = debut; x <= fin; x++) bloc.push(at(x));
  if (at(debut) < 12000 || bloc.length < 3 || bloc.length > 25) return null;
  const haut = Math.max(...bloc);
  if (haut < 15000 || bloc.filter((v) => v >= 0.7 * haut).length < 0.75 * bloc.length) return null;
  const avant = []; for (let x = fin + 1; x <= fin + 8 && x < n; x++) avant.push(at(x));
  if (!avant.length || Math.max(...avant) >= 0.5 * haut) return null;
  return (fin + 1) * f; // nombre d'échantillons à retirer depuis le bord
};

// Garde-fou : le même « clac » au milieu d'un texte (entre deux phrases). Bloc très fort (≥ 15 000), presque plat,
// de 30 à 250 ms, qui surgit et s'arrête d'un coup : on le remplace par du silence (avec un petit fondu).
const effacerClacsInterieurs = (ech) => {
  const f = Math.round(TAUX * 0.01);
  const n = Math.floor(ech.length / f);
  const m = new Array(n);
  for (let k = 0; k < n; k++) { let x = 0; for (let i = k * f; i < (k + 1) * f; i++) x = Math.max(x, Math.abs(ech[i])); m[k] = x; }
  let out = null; let nb = 0;
  for (let k = 1; k < n; k++) {
    if (m[k] < 15000 || m[k - 1] >= 0.5 * m[k]) continue;
    let fin = k; let creux = 0;
    for (let j = k; j < n && j < k + 30; j++) { if (m[j] >= 12000) { fin = j; creux = 0; } else if (++creux > 3) break; }
    const bloc = m.slice(k, fin + 1); const haut = Math.max(...bloc);
    if (bloc.length < 3 || bloc.length > 25 || bloc.filter((v) => v >= 0.7 * haut).length < 0.75 * bloc.length) continue;
    const avant = Math.max(0, ...m.slice(Math.max(0, k - 8), k)); const apres = Math.max(0, ...m.slice(fin + 1, fin + 9));
    if (avant >= 0.5 * haut || apres >= 0.5 * haut) continue;
    out ??= Int16Array.from(ech);
    const a = k * f; const b = Math.min(out.length, (fin + 2) * f); const fondu = Math.round(TAUX * 0.005);
    for (let i = a; i < b; i++) out[i] = 0;
    for (let i = 0; i < fondu && a - 1 - i >= 0; i++) out[a - 1 - i] = Math.round(out[a - 1 - i] * (i / fondu));
    nb++; k = fin;
  }
  if (nb) console.log(`  (garde-fou : ${nb} clac${nb > 1 ? 's' : ''} effacé${nb > 1 ? 's' : ''} au milieu)`);
  return out ?? ech;
};

export const retirerClaquements = (ech) => {
  let e = retirerClaquementsIsoles(ech);
  const fin = clacColle(e, 1);
  if (fin) e = e.subarray(0, e.length - fin);
  const debut = clacColle(e, -1);
  if (debut) e = e.subarray(debut);
  e = effacerClacsInterieurs(e);
  if (fin || debut) console.log(`  (clac retiré ${fin ? "à la fin" : ""}${fin && debut ? " et " : ""}${debut ? "au début" : ""})`);
  return e;
};

// Raccourcit les silences de plus de `max` secondes (sans toucher à la parole) et recale les repères des phrases
export const enchainer = (ech, reperes, max = 0.38) => {
  const f = Math.round(TAUX * 0.01), nb = Math.floor(ech.length / f), garde = Math.round(max * 100);
  const muet = (k) => { for (let i = k * f; i < (k + 1) * f; i++) if (Math.abs(ech[i]) > 350) return false; return true; };
  const gardees = []; // fenêtres de 10 ms conservées
  const carte = new Float64Array(nb + 1); // ancienne fenêtre → nouvelle
  for (let k = 0; k < nb;) {
    let j = k; while (j < nb && muet(j)) j++;
    const bord = k === 0 || j === nb, n = j - k, limite = bord ? 8 : garde;
    if (n > limite) { // silence trop long : on garde le début et la fin, on enlève le milieu
      const a = bord && k === 0 ? 0 : Math.ceil(limite / 2), b = limite - a;
      for (let x = k; x < j; x++) { carte[x] = gardees.length; if (x < k + a || x >= j - b) gardees.push(x); }
    } else for (let x = k; x < j; x++) { carte[x] = gardees.length; gardees.push(x); }
    if (j < nb) { carte[j] = gardees.length; gardees.push(j); }
    k = j + 1;
  }
  carte[nb] = gardees.length;
  const out = new Int16Array(gardees.length * f);
  gardees.forEach((k, i) => out.set(ech.subarray(k * f, (k + 1) * f), i * f));
  const t = (s) => carte[Math.max(0, Math.min(nb, Math.round(s * 100)))] / 100;
  return {ech: adoucir(out), segments: reperes.map((r) => ({texte: r.texte, debut: t(r.debut), fin: t(r.fin)}))};
};

// Petit fondu pour éviter les clics aux raccords
const adoucir = (ech) => {
  const n = Math.min(ech.length >> 1, Math.round(TAUX * 0.01));
  const out = Int16Array.from(ech);
  for (let i = 0; i < n; i++) {
    out[i] = Math.round(out[i] * (i / n));
    out[out.length - 1 - i] = Math.round(out[out.length - 1 - i] * (i / n));
  }
  return out;
};

// ---------- Moteurs ----------
export const preparerModele = async (nom) => {
  fs.mkdirSync(DOSSIER_MODELES, {recursive: true});
  const onnx = path.join(DOSSIER_MODELES, `${nom}.onnx`);
  const [langue, locuteur, qualite] = nom.split('-');
  const base = `https://huggingface.co/rhasspy/piper-voices/resolve/main/${langue.split('_')[0]}/${langue}/${locuteur}/${qualite}/${nom}`;
  for (const [fichier, url] of [[onnx, `${base}.onnx`], [`${onnx}.json`, `${base}.onnx.json`]]) {
    if (fs.existsSync(fichier)) continue;
    console.log(`↓ Téléchargement de la voix ${path.basename(fichier)}…`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Voix introuvable (${res.status}) : ${url}`);
    fs.writeFileSync(fichier, Buffer.from(await res.arrayBuffer()));
  }
  return onnx;
};

const lancer = (args, quoi) => {
  const r = spawnSync(PYTHON, args, {encoding: 'utf8', timeout: 120000, env: {...process.env, PYTHONIOENCODING: 'utf-8'}});
  if (r.status !== 0) throw new Error(`${quoi} a échoué (${PYTHON} ${args.slice(0, 2).join(' ')}). As-tu fait "pip install -r requirements.txt" ?\n${r.stderr || r.error}`);
};

// La voix habituelle passe par internet : si elle ne répond pas, on patiente (environ 1 min 40 en tout) avant de renoncer.
// Le 24/12, trois essais en 10 secondes ne suffisaient pas : la vidéo a changé de voix en route.
const ATTENTES = (process.env.VOIX_ATTENTES ?? '3,8,15,30,45').split(',').map(Number);
const insister = async (faire) => {
  for (let essai = 0; ; essai++) {
    try { return faire(); } catch (e) {
      if (essai >= ATTENTES.length) throw e;
      console.warn(`  (voix habituelle sans réponse, nouvel essai dans ${ATTENTES[essai]} s)`);
      await new Promise((ok) => setTimeout(ok, ATTENTES[essai] * 1000));
    }
  }
};

// Une seule voix du début à la fin : si un moteur change pendant le travail (panne, quota), on refait TOUT avec la voix qui reste.
export const memeVoix = async (moteurs, faire) => {
  for (let tour = 0; ; tour++) {
    const avant = moteurs.map((m) => m.nom()).join();
    const r = await faire();
    if (moteurs.map((m) => m.nom()).join() === avant || tour >= 3) return r;
    if (moteurs.some((m) => m.nom() === 'piper')) for (const m of moteurs) await m.secours();
    console.warn('\n⚠ La voix a changé en route : on refait toute la narration avec une seule voix.');
  }
};

const phraseEdge = async (texte, fichier, o) => {
  const entree = `${fichier}.txt`;
  fs.writeFileSync(entree, texte, 'utf8');
  try {
    await insister(() => lancer(['-m', 'edge_tts', '--voice', o.voix, `--rate=${o.debit}`, `--pitch=${o.hauteur}`, '-f', entree, '--write-media', fichier], 'edge-tts'));
  } finally {
    fs.rmSync(entree, {force: true});
  }
};

const phrasePiper = (texte, fichier, o) => {
  const entree = `${fichier}.txt`;
  fs.writeFileSync(entree, texte, 'utf8');
  try {
    lancer(['-m', 'piper', '-m', o.modeleOnnx, '-i', entree, '-f', fichier,
      '--length-scale', String(1 / o.vitesse), '--noise-scale', '0.7', '--noise-w-scale', '0.9'], 'Piper');
  } finally {
    fs.rmSync(entree, {force: true});
  }
};

// Crée le synthétiseur selon config.json (avec secours Piper si edge-tts ne répond pas)
export const creerMoteur = async (config) => {
  const c = config.voix ?? {};
  const edge = {voix: 'fr-FR-DeniseNeural', debit: '-8%', hauteur: '-2Hz', ...(c.edge ?? {})};
  if (Array.isArray(edge.voix)) edge.voix = edge.voix[0];
  const piper = {modele: 'fr_FR-siwis-medium', vitesse: 0.9, ...(c.piper ?? {})};
  let moteur = c.moteur ?? 'edge';
  // Mots que la voix prononce mal (ex. « Amen » lu à l'anglaise) : orthographe phonétique, pour l'oral seulement
  const prononciation = c.prononciation ?? {Amen: 'Amène'};
  const regles = Object.entries(prononciation).map(([mot, dit]) => [new RegExp(String.raw`(?<!\p{L})${mot}(?!\p{L})`, 'giu'), dit]);
  const prononcer = (t) => regles.reduce((acc, [re, dit]) => acc.replace(re, dit), t);
  const tmp = path.join(racine, '.voix', 'tmp');
  fs.mkdirSync(tmp, {recursive: true});
  let n = 0;

  const assurerPiper = async () => {
    if (!piper.modeleOnnx) piper.modeleOnnx = await preparerModele(piper.modele);
  };
  if (moteur === 'piper') await assurerPiper();

  const phrase = async (texteEcrit) => {
    const texte = prononcer(texteEcrit);
    const base = path.join(tmp, `p${n++}`);
    if (moteur === 'edge') {
      try {
        await phraseEdge(texte, `${base}.mp3`, edge);
        const ech = versPcm(`${base}.mp3`);
        fs.rmSync(`${base}.mp3`, {force: true});
        return adoucir(rogner(ech));
      } catch (e) {
        console.warn(`⚠ edge-tts indisponible, passage à Piper (hors ligne).\n${e.message.split('\n')[0]}`);
        moteur = 'piper';
      }
    }
    await assurerPiper();
    phrasePiper(texte, `${base}.wav`, piper);
    const ech = versPcm(`${base}.wav`);
    fs.rmSync(`${base}.wav`, {force: true});
    return adoucir(rogner(ech));
  };
  // Texte dit d'une traite (message de midi) : l'intonation s'enchaîne d'une phrase à l'autre et les silences sont raccourcis.
  // Renvoie {ech, segments} ou null (on revient alors à la lecture phrase par phrase).
  const fluide = async (texteEcrit) => {
    if (moteur !== 'edge') return null;
    const base = path.join(tmp, `f${n++}`);
    try {
      fs.writeFileSync(`${base}.txt`, prononcer(texteEcrit), 'utf8');
      await insister(() => lancer(['-m', 'edge_tts', '--voice', edge.voix, `--rate=${edge.debit}`, `--pitch=${edge.hauteur}`, '-f', `${base}.txt`, '--write-media', `${base}.mp3`, '--write-subtitles', `${base}.srt`], 'edge-tts'));
      const sec = (x) => { const [h, mi, s] = x.replace(',', '.').split(':').map(Number); return h * 3600 + mi * 60 + s; };
      const reperes = [...fs.readFileSync(`${base}.srt`, 'utf8').replace(/\r/g, '').matchAll(/([\d:,]+) --> ([\d:,]+)\n([\s\S]*?)(?:\n\n|$)/g)]
        .map((x) => ({debut: sec(x[1]), fin: sec(x[2]), texte: x[3].replace(/\n/g, ' ').trim()}));
      if (!reperes.length) return null;
      return enchainer(versPcm(`${base}.mp3`), reperes);
    } catch (e) {
      console.warn(`⚠ lecture d'une traite impossible (${e.message.split('\n')[0]}) : phrase par phrase.`);
      return null;
    } finally { for (const x of ['txt', 'mp3', 'srt']) fs.rmSync(`${base}.${x}`, {force: true}); }
  };
  const m = {phrase, fluide, nom: () => (gem ? `Gemini ${gem.voix}` : moteur), texteEntier: null, secours: async () => { gem = null; m.texteEntier = null; await assurerPiper(); moteur = 'piper'; }};

  // Voix Gemini (ESSAI, seulement si config.voix.gemini est donné) : une seule demande par scène pour ménager le quota gratuit.
  // En cas de refus (quota, panne), on revient à la voix habituelle pour le reste de la vidéo.
  let gem = c.gemini?.voix && process.env.GEMINI_API_KEY ? {voix: 'Kore', ...c.gemini} : null;
  if (c.gemini?.voix && !gem) console.warn('⚠ Voix Gemini demandée mais pas de clé GEMINI_API_KEY : voix habituelle.');
  const API = 'https://generativelanguage.googleapis.com/v1beta';
  const entetes = {'x-goog-api-key': process.env.GEMINI_API_KEY ?? '', 'Content-Type': 'application/json'};
  let modeles = null;
  const listeModeles = async () => {
    if (modeles) return modeles;
    const j = await (await fetch(`${API}/models?pageSize=200`, {headers: entetes})).json();
    const tts = (j.models ?? []).map((x) => x.name.replace('models/', '')).filter((x) => /tts/.test(x));
    modeles = [...new Set([...(gem.modeles ?? []), ...tts.filter((x) => /flash/.test(x)).sort().reverse(), ...tts])];
    if (!modeles.length) throw new Error(j.error?.message ?? 'aucun modèle de voix Gemini');
    console.log(`🗣  Voix Gemini : ${gem.voix} (modèles : ${modeles.join(', ')})`);
    return modeles;
  };
  const demandeGemini = async (modele, texte) => {
    for (let essai = 1; ; essai++) {
      const r = await fetch(`${API}/models/${modele}:generateContent`, {method: 'POST', headers: entetes, signal: AbortSignal.timeout(120000),
        body: JSON.stringify({contents: [{parts: [{text: texte}]}],
          generationConfig: {responseModalities: ['AUDIO'], speechConfig: {voiceConfig: {prebuiltVoiceConfig: {voiceName: gem.voix}}}}})});
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        const part = j.candidates?.[0]?.content?.parts?.find((x) => x.inlineData?.data);
        if (!part) throw new Error('réponse sans audio');
        const taux = Number(/rate=(\d+)/.exec(part.inlineData.mimeType ?? '')?.[1] ?? TAUX);
        const b = Buffer.from(part.inlineData.data, 'base64');
        let ech = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~1)));
        if (taux !== TAUX) {
          const f = path.join(tmp, `g${n++}.wav`);
          const h = Buffer.alloc(44);
          h.write('RIFF', 0); h.writeUInt32LE(36 + ech.length * 2, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
          h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(taux, 24); h.writeUInt32LE(taux * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
          h.write('data', 36); h.writeUInt32LE(ech.length * 2, 40);
          fs.writeFileSync(f, Buffer.concat([h, Buffer.from(ech.buffer)]));
          ech = versPcm(f); fs.rmSync(f, {force: true});
        }
        return ech;
      }
      const attente = Number(/(\d+)s/.exec(JSON.stringify(j.error?.details ?? []))?.[1] ?? 20);
      if ((r.status === 429 || r.status >= 500) && essai < (r.status === 429 ? 2 : 3) && attente <= 65 && !/limit: 0(?![0-9])/.test(j.error?.message ?? "")) {
        console.log(`  (voix Gemini occupée, nouvel essai dans ${attente} s)`);
        await new Promise((ok) => setTimeout(ok, attente * 1000));
        continue;
      }
      throw new Error(`Gemini ${r.status} : ${(j.error?.message ?? '').slice(0, 120)}`);
    }
  };
  if (gem) m.texteEntier = async (texteEcrit) => {
    const texte = prononcer(texteEcrit);
    try {
      for (const modele of await listeModeles()) {
        try {
          const ech = adoucir(rogner(retirerClaquements(await demandeGemini(modele, texte))));
          const attendu = texte.length / 14; // environ 14 caractères par seconde en français parlé
          if (ech.length / TAUX > attendu * 1.7 + 2) {
            console.warn(`  ⚠ voix Gemini suspecte (${(ech.length / TAUX).toFixed(1)} s pour environ ${attendu.toFixed(1)} s attendues) : voix habituelle pour toute la vidéo`);
            gem = null; m.texteEntier = null;
            return null;
          }
          return ech;
        } catch (e) {
          if (!/^Gemini (400|404|429) /.test(e.message)) throw e; // modèle absent ou sans quota : on essaie le suivant
          modeles = modeles.filter((x) => x !== modele); // et on ne le redemande plus pour cette vidéo
          console.log(`  (${modele} indisponible : ${e.message.slice(0, 60)}… → modèle suivant)`);
        }
      }
      throw new Error('aucun modèle de voix Gemini n’a répondu');
    } catch (e) {
      console.warn(`⚠ Voix Gemini indisponible (${e.message}) : voix habituelle pour la suite.`);
      gem = null; m.texteEntier = null;
      return null;
    }
  };
  return m;
};

// ---------- Découpage et pauses ----------
const PAUSES = {virgule: 0, pointVirgule: 0.45, point: 0.7};

// Coupe aux ; : . ! ? (les virgules restent dans la phrase : la voix les respire d'elle-même)
export const phrases = (texte) =>
  (texte.match(/[^;:.!?…]+[;:.!?…»"]*\s*/g) ?? [texte]).map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s));

const pauseApres = (p, pauses) => (/[.!?…]["»]?$/.test(p) ? pauses.point : /[;:]$/.test(p) ? pauses.pointVirgule : pauses.virgule);

// Synthétise un texte phrase par phrase et renvoie la piste + le minutage de chaque phrase
export const piste = async (moteur, texte, fichier, pauses, perso = {}) => {
  // perso.remplace : ta voix lit tout le texte ; perso.avant / perso.apres : ta voix avant ou après la voix de synthèse
  const morceaux = perso.remplace ? [] : phrases(texte);
  const blocs = [];
  const segments = [];
  let t = 0;
  const ajouterClip = (clip, pause) => {
    if (pause && t) { const s = new Int16Array(Math.round(pause * TAUX)); blocs.push(s); t += s.length; }
    segments.push({texte: clip.texte, debut: t / TAUX, fin: (t + clip.ech.length) / TAUX});
    blocs.push(clip.ech);
    t += clip.ech.length;
  };
  if (perso.avant) ajouterClip(perso.avant, 0);
  if (perso.remplace) {
    // ta lecture de toute la partie : les sous-titres sont répartis selon la longueur des phrases
    if (t) { const s = new Int16Array(Math.round(0.35 * TAUX)); blocs.push(s); t += s.length; }
    const ph = phrases(texte);
    const total = ph.reduce((a, x) => a + x.length, 0) || 1;
    const ech = perso.remplace.ech;
    let d = t;
    for (const x of ph) { const l = (ech.length * x.length) / total; segments.push({texte: x, debut: d / TAUX, fin: (d + l) / TAUX}); d += l; }
    blocs.push(ech); t += ech.length;
  }
  if (perso.avant && morceaux.length) { const s = new Int16Array(Math.round(0.35 * TAUX)); blocs.push(s); t += s.length; }
  if (morceaux.length && moteur.texteEntier) {
    const ech = await moteur.texteEntier(morceaux.join(' '));
    if (ech) {
      const total = morceaux.reduce((a, x) => a + x.length, 0);
      let d = t;
      for (const x of morceaux) { const l = (ech.length * x.length) / total; segments.push({texte: x, debut: d / TAUX, fin: (d + l) / TAUX}); d += l; }
      blocs.push(ech); t += ech.length;
      morceaux.length = 0;
    }
  }
  if (perso.fluide && morceaux.length && moteur.fluide) {
    const r = await moteur.fluide(morceaux.join(' '));
    if (r) {
      for (const s of r.segments) segments.push({...s, debut: s.debut + t / TAUX, fin: s.fin + t / TAUX});
      blocs.push(r.ech); t += r.ech.length;
      morceaux.length = 0;
    }
  }
  for (let i = 0; i < morceaux.length; i++) {
    const ech = await moteur.phrase(morceaux[i]);
    segments.push({texte: morceaux[i], debut: t / TAUX, fin: (t + ech.length) / TAUX});
    blocs.push(ech);
    t += ech.length;
    if (i < morceaux.length - 1) {
      const silence = new Int16Array(Math.round(pauseApres(morceaux[i], pauses) * TAUX));
      blocs.push(silence);
      t += silence.length;
    }
  }
  if (perso.apres) ajouterClip(perso.apres, 0.45);
  const tout = new Int16Array(t);
  let pos = 0;
  for (const b of blocs) { tout.set(b, pos); pos += b.length; }
  ecrireWav(fichier, tout);
  return {duree: t / TAUX, segments};
};

// ---------- Ta voix (enregistrée dans l'app Studio, dossier perso/ du dépôt) ----------
// Nettoyage : volume aligné sur la voix de synthèse (ffmpeg), puis graves parasites et silences retirés ici
const FILTRE_PERSO = 'loudnorm=I=-18:TP=-1.5:LRA=11';
const passeHaut = (ech, fc = 80) => {
  const rc = 1 / (2 * Math.PI * fc), dt = 1 / TAUX, a = rc / (rc + dt);
  const out = new Int16Array(ech.length);
  let px = 0, py = 0;
  for (let i = 0; i < ech.length; i++) { py = a * (py + ech[i] - px); px = ech[i]; out[i] = Math.max(-32768, Math.min(32767, Math.round(py))); }
  return out;
};
// Coupe le silence (et le clic du micro) au début et à la fin : on cherche la première et la dernière fenêtre de 20 ms vraiment parlée
const rognerPerso = (ech) => {
  const f = Math.round(TAUX * 0.02), n = Math.floor(ech.length / f);
  const rms = Array.from({length: n}, (_, k) => { let t = 0; for (let i = k * f; i < (k + 1) * f; i++) t += ech[i] * ech[i]; return Math.sqrt(t / f); });
  const seuil = Math.max(600, Math.max(0, ...rms) * 0.035);
  const parle = (k) => rms[k] > seuil && rms[k + 1] > seuil && rms[k + 2] > seuil; // 3 fenêtres de suite : pas un simple clic
  let a = 0, b = n - 3;
  while (a < n - 3 && !parle(a)) a++;
  while (b > a && !parle(b)) b--;
  if (a >= b) return ech;
  return ech.subarray(Math.max(0, a * f - Math.round(TAUX * 0.1)), Math.min(ech.length, (b + 3) * f + Math.round(TAUX * 0.25)));
};
export const lireClip = (fichier, texte) => ({ech: adoucir(rognerPerso(passeHaut(versPcm(fichier, FILTRE_PERSO)))), texte});
// Tes lectures d'une vidéo précise (bouton « Refaire avec ma voix » du Studio) : perso/lecture/<clé>/index.json
// {parties: {"<numéro ou nom de la partie>": "fichier"}} ; renvoie {partie: clip} ou null
export const lecturePerso = (cle) => {
  const dossier = path.join(racine, 'perso', 'lecture', cle);
  let index;
  try { index = JSON.parse(fs.readFileSync(path.join(dossier, 'index.json'), 'utf8')); } catch { return null; }
  const res = {};
  for (const [partie, fichier] of Object.entries(index.parties ?? {})) {
    if (fichier && fs.existsSync(path.join(dossier, fichier))) res[partie] = lireClip(path.join(dossier, fichier), '');
  }
  return Object.keys(res).length ? res : null;
};
// Un début et une fin enregistrés, choisis selon le jour (n) ; null s'il n'y en a pas
export const voixPerso = (n) => {
  const dossier = path.join(racine, 'perso');
  let index;
  try { index = JSON.parse(fs.readFileSync(path.join(dossier, 'index.json'), 'utf8')); } catch { return null; }
  const prets = (liste) => (liste ?? []).filter((x) => x.fichier && fs.existsSync(path.join(dossier, x.fichier)));
  const debuts = prets(index.debuts), fins = prets(index.fins);
  if (!debuts.length && !fins.length) return null;
  const pris = (liste, k) => (liste.length ? lireClip(path.join(dossier, liste[((k % liste.length) + liste.length) % liste.length].fichier), liste[((k % liste.length) + liste.length) % liste.length].texte) : null);
  return {debut: pris(debuts, n), fin: pris(fins, n * 7 + 3)};
};

// "1 Pierre 5:7" → "Première épître de Pierre, chapitre 5, verset 7."
const ORDINAL_F = {1: 'Première', 2: 'Deuxième', 3: 'Troisième'};
const ORDINAL_M = {1: 'Premier', 2: 'Deuxième', 3: 'Troisième'};
const EPITRES = {Corinthiens: 'aux Corinthiens', Thessaloniciens: 'aux Thessaloniciens', Timothée: 'à Timothée', Pierre: 'de Pierre', Jean: 'de Jean'};

export const referenceParlee = (ref) => {
  const m = ref.match(/^(?:([123])\s+)?(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/);
  if (!m) return ref;
  const [, num, livre, chap, v1, v2] = m;
  const versets = v2 ? `versets ${v1} à ${v2}` : `verset ${v1}`;
  if (livre === 'Psaume' || livre === 'Psaumes') return `Psaume ${chap}, ${versets}.`;
  let nom = livre;
  if (num) nom = EPITRES[livre] ? `${ORDINAL_F[num]} épître ${EPITRES[livre]}` : `${ORDINAL_M[num]} livre de ${livre}`;
  return `${nom}, chapitre ${chap}, ${versets}.`;
};

// Génère les 5 pistes d'un verset et renvoie leurs chemins (relatifs à public/), durées et minutages
export const genererVoix = (moteur, ...reste) => memeVoix([moteur], () => genererPistes(moteur, ...reste));
const genererPistes = async (moteur, v, dossierPublic, cle, config, perso = null) => {
  const pauses = {...PAUSES, ...(config.voix?.pauses ?? {})};
  const textes = {
    accroche: v.question,
    reference: referenceParlee(v.reference),
    verset: v.texte,
    application: `${v.intro ?? "Pour aujourd'hui."} ${v.application}`.trim(),
    cta: `${v.cta ?? config.voix?.cta ?? "Écris Amen. Et partage ce verset à quelqu'un qui en a besoin."} ${config.voix?.abonnement ?? ''}`.trim(),
  };
  const res = {};
  for (const [nom, texte] of Object.entries(textes)) {
    const rel = `voix/${cle}/${nom}.wav`;
    const opts = {avant: nom === 'accroche' ? perso?.debut : null, apres: nom === 'cta' ? perso?.fin : null, remplace: perso?.lecture?.[nom] ?? null, fluide: nom === 'application' && !!v.encouragement};
    const {duree, segments} = await piste(moteur, texte, path.join(dossierPublic, rel), pauses, opts);
    res[nom] = {src: rel, duree, segments};
  }
  return res;
};
