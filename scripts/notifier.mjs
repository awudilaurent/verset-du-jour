// Envoie une notification sur les téléphones où l'app Studio a activé les notifications.
// Les abonnements (adresses de notification du navigateur, sans donnée personnelle) sont enregistrés par l'app
// dans notifications/abonnements.json. Clés : secrets VAPID_PUBLIC et VAPID_PRIVATE.
// Usage : node scripts/notifier.mjs "Titre" "Texte" [lien]
import fs from 'node:fs';
import path from 'node:path';
import * as wp from 'web-push';
const webpush = wp.default ?? wp;

const [titre = 'Studio', texte = '', lien = 'https://awudilaurent.github.io/studio-videos/'] = process.argv.slice(2);
const {VAPID_PUBLIC, VAPID_PRIVATE} = process.env;
const fichier = path.resolve(import.meta.dirname, '..', 'notifications', 'abonnements.json');
if (!VAPID_PUBLIC || !VAPID_PRIVATE) { console.log('Clés de notification absentes : rien envoyé.'); process.exit(0); }
const abonnements = fs.existsSync(fichier) ? JSON.parse(fs.readFileSync(fichier, 'utf8')) : [];
if (!abonnements.length) { console.log('Aucun appareil abonné : rien envoyé.'); process.exit(0); }

webpush.setVapidDetails('https://awudilaurent.github.io/studio-videos/', VAPID_PUBLIC, VAPID_PRIVATE);
let ok = 0;
for (const a of abonnements) {
  try {
    await webpush.sendNotification(a.abonnement ?? a, JSON.stringify({titre, texte, lien}), {TTL: 12 * 3600, urgency: 'high'});
    ok++;
  } catch (e) {
    console.warn(`⚠ Appareil injoignable (${e.statusCode ?? e.message}) : il faudra réactiver les notifications dans l'app.`);
  }
}
console.log(`🔔 Notification envoyée à ${ok}/${abonnements.length} appareil(s) : ${titre}`);
