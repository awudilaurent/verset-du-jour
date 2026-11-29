// Rend le logo (800×800) et la bannière YouTube (2048×1152) dans out/marque/
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const dossier = path.join(racine, 'out', 'marque');
fs.mkdirSync(dossier, {recursive: true});
const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
for (const [id, fichier] of [['Logo', 'logo-verset-du-jour.png'], ['Banniere', 'banniere-verset-du-jour.png']]) {
  const composition = await selectComposition({serveUrl, id});
  await renderStill({composition, serveUrl, output: path.join(dossier, fichier), imageFormat: 'png'});
  console.log(`✔ ${path.join(dossier, fichier)}`);
}
