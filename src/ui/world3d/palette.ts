/**
 * The 3D world palette (docs/ART_BIBLE.md §3D). Warm, sunlit, soft: a
 * picture-book countryside. Screens keep using ui/theme.ts; only world
 * materials take their colours from here.
 */
export const P = {
  grass: '#8CCB6E',
  grassDeep: '#6FB35A',
  meadowWarm: '#A8D57A',
  forest: '#5E9E55',
  flowers: '#B7D97C',
  hills: '#9FAE8A',
  rockTop: '#B9B3A6',
  sand: '#EBD9A6',
  village: '#9CCF77',
  plaza: '#E7D2A8',
  water: '#5FB8D9',
  waterDeep: '#3E93BE',
  trunk: '#8A5A3B',
  leaf: '#5DAF5A',
  leafLight: '#79C463',
  pine: '#3F8A5A',
  apple: '#E5483B',
  rock: '#A7A29A',
  wall: '#F6EBD9',
  wallWarm: '#F3D9B5',
  roof: '#D2574A',
  roofBlue: '#4E78B8',
  roofGreen: '#4F9A6B',
  wood: '#B57A4C',
  woodDark: '#7E5136',
  barn: '#C9493E',
  metal: '#8E98A8',
  rail: '#6E5A4A',
  gold: '#FFC24B',
  cream: '#FFF6E6',
  ink: '#2B2F45',
  white: '#FFFFFF',
  wheat: '#E9C25A',
  soil: '#9A6B45',
  stone: '#C7C2B8',
  glass: '#BFE3F2',
  glow: '#FFE08A',
};

export const BIOME_COLOR: Record<string, string> = {
  meadow: P.grass,
  forest: P.forest,
  flowers: P.flowers,
  hills: P.hills,
  beach: P.sand,
  village: P.village,
  water: P.sand,
};
