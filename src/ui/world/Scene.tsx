import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

import { kind, ZONES, type ZoneId } from '@/core/world/catalog';
import { dayKey, inside, onGround, type Entity, type WorldState } from '@/core/world/engine';
import { Squish } from '@/ui/components';
import { Rise } from '@/ui/motion';
import { P, SpriteArt } from './sprites';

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

export function spriteProps(w: WorldState, e: Entity, today: string) {
  const k = kind(e.kind);
  return {
    sprite: k.sprite,
    stage: e.stage ?? (k.stages ? k.stages - 1 : 3),
    fruit: e.harvestedOn !== today,
    label: e.label,
    full: inside(w, e.id).length,
  };
}

export function Scene({ world, zone, W, selected, target, fresh, onTile, labelFor, reduceMotion }: {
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
            <Svg width={size} height={size} viewBox="0 0 100 100"><SpriteArt {...spriteProps(world, e, today)} /></Svg>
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
