import React, { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

/**
 * LEON motion tokens (docs/MOTION_DESIGN.md), after Emil Kowalski's rules:
 * - strong ease-out for anything entering or responding, never ease-in on UI;
 * - press feedback 100–150 ms, small state changes 150–200 ms, entrances ≤ 320 ms;
 * - entrances start from scale 0.96 + opacity 0, never from scale 0;
 * - reduced motion keeps opacity, drops translation/scale/overshoot.
 */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const DURATION = { press: 120, release: 180, state: 180, enter: 320 } as const;

/** Content that rises into place on mount. Re-key it to replay (e.g. per onboarding step). */
export function Rise({ children, delay = 0, distance = 16, style }: { children: React.ReactNode; delay?: number; distance?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(delay, withTiming(1, { duration: DURATION.enter, easing: EASE_OUT, reduceMotion: ReduceMotion.Never })));
  }, [p, delay]);
  const a = useAnimatedStyle(() => {
    const v = p.get();
    return reduced
      ? { opacity: v }
      : { opacity: v, transform: [{ translateY: (1 - v) * distance }, { scale: 0.96 + v * 0.04 }] };
  });
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

function Sparkle({ progress, angle, color, radius }: { progress: SharedValue<number>; angle: number; color: string; radius: number }) {
  const a = useAnimatedStyle(() => {
    const v = progress.get();
    const r = radius * (0.55 + v * 0.45);
    return {
      opacity: v === 0 ? 0 : 1 - v,
      transform: [{ translateX: Math.cos(angle) * r }, { translateY: Math.sin(angle) * r }, { scale: 0.6 + (1 - v) * 0.6 }, { rotate: `${v * 90}deg` }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: -10, top: -10 }, a]} pointerEvents="none">
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10C6 9 9 6 10 0z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

const SPARKLE_COLORS = ['#FFB938', '#FF6F61', '#4DB3F0', '#8ED08A', '#F27BB0', '#FFB938', '#8A63D2', '#FF6F61'];

/**
 * A short burst of stars around a point — the studio's "delight" moment.
 * Rare-tier motion only (a child's deliberate pick). Change `trigger` to fire.
 */
export function SparkleBurst({ trigger, radius = 120 }: { trigger: number; radius?: number }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    if (trigger === 0 || reduced) return;
    p.set(withSequence(withTiming(0.001, { duration: 0 }), withTiming(1, { duration: 650, easing: EASE_OUT })));
  }, [trigger, p, reduced]);
  return (
    <Animated.View style={{ position: 'absolute', left: '50%', top: '45%' }} pointerEvents="none">
      {SPARKLE_COLORS.map((c, i) => (
        <Sparkle key={i} progress={p} angle={(i / SPARKLE_COLORS.length) * Math.PI * 2 - Math.PI / 2} color={c} radius={radius} />
      ))}
    </Animated.View>
  );
}
