'use no memo';
import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';
import { SpriteIcon } from '../world/sprites';
import { P } from './palette';

/**
 * Picture icons for the 3D world's menus (build menu, bag, ideas): the
 * child chooses by picture, never by reading. Existing world sprites are
 * reused where they exist; the rest are drawn here in the same palette.
 */

const SPRITE: Record<string, string> = {
  bench: 'bench', fence: 'fence', crate: 'crate', dino: 'dino', tower: 'tower', rocket: 'rocket', sign: 'sign', lamp: 'lamp',
  'apple-tree': 'apple-tree', flower: 'flower', field: 'wheat-plant', market: 'stall', wood: 'wood', apple: 'apple', wheat: 'wheat', tree: 'pine-tree', pine: 'pine-tree',
};

function Drawn({ id }: { id: string }) {
  switch (id) {
    case 'house':
      return (
        <G>
          <Rect x={22} y={45} width={56} height={40} fill={P.wall} />
          <Polygon points="16,48 50,18 84,48" fill={P.roof} />
          <Rect x={44} y={62} width={13} height={23} fill={P.woodDark} />
          <Rect x={28} y={54} width={11} height={11} fill={P.glass} />
          <Rect x={62} y={54} width={11} height={11} fill={P.glass} />
        </G>
      );
    case 'barn':
      return (
        <G>
          <Rect x={18} y={42} width={64} height={44} fill={P.barn} />
          <Polygon points="12,45 50,16 88,45" fill={P.woodDark} />
          <Rect x={38} y={58} width={24} height={28} fill={P.cream} />
          <Path d="M38 58 L62 86 M62 58 L38 86" stroke={P.barn} strokeWidth={4} />
        </G>
      );
    case 'station':
      return (
        <G>
          <Rect x={10} y={74} width={80} height={10} fill={P.stone} />
          <Rect x={22} y={46} width={56} height={28} fill={P.wallWarm} />
          <Rect x={12} y={36} width={76} height={10} fill={P.roofBlue} />
          <Circle cx={50} cy={58} r={7} fill={P.white} stroke={P.ink} strokeWidth={2} />
        </G>
      );
    case 'well':
      return (
        <G>
          <Rect x={30} y={58} width={40} height={26} rx={6} fill={P.stone} />
          <Rect x={33} y={34} width={5} height={26} fill={P.woodDark} />
          <Rect x={62} y={34} width={5} height={26} fill={P.woodDark} />
          <Polygon points="24,38 50,18 76,38" fill={P.roof} />
        </G>
      );
    case 'path':
      return (
        <G>
          <Ellipse cx={30} cy={70} rx={14} ry={8} fill={P.plaza} />
          <Ellipse cx={55} cy={55} rx={14} ry={8} fill={P.plaza} />
          <Ellipse cx={74} cy={36} rx={12} ry={7} fill={P.plaza} />
        </G>
      );
    case 'windmill':
      return (
        <G>
          <Polygon points="38,86 62,86 56,40 44,40" fill={P.wall} />
          <Polygon points="40,42 50,28 60,42" fill={P.roof} />
          <G stroke={P.wood} strokeWidth={6}>
            <Path d="M50 40 L50 10 M50 40 L80 40 M50 40 L50 70 M50 40 L20 40" />
          </G>
        </G>
      );
    case 'table':
      return (
        <G>
          <Ellipse cx={50} cy={46} rx={30} ry={10} fill={P.cream} stroke={P.wood} strokeWidth={3} />
          <Rect x={47} y={50} width={6} height={30} fill={P.woodDark} />
          <Circle cx={18} cy={66} r={7} fill={P.wood} />
          <Circle cx={82} cy={66} r={7} fill={P.wood} />
        </G>
      );
    case 'lighthouse':
      return (
        <G>
          <Polygon points="38,88 62,88 58,30 42,30" fill={P.white} />
          <Rect x={40} y={48} width={20} height={10} fill={P.roof} />
          <Rect x={40} y={70} width={21} height={10} fill={P.roof} />
          <Rect x={42} y={20} width={16} height={12} fill={P.glow} />
          <Polygon points="40,21 50,10 60,21" fill={P.roof} />
        </G>
      );
    case 'bridge':
      return (
        <G>
          <Rect x={8} y={70} width={84} height={14} fill={P.water} />
          <Path d="M10 66 Q50 40 90 66" stroke={P.wood} strokeWidth={9} fill="none" />
          <Path d="M10 56 Q50 30 90 56" stroke={P.woodDark} strokeWidth={3} fill="none" />
        </G>
      );
    case 'fountain':
      return (
        <G>
          <Ellipse cx={50} cy={76} rx={36} ry={10} fill={P.stone} />
          <Ellipse cx={50} cy={72} rx={30} ry={7} fill={P.water} />
          <Rect x={46} y={42} width={8} height={30} fill={P.stone} />
          <Path d="M50 40 Q38 22 28 44 M50 40 Q62 22 72 44" stroke={P.water} strokeWidth={4} fill="none" />
        </G>
      );
    case 'cow':
      return (
        <G>
          <Rect x={20} y={40} width={50} height={28} rx={8} fill={P.white} stroke={P.ink} strokeWidth={2} />
          <Circle cx={36} cy={50} r={6} fill={P.ink} />
          <Rect x={64} y={30} width={22} height={22} rx={6} fill={P.white} stroke={P.ink} strokeWidth={2} />
          <Rect x={68} y={44} width={16} height={8} rx={4} fill="#F2B8B0" />
          <Rect x={24} y={66} width={6} height={18} fill={P.ink} />
          <Rect x={58} y={66} width={6} height={18} fill={P.ink} />
        </G>
      );
    case 'sheep':
      return (
        <G>
          <Circle cx={45} cy={52} r={22} fill={P.cream} />
          <Circle cx={30} cy={45} r={12} fill={P.cream} />
          <Circle cx={60} cy={44} r={12} fill={P.cream} />
          <Rect x={66} y={44} width={16} height={18} rx={6} fill={P.ink} />
          <Rect x={34} y={70} width={5} height={14} fill={P.ink} />
          <Rect x={52} y={70} width={5} height={14} fill={P.ink} />
        </G>
      );
    case 'hen':
      return (
        <G>
          <Ellipse cx={46} cy={58} rx={24} ry={18} fill={P.white} stroke={P.ink} strokeWidth={2} />
          <Circle cx={66} cy={38} r={11} fill={P.white} stroke={P.ink} strokeWidth={2} />
          <Path d="M62 26 L66 20 L70 26" fill={P.roof} />
          <Polygon points="76,38 86,41 76,44" fill={P.gold} />
        </G>
      );
    case 'swing':
      return (
        <G>
          <Path d="M20 86 L34 20 L66 20 L80 86" stroke={P.wood} strokeWidth={6} fill="none" />
          <Path d="M44 20 L44 62 M56 20 L56 62" stroke={P.ink} strokeWidth={2} />
          <Rect x={38} y={60} width={24} height={6} fill={P.roof} />
        </G>
      );
    case 'stone':
      return (
        <G>
          <Ellipse cx={40} cy={62} rx={22} ry={15} fill={P.rock} />
          <Ellipse cx={64} cy={52} rx={16} ry={12} fill={P.stone} />
        </G>
      );
    case 'wagon':
      return (
        <G>
          <Rect x={16} y={40} width={68} height={28} rx={4} fill={P.wood} />
          <Circle cx={30} cy={72} r={8} fill={P.ink} />
          <Circle cx={70} cy={72} r={8} fill={P.ink} />
        </G>
      );
    case 'idea':
      return (
        <G>
          <Circle cx={50} cy={42} r={24} fill={P.gold} />
          <Rect x={41} y={64} width={18} height={14} rx={3} fill={P.metal} />
        </G>
      );
    default:
      return <Circle cx={50} cy={50} r={26} fill={P.gold} />;
  }
}

export function Icon3D({ id, size = 48 }: { id: string; size?: number }) {
  const s = SPRITE[id];
  if (s) return <SpriteIcon sprite={s} size={size} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Drawn id={id} />
    </Svg>
  );
}
