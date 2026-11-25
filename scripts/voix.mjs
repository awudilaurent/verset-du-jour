// Voix off gratuite et hors ligne avec Piper (https://github.com/OHF-Voice/piper1-gpl).
// Aucune API payante : le modèle de voix est téléchargé une fois puis tout tourne en local.
// Prérequis : `pip install piper-tts`
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const DOSSIER_MODELES = path.join(racine, '.voix');

// Python : variable PYTHON, sinon "python3" (Linux/Mac) ou "python" (Windows)
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

const urlModele = (nom) => {
  // ex. fr_FR-siwis-medium → fr/fr_FR/siwis/medium/fr_FR-siwis-medium.onnx
  const [langue, locuteur, qualite] = nom.split('-');
  const base = `https://huggingface.co/rhasspy/piper-voices/resolve/main/${langue.split('_')[0]}/${langue}/${locuteur}/${qualite}/${nom}`;
  return {onnx: `${base}.onnx`, json: `${base}.onnx.json`};
};

export const preparerModele = async (nom) => {
  fs.mkdirSync(DOSSIER_MODELES, {recursive: true});
  const onnx = path.join(DOSSIER_MODELES, `${nom}.onnx`);
  const json = `${onnx}.json`;
  const urls = urlModele(nom);
  for (const [fichier, url] of [[onnx, urls.onnx], [json, urls.json]]) {
    if (fs.existsSync(fichier)) continue;
    console.log(`↓ Téléchargement de la voix ${path.basename(fichier)}…`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Voix introuvable (${res.status}) : ${url}`);
    fs.writeFileSync(fichier, Buffer.from(await res.arrayBuffer()));
  }
  return onnx;
};

// Durée d'un WAV en secondes (lecture de l'en-tête, sans ffmpeg)
export const dureeWav = (fichier) => {
  const b = fs.readFileSync(fichier);
  const octetsParSeconde = b.readUInt32LE(28);
  let pos = 12;
  while (pos < b.length - 8) {
    const id = b.toString('ascii', pos, pos + 4);
    const taille = b.readUInt32LE(pos + 4);
    if (id === 'data') return Math.min(taille, b.length - pos - 8) / octetsParSeconde;
    pos += 8 + taille + (taille % 2);
  }
  throw new Error(`WAV invalide : ${fichier}`);
};

export const synthetiser = (modele, texte, sortie, {vitesse = 1} = {}) => {
  fs.mkdirSync(path.dirname(sortie), {recursive: true});
  const entree = `${sortie}.txt`;
  fs.writeFileSync(entree, texte, 'utf8');
  const r = spawnSync(PYTHON, [
    '-m', 'piper', '-m', modele, '-i', entree, '-f', sortie,
    '--length-scale', String(1 / vitesse), '--sentence-silence', '0.25',
  ], {encoding: 'utf8', env: {...process.env, PYTHONIOENCODING: 'utf-8'}});
  fs.rmSync(entree, {force: true});
  if (r.status !== 0) {
    throw new Error(`Piper a échoué (${PYTHON} -m piper). As-tu fait "pip install piper-tts" ?\n${r.stderr || r.error}`);
  }
  return dureeWav(sortie);
};

// "1 Pierre 5:7" → "Première épître de Pierre, chapitre 5, verset 7"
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

// Génère les 5 pistes d'un verset et renvoie leurs chemins (relatifs à public/) et durées
export const genererVoix = (modele, v, dossierPublic, cle, config) => {
  const opts = {vitesse: config.voix?.vitesse ?? 1};
  const pistes = {
    accroche: v.question,
    reference: referenceParlee(v.reference),
    verset: v.texte,
    application: `Pour aujourd'hui : ${v.application}`,
    cta: config.voix?.cta ?? "Écris Amen, et partage ce verset à quelqu'un qui en a besoin.",
  };
  const res = {};
  for (const [nom, texte] of Object.entries(pistes)) {
    const rel = `voix/${cle}/${nom}.wav`;
    const duree = synthetiser(modele, texte, path.join(dossierPublic, rel), opts);
    res[nom] = {src: rel, duree};
  }
  return res;
};
