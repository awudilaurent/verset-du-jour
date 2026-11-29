// Construit src/icones.json : vocabulaire de dessins (data/vocabulaire-icones.json) + tracés des icônes Tabler (MIT, voir LICENCES.md).
// Usage : node scripts/icones.mjs
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const racine = path.resolve(import.meta.dirname, '..');
const noeuds = createRequire(import.meta.url)('@tabler/icons/tabler-nodes-outline.json');
const vocabulaire = JSON.parse(fs.readFileSync(path.join(racine, 'data/vocabulaire-icones.json'), 'utf8'));
const sortie = {};
for (const v of vocabulaire) {
  if (!noeuds[v.nom]) throw new Error(`Icône inconnue : ${v.nom}`);
  sortie[v.nom] = {mots: v.mots, libelle: v.libelle, traits: noeuds[v.nom].filter(([, a]) => a.stroke !== 'none')};
}
fs.writeFileSync(path.join(racine, 'src/icones.json'), JSON.stringify(sortie));
console.log(`✔ ${Object.keys(sortie).length} dessins → src/icones.json`);
