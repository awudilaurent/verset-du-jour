// Change la miniature YouTube d'une vidéo déjà publiée, avec l'aperçu choisi dans le Studio.
// Usage : node scripts/miniature.mjs <clé>   (lit out/<clé>.json et out/<clé>.jpg, pris dans la branche videos)
// Variables d'environnement : YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
import {google} from 'googleapis';
import fs from 'node:fs';
import path from 'node:path';

const cle = process.argv[2];
const dossier = path.resolve(import.meta.dirname, '..', 'out');
const meta = JSON.parse(fs.readFileSync(path.join(dossier, `${cle}.json`), 'utf8'));
const image = path.join(dossier, `${cle}.jpg`);
const id = meta.youtube?.match(/(?:shorts\/|v=|youtu\.be\/)([\w-]{6,})/)?.[1];
if (!id) { console.log('Pas encore sur YouTube : l’aperçu sera utilisé à la publication.'); process.exit(0); }
if (!fs.existsSync(image)) { console.error('✖ Pas d’image d’aperçu'); process.exit(1); }
const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN} = process.env;
const auth = new google.auth.OAuth2(YT_CLIENT_ID, YT_CLIENT_SECRET);
auth.setCredentials({refresh_token: YT_REFRESH_TOKEN});
const youtube = google.youtube({version: 'v3', auth});
await youtube.thumbnails.set({videoId: id, media: {mimeType: 'image/jpeg', body: fs.createReadStream(image)}});
console.log(`✔ Miniature YouTube changée (${meta.youtube})`);
