import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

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
    x.set(-160 + delay * (width + 320));
    x.set(withRepeat(withTiming(width + 160, { duration: 60000 * (1 - delay) + 20000, easing: Easing.linear }), -1, false));
  }, [x, width, delay]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { scale }] }));
  return (
    <Animated.View style={[{ position: 'absolute', top: y }, s]}>
      <Svg width={140} height={60} viewBox="0 0 140 60">
        <Path d="M20 50c-14 0-16-20-2-22 0-14 20-20 30-8 6-14 30-14 34 2 14-6 30 6 22 20 12 2 12 8 0 8z" fill="#FFFFFF" opacity={0.92} />
      </Svg>
    </Animated.View>
  );
}

function Tree({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Rect x={-5} y={-30} width={10} height={32} rx={4} fill="#8A5A3A" />
      <Circle cx={0} cy={-52} r={28} fill={colors.meadowShade} />
      <Circle cx={-14} cy={-40} r={18} fill={colors.meadowDeep} />
      <Circle cx={12} cy={-62} r={12} fill={colors.meadowDeep} opacity={0.7} />
    </G>
  );
}

function Flower({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M0 2v10" stroke={colors.meadowShade} strokeWidth={2} strokeLinecap="round" />
      {[0, 72, 144, 216, 288].map((r) => (
        <Circle key={r} cx={Math.cos((r * Math.PI) / 180) * 4} cy={Math.sin((r * Math.PI) / 180) * 4} r={3.4} fill={color} />
      ))}
      <Circle cx={0} cy={0} r={2.4} fill={color === colors.marigold ? '#FFFFFF' : colors.marigold} />
    </G>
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
        {/* trees behind the cottage */}
        <Tree x={w * 0.9} y={h * 0.66} s={1} />
        <Tree x={w * 0.78} y={h * 0.69} s={0.75} />
        {/* the cottage classroom: lit window, door, chimney */}
        <G transform={`translate(${w * 0.05} ${h * 0.7 - 76})`}>
          <Rect x={62} y={4} width={12} height={24} rx={2} fill="#C9534A" />
          <Rect x={6} y={34} width={76} height={44} rx={4} fill="#FFF8EE" />
          <Path d="M-2 38L44 2l46 36z" fill={colors.coral} strokeLinejoin="round" />
          <Path d="M-2 38L44 2l46 36" stroke={colors.coralDeep} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" fill="none" />
          <Rect x={14} y={46} width={22} height={20} rx={5} fill={colors.marigold} />
          <Path d="M25 46v20M14 56h22" stroke="#FFF8EE" strokeWidth={2.5} />
          <Path d="M52 78V56a9 9 0 0 1 18 0v22z" fill={colors.consonant} />
          <Circle cx={65} cy={68} r={1.8} fill={colors.marigold} />
        </G>
        <Path d={`M0 ${h * 0.88} Q${w * 0.5} ${h * 0.8} ${w} ${h * 0.88} V${h} H0z`} fill={colors.meadowDeep} />
        {[0.12, 0.27, 0.66, 0.83, 0.95].map((fx, i) => (
          <Flower key={i} x={w * fx} y={h * (0.905 + (i % 2) * 0.03)} color={i % 2 ? colors.marigold : i % 3 ? '#FFFFFF' : '#F7A1C4'} />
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
