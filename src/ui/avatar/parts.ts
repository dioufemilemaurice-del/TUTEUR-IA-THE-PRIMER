/**
 * LEON Identity — modular avatar catalogue.
 *
 * Every option is drawn on the same skeleton (head centre 100,92; shoulders at
 * y≈170), so any combination stays coherent. Palettes were chosen so that
 * hair, skin and outfit colours never collide in value (tested by eye on all
 * combinations of the first three of each list; see docs/AVATAR_SYSTEM.md).
 */

export const SKIN_TONES = [
  { base: '#FFE1C8', shade: '#F2C3A0', label: 'Peach' },
  { base: '#F5C9A2', shade: '#E2A97E', label: 'Sand' },
  { base: '#E0A479', shade: '#C9875C', label: 'Honey' },
  { base: '#BF7E55', shade: '#A26541', label: 'Caramel' },
  { base: '#8C5A3B', shade: '#74472D', label: 'Cocoa' },
  { base: '#5E3B27', shade: '#4A2D1D', label: 'Ebony' },
  { base: '#FFD2C2', shade: '#F0B39F', label: 'Rose' },
  { base: '#C99B6D', shade: '#AE7F53', label: 'Olive' },
] as const;

export const HAIR_COLORS = [
  { base: '#2B1E16', shine: '#4A372B', label: 'Night' },
  { base: '#6B4228', shine: '#8A5A3A', label: 'Chestnut' },
  { base: '#C0662C', shine: '#DB8549', label: 'Copper' },
  { base: '#E9B54C', shine: '#F7D27C', label: 'Sunny' },
  { base: '#C7CCD8', shine: '#E6E9F0', label: 'Silver' },
  { base: '#3D57C8', shine: '#6079E0', label: 'Ocean' },
  { base: '#F27BB0', shine: '#F9A6CB', label: 'Bubblegum' },
  { base: '#3FB28F', shine: '#6FD0B0', label: 'Mint' },
  { base: '#8A63D2', shine: '#A98AE4', label: 'Grape' },
] as const;

export const HAIR_STYLES = ['Curly cloud', 'Short crop', 'Top bun', 'Long waves', 'Twin puffs', 'Buzz cut', 'Ponytail', 'Spiky'] as const;
export const OUTFITS = ['Star tee', 'Overalls', 'Cardigan', 'Hoodie', 'Stripes', 'Hero cape'] as const;
export const OUTFIT_COLORS = [
  { base: '#FFB938', shade: '#E89A16', label: 'Marigold' },
  { base: '#2F4BB8', shade: '#22388C', label: 'Indigo' },
  { base: '#FF6F61', shade: '#E2513F', label: 'Coral' },
  { base: '#4FA865', shade: '#3B8A50', label: 'Meadow' },
  { base: '#7B5CC4', shade: '#5F44A3', label: 'Plum' },
  { base: '#2BA7B8', shade: '#1E8796', label: 'Lagoon' },
  { base: '#4DB3F0', shade: '#2E93D1', label: 'Sky' },
  { base: '#D6457A', shade: '#B3305F', label: 'Berry' },
] as const;
export const ACCESSORIES = ['None', 'Round glasses', 'Flower', 'Headband', 'Bow tie', 'Star earrings', 'Freckles', 'Heart glasses'] as const;
/** Hats sit on top of any hairstyle. Index 0 = no hat. */
export const HATS = ['None', 'Cap', 'Crown', 'Beanie', 'Wizard hat', 'Headphones', 'Flower crown', 'Explorer hat'] as const;
export const EYES = ['Round', 'Lashes', 'Sparkly', 'Sleepy'] as const;

export const VOICES = [
  { id: 'warm', label: 'Warm', pitch: 1.0, rate: 0.9 },
  { id: 'bright', label: 'Bright', pitch: 1.2, rate: 0.95 },
  { id: 'calm', label: 'Calm', pitch: 0.9, rate: 0.82 },
] as const;

export type Pose = 'idle' | 'listen' | 'talk' | 'think' | 'point' | 'encourage' | 'celebrate' | 'oops' | 'wave';
