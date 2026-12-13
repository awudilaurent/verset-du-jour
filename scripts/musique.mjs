// Musique créée par le code (aucun fichier externe, aucun droit d'auteur) : un petit synthétiseur qui écrit un WAV.
//   « doux »  : nappes d'accords lentes + clochettes (Verset du jour)
//   « pulse » : rythme léger, basse et accords (Tech en 60, info choc)
//   « fond »  : comme « pulse » mais plus discret (grosse caisse douce), pour passer sous la voix
//   « piano », « harpe », « orgue », « aube » : ambiances douces et spirituelles (Verset, en alternance avec « doux »)
//   « lofi », « electro », « cosmos » : fonds discrets (Tech, en alternance avec « fond »)
// La tonalité et l'enchaînement d'accords changent selon la « graine » (la date) : jamais deux fois la même musique.
// Usage : node scripts/musique.mjs <doux|pulse> <durée en s> <graine> <fichier.wav>
import fs from 'node:fs';
import path from 'node:path';

const TAUX = 44100;

// petit générateur pseudo-aléatoire reproductible
const hasard = (graine) => {
  let h = 2166136261;
  for (const c of String(graine)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
};
const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

// enchaînements d'accords (degrés de la gamme majeure, en demi-tons depuis la tonique)
const PROGRESSIONS = [
  [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], // I maj7 – vi – IV – V
  [[0, 4, 7, 14], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 19]], // I – IV – vi – V
  [[9, 12, 16, 19], [5, 9, 12, 16], [0, 4, 7, 11], [7, 11, 14, 17]], // vi – IV – I – V
  [[0, 4, 7, 11], [4, 7, 11, 14], [5, 9, 12, 16], [5, 8, 12, 15]], // I – iii – IV – iv
];

export const genererMusique = (style, duree, graine, sortie) => {
  const r = hasard(`${style}-${graine}`);
  const n = Math.round(duree * TAUX);
  const g = new Float32Array(n); // canal gauche
  const d = new Float32Array(n); // canal droit
  const tonique = 48 + Math.floor(r() * 7); // do à fa#
  const prog = PROGRESSIONS[Math.floor(r() * PROGRESSIONS.length)];
  const ajouter = (t0, dureeNote, f, vol, forme = 'sinus', pan = 0, attaque = 0.02, chute = 0.3) => {
    const i0 = Math.floor(t0 * TAUX);
    const i1 = Math.min(n, Math.floor((t0 + dureeNote + chute) * TAUX));
    for (let i = Math.max(0, i0); i < i1; i++) {
      const t = (i - i0) / TAUX;
      let env = t < attaque ? t / attaque : t < dureeNote ? 1 : Math.exp(-(t - dureeNote) / (chute / 3));
      const ph = 2 * Math.PI * f * t;
      let v = forme === 'sinus' ? Math.sin(ph)
        : forme === 'doux' ? Math.sin(ph) + 0.25 * Math.sin(2 * ph) + 0.1 * Math.sin(3 * ph)
        : forme === 'cloche' ? Math.sin(ph) * Math.exp(-t * 3) + 0.3 * Math.sin(2.76 * ph) * Math.exp(-t * 6)
        // piano : harmoniques qui s'éteignent de plus en plus vite
        : forme === 'piano' ? (Math.sin(ph) * Math.exp(-t * 0.9) + 0.45 * Math.sin(2 * ph) * Math.exp(-t * 1.8) + 0.2 * Math.sin(3 * ph) * Math.exp(-t * 3) + 0.08 * Math.sin(4.02 * ph) * Math.exp(-t * 5))
        // harpe : corde pincée, claire puis très douce
        : forme === 'harpe' ? (Math.sin(ph) + 0.35 * Math.sin(2 * ph) * Math.exp(-t * 4) + 0.15 * Math.sin(3 * ph) * Math.exp(-t * 7)) * Math.exp(-t * 1.4)
        // orgue / chœur : harmoniques tenues avec un léger vibrato
        : forme === 'orgue' ? (() => { const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5 * t); const p = ph * vib; return Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.25 * Math.sin(3 * p) + 0.12 * Math.sin(4 * p); })()
        : Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.33 * Math.sin(3 * ph); // « basse »
      v *= env * vol;
      g[i] += v * (1 - pan) * 0.5 * 2; d[i] += v * (1 + pan) * 0.5 * 2;
    }
  };

  if (style === 'doux') {
    const parAccord = duree / 4;
    prog.forEach((acc, k) => {
      const t0 = k * parAccord;
      acc.forEach((deg, j) => {
        ajouter(t0, parAccord, freq(tonique + deg), 0.07, 'doux', (j - 1.5) * 0.3, 0.9, 1.6); // nappe lente
        ajouter(t0, parAccord, freq(tonique + deg) * 1.003, 0.04, 'sinus', -(j - 1.5) * 0.3, 1.1, 1.6); // léger désaccord : chaleur
      });
      ajouter(t0, parAccord, freq(tonique + acc[0] - 12), 0.06, 'sinus', 0, 0.8, 1.5); // basse douce
      // clochettes : quelques notes de l'accord, au hasard
      for (let b = 0; b < 3; b++) {
        if (r() < 0.75) ajouter(t0 + (b + 0.3) * parAccord / 3, 0.2, freq(tonique + 24 + acc[Math.floor(r() * acc.length)]), 0.05, 'cloche', r() * 1.2 - 0.6, 0.005, 1.8);
      }
    });
  } else if (['piano', 'harpe', 'orgue', 'aube'].includes(style)) {
    // Ambiances douces et spirituelles pour Verset : les accords tournent toutes les quelques secondes
    const parAccord = style === 'orgue' ? 7 : style === 'aube' ? 8 : 5;
    const nb = Math.ceil(duree / parAccord);
    for (let k = 0; k < nb; k++) {
      const t0 = k * parAccord;
      const acc = prog[k % prog.length];
      if (style === 'piano') {
        // arpège lent, montant puis redescendant, sur une basse tenue
        ajouter(t0, parAccord, freq(tonique + acc[0] - 12), 0.09, 'piano', 0, 0.005, 1.5);
        const notes = [...acc, acc[1] + 12, acc[2]];
        notes.forEach((deg, j) => ajouter(t0 + j * parAccord / notes.length, 0.4, freq(tonique + 12 + deg), 0.06 + r() * 0.015, 'piano', (j / notes.length - 0.5) * 0.8, 0.004, 2.5));
        acc.forEach((deg) => ajouter(t0, parAccord, freq(tonique + deg), 0.012, 'sinus', 0, 1, 1.5)); // nappe très discrète
      } else if (style === 'harpe') {
        // accords égrenés comme à la harpe, deux fois par accord
        for (let fois = 0; fois < 2; fois++) {
          const debut = t0 + fois * parAccord / 2;
          [...acc, acc[0] + 12, acc[1] + 12].forEach((deg, j) => ajouter(debut + j * 0.11, 0.2, freq(tonique + 12 + deg), 0.055, 'harpe', (j / 5 - 0.5) * 0.9, 0.003, 2.2));
        }
        ajouter(t0, parAccord, freq(tonique + acc[0] - 12), 0.05, 'sinus', 0, 0.6, 1.2);
        acc.forEach((deg) => ajouter(t0, parAccord, freq(tonique + deg), 0.015, 'doux', 0, 1.2, 1.5));
      } else if (style === 'orgue') {
        // chœur / orgue tenu, qui monte et descend doucement : ambiance d'église
        acc.forEach((deg, j) => ajouter(t0, parAccord, freq(tonique + deg), 0.05, 'orgue', (j - 1.5) * 0.35, 2.2, 2.5));
        ajouter(t0, parAccord, freq(tonique + acc[0] - 12), 0.06, 'orgue', 0, 2, 2.5);
        if (r() < 0.5) ajouter(t0 + parAccord / 2, 0.3, freq(tonique + 24 + acc[Math.floor(r() * acc.length)]), 0.035, 'cloche', r() - 0.5, 0.005, 2.5);
      } else {
        // aube : nappe très lente et souffle de vent léger
        acc.forEach((deg, j) => ajouter(t0, parAccord, freq(tonique + deg), 0.06, 'doux', (j - 1.5) * 0.4, 2.5, 3));
        if (r() < 0.6) ajouter(t0 + r() * parAccord, 0.3, freq(tonique + 24 + acc[Math.floor(r() * acc.length)]), 0.03, 'cloche', r() - 0.5, 0.005, 2.5);
      }
    }
    if (style === 'aube') {
      // vent : bruit adouci (filtre simple) dont le volume ondule lentement
      let lg = 0; let ld = 0;
      for (let i = 0; i < n; i++) {
        const t = i / TAUX;
        const vol = 0.05 * (0.6 + 0.4 * Math.sin(2 * Math.PI * t / 9));
        lg += 0.02 * ((r() * 2 - 1) - lg); ld += 0.02 * ((r() * 2 - 1) - ld);
        g[i] += lg * vol * 6; d[i] += ld * vol * 6;
      }
    }
  } else if (['lofi', 'electro', 'cosmos'].includes(style)) {
    // Fonds discrets pour Tech en 60 (sous la voix), pour varier avec « fond »
    const bpm = style === 'lofi' ? 78 + Math.floor(r() * 10) : style === 'electro' ? 100 + Math.floor(r() * 12) : 90;
    const temps = 60 / bpm;
    const nbTemps = Math.floor(duree / temps);
    const kick = (t0, vol) => {
      const i0 = Math.floor(t0 * TAUX);
      for (let i = i0; i < Math.min(n, i0 + TAUX * 0.3); i++) { const t = (i - i0) / TAUX; const v = Math.sin(2 * Math.PI * (45 + 80 * Math.exp(-t * 25)) * t) * Math.exp(-t * 10) * vol; g[i] += v; d[i] += v; }
    };
    const souffle = (t0, longueur, vol, pan = 0) => {
      const i0 = Math.floor(t0 * TAUX);
      for (let i = i0; i < Math.min(n, i0 + TAUX * longueur); i++) { const t = (i - i0) / TAUX; const v = (r() * 2 - 1) * Math.exp(-t * (8 / longueur)) * vol; g[i] += v * (1 - pan); d[i] += v * (1 + pan); }
    };
    for (let b = 0; b < nbTemps; b++) {
      const t0 = b * temps;
      const acc = prog[Math.floor(b / 8) % prog.length];
      if (style === 'lofi') {
        // lo-fi : grosse caisse feutrée, caisse claire en souffle, accords de piano doux, croches balancées
        if (b % 4 === 0) kick(t0, 0.22);
        if (b % 4 === 2) kick(t0 + temps * 0.5, 0.14);
        if (b % 2 === 1) souffle(t0, 0.18, 0.06);
        souffle(t0 + temps * 0.62, 0.04, 0.025, 0.3);
        if (b % 8 === 0) acc.forEach((deg, j) => ajouter(t0 + j * 0.03, temps * 7, freq(tonique + deg), 0.035, 'piano', (j - 1.5) * 0.3, 0.01, 1.5));
        if (b % 8 === 0) ajouter(t0, temps * 7.5, freq(tonique + acc[0] - 12), 0.07, 'sinus', 0, 0.05, 0.5);
      } else if (style === 'electro') {
        // électro douce : arpège de notes courtes en doubles croches, grosse caisse légère, basse qui pulse
        if (b % 2 === 0) kick(t0, 0.16);
        for (let q = 0; q < 2; q++) ajouter(t0 + q * temps / 2, temps * 0.18, freq(tonique + 12 + acc[(b * 2 + q) % acc.length]), 0.03, 'doux', q ? 0.4 : -0.4, 0.004, 0.12);
        ajouter(t0, temps * 0.4, freq(tonique + acc[0] - 12), 0.06, 'basse', 0, 0.01, 0.06);
        souffle(t0 + temps / 2, 0.03, 0.03, -0.2);
      } else {
        // cosmos : nappe spatiale et notes pincées qui résonnent, sans batterie
        if (b % 8 === 0) acc.forEach((deg, j) => ajouter(t0, temps * 8, freq(tonique + deg), 0.04, 'doux', (j - 1.5) * 0.4, 1.5, 1.5));
        if (b % 2 === 0 && r() < 0.8) ajouter(t0, 0.15, freq(tonique + 24 + acc[Math.floor(r() * acc.length)]), 0.035, 'harpe', r() * 1.2 - 0.6, 0.003, 1.6);
        if (b % 8 === 0) ajouter(t0, temps * 8, freq(tonique + acc[0] - 12), 0.05, 'sinus', 0, 1, 1);
      }
    }
  } else {
    const bpm = 112 + Math.floor(r() * 16);
    const temps = 60 / bpm;
    const nbTemps = Math.floor(duree / temps);
    for (let b = 0; b < nbTemps; b++) {
      const t0 = b * temps;
      const acc = prog[Math.floor(b / 4) % prog.length];
      // grosse caisse sur chaque temps : sinus qui descend vite
      const i0 = Math.floor(t0 * TAUX);
      for (let i = i0; i < Math.min(n, i0 + TAUX * 0.25); i++) {
        const t = (i - i0) / TAUX;
        const v = Math.sin(2 * Math.PI * (50 + 110 * Math.exp(-t * 30)) * t) * Math.exp(-t * 14) * (style === 'fond' ? 0.2 : 0.5);
        g[i] += v; d[i] += v;
      }
      // charleston entre les temps : bruit très court
      const j0 = Math.floor((t0 + temps / 2) * TAUX);
      for (let i = j0; i < Math.min(n, j0 + TAUX * 0.05); i++) {
        const t = (i - j0) / TAUX;
        const v = (r() * 2 - 1) * Math.exp(-t * 90) * 0.12;
        g[i] += v * 0.8; d[i] += v * 1.2;
      }
      // basse sur la fondamentale, accords en notes piquées
      ajouter(t0, temps * 0.45, freq(tonique + acc[0] - 12), 0.09, 'basse', 0, 0.01, 0.08);
      if (b % 2 === 1) acc.slice(0, 3).forEach((deg, j) => ajouter(t0 + temps / 2, temps * 0.3, freq(tonique + 12 + deg), 0.035, 'doux', (j - 1) * 0.5, 0.01, 0.15));
    }
    // nappe de fond très discrète
    prog.forEach((acc, k) => acc.forEach((deg) => ajouter(k * duree / 4, duree / 4, freq(tonique + 12 + deg), 0.015, 'sinus', 0, 0.5, 0.8)));
  }

  // écho léger (impression d'espace), fondu d'entrée et de sortie, normalisation
  const retard = Math.floor(TAUX * (['pulse', 'fond'].includes(style) ? 0.19 : 0.31));
  for (let i = retard; i < n; i++) { g[i] += d[i - retard] * 0.28; d[i] += g[i - retard] * 0.28; }
  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(g[i]), Math.abs(d[i]));
  const fin = TAUX * 1.2;
  const pcm = Buffer.alloc(44 + n * 4);
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 4, 4); pcm.write('WAVE', 8); pcm.write('fmt ', 12);
  pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(TAUX, 24);
  pcm.writeUInt32LE(TAUX * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const fondu = Math.min(1, i / (TAUX * 0.4), (n - i) / fin);
    pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, (g[i] / max) * 0.85 * fondu)) * 32767), 44 + i * 4);
    pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, (d[i] / max) * 0.85 * fondu)) * 32767), 46 + i * 4);
  }
  fs.mkdirSync(path.dirname(sortie), {recursive: true});
  fs.writeFileSync(sortie, pcm);
  return sortie;
};

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [style = 'doux', duree = '10', graine = 'essai', sortie = 'out/musique.wav'] = process.argv.slice(2);
  console.log(`🎵 ${genererMusique(style, Number(duree), graine, sortie)}`);
}
