/**
 * Original colouring pages (D-066), drawn for LEON as simple shapes in a
 * 300 × 300 box. Each region can be filled by a tap; outlines stay on top.
 */
type L4 = { en: string; fr: string; es: string; pt: string };
export interface ColoringPage {
  id: string;
  name: L4;
  regions: { id: string; d: string }[];
}
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y} h${w} v${h} h${-w} Z`;

export const COLORING_PAGES: ColoringPage[] = [
  {
    id: 'house',
    name: { en: 'A house in the sun', fr: 'Une maison au soleil', es: 'Una casa al sol', pt: 'Uma casa ao sol' },
    regions: [
      { id: 'sky', d: rect(0, 0, 300, 200) },
      { id: 'ground', d: rect(0, 200, 300, 100) },
      { id: 'sun', d: circle(250, 50, 25) },
      { id: 'wall', d: rect(70, 120, 140, 110) },
      { id: 'roof', d: 'M60 125 L140 55 L220 125 Z' },
      { id: 'door', d: rect(125, 170, 35, 60) },
      { id: 'window-1', d: rect(85, 140, 30, 30) },
      { id: 'window-2', d: rect(175, 140, 30, 30) },
    ],
  },
  {
    id: 'fish',
    name: { en: 'A happy fish', fr: 'Un poisson joyeux', es: 'Un pez feliz', pt: 'Um peixe feliz' },
    regions: [
      { id: 'water', d: rect(0, 0, 300, 300) },
      { id: 'tail', d: 'M222 150 L282 105 L282 195 Z' },
      { id: 'fin', d: 'M125 106 L160 66 L185 108 Z' },
      { id: 'body', d: 'M70 150 a80 50 0 1 0 160 0 a80 50 0 1 0 -160 0 Z' },
      { id: 'stripe', d: 'M150 102 Q165 150 150 198 L170 196 Q185 150 170 104 Z' },
      { id: 'eye', d: circle(105, 140, 9) },
      { id: 'bubble-1', d: circle(50, 80, 10) },
      { id: 'bubble-2', d: circle(35, 45, 7) },
      { id: 'weed', d: 'M240 300 Q225 260 245 230 Q260 260 255 300 Z' },
    ],
  },
  {
    id: 'flower',
    name: { en: 'A big flower', fr: 'Une grande fleur', es: 'Una flor grande', pt: 'Uma flor grande' },
    regions: [
      { id: 'background', d: rect(0, 0, 300, 300) },
      { id: 'stem', d: rect(145, 150, 10, 140) },
      { id: 'leaf', d: 'M155 230 Q200 195 225 228 Q190 252 155 242 Z' },
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ id: `petal-${i + 1}`, d: circle(150 + 42 * Math.round(Math.cos((i * Math.PI) / 3) * 100) / 100, 110 + 42 * Math.round(Math.sin((i * Math.PI) / 3) * 100) / 100, 28) })),
      { id: 'heart', d: circle(150, 110, 24) },
    ],
  },
  {
    id: 'rocket',
    name: { en: 'A rocket', fr: 'Une fusée', es: 'Un cohete', pt: 'Um foguete' },
    regions: [
      { id: 'space', d: rect(0, 0, 300, 300) },
      { id: 'star-1', d: 'M50 50 L56 64 L70 64 L59 73 L63 88 L50 79 L37 88 L41 73 L30 64 L44 64 Z' },
      { id: 'star-2', d: 'M250 230 L254 240 L264 240 L256 246 L259 256 L250 250 L241 256 L244 246 L236 240 L246 240 Z' },
      { id: 'flame', d: 'M122 220 L150 285 L178 220 Z' },
      { id: 'fin-left', d: 'M112 175 L75 240 L114 220 Z' },
      { id: 'fin-right', d: 'M188 175 L225 240 L186 220 Z' },
      { id: 'body', d: 'M150 35 Q205 100 190 222 L110 222 Q95 100 150 35 Z' },
      { id: 'window', d: circle(150, 120, 20) },
    ],
  },
];

export const PALETTE = ['#FF6F61', '#FFB938', '#FFE45C', '#8ED08A', '#5BB06C', '#8FCBF2', '#2F4BB8', '#B57BE0', '#F7A8C9', '#A0522D', '#1F2A56', '#FFFFFF'];
