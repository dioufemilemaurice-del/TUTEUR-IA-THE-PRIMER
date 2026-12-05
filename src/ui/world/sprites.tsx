import React from 'react';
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

export interface SpriteProps {
  sprite: string;
  stage?: number;
  fruit?: boolean;
  label?: string;
  full?: number;
}

/** The drawing for one sprite id, inside a 100×100 box. */
export function SpriteArt({ sprite, stage = 3, fruit = true, label, full = 0 }: SpriteProps) {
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

/** The four island friends who ask for help (original characters). */
export function FriendArt({ id, size = 64 }: { id: 'pip' | 'nora' | 'tiko' | 'mira'; size?: number }) {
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
    </Svg>
  );
}
