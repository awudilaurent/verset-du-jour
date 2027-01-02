// Vidéos paysage : où changer de plan (demande du 02/01 : plus d'images, un nouveau plan toutes les 5 secondes environ).
// Renvoie les numéros des mots qui ouvrent un nouveau plan (toujours 0 en premier).
// mots : [{m, t}] (t en secondes depuis le début de la voix), duree : durée du plan en secondes, cible : durée voulue de chaque plan
const PETIT = /^(et|ou|mais|pour|qui|que|qu['’].*|dont|où|avec|dans|sur|par|afin|car|comme|sans|quand|parce)$/i;
const LIE = /^(à|au|aux|de|du|des|d['’].*|la|le|les|l['’]|un|une|et|ou|en|ce|ces|cette|mon|ma|mes|son|sa|ses|ton|ta|tes|notre|votre|nos|vos|je|tu|il|elle|on|nous|vous|qui|que|pour|par|sur|dans|avec|plus|très|est|sont|ne|se|me|te)$/i;
export const decouper = (mots, duree, cible = 5) => {
  const debuts = [0];
  for (;;) {
    const k0 = debuts.at(-1);
    const depuis = k0 ? mots[k0].t : 0;
    const age = (k) => mots[k].t - depuis;
    if (duree - depuis < cible * 1.5) return debuts;
    // jamais juste après un mot isolé qui ouvre la phrase suivante (« … la paix ? Aujourd'hui, »)
    const isole = (k) => [2, 3].some((n) => /[.!?…]$/.test(mots[k - n]?.m ?? '') && !/[.!?…]$/.test(mots[k - 1].m));
    const suite = mots.map((_, k) => k).filter((k) => k > k0 && !isole(k) && age(k) >= cible * 0.6 && duree - mots[k].t >= 2.8);
    if (!suite.length) return debuts;
    const proche = (l) => (l.length ? l.reduce((a, b) => (Math.abs(age(b) - cible) < Math.abs(age(a) - cible) ? b : a)) : undefined);
    const fin = (motif) => proche(suite.filter((k) => age(k) <= cible * 1.4 && motif.test(mots[k - 1].m)));
    debuts.push(fin(/[.!?…]["»\s]*$/) ?? fin(/[,;:]["»\s]*$/)
      ?? proche(suite.filter((k) => age(k) >= cible * 0.7 && age(k) <= cible * 1.4 && PETIT.test(mots[k].m) && !LIE.test(mots[k - 1].m)))
      ?? proche(suite.filter((k) => !LIE.test(mots[k - 1].m))) ?? proche(suite));
  }
};
