import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { Place } from '@/core/world/island';
import { colors } from './theme';

/**
 * Leon's Island, drawn in code (original art, Sunlit Storybook palette).
 * Placeholder shapes until the commissioned character and set art arrives
 * (product bible §2): every glyph is one component, so swapping art is local.
 */

export function SparkIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 1.5 14.6 9.4 22.5 12 14.6 14.6 12 22.5 9.4 14.6 1.5 12 9.4 9.4Z" fill={colors.marigold} stroke={colors.marigoldDeep} strokeWidth={1.4} strokeLinejoin="round" />
      <Circle cx={12} cy={12} r={2.4} fill="#FFF6D8" />
    </Svg>
  );
}

/** The island ground, sea and paths, in a 360×300 box. */
export function IslandGround({ night = false }: { night?: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 300" preserveAspectRatio="xMidYMid meet">
      <Rect x={0} y={0} width={360} height={300} fill={night ? '#1C2B66' : colors.skyDeep} />
      {[30, 70, 110].map((y, i) => (
        <Path key={y} d={`M${10 + i * 40} ${y + 170} q12 -6 24 0 t24 0`} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={2} fill="none" strokeLinecap="round" />
      ))}
      <Path d="M40 170 C30 110 80 60 150 52 C220 40 300 60 330 120 C352 168 336 236 290 266 C240 296 120 292 70 262 C40 244 46 206 40 170Z" fill="#F7E2A8" />
      <Path d="M52 168 C46 116 92 72 152 64 C218 54 292 74 318 124 C338 166 322 228 284 254 C238 282 126 278 80 252 C56 236 58 200 52 168Z" fill={colors.meadow} />
      <Path d="M92 150 C130 170 150 190 180 190 M180 190 C210 180 240 160 270 140 M180 190 C200 205 230 215 248 228 M180 190 C150 210 130 220 110 232 M180 190 C170 150 160 120 150 92 M150 92 C175 80 195 66 212 52 M248 228 C270 240 285 246 300 250" stroke="#F7E2A8" strokeWidth={7} strokeLinecap="round" fill="none" />
      {[[70, 205], [300, 180], [250, 90], [120, 110], [215, 140]].map(([x, y]) => (
        <G key={`${x}${y}`}>
          <Rect x={x! - 2} y={y! - 2} width={4} height={10} fill="#8B5E34" />
          <Circle cx={x} cy={y! - 6} r={9} fill={colors.meadowShade} />
        </G>
      ))}
    </Svg>
  );
}

/** One landmark per place. */
export function PlaceGlyph({ id, size = 52, locked = false }: { id: Place['id']; size?: number; locked?: boolean }) {
  const o = locked ? 0.45 : 1;
  return (
    <Svg width={size} height={size} viewBox="0 0 52 52" opacity={o}>
      <Ellipse cx={26} cy={47} rx={18} ry={4} fill="#000" opacity={0.12} />
      {id === 'house' && (
        <G>
          <Rect x={12} y={24} width={28} height={22} rx={3} fill={colors.paper} stroke={colors.ink} strokeWidth={2} />
          <Path d="M8 26 26 9 44 26Z" fill={colors.coral} stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
          <Rect x={22} y={33} width={9} height={13} rx={2} fill={colors.marigold} stroke={colors.ink} strokeWidth={1.6} />
        </G>
      )}
      {id === 'village' && (
        <G>
          <Rect x={6} y={26} width={18} height={18} rx={3} fill="#FFE7B0" stroke={colors.ink} strokeWidth={1.8} />
          <Path d="M4 27 15 16 26 27Z" fill={colors.vowel} stroke={colors.ink} strokeWidth={1.8} strokeLinejoin="round" />
          <Rect x={26} y={22} width={20} height={22} rx={3} fill="#DDE6FF" stroke={colors.ink} strokeWidth={1.8} />
          <Path d="M24 23 36 11 48 23Z" fill={colors.consonant} stroke={colors.ink} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M32 34h8" stroke={colors.ink} strokeWidth={2} strokeLinecap="round" />
        </G>
      )}
      {id === 'forest' && (
        <G>
          <Rect x={23} y={30} width={6} height={15} fill="#8B5E34" />
          <Circle cx={26} cy={22} r={15} fill={colors.meadowDeep} stroke={colors.ink} strokeWidth={1.8} />
          <Circle cx={19} cy={19} r={3} fill={colors.coral} />
          <Circle cx={31} cy={16} r={3} fill={colors.coral} />
          <Circle cx={30} cy={27} r={3} fill={colors.coral} />
        </G>
      )}
      {id === 'library' && (
        <G>
          <Path d="M20 46c2-8 2-14 0-20h12c-2 6-2 12 0 20Z" fill="#8B5E34" stroke={colors.ink} strokeWidth={1.8} />
          <Circle cx={26} cy={18} r={15} fill={colors.meadow} stroke={colors.ink} strokeWidth={1.8} />
          <Rect x={20} y={32} width={12} height={10} rx={6} fill={colors.marigold} stroke={colors.ink} strokeWidth={1.4} />
          <Rect x={18} y={12} width={6} height={9} fill={colors.coral} />
          <Rect x={25} y={11} width={6} height={10} fill={colors.consonant} />
        </G>
      )}
      {id === 'workshop' && (
        <G>
          <Rect x={8} y={20} width={36} height={25} rx={4} fill="#FFE7B0" stroke={colors.ink} strokeWidth={1.8} />
          <Path d="M17 14l9-6 9 6" stroke={colors.ink} strokeWidth={2} fill="none" strokeLinecap="round" />
          <Circle cx={18} cy={32} r={5} fill={colors.coral} />
          <Circle cx={30} cy={30} r={4} fill={colors.consonant} />
          <Circle cx={36} cy={38} r={3} fill={colors.marigold} />
        </G>
      )}
      {id === 'stage' && (
        <G>
          <Rect x={6} y={30} width={40} height={14} rx={3} fill="#C98A4B" stroke={colors.ink} strokeWidth={1.8} />
          <Path d="M6 30C10 14 16 10 26 10s16 4 20 20" fill={colors.coral} stroke={colors.ink} strokeWidth={1.8} />
          <Path d="M22 20l4-4 4 4M26 16v10" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" fill="none" />
        </G>
      )}
      {id === 'beach' && (
        <G>
          <Path d="M4 42c6-12 16-16 24-16s18 4 22 16Z" fill="#F3DDB0" stroke={colors.ink} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M17 36c0-4 3-6 6-6s5 2 5 5v4M28 32v7" stroke={colors.marigoldDeep} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <Path d="M36 38a4 4 0 0 1 8 0Z" fill={colors.coral} stroke={colors.ink} strokeWidth={1.4} />
          <Path d="M30 22 40 8" stroke="#8B5E34" strokeWidth={2.4} strokeLinecap="round" />
        </G>
      )}
      {id === 'harbour' && (
        <G>
          <Path d="M8 34h36l-6 10H14Z" fill={colors.coral} stroke={colors.ink} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M26 34V10l12 18Z" fill={colors.paper} stroke={colors.ink} strokeWidth={1.8} strokeLinejoin="round" />
        </G>
      )}
      {id === 'lighthouse' && (
        <G>
          <Path d="M18 46 21 16h10l3 30Z" fill={colors.paper} stroke={colors.ink} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M20 26h12M19 36h14" stroke={colors.coral} strokeWidth={4} />
          <Rect x={19} y={8} width={14} height={9} rx={2} fill={locked ? '#C9D2E8' : colors.marigold} stroke={colors.ink} strokeWidth={1.8} />
          {!locked && <Path d="M33 12h12M7 12h12" stroke={colors.marigold} strokeWidth={3} strokeLinecap="round" />}
        </G>
      )}
      {locked && (
        <G>
          <Rect x={33} y={30} width={14} height={12} rx={3} fill={colors.ink} />
          <Path d="M36 30v-3a4 4 0 0 1 8 0v3" stroke={colors.ink} strokeWidth={2.4} fill="none" />
        </G>
      )}
    </Svg>
  );
}

/** Decorations for Leon's house. */
export function HouseItemArt({ id, size = 56 }: { id: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 56 56">
      {id === 'rug' && <Ellipse cx={28} cy={36} rx={24} ry={10} fill={colors.coral} stroke={colors.ink} strokeWidth={2} />}
      {id === 'rug' && <Ellipse cx={28} cy={36} rx={14} ry={5} fill={colors.marigold} />}
      {id === 'plant' && (
        <G>
          <Path d="M18 34h20l-3 16H21Z" fill="#C98A4B" stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M28 34C20 26 16 18 18 8c6 6 10 14 10 26Zm0 0c8-8 12-16 10-26-6 6-10 14-10 26Z" fill={colors.meadowDeep} stroke={colors.ink} strokeWidth={1.8} />
        </G>
      )}
      {id === 'lamp' && (
        <G>
          <Path d="M28 30v18M18 50h20" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
          <Path d="M36 10a14 14 0 1 0 0 20 11 11 0 1 1 0-20Z" fill={colors.marigold} stroke={colors.ink} strokeWidth={2} />
        </G>
      )}
      {id === 'shelf' && (
        <G>
          <Rect x={8} y={8} width={40} height={42} rx={3} fill="#C98A4B" stroke={colors.ink} strokeWidth={2} />
          <Path d="M8 22h40M8 36h40" stroke={colors.ink} strokeWidth={2} />
          {[12, 18, 24, 30].map((x, i) => <Rect key={x} x={x} y={11} width={5} height={10} fill={[colors.coral, colors.consonant, colors.meadow, colors.marigold][i]} />)}
          {[14, 21, 28].map((x, i) => <Rect key={x} x={x} y={25} width={6} height={10} fill={[colors.marigold, colors.coral, colors.consonant][i]} />)}
        </G>
      )}
      {id === 'kite' && (
        <G>
          <Path d="M28 4 44 20 28 36 12 20Z" fill={colors.coral} stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M28 4v32M12 20h32" stroke={colors.ink} strokeWidth={1.4} />
          <Path d="M28 36c-4 6 4 8 0 14" stroke={colors.ink} strokeWidth={1.8} fill="none" />
        </G>
      )}
      {id === 'fishbowl' && (
        <G>
          <Circle cx={28} cy={30} r={20} fill="#CDEBFF" stroke={colors.ink} strokeWidth={2} />
          <Path d="M10 24h36" stroke={colors.ink} strokeWidth={1.4} />
          <Path d="M24 34c4-6 10-6 12 0-2 6-8 6-12 0l-5-4v8Z" fill={colors.marigold} stroke={colors.ink} strokeWidth={1.4} />
        </G>
      )}
      {id === 'drum' && (
        <G>
          <Rect x={10} y={20} width={36} height={26} rx={4} fill={colors.coral} stroke={colors.ink} strokeWidth={2} />
          <Ellipse cx={28} cy={20} rx={18} ry={6} fill={colors.paper} stroke={colors.ink} strokeWidth={2} />
          <Path d="M14 26l8 18M28 27v18M42 26l-8 18" stroke={colors.paper} strokeWidth={2} />
        </G>
      )}
      {id === 'telescope' && (
        <G>
          <Path d="M10 30 40 14l4 8-30 16Z" fill={colors.consonant} stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M26 28l-8 20M26 28l8 20" stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" />
        </G>
      )}
      {id === 'hammock' && (
        <G>
          <Path d="M6 10v40M50 10v40" stroke="#8B5E34" strokeWidth={4} strokeLinecap="round" />
          <Path d="M6 20c10 22 34 22 44 0" fill={colors.marigold} stroke={colors.ink} strokeWidth={2} />
        </G>
      )}
      {id === 'globe' && (
        <G>
          <Circle cx={28} cy={24} r={16} fill={colors.skyDeep} stroke={colors.ink} strokeWidth={2} />
          <Path d="M20 16c4 2 4 6 0 8s2 6 6 4M32 12c-2 4 2 6 6 6M34 30c-4 0-4 4-2 6" stroke={colors.meadowDeep} strokeWidth={4} strokeLinecap="round" fill="none" />
          <Path d="M28 40v8M18 50h20" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
        </G>
      )}
    </Svg>
  );
}
