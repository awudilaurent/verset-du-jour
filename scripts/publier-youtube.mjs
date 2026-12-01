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
const metas = fs.readdirSync(dossier).filter((f) => /^jour-\d+\.json$/.test(f));

for (const m of metas) {
  const meta = JSON.parse(fs.readFileSync(path.join(dossier, m), 'utf8'));
  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title: meta.titre.slice(0, 100),
        description: meta.description,
        categoryId: '22',
        defaultLanguage: 'fr',
      },
      status: {privacyStatus: 'public', selfDeclaredMadeForKids: false},
    },
    media: {body: fs.createReadStream(path.join(dossier, meta.fichier))},
  });
  meta.youtube = `https://youtube.com/shorts/${res.data.id}`;
  meta.publication = 'publie';
  fs.writeFileSync(path.join(dossier, m), JSON.stringify(meta, null, 2)); // le lien apparaît ensuite dans l'app Studio
  console.log(`✔ Publié : ${meta.youtube}`);
}
