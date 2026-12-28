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
// vidéos de 3 minutes (semaine, prière, personnage, promesses, psaume) : 18 h, juste avant le pic d'audience
const HEURES = {meditation: 19, etude: 16, semaine: 18, priere: 18, personnage: 18, promesses: 18, psaume: 18, moment: 18};
const maintenant = new Date();
const quand = heure ? new Date(heure)
  : new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), maintenant.getUTCDate(), meta.heure ?? HEURES[meta.format] ?? 19));
const programmer = quand - maintenant > 15 * 60 * 1000;
console.log(`${meta.titre}\n${programmer ? `Programmé pour ${quand.toISOString()}` : 'Publication immédiate'}`);

// ---------- YouTube ----------
const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN} = process.env;
if (YT_CLIENT_ID && YT_CLIENT_SECRET && YT_REFRESH_TOKEN && process.env.SANS_YOUTUBE !== '1') {
  const auth = new google.auth.OAuth2(YT_CLIENT_ID, YT_CLIENT_SECRET);
  auth.setCredentials({refresh_token: YT_REFRESH_TOKEN});
  const youtube = google.youtube({version: 'v3', auth});
  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {title: meta.titre.slice(0, 100), description: meta.description, categoryId: '22', defaultLanguage: 'fr', defaultAudioLanguage: 'fr',
        ...(meta.motsCles?.length ? {tags: meta.motsCles} : {})},
      status: programmer ? {privacyStatus: 'private', publishAt: quand.toISOString(), selfDeclaredMadeForKids: false}
        : {privacyStatus: 'public', selfDeclaredMadeForKids: false},
    },
    media: {body: fs.createReadStream(video)},
  });
  meta.youtube = `https://youtu.be/${res.data.id}`;
  const image = meta.miniature && path.join(path.dirname(fichierMeta), meta.miniature);
  if (image && fs.existsSync(image)) {
    try {
      await youtube.thumbnails.set({videoId: res.data.id, media: {mimeType: 'image/jpeg', body: fs.createReadStream(image)}});
      console.log('🖼  Miniature envoyée');
    } catch (e) { console.warn(`⚠ Miniature refusée par YouTube (${e.message})`); }
  }
  console.log(`✔ YouTube : ${meta.youtube}`);
} else console.log('Identifiants YouTube absents : pas de YouTube.');

// ---------- Facebook (vidéo classique de la page) ----------
const {FB_PAGE_ID, FB_PAGE_TOKEN} = process.env;
if (FB_PAGE_ID && FB_PAGE_TOKEN) {
  try {
    // envoi par morceaux (obligatoire pour les gros fichiers)
    const G = `https://graph-video.facebook.com/v21.0/${FB_PAGE_ID}/videos`;
    const appel = async (champs, morceau) => {
      const form = new FormData();
      form.append('access_token', FB_PAGE_TOKEN);
      for (const [k, v] of Object.entries(champs)) form.append(k, v);
      if (morceau) form.append('video_file_chunk', new Blob([morceau], {type: 'application/octet-stream'}), 'morceau');
      const r = await fetch(G, {method: 'POST', body: form, signal: AbortSignal.timeout(10 * 60 * 1000)});
      const texte = await r.text();
      let j; try { j = JSON.parse(texte); } catch { throw new Error(`réponse ${r.status} : ${texte.slice(0, 150)}`); }
      if (!r.ok || j.error) throw new Error(JSON.stringify(j.error ?? j).slice(0, 200));
      return j;
    };
    const octets = fs.readFileSync(video);
    const debut = await appel({upload_phase: 'start', file_size: String(octets.length)});
    let {start_offset: a, end_offset: b} = debut;
    while (Number(a) < Number(b)) {
      const k = await appel({upload_phase: 'transfer', upload_session_id: debut.upload_session_id, start_offset: String(a)}, octets.subarray(Number(a), Number(b)));
      ({start_offset: a, end_offset: b} = k);
    }
    await appel({upload_phase: 'finish', upload_session_id: debut.upload_session_id, title: meta.titre.slice(0, 250), description: meta.description,
      ...(programmer ? {published: 'false', scheduled_publish_time: String(Math.floor(quand / 1000))} : {})});
    const j = {id: debut.video_id};
    meta.facebook = `https://www.facebook.com/${FB_PAGE_ID}/videos/${j.id}`;
    console.log(`✔ Facebook : ${meta.facebook}`);
  } catch (e) { console.warn(`⚠ Facebook : ${e.message}`); }
} else console.log('Page Facebook non reliée : pas de Facebook.');

meta.publication = programmer ? 'programme' : 'publie';
meta.enLigneA = quand.toISOString();
fs.writeFileSync(fichierMeta, JSON.stringify(meta, null, 2));
