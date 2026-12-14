// Publie une vidéo longue (paysage) sur YouTube et sur la page Facebook, programmée à une heure donnée.
//   node scripts/publier-long.mjs out/long-luc-15.json 2026-12-14T16:00:00Z
// Sans heure : l'heure habituelle du format (méditation 19 h, étude 16 h, heure de Lomé = UTC), aujourd'hui.
// Si l'heure est déjà passée (ou dans moins de 15 min), la vidéo est publiée tout de suite.
import fs from 'node:fs';
import path from 'node:path';
import {google} from 'googleapis';

const [fichierMeta, heure] = process.argv.slice(2);
if (!fichierMeta) throw new Error('Usage : node scripts/publier-long.mjs out/long-<id>.json [heure ISO]');
const meta = JSON.parse(fs.readFileSync(fichierMeta, 'utf8'));
const video = path.join(path.dirname(fichierMeta), meta.fichier);
const HEURES = {meditation: 19, etude: 16};
const maintenant = new Date();
const quand = heure ? new Date(heure)
  : new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), maintenant.getUTCDate(), HEURES[meta.format] ?? 19));
const programmer = quand - maintenant > 15 * 60 * 1000;
console.log(`${meta.titre}\n${programmer ? `Programmé pour ${quand.toISOString()}` : 'Publication immédiate'}`);

// ---------- YouTube ----------
const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN} = process.env;
if (YT_CLIENT_ID && YT_CLIENT_SECRET && YT_REFRESH_TOKEN) {
  const auth = new google.auth.OAuth2(YT_CLIENT_ID, YT_CLIENT_SECRET);
  auth.setCredentials({refresh_token: YT_REFRESH_TOKEN});
  const youtube = google.youtube({version: 'v3', auth});
  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {title: meta.titre.slice(0, 100), description: meta.description, categoryId: '22', defaultLanguage: 'fr', defaultAudioLanguage: 'fr'},
      status: programmer ? {privacyStatus: 'private', publishAt: quand.toISOString(), selfDeclaredMadeForKids: false}
        : {privacyStatus: 'public', selfDeclaredMadeForKids: false},
    },
    media: {body: fs.createReadStream(video)},
  });
  meta.youtube = `https://youtu.be/${res.data.id}`;
  console.log(`✔ YouTube : ${meta.youtube}`);
} else console.log('Identifiants YouTube absents : pas de YouTube.');

// ---------- Facebook (vidéo classique de la page) ----------
const {FB_PAGE_ID, FB_PAGE_TOKEN} = process.env;
if (FB_PAGE_ID && FB_PAGE_TOKEN) {
  try {
    const form = new FormData();
    form.append('access_token', FB_PAGE_TOKEN);
    form.append('title', meta.titre.slice(0, 250));
    form.append('description', meta.description);
    if (programmer) { form.append('published', 'false'); form.append('scheduled_publish_time', String(Math.floor(quand / 1000))); }
    form.append('source', new Blob([fs.readFileSync(video)], {type: 'video/mp4'}), meta.fichier);
    const r = await fetch(`https://graph-video.facebook.com/v21.0/${FB_PAGE_ID}/videos`, {method: 'POST', body: form, signal: AbortSignal.timeout(20 * 60 * 1000)});
    const j = await r.json();
    if (!r.ok || !j.id) throw new Error(JSON.stringify(j.error ?? j).slice(0, 200));
    meta.facebook = `https://www.facebook.com/${FB_PAGE_ID}/videos/${j.id}`;
    console.log(`✔ Facebook : ${meta.facebook}`);
  } catch (e) { console.warn(`⚠ Facebook : ${e.message}`); }
} else console.log('Page Facebook non reliée : pas de Facebook.');

meta.publication = programmer ? 'programme' : 'publie';
meta.enLigneA = quand.toISOString();
fs.writeFileSync(fichierMeta, JSON.stringify(meta, null, 2));
