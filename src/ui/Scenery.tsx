import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors } from './theme';

/**
 * LEON's home world: "the reading meadow" — layered hills, a lit window
 * cottage (the classroom), drifting clouds. One scene, reused across the
 * welcome and home screens so the teacher always lives somewhere.
 */
function Cloud({ y, delay, scale }: { y: number; delay: number; scale: number }) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(-160);
  useEffect(() => {
    x.value = -160 + delay * (width + 320);
    x.value = withRepeat(withTiming(width + 160, { duration: 60000 * (1 - delay) + 20000, easing: Easing.linear }), -1, false);
  }, [x, width, delay]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale }] }));
  return (
    <Animated.View style={[{ position: 'absolute', top: y }, s]}>
      <Svg width={140} height={60} viewBox="0 0 140 60">
        <Path d="M20 50c-14 0-16-20-2-22 0-14 20-20 30-8 6-14 30-14 34 2 14-6 30 6 22 20 12 2 12 8 0 8z" fill="#FFFFFF" opacity={0.92} />
      </Svg>
    </Animated.View>
  );
}

export function Scenery({ night = false, reduceMotion = false }: { night?: boolean; reduceMotion?: boolean }) {
  const { width, height } = useWindowDimensions();
  const w = width;
  const h = height;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={w} height={h}>
        <Defs>
          <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={night ? colors.night : '#A9DCFA'} />
            <Stop offset="0.6" stopColor={night ? '#2B3A7A' : colors.skyHigh} />
          </LinearGradient>
        </Defs>
        <Rect width={w} height={h} fill="url(#bg)" />
        <Circle cx={w * 0.84} cy={h * 0.1} r={34} fill={night ? '#FFE59A' : '#FFD66B'} opacity={0.95} />
        <Path d={`M0 ${h * 0.7} Q${w * 0.25} ${h * 0.6} ${w * 0.55} ${h * 0.68} T${w} ${h * 0.64} V${h} H0z`} fill="#A8DDA1" />
        <Path d={`M0 ${h * 0.78} Q${w * 0.4} ${h * 0.7} ${w * 0.7} ${h * 0.78} T${w} ${h * 0.76} V${h} H0z`} fill={colors.meadow} />
        {/* cottage classroom */}
        <Path d={`M${w * 0.08} ${h * 0.7} h${74} v-46 l-37 -30 l-37 30z`} fill="#FFFFFF" />
        <Path d={`M${w * 0.08 - 8} ${h * 0.7 - 44} l45 -36 l45 36z`} fill={colors.coral} />
        <Rect x={w * 0.08 + 26} y={h * 0.7 - 34} width={22} height={22} rx={5} fill={colors.marigold} />
        <Path d={`M0 ${h * 0.88} Q${w * 0.5} ${h * 0.8} ${w} ${h * 0.88} V${h} H0z`} fill={colors.meadowDeep} />
        {[0.15, 0.3, 0.62, 0.8, 0.92].map((fx, i) => (
          <Ellipse key={i} cx={w * fx} cy={h * (0.9 + (i % 2) * 0.03)} rx={5} ry={5} fill={i % 2 ? colors.marigold : '#FFFFFF'} />
        ))}
      </Svg>
      {!reduceMotion && (
        <>
          <Cloud y={h * 0.12} delay={0.1} scale={1} />
          <Cloud y={h * 0.22} delay={0.55} scale={0.7} />
        </>
      )}
    </View>
  );
}
