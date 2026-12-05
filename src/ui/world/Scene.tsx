import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

import { kind, ZONES, type ZoneId } from '@/core/world/catalog';
import { dayKey, inside, onGround, type Entity, type WorldState } from '@/core/world/engine';
import { Squish } from '@/ui/components';
import { Rise } from '@/ui/motion';
import { P, SpriteArt, type DrawingLike } from './sprites';

/**
 * One place of the child's world, drawn as a small isometric diorama: a 4×3
 * board of tiles (slots), each a big touch target. Entities are drawn on
 * their tile; something new rises gently into place (feedback that the
 * action worked). Taps are reported to the screen, which owns the rules.
 */

export const COLS = 4;
export const ROWS = 3;

export function tileCenter(slot: number, W: number) {
  const tw = W / 3.7;
  const th = tw / 2;
  const c = slot % COLS;
  const r = Math.floor(slot / COLS);
  // (c - r) runs from -2 to 3: centre the board on the middle of that range.
  return { x: W / 2 + (c - r - 0.5) * (tw / 2), y: th * 1.9 + (c + r) * (th / 2), tw, th };
}
export const sceneHeight = (W: number) => (W / 3.7 / 2) * 4.9 + 16;

const GROUND: Record<ZoneId, { top: string; side: string; line: string; sky: [string, string] }> = {
  garden: { top: P.leafLight, side: P.leaf, line: P.leafDark, sky: ['#CDEBFF', '#FFF3D6'] },
  workshop: { top: '#E8C79A', side: P.wood, line: P.woodDark, sky: ['#F6E3C8', '#FFF3D6'] },
  library: { top: '#E7DDF7', side: '#C8B6EE', line: P.violet, sky: ['#B38A5E', '#E2C29A'] },
  harbour: { top: '#EAD9B5', side: '#D8C08F', line: P.woodDark, sky: ['#CDEBFF', '#A9DAF7'] },
  house: { top: '#F3E2C4', side: '#E2C49A', line: P.woodDark, sky: ['#FFE9C7', '#FFF3D6'] },
  village: { top: '#E3E6F1', side: P.stone, line: P.stoneDark, sky: ['#CDEBFF', '#FFF3D6'] },
  forest: { top: '#9FD39A', side: P.leafDark, line: '#2F7344', sky: ['#BFE3C4', '#E8F5DF'] },
  stage: { top: '#E8C79A', side: P.woodDark, line: P.barkDark, sky: ['#3A3F78', '#8C6FE0'] },
  beach: { top: '#FFF0CC', side: '#F0D9A0', line: '#D6B56A', sky: ['#BFE6FF', '#E6F6FF'] },
};

function Backdrop({ zone, W, H }: { zone: ZoneId; W: number; H: number }) {
  const g = GROUND[zone];
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id={`sky-${zone}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={g.sky[0]} />
          <Stop offset="1" stopColor={g.sky[1]} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={W} height={H} fill={`url(#sky-${zone})`} />
      {zone === 'garden' && (<>
        <Circle cx={W * 0.86} cy={H * 0.12} r={20} fill={P.sun} opacity={0.9} />
        <Ellipse cx={W * 0.2} cy={H * 0.34} rx={W * 0.4} ry={H * 0.12} fill={P.leaf} opacity={0.35} />
        <Ellipse cx={W * 0.8} cy={H * 0.36} rx={W * 0.4} ry={H * 0.1} fill={P.leaf} opacity={0.3} />
      </>)}
      {zone === 'workshop' && (<>
        <Rect x={W * 0.08} y={H * 0.06} width={W * 0.18} height={H * 0.16} rx={6} fill={P.sky} opacity={0.6} />
        {[0.4, 0.55, 0.7].map((x) => <Rect key={x} x={W * x} y={H * 0.08} width={6} height={H * 0.14} fill={P.woodDark} opacity={0.4} />)}
      </>)}
      {zone === 'library' && (<>
        <Path d={`M0 ${H * 0.3} Q${W / 2} ${-H * 0.15} ${W} ${H * 0.3} V0 H0 Z`} fill={P.leafDark} opacity={0.5} />
        {[0.15, 0.32, 0.68, 0.85].map((x) => <Circle key={x} cx={W * x} cy={H * 0.14} r={5} fill={P.sun} opacity={0.8} />)}
      </>)}
      {zone === 'harbour' && (<>
        <Rect x={0} y={H * 0.28} width={W} height={H * 0.72} fill={P.water} opacity={0.55} />
        {[0.1, 0.3, 0.6, 0.85].map((x) => <Path key={x} d={`M${W * x} ${H * 0.4} q8 -6 16 0 t16 0`} stroke={P.paper} strokeWidth={2} fill="none" opacity={0.7} />)}
      </>)}
      {zone === 'house' && (<>
        <Rect x={0} y={0} width={W} height={H * 0.36} fill={P.petal} opacity={0.18} />
        <Rect x={W * 0.38} y={H * 0.05} width={W * 0.24} height={H * 0.18} rx={8} fill={P.sky} opacity={0.75} />
        <Path d={`M${W * 0.5} ${H * 0.05} V${H * 0.23} M${W * 0.38} ${H * 0.14} H${W * 0.62}`} stroke={P.paper} strokeWidth={3} />
        <Circle cx={W * 0.12} cy={H * 0.12} r={10} fill={P.sun} opacity={0.6} />
      </>)}
      {zone === 'village' && (<>
        {[0.06, 0.3, 0.62, 0.84].map((x, i) => (
          <React.Fragment key={x}>
            <Rect x={W * x} y={H * 0.16} width={W * 0.12} height={H * 0.16} fill={[P.cream, '#FFE0D6', '#E2F0FF', P.cream][i]} opacity={0.9} />
            <Polygon points={`${W * (x - 0.01)},${H * 0.16} ${W * (x + 0.06)},${H * 0.06} ${W * (x + 0.13)},${H * 0.16}`} fill={[P.apple, P.sunDeep, P.violet, P.leaf][i]} opacity={0.75} />
          </React.Fragment>
        ))}
      </>)}
      {zone === 'forest' && (<>
        {[0.04, 0.18, 0.34, 0.66, 0.8, 0.94].map((x, i) => (
          <Polygon key={x} points={`${W * x},${H * (0.04 + (i % 2) * 0.04)} ${W * (x + 0.08)},${H * 0.36} ${W * (x - 0.08)},${H * 0.36}`} fill={i % 2 ? P.leafDark : P.leaf} opacity={0.55} />
        ))}
      </>)}
      {zone === 'stage' && (<>
        {[0.1, 0.25, 0.48, 0.7, 0.9].map((x, i) => <Circle key={x} cx={W * x} cy={H * (0.06 + (i % 3) * 0.05)} r={2.5} fill={P.paper} opacity={0.85} />)}
        <Polygon points={`${W * 0.2},0 ${W * 0.32},0 ${W * 0.5},${H * 0.55} ${W * 0.3},${H * 0.55}`} fill={P.sun} opacity={0.12} />
        <Polygon points={`${W * 0.68},0 ${W * 0.8},0 ${W * 0.7},${H * 0.55} ${W * 0.5},${H * 0.55}`} fill={P.sun} opacity={0.12} />
      </>)}
      {zone === 'beach' && (<>
        <Circle cx={W * 0.84} cy={H * 0.1} r={18} fill={P.sun} opacity={0.9} />
        <Rect x={0} y={H * 0.2} width={W} height={H * 0.16} fill={P.water} opacity={0.5} />
        {[0.12, 0.4, 0.7].map((x) => <Path key={x} d={`M${W * x} ${H * 0.3} q10 -7 20 0 t20 0`} stroke={P.paper} strokeWidth={2} fill="none" opacity={0.8} />)}
      </>)}
      {/* The board: one raised slab, then the tiles. */}
      {Array.from({ length: COLS * ROWS }, (_, s) => {
        const { x, y, tw, th } = tileCenter(s, W);
        return <Polygon key={`s${s}`} points={`${x - tw / 2},${y} ${x},${y + th / 2} ${x},${y + th / 2 + 10} ${x - tw / 2},${y + 10}`} fill={g.side} />;
      })}
      {Array.from({ length: COLS * ROWS }, (_, s) => {
        const { x, y, tw, th } = tileCenter(s, W);
        return <Polygon key={`r${s}`} points={`${x + tw / 2},${y} ${x},${y + th / 2} ${x},${y + th / 2 + 10} ${x + tw / 2},${y + 10}`} fill={g.line} opacity={0.6} />;
      })}
      {Array.from({ length: COLS * ROWS }, (_, s) => {
        const { x, y, tw, th } = tileCenter(s, W);
        return <Polygon key={`t${s}`} points={`${x},${y - th / 2} ${x + tw / 2},${y} ${x},${y + th / 2} ${x - tw / 2},${y}`} fill={g.top} stroke={g.line} strokeOpacity={0.35} strokeWidth={1.5} />;
      })}
    </Svg>
  );
}

export function spriteProps(w: WorldState, e: Entity, today: string, drawings?: (DrawingLike & { id: string })[]) {
  const k = kind(e.kind);
  return {
    drawing: e.drawingId ? drawings?.find((d) => d.id === e.drawingId) : undefined,
    sprite: k.sprite,
    stage: e.stage ?? (k.stages ? k.stages - 1 : 3),
    fruit: e.harvestedOn !== today,
    label: e.label,
    full: inside(w, e.id).length,
  };
}

export function Scene({ world, zone, W, selected, target, fresh, onTile, labelFor, reduceMotion, drawings }: {
  world: WorldState;
  zone: ZoneId;
  W: number;
  selected: string | null;
  /** Slots highlighted as places where the selected thing can go. */
  target: boolean;
  fresh: Set<string>;
  onTile: (slot: number, e: Entity | undefined) => void;
  labelFor: (slot: number, e: Entity | undefined) => string;
  reduceMotion: boolean;
  /** The child's own drawings, for framed pictures. */
  drawings?: (DrawingLike & { id: string })[];
}) {
  const H = sceneHeight(W);
  const today = dayKey(new Date());
  const ground = onGround(world, zone);
  const n = ZONES.find((z) => z.id === zone)!.slots;
  // Draw back to front so nearer things overlap farther ones.
  const order = Array.from({ length: n }, (_, s) => s).sort((a, b) => (a % COLS) + Math.floor(a / COLS) - ((b % COLS) + Math.floor(b / COLS)));
  return (
    <View style={{ width: W, height: H }} testID={`scene-${zone}`}>
      <Backdrop zone={zone} W={W} H={H} />
      {/* Drawings first (they may overlap like a real diorama), then one touch area per tile on top. */}
      {order.map((s) => {
        const e = ground.find((x) => x.slot === s);
        const { x, y, tw } = tileCenter(s, W);
        const size = tw * 0.95;
        const isSel = !!e && e.id === selected;
        const art = e ? (
          <View style={[styles.sprite, isSel && styles.selected]}>
            <Svg width={size} height={size} viewBox="0 0 100 100"><SpriteArt {...spriteProps(world, e, today, drawings)} /></Svg>
          </View>
        ) : target ? <View style={styles.spot} /> : null;
        return (
          <View key={`a${s}`} pointerEvents="none" style={{ position: 'absolute', left: x - size / 2, top: y - size * 0.88, width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
            {e && fresh.has(e.id) && !reduceMotion ? <Rise distance={10}>{art}</Rise> : art}
          </View>
        );
      })}
      {order.map((s) => {
        const e = ground.find((x) => x.slot === s);
        const { x, y, tw, th } = tileCenter(s, W);
        const w = Math.max(56, tw * 0.6);
        return (
          <View key={`t${s}`} style={{ position: 'absolute', left: x - w / 2, top: y - th * 1.1, width: w, height: th * 1.55 }}>
            <Squish onPress={() => onTile(s, e)} label={labelFor(s, e)} testID={`tile-${zone}-${s}`} haptic="select" style={{ width: w, height: th * 1.55 }}>
              <View />
            </Squish>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sprite: { alignItems: 'center', justifyContent: 'flex-end', borderRadius: 18 },
  selected: { backgroundColor: 'rgba(255,185,56,0.35)' },
  spot: { width: 28, height: 14, borderRadius: 14, marginBottom: 18, backgroundColor: 'rgba(255,255,255,0.75)', borderWidth: 2, borderColor: 'rgba(242,154,18,0.8)' },
});
