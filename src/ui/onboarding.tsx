import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Squish } from './components';
import { DURATION, EASE_IN_OUT, EASE_OUT } from './motion';
import { colors, fonts, radius, shadow } from './theme';

/** Original illustrations and small pieces for the grown-up onboarding. */

/* ------------------------------ progress -------------------------------- */

/** Animated progress: the fill moves with translateX (transform only), never width. */
export function ProgressBar({ value, label = 'progress' }: { value: number; label?: string }) {
  const [w, setW] = useState(0);
  const p = useSharedValue(value);
  useEffect(() => {
    p.set(withTiming(value, { duration: 420, easing: EASE_OUT }));
  }, [value, p]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: -(1 - p.get()) * w }] }));
  return (
    <View style={styles.track} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
      <Animated.View style={[styles.fill, a]} />
    </View>
  );
}

/* ---------------------------- slide art --------------------------------- */

/** Letter tiles that slide together into a word, then apart, on a loop. */
export function LetterTiles({ letters }: { letters: string[] }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) return;
    p.set(
      withRepeat(
        withSequence(withDelay(500, withTiming(1, { duration: 520, easing: EASE_IN_OUT })), withDelay(1500, withTiming(0, { duration: 420, easing: EASE_IN_OUT }))),
        -1,
      ),
    );
  }, [p, reduced]);
  const mid = (letters.length - 1) / 2;
  return (
    <View style={styles.tilesRow} accessibilityLabel={letters.join('')}>
      {letters.map((l, i) => (
        <Tile key={i} letter={l} offset={(i - mid) * 26} progress={p} vowel={/[aeiouy]/i.test(l)} />
      ))}
    </View>
  );
}

function Tile({ letter, offset, progress, vowel }: { letter: string; offset: number; progress: ReturnType<typeof useSharedValue<number>>; vowel: boolean }) {
  const a = useAnimatedStyle(() => {
    const v = progress.get();
    return { transform: [{ translateX: offset * (1 - v) }, { translateY: -6 * Math.sin(v * Math.PI) }] };
  });
  return (
    <Animated.View style={[styles.tile, shadow.lift, a]}>
      <Text style={[styles.tileText, { color: vowel ? colors.vowel : colors.consonant }]}>{letter}</Text>
    </Animated.View>
  );
}

/** A shield with a heart, floating gently. */
export function SafeShield({ size = 150 }: { size?: number }) {
  const reduced = useReducedMotion();
  const f = useSharedValue(0);
  useEffect(() => {
    if (!reduced) f.set(withRepeat(withTiming(1, { duration: 1800, easing: EASE_IN_OUT }), -1, true));
  }, [f, reduced]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: -6 * f.get() }] }));
  return (
    <Animated.View style={a}>
      <Svg width={size} height={size} viewBox="0 0 150 150">
        <Ellipse cx={75} cy={140} rx={40} ry={6} fill={colors.ink} opacity={0.08} />
        <Path d="M75 12l50 18v38c0 32-22 55-50 66-28-11-50-34-50-66V30z" fill={colors.consonant} />
        <Path d="M75 22l40 14v32c0 26-17 45-40 55z" fill="#4762D0" />
        <Path d="M75 98c-16-11-26-20-26-32 0-8 6-14 13-14 6 0 10 3 13 8 3-5 7-8 13-8 7 0 13 6 13 14 0 12-10 21-26 32z" fill={colors.coral} />
        <Circle cx={63} cy={63} r={4} fill="#FFFFFF" opacity={0.6} />
      </Svg>
    </Animated.View>
  );
}

/* --------------------------- choice art --------------------------------- */

/** A cupcake with n candles (age cards). */
export function Cupcake({ candles, size = 76 }: { candles: number; size?: number }) {
  const xs = Array.from({ length: candles }, (_, i) => 38 + (i - (candles - 1) / 2) * 9);
  return (
    <Svg width={size} height={size} viewBox="0 0 76 76">
      {xs.map((x, i) => (
        <G key={i}>
          <Rect x={x - 2} y={18} width={4} height={14} rx={2} fill={i % 2 ? colors.consonant : colors.coral} />
          <Path d={`M${x} 9c3 4 3 7 0 8-3-1-3-4 0-8z`} fill={colors.marigold} />
        </G>
      ))}
      <Path d="M14 40c0-8 10-10 24-10s24 2 24 10c4 0 6 3 6 6H8c0-3 2-6 6-6z" fill="#FFD9E6" />
      <Circle cx={26} cy={36} r={2} fill={colors.coral} />
      <Circle cx={44} cy={34} r={2} fill={colors.consonant} />
      <Circle cx={52} cy={39} r={2} fill={colors.meadowDeep} />
      <Path d="M12 46h52l-6 24H18z" fill={colors.marigold} />
      <Path d="M24 48l2 22M38 48v22M52 48l-2 22" stroke={colors.marigoldDeep} strokeWidth={2.4} />
    </Svg>
  );
}

/** Simplified, original flag drawings for the language cards. */
export function Flag({ kind, size = 58 }: { kind: 'us' | 'fr' | 'es' | 'br'; size?: number }) {
  return (
    <Svg width={size} height={(size * 40) / 58} viewBox="0 0 58 40">
      {kind === 'es' ? (
        <G>
          <Rect x={0} y={0} width={58} height={40} fill="#C8352B" />
          <Rect x={0} y={10} width={58} height={20} fill="#F4C430" />
        </G>
      ) : kind === 'br' ? (
        <G>
          <Rect x={0} y={0} width={58} height={40} fill="#2E9B4E" />
          <Path d="M29 5 L52 20 L29 35 L6 20 Z" fill="#F4C430" />
          <Circle cx={29} cy={20} r={8.5} fill="#2F4BB8" />
        </G>
      ) : kind === 'fr' ? (
        <G>
          <Rect x={0} y={0} width={20} height={40} fill="#2F4BB8" />
          <Rect x={19} y={0} width={20} height={40} fill="#FFFFFF" />
          <Rect x={38} y={0} width={20} height={40} fill="#E2513F" />
        </G>
      ) : (
        <G>
          {Array.from({ length: 7 }, (_, i) => (
            <Rect key={i} x={0} y={i * 5.72} width={58} height={2.86} fill="#E2513F" />
          ))}
          <Rect x={0} y={0} width={26} height={20} fill="#2F4BB8" />
          {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <Circle key={`${r}${c}`} cx={4 + c * 6} cy={4 + r * 6} r={1.2} fill="#FFFFFF" />))}
        </G>
      )}
      <Rect x={0.5} y={0.5} width={57} height={39} rx={4} fill="none" stroke={colors.ink} strokeOpacity={0.15} />
    </Svg>
  );
}

export function BookArt({ size = 90 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 90 90">
      <Ellipse cx={45} cy={80} rx={34} ry={5} fill={colors.ink} opacity={0.08} />
      <Path d="M8 22c12-6 25-6 37 2v52c-12-8-25-8-37-2z" fill="#FFFFFF" stroke={colors.consonant} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M82 22c-12-6-25-6-37 2v52c12-8 25-8 37-2z" fill="#FFFFFF" stroke={colors.consonant} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M16 34c7-2 14-2 21 2M16 44c7-2 14-2 21 2M16 54c7-2 14-2 21 2" stroke={colors.paperShade} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={63} cy={42} r={9} fill={colors.marigold} />
      <Path d="M54 64l9-10 9 10z" fill={colors.meadowDeep} />
      <Path d="M45 24v52" stroke={colors.consonant} strokeWidth={3} />
    </Svg>
  );
}

export function BlocksArt({ size = 90 }: { size?: number }) {
  const blocks: [number, number, string, string][] = [
    [10, 50, colors.coral, '1'],
    [36, 50, colors.marigold, '2'],
    [62, 50, colors.meadowDeep, '3'],
    [23, 24, colors.consonant, '+'],
  ];
  return (
    <Svg width={size} height={size} viewBox="0 0 90 90">
      <Ellipse cx={45} cy={80} rx={38} ry={5} fill={colors.ink} opacity={0.08} />
      {blocks.map(([x, y, c, t]) => (
        <G key={t}>
          <Rect x={x} y={y} width={22} height={24} rx={5} fill={c} />
          <Rect x={x + 3} y={y + 3} width={16} height={5} rx={2.5} fill="#FFFFFF" opacity={0.35} />
          <BlockGlyph x={x + 11} y={y + 15} t={t} />
        </G>
      ))}
    </Svg>
  );
}

function BlockGlyph({ x, y, t }: { x: number; y: number; t: string }) {
  const n = t === '+' ? 0 : Number(t);
  if (t === '+') return <Path d={`M${x - 5} ${y}h10M${x} ${y - 5}v10`} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />;
  return (
    <G>
      {Array.from({ length: n }, (_, i) => (
        <Circle key={i} cx={x + (i - (n - 1) / 2) * 5.5} cy={y} r={2.3} fill="#FFFFFF" />
      ))}
    </G>
  );
}

/* ----------------------------- icon rows -------------------------------- */

export type RowIcon = 'device' | 'noads' | 'mic' | 'trash' | 'lock' | 'cloud';

export function SmallIcon({ kind }: { kind: RowIcon }) {
  const c = colors.consonant;
  return (
    <View style={styles.iconBubble}>
      <Svg width={26} height={26} viewBox="0 0 26 26">
        {kind === 'device' && (
          <G>
            <Rect x={7} y={2} width={12} height={22} rx={3} fill={c} />
            <Rect x={9} y={5} width={8} height={14} rx={1} fill="#FFFFFF" />
            <Path d="M13 9.5c-1.5-1-3 0-3 1.4 0 1.6 3 3.1 3 3.1s3-1.5 3-3.1c0-1.4-1.5-2.4-3-1.4z" fill={colors.coral} />
          </G>
        )}
        {kind === 'noads' && (
          <G>
            <Rect x={3} y={6} width={20} height={14} rx={3} fill={colors.marigold} />
            <Circle cx={13} cy={13} r={10} fill="none" stroke={colors.coralDeep} strokeWidth={2.6} />
            <Path d="M6 20L20 6" stroke={colors.coralDeep} strokeWidth={2.6} strokeLinecap="round" />
          </G>
        )}
        {kind === 'mic' && (
          <G>
            <Rect x={9} y={2} width={8} height={14} rx={4} fill={c} />
            <Path d="M5 12a8 8 0 0 0 16 0M13 20v4" stroke={c} strokeWidth={2.4} strokeLinecap="round" fill="none" />
          </G>
        )}
        {kind === 'trash' && (
          <G>
            <Path d="M5 7h16l-1.5 16h-13z" fill={c} />
            <Rect x={3} y={4} width={20} height={3} rx={1.5} fill={c} />
            <Rect x={10} y={1.5} width={6} height={3} rx={1.5} fill={c} />
          </G>
        )}
        {kind === 'lock' && (
          <G>
            <Path d="M8 11V8a5 5 0 0 1 10 0v3" stroke={c} strokeWidth={2.6} fill="none" />
            <Rect x={5} y={11} width={16} height={13} rx={3} fill={c} />
            <Circle cx={13} cy={17} r={2} fill="#FFFFFF" />
          </G>
        )}
        {kind === 'cloud' && <Path d="M7 20a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8z" fill={c} />}
      </Svg>
    </View>
  );
}

/* --------------------------- language toggle ---------------------------- */

export function LangToggle({ fr, onChange }: { fr: boolean; onChange: (fr: boolean) => void }) {
  return (
    <View style={styles.toggle} accessibilityRole="radiogroup">
      {(['EN', 'FR'] as const).map((l) => {
        const on = (l === 'FR') === fr;
        return (
          <Squish key={l} onPress={() => onChange(l === 'FR')} haptic="select" role="radio" selected={on} label={l === 'FR' ? 'FR · Français' : 'EN · English'} testID={`ui-${l.toLowerCase()}`} style={[styles.toggleItem, on && styles.toggleOn]}>
            <Text style={[styles.toggleText, on && { color: '#FFFFFF' }]}>{l}</Text>
          </Squish>
        );
      })}
    </View>
  );
}

/** Dots for the intro slides: the active one is a longer pill (scaleX, transform only). */
export function Dots({ count, index }: { count: number; index: number }) {
  return (
    <View style={styles.dots}>
      {Array.from({ length: count }, (_, i) => (
        <Dot key={i} on={i === index} />
      ))}
    </View>
  );
}

function Dot({ on }: { on: boolean }) {
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    p.set(withTiming(on ? 1 : 0, { duration: DURATION.state, easing: EASE_OUT }));
  }, [on, p]);
  const a = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + p.get() * 1.6 }], opacity: 0.35 + p.get() * 0.65 }));
  return <Animated.View style={[styles.dot, a]} />;
}

const styles = StyleSheet.create({
  track: { height: 10, borderRadius: 5, backgroundColor: '#D6E6F5', overflow: 'hidden', flex: 1 },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, right: 0, borderRadius: 5, backgroundColor: colors.meadowDeep },
  tilesRow: { flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', height: 110 },
  tile: { width: 66, height: 76, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderBottomColor: '#DCE6F2' },
  tileText: { fontFamily: fonts.reading, fontSize: 42, lineHeight: 50 },
  iconBubble: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#E3ECFF', alignItems: 'center', justifyContent: 'center' },
  toggle: { flexDirection: 'row', backgroundColor: colors.paper, borderRadius: radius.pill, padding: 3, ...shadow.lift },
  toggleItem: { minWidth: 44, minHeight: 36, paddingHorizontal: 10, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  toggleOn: { backgroundColor: colors.ink },
  toggleText: { fontFamily: fonts.display, fontSize: 15, color: colors.ink },
  dots: { flexDirection: 'row', gap: 14, justifyContent: 'center', alignItems: 'center', height: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.ink },
});
