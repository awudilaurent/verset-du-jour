// Statistiques des pages et des publications (YouTube, Facebook, Instagram), pour l'onglet « Stats » du Studio.
// Usage : node scripts/stats.mjs <dossier des .json publiés (branche videos)> <stats.json précédent ou ""> <stats.json à écrire>
// Rien n'est inventé : un chiffre que la plateforme ne donne pas reste absent (et la raison est notée dans « manquant »).
import fs from 'node:fs';
import path from 'node:path';

const [dossier, precedent, sortie] = process.argv.slice(2);
const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN, FB_PAGE_ID, FB_PAGE_TOKEN, IG_USER_ID} = process.env;
const V = 'v21.0';
const manquant = new Set();
const nombre = (x) => (x === undefined || x === null || x === '' || Number.isNaN(Number(x)) ? undefined : Number(x));

const ancien = (() => { try { return JSON.parse(fs.readFileSync(precedent, 'utf8')); } catch { return {}; } })();

// ---------- Les publications (les .json de la branche videos), plus celles déjà suivies ----------
const publications = {...(ancien.publications ?? {})};
for (const f of fs.existsSync(dossier ?? '') ? fs.readdirSync(dossier) : []) {
  if (!/^\d{4}-\d{2}-\d{2}(-[a-z]+)?\.json$/.test(f)) continue;
  let m; try { m = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')); } catch { continue; }
  if (!m.youtube && !m.facebook && !m.instagram) continue;
  const cle = f.replace(/\.json$/, '');
  publications[cle] = {...publications[cle], titre: m.titre ?? cle, edition: m.edition ?? null, format: m.format ?? 'video',
    liens: {youtube: m.youtube, facebook: m.facebook, instagram: m.instagram, tiktok: m.tiktok}};
}
// on garde les 60 plus récentes
const cles = Object.keys(publications).sort().reverse();
cles.slice(60).forEach((c) => delete publications[c]);
const suivies = cles.slice(0, 60);

// ---------- Meta (Facebook + Instagram) ----------
const graph = async (chemin, params = {}) => {
  const u = new URL(`https://graph.facebook.com/${V}/${chemin}`);
  Object.entries({...params, access_token: FB_PAGE_TOKEN}).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, {signal: AbortSignal.timeout(20_000)});
  const j = await r.json();
  if (j.error) throw new Error(j.error.message);
  return j;
};
const essai = async (quoi, f) => { try { return await f(); } catch (e) { manquant.add(`${quoi} : ${e.message.slice(0, 140)}`); return null; } };

const pages = {};
if (FB_PAGE_ID && FB_PAGE_TOKEN) {
  const p = await essai('Page Facebook', () => graph(FB_PAGE_ID, {fields: 'name,followers_count,fan_count'}));
  if (p) pages.facebook = {nom: p.name, abonnes: nombre(p.followers_count), jaime: nombre(p.fan_count)};

  for (const cle of suivies) {
    const lien = publications[cle].liens?.facebook;
    if (!lien) continue;
    const reel = lien.match(/\/reel\/(\d+)/)?.[1];
    const post = lien.match(/facebook\.com\/(\d+_\d+)/)?.[1];
    const photo = lien.match(/fbid=(\d+)/)?.[1];
    const s = {};
    if (reel) {
      const v = await essai('Reels Facebook', () => graph(reel, {fields: 'likes.summary(true).limit(0),comments.summary(true).limit(0)'}));
      s.jaime = nombre(v?.likes?.summary?.total_count);
      s.commentaires = nombre(v?.comments?.summary?.total_count);
      const ins = await essai('Vues des Reels Facebook', () => graph(`${reel}/video_insights`, {metric: 'fb_reels_total_plays,post_video_social_actions'}));
      for (const d of ins?.data ?? []) {
        const val = d.values?.[0]?.value;
        if (d.name === 'fb_reels_total_plays') s.vues = nombre(val);
        if (d.name === 'post_video_social_actions' && val && typeof val === 'object') s.partages = nombre(val.SHARE ?? val.share);
      }
    } else if (post || photo) {
      const v = await essai('Posts Facebook', () => graph(post ?? photo, {fields: post ? 'shares,reactions.summary(true).limit(0),comments.summary(true).limit(0)' : 'likes.summary(true).limit(0),comments.summary(true).limit(0)'}));
      s.jaime = nombre(v?.reactions?.summary?.total_count ?? v?.likes?.summary?.total_count);
      s.commentaires = nombre(v?.comments?.summary?.total_count);
      s.partages = nombre(v?.shares?.count ?? (v ? 0 : undefined));
    }
    publications[cle].facebook = s;
  }
}

if (IG_USER_ID && FB_PAGE_TOKEN) {
  const p = await essai('Compte Instagram', () => graph(IG_USER_ID, {fields: 'username,followers_count,media_count'}));
  if (p) pages.instagram = {nom: `@${p.username}`, abonnes: nombre(p.followers_count), publications: nombre(p.media_count)};
  const medias = await essai('Publications Instagram', () => graph(`${IG_USER_ID}/media`, {fields: 'id,permalink,like_count,comments_count', limit: '80'}));
  const parLien = new Map((medias?.data ?? []).map((m) => [m.permalink?.replace(/\/$/, ''), m]));
  let insightsOk = true;
  for (const cle of suivies) {
    const lien = publications[cle].liens?.instagram?.replace(/\/$/, '');
    const m = lien && parLien.get(lien);
    if (!m) continue;
    const s = {jaime: nombre(m.like_count), commentaires: nombre(m.comments_count)};
    if (insightsOk) {
      const ins = await essai('Vues et partages Instagram', () => graph(`${m.id}/insights`, {metric: 'views,shares,saved'}));
      if (!ins) insightsOk = false;
      for (const d of ins?.data ?? []) {
        const val = nombre(d.values?.[0]?.value ?? d.total_value?.value);
        if (d.name === 'views') s.vues = val;
        if (d.name === 'shares') s.partages = val;
        if (d.name === 'saved') s.enregistrements = val;
      }
    }
    publications[cle].instagram = s;
  }
}

// ---------- YouTube ----------
if (YT_REFRESH_TOKEN) {
  const jeton = await essai('YouTube (connexion)', async () => {
    const r = await (await fetch('https://oauth2.googleapis.com/token', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: new URLSearchParams({client_id: YT_CLIENT_ID, client_secret: YT_CLIENT_SECRET, refresh_token: YT_REFRESH_TOKEN, grant_type: 'refresh_token'})})).json();
    if (!r.access_token) throw new Error(r.error_description ?? r.error ?? 'pas de jeton');
    return r.access_token;
  });
  const yt = async (chemin) => {
    const j = await (await fetch(`https://www.googleapis.com/youtube/v3/${chemin}`, {headers: {Authorization: `Bearer ${jeton}`}, signal: AbortSignal.timeout(20_000)})).json();
    if (j.error) throw new Error(j.error.message);
    return j;
  };
  if (jeton) {
    const c = await essai('Chaîne YouTube', () => yt('channels?part=statistics,snippet&mine=true'));
    const st = c?.items?.[0]?.statistics;
    if (st) pages.youtube = {nom: c.items[0].snippet?.title, abonnes: st.hiddenSubscriberCount ? undefined : nombre(st.subscriberCount), vues: nombre(st.viewCount), videos: nombre(st.videoCount)};
    const ids = new Map();
    for (const cle of suivies) {
      const id = publications[cle].liens?.youtube?.match(/(?:shorts\/|v=|youtu\.be\/)([\w-]{11})/)?.[1];
      if (id) ids.set(id, cle);
    }
    const liste = [...ids.keys()];
    for (let i = 0; i < liste.length; i += 50) {
      const r = await essai('Vidéos YouTube', () => yt(`videos?part=statistics&id=${liste.slice(i, i + 50).join(',')}`));
      for (const v of r?.items ?? []) {
        publications[ids.get(v.id)].youtube = {vues: nombre(v.statistics.viewCount), jaime: nombre(v.statistics.likeCount), commentaires: nombre(v.statistics.commentCount)};
      }
    }
  }
}

// ---------- Historique des abonnés (un point par jour) ----------
const maintenant = new Date();
const jour = maintenant.toISOString().slice(0, 10);
const historique = (ancien.historique ?? []).filter((x) => x.jour !== jour);
historique.push({jour, youtube: pages.youtube?.abonnes, facebook: pages.facebook?.abonnes, instagram: pages.instagram?.abonnes});
// une page absente cette fois (panne) : on garde les derniers chiffres connus
for (const r of ['youtube', 'facebook', 'instagram']) if (!pages[r] && ancien.pages?.[r]) pages[r] = {...ancien.pages[r], ancien: true};

const resultat = {maj: maintenant.toISOString(), pages, historique: historique.slice(-120), publications, manquant: [...manquant]};
fs.mkdirSync(path.dirname(path.resolve(sortie)), {recursive: true});
fs.writeFileSync(sortie, `${JSON.stringify(resultat, null, 1)}\n`);
console.log('Pages :', JSON.stringify(pages));
console.log(`Publications suivies : ${suivies.length}`);
if (manquant.size) console.log('Indisponible :\n  ' + [...manquant].join('\n  '));
