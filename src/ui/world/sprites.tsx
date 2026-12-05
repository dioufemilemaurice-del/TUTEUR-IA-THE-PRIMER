// Pure drawings, also walked outside React to print them (ui/world/spriteSvg): kept free of compiler-added hooks.
'use no memo';

import React from 'react';
import { COLORING_PAGES } from '@/core/media/coloring';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';

/**
 * Living World sprites (docs/ART_BIBLE.md). Original vector art in the Sunlit
 * Storybook style: soft rounded shapes, warm light from the top left, one
 * flat shadow, a thin ink outline at low opacity. Every sprite is drawn in a
 * 100×100 box standing on the ground at y = 92, so any sprite fits any tile.
 */

// Illustration palette (the art bible's world palette; screens use ui/theme.ts).
export const P = {
  ink: '#1F2A56',
  shadow: 'rgba(31,42,86,0.16)',
  leaf: '#5BB06C',
  leafLight: '#8ED08A',
  leafDark: '#3F8F55',
  bark: '#A0683B',
  barkDark: '#7A4A26',
  wood: '#D9A066',
  woodDark: '#B37A43',
  apple: '#FF6F61',
  appleDark: '#E2513F',
  sun: '#FFB938',
  sunDeep: '#F29A12',
  petal: '#FF8FB1',
  petalDeep: '#E5698F',
  sky: '#8FCBF2',
  water: '#5BA9E0',
  paper: '#FFFFFF',
  cream: '#FFF3D6',
  stone: '#C9CFE3',
  stoneDark: '#9AA3C3',
  carrot: '#FF9A3C',
  violet: '#8C6FE0',
  dino: '#6CC4A1',
  dinoDark: '#3F9C7B',
  soil: '#9C6B45',
} as const;

const O = { stroke: P.ink, strokeOpacity: 0.35, strokeWidth: 2, strokeLinejoin: 'round' as const };
const Shadow = ({ w = 60 }: { w?: number }) => <Ellipse cx={50} cy={92} rx={w / 2} ry={6} fill={P.shadow} />;

function Tree({ stage, fruit }: { stage: number; fruit: boolean }) {
  if (stage <= 0) return (<G><Shadow w={30} /><Path d="M50 92 V78" stroke={P.leafDark} strokeWidth={4} strokeLinecap="round" /><Ellipse cx={44} cy={76} rx={7} ry={4} fill={P.leafLight} {...O} /><Ellipse cx={57} cy={74} rx={7} ry={4} fill={P.leaf} {...O} /></G>);
  const s = stage === 1 ? 0.55 : stage === 2 ? 0.8 : 1;
  return (
    <G>
      <Shadow w={60 * s + 10} />
      <G transform={`translate(${50 - 50 * s} ${92 - 92 * s}) scale(${s})`}>
        <Path d="M45 92 L47 58 L53 58 L55 92 Z" fill={P.bark} {...O} />
        <Circle cx={50} cy={42} r={30} fill={P.leaf} {...O} />
        <Circle cx={38} cy={34} r={14} fill={P.leafLight} />
        {fruit && stage >= 3 && [[34, 46], [52, 30], [64, 48], [44, 58], [60, 62]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={5.5} fill={P.apple} {...O} strokeWidth={1.4} />)}
      </G>
    </G>
  );
}

function FlowerPlant({ stage }: { stage: number }) {
  const n = stage >= 2 ? 3 : stage === 1 ? 2 : 0;
  return (
    <G>
      <Shadow w={40} />
      <Ellipse cx={50} cy={90} rx={18} ry={5} fill={P.soil} />
      {[34, 50, 66].slice(0, Math.max(1, n)).map((x, i) => (
        <G key={i}>
          <Path d={`M${x} 90 Q${x - 3} ${74} ${x} ${n ? 62 : 80}`} stroke={P.leafDark} strokeWidth={3} fill="none" />
          <Ellipse cx={x + 5} cy={80} rx={5} ry={2.5} fill={P.leaf} />
          {n > 0 && [0, 72, 144, 216, 288].map((a) => <Circle key={a} cx={x + 6 * Math.cos((a * Math.PI) / 180)} cy={60 + 6 * Math.sin((a * Math.PI) / 180)} r={4.5} fill={i === 1 ? P.sun : P.petal} />)}
          {n > 0 && <Circle cx={x} cy={60} r={3.5} fill={i === 1 ? P.apple : P.sun} />}
        </G>
      ))}
    </G>
  );
}

function CarrotPlant({ stage }: { stage: number }) {
  return (
    <G>
      <Shadow w={50} />
      <Ellipse cx={50} cy={88} rx={26} ry={7} fill={P.soil} />
      {[34, 50, 66].map((x) => (
        <G key={x}>
          {stage >= 2 && <Path d={`M${x - 4} 86 L${x + 4} 86 L${x} 94 Z`} fill={P.carrot} />}
          <Path d={`M${x} 86 L${x - 6} ${stage >= 1 ? 66 : 76} M${x} 86 L${x} ${stage >= 1 ? 62 : 74} M${x} 86 L${x + 6} ${stage >= 1 ? 66 : 76}`} stroke={P.leaf} strokeWidth={4} strokeLinecap="round" />
        </G>
      ))}
    </G>
  );
}

const Apple = () => (<G><Shadow w={30} /><Circle cx={50} cy={74} r={16} fill={P.apple} {...O} /><Circle cx={44} cy={68} r={4} fill={P.paper} opacity={0.5} /><Path d="M50 58 Q52 50 56 48" stroke={P.barkDark} strokeWidth={3} fill="none" /><Ellipse cx={58} cy={54} rx={6} ry={3} fill={P.leaf} /></G>);
const Carrot = () => (<G><Shadow w={30} /><Path d="M40 62 L60 62 L50 92 Z" fill={P.carrot} {...O} /><Path d="M50 62 L44 48 M50 62 L50 46 M50 62 L56 48" stroke={P.leaf} strokeWidth={4} strokeLinecap="round" /></G>);
const Flower = () => (<G><Shadow w={24} /><Path d="M50 92 V64" stroke={P.leafDark} strokeWidth={3} />{[0, 72, 144, 216, 288].map((a) => <Circle key={a} cx={50 + 9 * Math.cos((a * Math.PI) / 180)} cy={58 + 9 * Math.sin((a * Math.PI) / 180)} r={7} fill={P.petal} {...O} strokeWidth={1.2} />)}<Circle cx={50} cy={58} r={6} fill={P.sun} /></G>);
const Seed = () => (<G><Shadow w={30} /><Rect x={34} y={58} width={32} height={32} rx={6} fill={P.cream} {...O} /><Circle cx={50} cy={72} r={7} fill={P.leaf} /><Path d="M50 65 Q54 60 58 62" stroke={P.leafDark} strokeWidth={2} fill="none" /></G>);

function Basket({ full }: { full: number }) {
  return (
    <G>
      <Shadow w={60} />
      {full > 0 && [36, 50, 64, 43, 57].slice(0, Math.min(5, full)).map((x, i) => <Circle key={i} cx={x} cy={i > 2 ? 56 : 62} r={7} fill={P.apple} {...O} strokeWidth={1.2} />)}
      <Path d="M22 64 L78 64 L70 92 L30 92 Z" fill={P.wood} {...O} />
      <Path d="M26 74 H74 M28 83 H72" stroke={P.woodDark} strokeWidth={2} />
      <Path d="M30 64 Q50 34 70 64" stroke={P.woodDark} strokeWidth={4} fill="none" />
    </G>
  );
}

function Sign({ label }: { label?: string }) {
  return (
    <G>
      <Shadow w={40} />
      <Rect x={47} y={56} width={6} height={36} fill={P.barkDark} />
      <Rect x={18} y={34} width={64} height={28} rx={6} fill={P.wood} {...O} />
      {label ? <SvgText x={50} y={54} fontSize={label.length > 7 ? 10 : 14} fontWeight="bold" fill={P.ink} textAnchor="middle">{label}</SvgText> : <Path d="M28 48 H72" stroke={P.woodDark} strokeWidth={3} strokeDasharray="4 4" />}
    </G>
  );
}

const Wood = () => (<G><Shadow w={56} /><Rect x={22} y={72} width={56} height={10} rx={3} fill={P.wood} {...O} /><Rect x={26} y={62} width={56} height={10} rx={3} fill={P.wood} {...O} /><Circle cx={30} cy={77} r={2} fill={P.woodDark} /></G>);
const WoodPile = () => (<G><Shadow w={80} />{[[18, 76], [42, 76], [66, 76], [30, 58], [54, 58], [42, 40]].map(([x, y], i) => (<G key={i}><Circle cx={x! + 8} cy={y! + 8} r={11} fill={P.wood} {...O} /><Circle cx={x! + 8} cy={y! + 8} r={5} fill="none" stroke={P.woodDark} strokeWidth={2} /></G>))}</G>);
const Workbench = () => (<G><Shadow w={84} /><Rect x={12} y={52} width={76} height={12} rx={3} fill={P.wood} {...O} /><Rect x={18} y={64} width={7} height={28} fill={P.woodDark} /><Rect x={75} y={64} width={7} height={28} fill={P.woodDark} /><Rect x={30} y={40} width={22} height={8} rx={2} fill={P.stoneDark} /><Rect x={50} y={36} width={4} height={16} fill={P.barkDark} /></G>);
const Bench = () => (<G><Shadow w={70} /><Rect x={16} y={58} width={68} height={10} rx={3} fill={P.wood} {...O} /><Rect x={16} y={42} width={68} height={8} rx={3} fill={P.wood} {...O} /><Rect x={22} y={68} width={6} height={24} fill={P.woodDark} /><Rect x={72} y={68} width={6} height={24} fill={P.woodDark} /></G>);
const Fence = () => (<G><Shadow w={76} />{[18, 38, 58, 78].map((x) => <Path key={x} d={`M${x - 6} 92 V58 L${x} 50 L${x + 6} 58 V92 Z`} fill={P.cream} {...O} />)}<Rect x={10} y={66} width={80} height={6} fill={P.wood} /><Rect x={10} y={80} width={80} height={6} fill={P.wood} /></G>);
const Birdhouse = () => (<G><Shadow w={30} /><Rect x={47} y={60} width={6} height={32} fill={P.barkDark} /><Rect x={32} y={34} width={36} height={30} rx={3} fill={P.wood} {...O} /><Path d="M26 38 L50 18 L74 38 Z" fill={P.apple} {...O} /><Circle cx={50} cy={48} r={6} fill={P.ink} opacity={0.7} /></G>);
const Jam = () => (<G><Shadow w={36} /><Rect x={34} y={58} width={32} height={34} rx={6} fill={P.apple} {...O} /><Rect x={32} y={52} width={36} height={9} rx={3} fill={P.cream} {...O} /><Rect x={40} y={68} width={20} height={12} rx={2} fill={P.paper} opacity={0.85} /></G>);
const Bouquet = () => (<G><Shadow w={30} /><Path d="M40 92 L50 64 L60 92 Z" fill={P.leaf} {...O} />{[[42, 54], [58, 54], [50, 46]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={8} fill={i === 2 ? P.sun : P.petal} {...O} strokeWidth={1.2} />)}</G>);
const Wheel = () => (<G><Shadow w={40} /><Circle cx={50} cy={70} r={20} fill={P.wood} {...O} /><Circle cx={50} cy={70} r={14} fill="none" stroke={P.woodDark} strokeWidth={3} /><Path d="M50 56 V84 M36 70 H64" stroke={P.woodDark} strokeWidth={3} /><Circle cx={50} cy={70} r={4} fill={P.barkDark} /></G>);
const Cart = () => (<G><Shadow w={84} /><Path d="M12 50 L88 50 L82 76 L18 76 Z" fill={P.wood} {...O} /><Path d="M18 60 H82" stroke={P.woodDark} strokeWidth={2} /><Circle cx={30} cy={80} r={11} fill={P.woodDark} {...O} /><Circle cx={70} cy={80} r={11} fill={P.woodDark} {...O} /><Path d="M88 52 L98 44" stroke={P.barkDark} strokeWidth={4} strokeLinecap="round" /></G>);
const Crate = () => (<G><Shadow w={56} /><Rect x={24} y={56} width={52} height={36} rx={3} fill={P.wood} {...O} /><Path d="M24 56 L76 92 M76 56 L24 92" stroke={P.woodDark} strokeWidth={3} /></G>);
const Shelf = () => (<G><Shadow w={84} /><Rect x={14} y={14} width={72} height={78} rx={4} fill={P.barkDark} {...O} />{[38, 62, 86].map((y) => <Rect key={y} x={18} y={y - 3} width={64} height={4} fill={P.wood} />)}{[22, 30, 38, 46].map((x, i) => <Rect key={x} x={x} y={18} width={7} height={16} rx={1} fill={[P.apple, P.sky, P.sun, P.leaf][i]} />)}</G>);
const Book = () => (<G><Shadow w={44} /><Path d="M26 66 L50 72 L74 66 L74 88 L50 92 L26 88 Z" fill={P.paper} {...O} /><Path d="M26 62 L50 68 L74 62 L74 66 L50 72 L26 66 Z" fill={P.sky} {...O} /><Path d="M50 72 V92" stroke={P.ink} strokeOpacity={0.3} strokeWidth={2} /></G>);
const Boat = () => (<G><Ellipse cx={50} cy={90} rx={44} ry={6} fill={P.water} opacity={0.6} /><Path d="M8 70 L92 70 L80 90 L20 90 Z" fill={P.apple} {...O} /><Path d="M50 70 V18" stroke={P.barkDark} strokeWidth={4} /><Path d="M52 20 L84 62 L52 62 Z" fill={P.paper} {...O} /><Path d="M48 28 L22 62 L48 62 Z" fill={P.cream} {...O} /></G>);
const Dino = () => (<G><Shadow w={66} /><Path d="M18 80 Q20 56 44 56 Q60 56 66 44 Q70 30 82 32 Q92 36 86 46 Q80 54 76 62 Q74 82 60 86 L30 86 Q12 90 6 76 Q14 80 18 80 Z" fill={P.dino} {...O} /><Circle cx={82} cy={38} r={2.5} fill={P.ink} />{[36, 48, 58].map((x) => <Path key={x} d={`M${x - 5} 57 L${x} 48 L${x + 5} 57`} fill={P.sun} />)}<Rect x={30} y={80} width={8} height={12} rx={3} fill={P.dinoDark} /><Rect x={54} y={80} width={8} height={12} rx={3} fill={P.dinoDark} /></G>);
const DinoEgg = () => (<G><Shadow w={34} /><Ellipse cx={50} cy={72} rx={15} ry={20} fill={P.cream} {...O} /><Circle cx={44} cy={66} r={3} fill={P.dino} /><Circle cx={56} cy={76} r={4} fill={P.dino} /><Circle cx={50} cy={84} r={2.5} fill={P.dino} /></G>);
const Tower = () => (<G><Shadow w={44} /><Rect x={32} y={38} width={36} height={54} fill={P.stone} {...O} />{[32, 44, 56].map((x) => <Rect key={x} x={x} y={28} width={10} height={12} fill={P.stone} {...O} />)}<Path d="M44 92 V76 Q50 68 56 76 V92 Z" fill={P.barkDark} /><Rect x={46} y={50} width={8} height={10} rx={4} fill={P.ink} opacity={0.6} /></G>);
const Flag = () => (<G><Shadow w={24} /><Path d="M40 92 V22" stroke={P.barkDark} strokeWidth={4} strokeLinecap="round" /><Path d="M42 24 Q60 18 76 28 Q60 36 42 40 Z" fill={P.violet} {...O} /><Circle cx={40} cy={20} r={3.5} fill={P.sun} /></G>);
const RocketPart = () => (<G><Shadow w={40} /><Rect x={36} y={50} width={28} height={40} rx={8} fill={P.stone} {...O} /><Circle cx={50} cy={66} r={7} fill={P.sky} {...O} /><Rect x={36} y={84} width={28} height={6} fill={P.apple} /></G>);
const Rocket = () => (<G><Shadow w={50} /><Path d="M50 8 Q70 30 66 74 L34 74 Q30 30 50 8 Z" fill={P.paper} {...O} /><Path d="M50 8 Q60 18 64 30 L36 30 Q40 18 50 8 Z" fill={P.apple} /><Circle cx={50} cy={46} r={8} fill={P.sky} {...O} /><Path d="M34 58 L20 80 L34 74 Z M66 58 L80 80 L66 74 Z" fill={P.apple} {...O} /><Path d="M42 76 Q50 94 58 76 Z" fill={P.sun} /></G>);
const Star = () => (<G><Shadow w={30} /><Polygon points="50,52 55,66 70,66 58,75 62,90 50,81 38,90 42,75 30,66 45,66" fill={P.sun} {...O} /></G>);
const Shell = () => (<G><Shadow w={34} /><Path d="M32 88 Q50 50 68 88 Z" fill={P.petal} {...O} />{[40, 50, 60].map((x) => <Path key={x} d={`M50 62 L${x} 88`} stroke={P.petalDeep} strokeWidth={2} />)}</G>);
const FishToy = () => (<G><Shadow w={50} /><Ellipse cx={46} cy={74} rx={22} ry={12} fill={P.sky} {...O} /><Path d="M66 74 L82 62 L82 86 Z" fill={P.water} {...O} /><Circle cx={36} cy={71} r={2.5} fill={P.ink} /><Path d="M44 66 Q48 74 44 82" stroke={P.water} strokeWidth={2} fill="none" /></G>);

// ── Territories (v0.12) ─────────────────────────────────────────────────────
const ToyChest = ({ full }: { full: number }) => (<G><Shadow w={76} /><Rect x={14} y={50} width={72} height={42} rx={6} fill={P.wood} {...O} /><Path d="M14 58 Q50 30 86 58 Z" fill={P.woodDark} {...O} />{full > 0 && <Circle cx={36} cy={48} r={6} fill={P.apple} />}{full > 1 && <Rect x={52} y={40} width={12} height={12} rx={2} fill={P.sky} />}<Rect x={44} y={62} width={12} height={10} rx={2} fill={P.sun} {...O} /><Path d="M14 74 H86" stroke={P.woodDark} strokeWidth={2} /></G>);
const Bed = () => (<G><Shadow w={84} /><Rect x={10} y={56} width={80} height={24} rx={6} fill={P.paper} {...O} /><Rect x={10} y={62} width={56} height={18} rx={5} fill={P.sky} {...O} /><Rect x={70} y={52} width={18} height={14} rx={6} fill={P.cream} {...O} /><Rect x={8} y={40} width={8} height={52} rx={3} fill={P.woodDark} /><Rect x={84} y={46} width={8} height={46} rx={3} fill={P.woodDark} /></G>);
const Mat = () => (<G><Ellipse cx={50} cy={82} rx={40} ry={12} fill={P.violet} {...O} /><Ellipse cx={50} cy={82} rx={28} ry={8} fill={P.petal} /><Ellipse cx={50} cy={82} rx={14} ry={4} fill={P.sun} /></G>);
const Lamp = () => (<G><Shadow w={30} /><Rect x={47} y={50} width={6} height={36} fill={P.ink} opacity={0.6} /><Ellipse cx={50} cy={88} rx={14} ry={4} fill={P.ink} opacity={0.6} /><Path d="M32 50 L40 26 L60 26 L68 50 Z" fill={P.sun} {...O} /><Ellipse cx={50} cy={54} rx={16} ry={4} fill={P.cream} opacity={0.8} /></G>);
const Cup = () => (<G><Shadow w={34} /><Path d="M34 62 H62 L58 90 H38 Z" fill={P.sky} {...O} /><Path d="M62 68 Q74 70 70 80 Q66 86 60 84" stroke={P.sky} strokeWidth={5} fill="none" /><Path d="M42 54 Q44 48 42 42 M50 54 Q52 48 50 42" stroke={P.stoneDark} strokeWidth={2} fill="none" /></G>);
const Pot = () => (<G><Shadow w={40} /><Path d="M34 66 H66 L60 92 H40 Z" fill={P.carrot} {...O} /><Rect x={30} y={60} width={40} height={8} rx={3} fill={P.carrot} {...O} /><Path d="M50 60 V40 M50 48 Q40 40 38 30 M50 44 Q60 36 64 28" stroke={P.leafDark} strokeWidth={3} fill="none" /><Circle cx={38} cy={30} r={5} fill={P.petal} /><Circle cx={64} cy={28} r={5} fill={P.sun} /></G>);
function Picture({ drawing }: { drawing?: DrawingLike }) {
  const page = drawing ? COLORING_PAGES.find((p) => p.id === drawing.page) : undefined;
  return (
    <G>
      <Shadow w={56} />
      <Rect x={16} y={20} width={68} height={68} rx={4} fill={P.wood} {...O} />
      <Rect x={22} y={26} width={56} height={56} fill={P.paper} />
      {drawing ? (
        <G transform="translate(22 26) scale(0.18667)">
          {page?.regions.map((r) => <Path key={r.id} d={r.d} fill={drawing.fills[r.id] ?? '#FFFFFF'} stroke={P.ink} strokeWidth={4} />)}
          {drawing.strokes.map((st, i) => <Path key={i} d={st.d} stroke={st.color} strokeWidth={st.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        </G>
      ) : (
        <Path d="M30 74 L44 52 L54 66 L62 58 L72 74 Z" fill={P.leafLight} />
      )}
    </G>
  );
}
const Stall = ({ full }: { full: number }) => (<G><Shadow w={84} /><Rect x={14} y={60} width={72} height={32} rx={3} fill={P.wood} {...O} /><Rect x={18} y={28} width={4} height={34} fill={P.woodDark} /><Rect x={78} y={28} width={4} height={34} fill={P.woodDark} /><Path d="M10 30 L90 30 L84 16 L16 16 Z" fill={P.apple} {...O} />{[22, 38, 54, 70].map((x) => <Rect key={x} x={x} y={16} width={8} height={14} fill={P.paper} opacity={0.9} />)}{[30, 44, 58, 72].slice(0, Math.min(4, full)).map((x, i) => <Circle key={x} cx={x} cy={56} r={6} fill={[P.apple, P.sun, P.carrot, P.leaf][i]} {...O} strokeWidth={1.2} />)}</G>);
const Oven = () => (<G><Shadow w={70} /><Path d="M18 92 V56 Q18 26 50 26 Q82 26 82 56 V92 Z" fill={P.stone} {...O} /><Path d="M34 92 V66 Q34 52 50 52 Q66 52 66 66 V92 Z" fill={P.ink} opacity={0.75} /><Path d="M42 88 Q46 76 50 84 Q54 72 58 88 Z" fill={P.sunDeep} /><Rect x={60} y={10} width={10} height={18} fill={P.stoneDark} {...O} /></G>);
function WheatPlant({ stage }: { stage: number }) {
  const h = stage >= 2 ? 40 : stage === 1 ? 24 : 10;
  return (<G><Shadow w={56} /><Ellipse cx={50} cy={88} rx={28} ry={7} fill={P.soil} />{[30, 40, 50, 60, 70].map((x) => (<G key={x}><Path d={`M${x} 88 V${88 - h}`} stroke={stage >= 2 ? P.sunDeep : P.leaf} strokeWidth={3} />{stage >= 2 && <Ellipse cx={x} cy={88 - h - 6} rx={4} ry={9} fill={P.sun} {...O} strokeWidth={1.2} />}</G>))}</G>);
}
const Wheat = () => (<G><Shadow w={34} />{[42, 50, 58].map((x, i) => (<G key={x}><Path d={`M50 90 L${x} 50`} stroke={P.sunDeep} strokeWidth={3} /><Ellipse cx={x} cy={44} rx={5} ry={11} fill={P.sun} {...O} strokeWidth={1.2} transform={`rotate(${(i - 1) * 12} ${x} 44)`} /></G>))}<Rect x={44} y={70} width={12} height={6} rx={2} fill={P.carrot} /></G>);
const Bread = () => (<G><Shadow w={56} /><Path d="M20 84 Q18 58 50 56 Q82 58 80 84 Z" fill={P.wood} {...O} />{[36, 50, 64].map((x) => <Path key={x} d={`M${x - 5} 66 L${x + 5} 62`} stroke={P.woodDark} strokeWidth={3} strokeLinecap="round" />)}</G>);
const Pie = () => (<G><Shadow w={66} /><Ellipse cx={50} cy={78} rx={32} ry={12} fill={P.woodDark} {...O} /><Ellipse cx={50} cy={74} rx={30} ry={10} fill={P.wood} {...O} />{[38, 50, 62].map((x) => <Path key={x} d={`M${x} 68 L${x + 4} 80`} stroke={P.apple} strokeWidth={3} />)}</G>);
const Soup = () => (<G><Shadow w={56} /><Path d="M22 62 H78 Q78 90 50 90 Q22 90 22 62 Z" fill={P.stone} {...O} /><Ellipse cx={50} cy={62} rx={28} ry={6} fill={P.carrot} {...O} /><Circle cx={42} cy={61} r={3} fill={P.leaf} /><Circle cx={58} cy={62} r={2.5} fill={P.leaf} /><Path d="M40 52 Q42 44 40 38 M56 52 Q58 44 56 38" stroke={P.stoneDark} strokeWidth={2} fill="none" /></G>);
const PineTree = () => (<G><Shadow w={56} /><Rect x={46} y={74} width={8} height={18} fill={P.bark} /><Path d="M50 8 L74 44 L60 44 L80 74 L20 74 L40 44 L26 44 Z" fill={P.leafDark} {...O} /><Path d="M50 8 L62 26 L38 26 Z" fill={P.leaf} />{[[40, 60], [62, 56], [50, 36]].map(([x, y], i) => <Ellipse key={i} cx={x} cy={y} rx={3} ry={4} fill={P.bark} />)}</G>);
const Pinecone = () => (<G><Shadow w={28} /><Ellipse cx={50} cy={72} rx={12} ry={17} fill={P.bark} {...O} />{[60, 68, 76, 84].map((y) => <Path key={y} d={`M40 ${y} Q50 ${y + 5} 60 ${y}`} stroke={P.barkDark} strokeWidth={2} fill="none" />)}</G>);
const BerryBush = () => (<G><Shadow w={76} /><Circle cx={34} cy={68} r={20} fill={P.leaf} {...O} /><Circle cx={62} cy={64} r={24} fill={P.leaf} {...O} /><Circle cx={48} cy={50} r={18} fill={P.leafLight} {...O} />{[[30, 62], [44, 70], [58, 54], [68, 72], [52, 44], [36, 50], [72, 58]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={4} fill={P.violet} />)}</G>);
const Berry = () => (<G><Shadow w={26} />{[[44, 74], [56, 74], [50, 64]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={8} fill={P.violet} {...O} strokeWidth={1.2} />)}<Path d="M50 56 L54 48" stroke={P.leafDark} strokeWidth={3} /></G>);
const Log = () => (<G><Shadow w={80} /><Rect x={14} y={66} width={72} height={22} rx={11} fill={P.bark} {...O} /><Ellipse cx={80} cy={77} rx={8} ry={11} fill={P.wood} {...O} /><Circle cx={80} cy={77} r={4} fill="none" stroke={P.woodDark} strokeWidth={2} /></G>);
function StageFloor({ full }: { full: number }) {
  return (<G><Ellipse cx={50} cy={92} rx={46} ry={6} fill={P.shadow} /><Rect x={6} y={70} width={88} height={20} rx={4} fill={P.woodDark} {...O} /><Rect x={6} y={66} width={88} height={8} rx={3} fill={P.wood} {...O} /><Path d="M4 10 Q20 40 10 66 L4 66 Z M96 10 Q80 40 90 66 L96 66 Z" fill={P.apple} {...O} /><Path d="M4 8 H96" stroke={P.sunDeep} strokeWidth={6} />{full > 0 && [0, 1, 2].slice(0, Math.min(3, full)).map((i) => <Polygon key={i} points={`${30 + i * 20},40 ${33 + i * 20},48 ${41 + i * 20},48 ${35 + i * 20},53 ${37 + i * 20},61 ${30 + i * 20},56 ${23 + i * 20},61 ${25 + i * 20},53 ${19 + i * 20},48 ${27 + i * 20},48`} fill={P.sun} opacity={0.8} />)}</G>);
}
const Drum = () => (<G><Shadow w={50} /><Rect x={28} y={58} width={44} height={30} fill={P.apple} {...O} /><Ellipse cx={50} cy={58} rx={22} ry={7} fill={P.cream} {...O} /><Path d="M28 64 L40 84 L50 64 L60 84 L72 64" stroke={P.sun} strokeWidth={3} fill="none" /><Path d="M64 44 L78 30 M36 44 L24 32" stroke={P.woodDark} strokeWidth={3} strokeLinecap="round" /></G>);
const Hat = () => (<G><Shadow w={56} /><Ellipse cx={50} cy={84} rx={30} ry={7} fill={P.violet} {...O} /><Path d="M34 84 L38 52 Q50 46 62 52 L66 84 Z" fill={P.violet} {...O} /><Rect x={36} y={70} width={28} height={6} fill={P.sun} /><Polygon points="50,58 52,62 56,62 53,65 54,69 50,67 46,69 47,65 44,62 48,62" fill={P.sun} /></G>);
const Puppet = () => (<G><Shadow w={30} /><Rect x={47} y={62} width={6} height={30} fill={P.wood} /><Circle cx={50} cy={44} r={16} fill={P.carrot} {...O} /><Circle cx={44} cy={42} r={2.5} fill={P.ink} /><Circle cx={56} cy={42} r={2.5} fill={P.ink} /><Path d="M44 50 Q50 55 56 50" stroke={P.ink} strokeWidth={2} fill="none" /><Path d="M34 60 L66 60 L60 74 L40 74 Z" fill={P.petal} {...O} /><Circle cx={50} cy={26} r={5} fill={P.sun} /></G>);
const SandPile = () => (<G><Shadow w={80} /><Path d="M10 90 Q30 40 50 42 Q70 40 90 90 Z" fill={P.cream} {...O} /><Path d="M34 64 Q44 58 54 62" stroke={P.wood} strokeWidth={2} fill="none" /><Rect x={64} y={56} width={14} height={16} rx={2} fill={P.sky} {...O} /><Path d="M66 56 Q71 46 76 56" stroke={P.ink} strokeOpacity={0.5} strokeWidth={2} fill="none" /></G>);
const Sand = () => (<G><Shadow w={40} /><Path d="M32 62 H68 L64 90 H36 Z" fill={P.sky} {...O} /><Path d="M32 62 Q50 50 68 62 Z" fill={P.cream} {...O} /><Path d="M34 62 Q50 36 66 62" stroke={P.ink} strokeOpacity={0.5} strokeWidth={2} fill="none" /></G>);
const Sandcastle = () => (<G><Shadow w={76} /><Rect x={18} y={58} width={64} height={34} fill={P.cream} {...O} />{[18, 34, 50, 66].map((x) => <Rect key={x} x={x} y={50} width={10} height={10} fill={P.cream} {...O} />)}<Rect x={38} y={30} width={24} height={30} fill={P.cream} {...O} /><Path d="M46 92 V78 Q50 72 54 78 V92 Z" fill={P.wood} /><Path d="M50 30 V14" stroke={P.barkDark} strokeWidth={2} /><Path d="M50 14 L62 18 L50 22 Z" fill={P.apple} /></G>);
function SandDrawing({ label }: { label?: string }) {
  const L = { stroke: P.woodDark, strokeWidth: 4, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, opacity: 0.8 };
  return (
    <G>
      <Ellipse cx={50} cy={78} rx={40} ry={14} fill={P.cream} opacity={0.7} />
      {label === 'circle' && <Ellipse cx={50} cy={78} rx={20} ry={9} {...L} />}
      {label === 'square' && <Polygon points="50,66 72,78 50,90 28,78" {...L} />}
      {label === 'triangle' && <Polygon points="50,66 70,88 30,88" {...L} />}
      {label === 'star' && <Polygon points="50,64 54,74 66,74 56,80 60,90 50,84 40,90 44,80 34,74 46,74" {...L} />}
      {label === 'heart' && <Path d="M50 90 L32 76 Q28 66 38 66 Q46 66 50 72 Q54 66 62 66 Q72 66 68 76 Z" {...L} />}
      {label === 'wave' && <Path d="M22 80 Q30 70 38 80 T54 80 T70 80 T80 78" {...L} />}
    </G>
  );
}
const Trophy = () => (<G><Shadow w={44} /><Rect x={38} y={80} width={24} height={10} rx={2} fill={P.woodDark} {...O} /><Rect x={46} y={66} width={8} height={16} fill={P.sunDeep} /><Path d="M30 30 H70 Q70 66 50 68 Q30 66 30 30 Z" fill={P.sun} {...O} /><Path d="M30 36 Q18 36 20 46 Q22 54 32 52 M70 36 Q82 36 80 46 Q78 54 68 52" stroke={P.sunDeep} strokeWidth={4} fill="none" /><Polygon points="50,36 53,44 61,44 55,49 57,57 50,52 43,57 45,49 39,44 47,44" fill={P.paper} /></G>);
const Planet = () => (<G><Shadow w={44} /><Circle cx={50} cy={66} r={18} fill={P.violet} {...O} /><Ellipse cx={50} cy={66} rx={30} ry={7} fill="none" stroke={P.sun} strokeWidth={3} /><Circle cx={44} cy={60} r={4} fill={P.petal} opacity={0.7} /></G>);

export interface DrawingLike {
  page: string;
  fills: Record<string, string>;
  strokes: { color: string; width: number; d: string }[];
}

export interface SpriteProps {
  sprite: string;
  stage?: number;
  fruit?: boolean;
  label?: string;
  full?: number;
  /** A framed drawing's content (the child's own drawing). */
  drawing?: DrawingLike;
}

/** The drawing for one sprite id, inside a 100×100 box. */
export function SpriteArt({ sprite, stage = 3, fruit = true, label, full = 0, drawing }: SpriteProps) {
  switch (sprite) {
    case 'apple-tree': return <Tree stage={stage} fruit={fruit} />;
    case 'flower-plant': return <FlowerPlant stage={stage} />;
    case 'carrot-plant': return <CarrotPlant stage={stage} />;
    case 'apple': return <Apple />;
    case 'carrot': return <Carrot />;
    case 'flower': return <Flower />;
    case 'seed': return <Seed />;
    case 'basket': return <Basket full={full} />;
    case 'sign': return <Sign label={label} />;
    case 'wood': return <Wood />;
    case 'wood-pile': return <WoodPile />;
    case 'workbench': return <Workbench />;
    case 'bench': return <Bench />;
    case 'fence': return <Fence />;
    case 'birdhouse': return <Birdhouse />;
    case 'jam': return <Jam />;
    case 'bouquet': return <Bouquet />;
    case 'wheel': return <Wheel />;
    case 'cart': return <Cart />;
    case 'crate': return <Crate />;
    case 'shelf': return <Shelf />;
    case 'book': return <Book />;
    case 'boat': return <Boat />;
    case 'dino': return <Dino />;
    case 'dino-egg': return <DinoEgg />;
    case 'tower': return <Tower />;
    case 'flag': return <Flag />;
    case 'rocket-part': return <RocketPart />;
    case 'rocket': return <Rocket />;
    case 'star': return <Star />;
    case 'shell': return <Shell />;
    case 'fish-toy': return <FishToy />;
    case 'toy-chest': return <ToyChest full={full} />;
    case 'bed': return <Bed />;
    case 'mat': return <Mat />;
    case 'lamp': return <Lamp />;
    case 'cup': return <Cup />;
    case 'pot': return <Pot />;
    case 'picture': return <Picture drawing={drawing} />;
    case 'stall': return <Stall full={full} />;
    case 'oven': return <Oven />;
    case 'wheat-plant': return <WheatPlant stage={stage} />;
    case 'wheat': return <Wheat />;
    case 'bread': return <Bread />;
    case 'pie': return <Pie />;
    case 'soup': return <Soup />;
    case 'pine-tree': return <PineTree />;
    case 'pinecone': return <Pinecone />;
    case 'berry-bush': return <BerryBush />;
    case 'berry': return <Berry />;
    case 'log': return <Log />;
    case 'stage-floor': return <StageFloor full={full} />;
    case 'drum': return <Drum />;
    case 'hat': return <Hat />;
    case 'puppet': return <Puppet />;
    case 'sand-pile': return <SandPile />;
    case 'sand': return <Sand />;
    case 'sandcastle': return <Sandcastle />;
    case 'sand-drawing': return <SandDrawing label={label} />;
    case 'planet': return <Planet />;
    case 'trophy': return <Trophy />;
    default: return <Star />;
  }
}

/** A standalone sprite icon (basket bar, recipe cards, mission cards). */
export function SpriteIcon({ size = 48, ...p }: SpriteProps & { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SpriteArt {...p} />
    </Svg>
  );
}

/** The island friends who ask for help (original characters). */
export function FriendArt({ id, size = 64 }: { id: 'pip' | 'nora' | 'tiko' | 'mira' | 'bao' | 'oki' | 'kai'; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Ellipse cx={50} cy={94} rx={30} ry={5} fill={P.shadow} />
      {id === 'pip' && (
        <G>
          {/* Pip, a hedgehog baker: spiky round back, apron, flour-white hat */}
          {Array.from({ length: 9 }, (_, i) => <Path key={i} d={`M${22 + i * 7} 58 L${25 + i * 7} 34 L${30 + i * 7} 58 Z`} fill={P.barkDark} />)}
          <Ellipse cx={50} cy={66} rx={30} ry={26} fill={P.bark} {...O} />
          <Ellipse cx={58} cy={70} rx={18} ry={18} fill={P.cream} />
          <Circle cx={56} cy={60} r={3} fill={P.ink} /><Circle cx={68} cy={60} r={3} fill={P.ink} /><Circle cx={74} cy={68} r={4} fill={P.ink} />
          <Rect x={44} y={74} width={26} height={18} rx={4} fill={P.paper} {...O} />
          <Rect x={50} y={16} width={22} height={16} rx={8} fill={P.paper} {...O} />
        </G>
      )}
      {id === 'nora' && (
        <G>
          {/* Nora, a heron captain: long legs, long beak, captain cap */}
          <Path d="M44 92 V70 M56 92 V70" stroke={P.sunDeep} strokeWidth={3} />
          <Ellipse cx={50} cy={60} rx={20} ry={14} fill={P.stone} {...O} />
          <Path d="M58 52 Q64 34 56 26" stroke={P.stone} strokeWidth={9} fill="none" strokeLinecap="round" />
          <Circle cx={56} cy={24} r={9} fill={P.stone} {...O} />
          <Path d="M63 24 L90 28 L63 28 Z" fill={P.sun} {...O} />
          <Circle cx={58} cy={22} r={2} fill={P.ink} />
          <Path d="M46 16 Q56 8 66 16 Z" fill={P.ink} /><Rect x={44} y={15} width={24} height={3} fill={P.sun} />
        </G>
      )}
      {id === 'tiko' && (
        <G>
          {/* Tiko, a small round robot builder with an antenna and a spanner */}
          <Rect x={30} y={44} width={40} height={40} rx={12} fill={P.sky} {...O} />
          <Rect x={34} y={18} width={32} height={26} rx={10} fill={P.paper} {...O} />
          <Circle cx={44} cy={30} r={4} fill={P.ink} /><Circle cx={56} cy={30} r={4} fill={P.ink} />
          <Path d="M50 18 V8" stroke={P.ink} strokeWidth={2} /><Circle cx={50} cy={7} r={3} fill={P.apple} />
          <Rect x={38} y={84} width={8} height={8} rx={2} fill={P.stoneDark} /><Rect x={54} y={84} width={8} height={8} rx={2} fill={P.stoneDark} />
          <Circle cx={50} cy={62} r={6} fill={P.sun} />
        </G>
      )}
      {id === 'mira' && (
        <G>
          {/* Mira, a mole librarian with round glasses and a book */}
          <Ellipse cx={50} cy={62} rx={26} ry={30} fill={P.violet} {...O} />
          <Ellipse cx={50} cy={52} rx={12} ry={9} fill={P.petal} />
          <Circle cx={40} cy={42} r={7} fill="none" stroke={P.ink} strokeWidth={2} /><Circle cx={60} cy={42} r={7} fill="none" stroke={P.ink} strokeWidth={2} />
          <Circle cx={40} cy={42} r={2} fill={P.ink} /><Circle cx={60} cy={42} r={2} fill={P.ink} />
          <Rect x={36} y={66} width={28} height={20} rx={2} fill={P.apple} {...O} />
        </G>
      )}
      {id === 'bao' && (
        <G>
          {/* Bao, a frog grocer: wide smile, big eyes on top, striped shop apron */}
          <Ellipse cx={50} cy={66} rx={30} ry={24} fill={P.leaf} {...O} />
          <Circle cx={36} cy={42} r={10} fill={P.leaf} {...O} /><Circle cx={64} cy={42} r={10} fill={P.leaf} {...O} />
          <Circle cx={36} cy={41} r={5} fill={P.paper} /><Circle cx={64} cy={41} r={5} fill={P.paper} />
          <Circle cx={37} cy={42} r={2.5} fill={P.ink} /><Circle cx={65} cy={42} r={2.5} fill={P.ink} />
          <Path d="M34 58 Q50 70 66 58" stroke={P.ink} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          <Path d="M32 72 H68 L64 90 H36 Z" fill={P.paper} {...O} />
          {[38, 46, 54, 62].map((x) => <Path key={x} d={`M${x} 72 V90`} stroke={P.apple} strokeWidth={3} />)}
        </G>
      )}
      {id === 'oki' && (
        <G>
          {/* Oki, an owl ranger: round body, ear tufts, big eyes, a ranger scarf */}
          <Ellipse cx={50} cy={60} rx={26} ry={30} fill={P.bark} {...O} />
          <Path d="M28 36 L32 20 L40 32 Z M72 36 L68 20 L60 32 Z" fill={P.bark} {...O} />
          <Ellipse cx={50} cy={70} rx={16} ry={18} fill={P.cream} />
          <Circle cx={40} cy={44} r={9} fill={P.paper} {...O} /><Circle cx={60} cy={44} r={9} fill={P.paper} {...O} />
          <Circle cx={40} cy={44} r={4} fill={P.ink} /><Circle cx={60} cy={44} r={4} fill={P.ink} />
          <Path d="M47 52 L50 58 L53 52 Z" fill={P.sunDeep} />
          <Path d="M30 62 Q50 72 70 62 L66 70 Q50 78 34 70 Z" fill={P.leafDark} />
        </G>
      )}
      {id === 'kai' && (
        <G>
          {/* Kai, a crab lifeguard: wide shell, eyes on stalks, a whistle */}
          <Path d="M22 50 Q10 40 16 30 Q26 32 24 44 Z M78 50 Q90 40 84 30 Q74 32 76 44 Z" fill={P.apple} {...O} />
          <Ellipse cx={50} cy={66} rx={30} ry={20} fill={P.apple} {...O} />
          <Path d="M42 48 V38 M58 48 V38" stroke={P.appleDark} strokeWidth={3} />
          <Circle cx={42} cy={36} r={6} fill={P.paper} {...O} /><Circle cx={58} cy={36} r={6} fill={P.paper} {...O} />
          <Circle cx={42} cy={36} r={2.5} fill={P.ink} /><Circle cx={58} cy={36} r={2.5} fill={P.ink} />
          <Path d="M40 70 Q50 78 60 70" stroke={P.ink} strokeWidth={2} fill="none" />
          {[28, 36, 64, 72].map((x) => <Path key={x} d={`M${x} 82 L${x + (x < 50 ? -6 : 6)} 92`} stroke={P.appleDark} strokeWidth={3} strokeLinecap="round" />)}
          <Circle cx={50} cy={58} r={4} fill={P.sun} {...O} />
        </G>
      )}
    </Svg>
  );
}
