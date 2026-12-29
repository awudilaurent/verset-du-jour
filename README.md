# Verset du jour : vidéos automatiques et gratuites

Chaque jour, le projet génère une vidéo verticale (1080×1920, 20 à 30 s) :

1. **Accroche** : une question qui arrête le défilement
2. **Verset** : il apparaît mot par mot, puis le mot-clé s'illumine
3. **Pour aujourd'hui** : une phrase d'application
4. **Appel à l'action** : « Écris Amen » et ton nom de compte

Une **voix off** lit chaque partie (question, référence, verset, application, appel), et les mots du verset apparaissent au rythme de la voix.

Tout est gratuit : Remotion (gratuit pour un particulier ou une équipe de 3 personnes maximum), fonds générés en code, voix neuronales via [edge-tts](https://github.com/rany2/edge-tts) (sans clé ni abonnement), avec [Piper](https://github.com/OHF-Voice/piper1-gpl) hors ligne en secours, Louis Segond 1910 (domaine public), GitHub Actions et l'API YouTube.

## Installation (une fois)

```bash
npm install
pip install -r requirements.txt   # voix off (Python 3.9 ou plus)
npx remotion studio src/index.ts   # aperçu en direct dans le navigateur
```

## Commandes

```bash
node scripts/rendu.mjs            # vidéo du jour (selon la date)
node scripts/rendu.mjs --jour 5   # vidéo n°5
node scripts/rendu.mjs --tous     # les 30 vidéos d'un coup
node scripts/rendu.mjs --sans-voix   # sans voix off
```
Les vidéos sortent dans `out/`, avec un fichier `.json` qui contient le titre et la description prêts à coller.

> Si Remotion n'arrive pas à télécharger son navigateur, indique le tien :
> `CHROME_PATH="/chemin/vers/chrome" node scripts/rendu.mjs`

## Personnaliser

- **Ton nom de compte et tes hashtags** : `config.json`
- **La voix** : `config.json`, rubrique `voix`
  - `moteur` : `edge` (voix très naturelles, par défaut) ou `piper` (hors ligne, plus robotique). Si edge-tts ne répond pas, Piper prend le relais tout seul : la vidéo du jour sort quand même.
  - `edge.voix` : une voix ou une liste de voix qui alternent chaque jour. Par défaut `["fr-FR-DeniseNeural", "fr-FR-HenriNeural"]` : une femme un jour, un homme le lendemain. Autre voix française : `fr-FR-EloiseNeural` (femme). Pour imposer une voix à un verset : `"voix": "fr-FR-HenriNeural"` dans `data/versets.json`. Évite les voix « Multilingual » (Vivienne, Rémy) : elles lisent « Amen » à l'anglaise. Liste complète : `python -m edge_tts --list-voices`
  - `prononciation` : mots que la voix prononce mal, avec leur orthographe phonétique (ex. `"Amen": "Amène"`). Ne change que l'oral, pas le texte affiché.
  - `edge.debit` : `-8%` = un peu plus posé ; `edge.hauteur` : `-2Hz` = un peu plus grave
  - `pauses` : silence (en secondes) après un point-virgule ou deux-points (`pointVirgule`) et après un point (`point`). Le texte est lu phrase par phrase avec ces pauses, et les mots du verset apparaissent au rythme de la voix.
  - `cta` : la phrase lue à la fin ; `active` : `false` pour couper la voix
  - La musique de fond est automatiquement baissée quand la voix est active.
- **Les versets** : `data/versets.json`. 111 sont fournis ; ajoute les suivants à la fin, au même format (la rotation continue toute seule, voir `SUITE` dans `scripts/rendu.mjs`). Le `mot` doit figurer tel quel dans le `texte`. Palettes disponibles : `aube`, `nuit`, `mer`, `foret`, `or`.
- **La musique** (facultative) : dépose des `.mp3` libres de droits (Pixabay Music) dans `public/music/`. Un fichier différent est utilisé chaque jour, en rotation.
- **Les fonds et animations changent chaque jour** : 7 fonds animés (`particules`, `aurore`, `rayons`, `bokeh`, `etoiles`, `vagues`, `nuages`) et 6 façons de faire apparaître les mots (`monte`, `fondu`, `zoom`, `glisse`, `lumiere`, `descend`) tournent selon la date, avec un léger mouvement de caméra. Pour imposer un style à un verset, ajoute `"fond": "rayons"` et/ou `"animation": "lumiere"` dans `data/versets.json`.
- **Les couleurs** : `src/palettes.ts`. **Les durées** : `src/timing.ts`.

⚠️ Vérifie le texte de chaque verset dans une Louis Segond 1910 avant de publier.

## Automatisation quotidienne (GitHub Actions, gratuit)

1. Crée un dépôt GitHub et envoie-y ce dossier. En dépôt public, les minutes sont illimitées ; en privé, tu as 2 000 min/mois, ce qui suffit largement.
2. La vidéo est générée chaque jour à 6 h (`.github/workflows/quotidien.yml`).
3. Pour la récupérer : onglet **Actions**, puis la dernière exécution, puis **Artifacts** et `verset-du-jour`. Tu la publies ensuite à la main sur TikTok, Instagram ou WhatsApp.

### Publication automatique sur YouTube Shorts

1. Dans [Google Cloud Console](https://console.cloud.google.com/) : crée un projet, active **YouTube Data API v3**, puis crée un **ID client OAuth** de type « Application Web » avec l'URI de redirection `https://developers.google.com/oauthplayground`.
2. Sur [OAuth Playground](https://developers.google.com/oauthplayground) : roue dentée, puis « Use your own OAuth credentials » avec ton ID et ton secret. Choisis le scope `https://www.googleapis.com/auth/youtube.upload`, autorise avec le compte de la chaîne, puis récupère le **refresh token**.
3. Dans GitHub, ajoute 3 secrets dans Settings, puis Secrets, puis Actions : `YT_CLIENT_ID`, `YT_CLIENT_SECRET` et `YT_REFRESH_TOKEN`.

Remarques :
- GitHub suspend les tâches programmées d'un dépôt resté 60 jours sans commit. Le workflow ajoute donc une ligne à `historique.txt` à chaque exécution pour rester actif.
- Tant que l'application Google est en mode « Test », les vidéos publiées par API peuvent rester **privées**. Demande la vérification de l'application dans Google Cloud pour publier en public.
- Pour Facebook, Meta Business Suite permet de programmer gratuitement 30 jours de vidéos en une seule fois.

## Éviter la démonétisation

Ne publie pas exactement le même gabarit 365 jours de suite : alterne les palettes, la musique et, plus tard, d'autres gabarits (par exemple « Respire avec la Parole »).
