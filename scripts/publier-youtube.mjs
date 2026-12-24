// Publie les vidéos du dossier out/ sur YouTube Shorts (API gratuite).
// Variables d'environnement requises : YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
// Usage : node scripts/publier-youtube.mjs
import {google} from 'googleapis';
import fs from 'node:fs';
import path from 'node:path';

const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN} = process.env;
if (!YT_CLIENT_ID || !YT_CLIENT_SECRET || !YT_REFRESH_TOKEN) {
  console.log('Identifiants YouTube absents : publication ignorée.');
  process.exit(0);
}

const auth = new google.auth.OAuth2(YT_CLIENT_ID, YT_CLIENT_SECRET);
auth.setCredentials({refresh_token: YT_REFRESH_TOKEN});
const youtube = google.youtube({version: 'v3', auth});

const dossier = path.resolve(import.meta.dirname, '..', 'out');
const metas = fs.readdirSync(dossier).filter((f) => /^(jour|midi|soir|carte|serie|moment)-\d+\.json$/.test(f));

// Fabriquée en avance (GitHub déclenche parfois très tôt) : on programme la mise en ligne à l'heure de l'édition
// (heure de Lomé = UTC) : matin 8 h (le public est peu connecté à 6 h), midi 12 h, soir 20 h
// la série : 15 h le mercredi (à la place de la carte du jour), 9 h le week-end
const HEURES = {matin: 8, midi: 12, carte: 15, soir: 20, moment: 10, serie: new Date().getUTCDay() === 3 ? 15 : 9};
const maintenant = new Date();

for (const m of metas) {
  const meta = JSON.parse(fs.readFileSync(path.join(dossier, m), 'utf8'));
  const sixHeures = new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), maintenant.getUTCDate(), HEURES[meta.edition ?? 'matin'] ?? 6, 0, 0));
  const programmer = sixHeures - maintenant > 10 * 60 * 1000;
  // jour « image » : YouTube ne publie pas d'image ; on note l'heure prévue pour que Facebook programme la photo
  if (meta.format === 'image') {
    if (programmer) meta.enLigneA = sixHeures.toISOString();
    meta.publication = 'image';
    fs.writeFileSync(path.join(dossier, m), JSON.stringify(meta, null, 2));
    console.log('Image du jour : pas de YouTube (Facebook et Instagram uniquement).');
    continue;
  }
  const statut = programmer
    ? {privacyStatus: 'private', publishAt: sixHeures.toISOString(), selfDeclaredMadeForKids: false}
    : {privacyStatus: 'public', selfDeclaredMadeForKids: false};
  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title: meta.titre.slice(0, 100),
        description: meta.description,
        categoryId: '22',
        defaultLanguage: 'fr',
        defaultAudioLanguage: 'fr',
        ...(meta.motsCles?.length ? {tags: meta.motsCles} : {}),
      },
      status: statut,
    },
    media: {body: fs.createReadStream(path.join(dossier, meta.fichier))},
  });
  meta.youtube = `https://youtube.com/shorts/${res.data.id}`;
  // Miniature : l'aperçu choisi (la question ou le verset) plutôt qu'une image prise au hasard
  if (meta.apercu && fs.existsSync(path.join(dossier, meta.apercu))) {
    try {
      await youtube.thumbnails.set({videoId: res.data.id, media: {mimeType: 'image/jpeg', body: fs.createReadStream(path.join(dossier, meta.apercu))}});
      console.log('🖼  Miniature envoyée');
    } catch (e) { console.warn(`⚠ Miniature refusée par YouTube (${e.message})`); }
  }
  meta.publication = programmer ? 'programme' : 'publie';
  if (programmer) meta.enLigneA = sixHeures.toISOString();
  fs.writeFileSync(path.join(dossier, m), JSON.stringify(meta, null, 2)); // le lien apparaît ensuite dans l'app Studio
  console.log(`✔ ${programmer ? `Programmé pour ${sixHeures.toISOString()}` : 'Publié'} : ${meta.youtube}`);
}
