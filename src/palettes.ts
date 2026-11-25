export type Palette = {
  fond1: string; // couleur centrale du dégradé
  fond2: string; // couleur des bords
  accent: string; // mot-clé, particules, lueur
  texte: string;
};

export const PALETTES: Record<string, Palette> = {
  aube: {fond1: '#5b2a4a', fond2: '#1a0f1f', accent: '#ffb37a', texte: '#fff6ee'},
  nuit: {fond1: '#1d2f5c', fond2: '#070b18', accent: '#9cc7ff', texte: '#f2f6ff'},
  mer: {fond1: '#0f4c5c', fond2: '#04161c', accent: '#7fe3d8', texte: '#effcfb'},
  foret: {fond1: '#24492f', fond2: '#08140b', accent: '#c6e98a', texte: '#f4fbef'},
  or: {fond1: '#4a3410', fond2: '#120c04', accent: '#ffd76a', texte: '#fffaf0'},
};

export const getPalette = (nom: string): Palette => PALETTES[nom] ?? PALETTES.nuit;
