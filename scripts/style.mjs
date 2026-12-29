// Les styles de Shorts (essais/catalogue) : une vidéo écrite et dessinée de bout en bout, à partir de data/styles/<id>.json.
//   node scripts/style.mjs <id>              → out/style-<id>.mp4
//   node scripts/style.mjs <id> --fin <nom>  → avec cette fin (sinon les fins alternent selon le jour)
//   node scripts/style.mjs <id> --images     → une image par scène (contrôle rapide)
// Rien n'est publié par ce script et il ne touche pas aux vidéos habituelles.
import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {creerMoteur, memeVoix, piste} from './voix.mjs';
import {genererMusique} from './musique.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const FPS = 30;
const id = process.argv[2];
const IMAGES = process.argv.includes('--images');
const doc = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'styles', `${id}.json`), 'utf8'));
const config = JSON.parse(fs.readFileSync(path.join(racine, 'config.json'), 'utf8'));
// Plusieurs fins possibles pour la même histoire (doc.fins) : --fin <nom>, sinon elles alternent selon le jour
const nomsFins = Object.keys(doc.fins ?? {});
const FIN = process.argv.includes('--fin') ? process.argv[process.argv.indexOf('--fin') + 1] : nomsFins[Math.floor(Date.now() / 864e5) % (nomsFins.length || 1)];
if (nomsFins.length && !doc.fins[FIN]) throw new Error(`Fin inconnue : ${FIN} (possibles : ${nomsFins.join(', ')})`);
if (nomsFins.length) { doc.lignes.push(...doc.fins[FIN]); console.log(`🎬 Fin : ${FIN}`); }
const cle = FIN ? `${id}-${FIN}` : id;
const pub = path.join(racine, 'public');

// Le verset doit être mot pour mot celui de Louis Segond 1910 (seules la ponctuation et les majuscules peuvent changer)
const plat = (t) => t.toLowerCase().replace(/[’']/g, ' ').replace(/[^\p{L}\d ]/gu, ' ').replace(/\s+/g, ' ').trim();
const b = doc.verset;
const r = await fetch(`https://api.getbible.net/v2/ls1910/${b.livre}/${b.chapitre}.json`, {signal: AbortSignal.timeout(30000)});
if (!r.ok) throw new Error(`Bible indisponible (${r.status}) : le verset n'a pas pu être vérifié`);
const vrai = (await r.json()).verses.find((v) => v.verse === b.n).text;
if (!plat(vrai).includes(plat(b.texte))) throw new Error(`Le verset ne correspond pas à la Bible :\n  écrit : ${b.texte}\n  Bible : ${vrai}`);
if (!doc.lignes.some((l) => plat(l.voix) === plat(b.texte))) throw new Error("Le verset n'est pas lu en entier dans la vidéo");
console.log(`📖 ${doc.reference} vérifié`);

const edge = {...config.voix.edge};
const voix = (nom, plus = {}) => creerMoteur({voix: {...config.voix, gemini: undefined, edge: {...edge, voix: nom, ...plus}}});
const tous = {
  denise: () => voix('fr-FR-DeniseNeural'), henri: () => voix('fr-FR-HenriNeural'),
  enfant: () => voix('fr-FR-DeniseNeural', {hauteur: '+75Hz', debit: '+2%'}), // la voix d'enfant de Microsoft (Eloise) n'existe plus
};
const moteurs = {};
for (const q of new Set(doc.lignes.map((l) => l.qui))) moteurs[q] = await tous[q]();
const pauses = {virgule: 0, pointVirgule: 0.4, point: 0.45};
fs.rmSync(path.join(pub, 'voix', cle), {recursive: true, force: true});
const mots = (segments) => segments.flatMap((s) => {
  const l = s.texte.replace(/\s+([»?!:;])/g, '\u00a0$1').split(/[ \n]+/).filter(Boolean);
  const total = l.reduce((a, m) => a + m.length + 1, 0); let c = 0;
  return l.map((m) => { const t = s.debut + ((s.fin - s.debut) * c) / total; c += m.length + 1; return {m, t: Math.round(t * FPS)}; });
});
let lignes = [], total = 0;
await memeVoix(Object.values(moteurs), async () => {
  lignes = []; total = 0;
  for (const [i, l] of doc.lignes.entries()) {
    const audio = `voix/${cle}/${String(i).padStart(2, '0')}.wav`;
    // sans texte : une scène silencieuse (compte à rebours, respiration)
    const {duree, segments} = l.voix ? await piste(moteurs[l.qui], l.voix, path.join(pub, audio), pauses) : {duree: 0, segments: []};
    const avant = i ? 3 : 8;
    const n = Math.max(avant + Math.ceil((duree + (l.pause ?? 0.6)) * FPS), Math.round((l.secondes ?? 0) * FPS)); // secondes : durée minimale
    lignes.push({k: l.k, qui: l.qui, texte: l.voix, audio: l.voix ? audio : null, debut: total, avant, parle: Math.ceil(duree * FPS), duree: n, mots: mots(segments), grand: l.grand, petit: l.petit, motif: l.motif});
    total += n;
  }
});
console.log(`⏱  ${(total / FPS).toFixed(1)} s`);
genererMusique(doc.musique ?? 'doux', total / FPS + 1, id, path.join(pub, 'musique', `${cle}.wav`));
const inputProps = {style: doc.style, reference: doc.reference, lignes, total, volume: doc.volume, musique: `musique/${cle}.wav`};
const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
const browserExecutable = process.env.CHROME_PATH || null;
const composition = await selectComposition({serveUrl, id: 'Style', inputProps, browserExecutable});
fs.mkdirSync(path.join(racine, 'out'), {recursive: true});
if (IMAGES) {
  for (const [i, l] of lignes.entries()) for (const [n, q] of [['a', 0.35], ['b', 0.92]])
    await renderStill({composition, serveUrl, inputProps, browserExecutable, frame: Math.round(l.debut + l.duree * q), output: path.join(racine, 'out', `im-${cle}-${String(i).padStart(2, '0')}${n}.jpg`), imageFormat: 'jpeg', scale: 0.4});
  console.log('images prêtes');
} else {
  const sortie = path.join(racine, 'out', `style-${cle}.mp4`);
  await renderMedia({composition, serveUrl, codec: 'h264', outputLocation: sortie, inputProps, browserExecutable, x264Preset: 'veryfast'});
  console.log(`✔ ${sortie}`);
}
