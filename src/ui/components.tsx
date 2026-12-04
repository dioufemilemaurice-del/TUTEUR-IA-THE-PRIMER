import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { PictureId } from '@/core/curriculum/content';
import { playSfx } from '@/services/sound';
import { Picture } from './illustrations';
import { DURATION, EASE_OUT } from './motion';
import { colors, fonts, radius, shadow, space, TOUCH } from './theme';

export function tap() {
  if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function Screen({ children, style, tint = colors.sky }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; tint?: string }) {
  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: tint }]} edges={['top', 'left', 'right', 'bottom']}>
      <View style={[{ flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' }, style]}>{children}</View>
    </SafeAreaView>
  );
}

export function select() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
}

/**
 * Pressable with the one press signature for every control: scale to 0.97 on
 * press-in (120 ms, strong ease-out), back on release. Feedback on press-in,
 * commit on press-out. `pressScale` lets big tiles squash a little more.
 */
export function Squish({ onPress, children, style, disabled, label, testID, pressScale = 0.97, haptic = 'tap', selected, role = 'button' }: { role?: 'button' | 'tab' | 'radio' | 'link'; onPress?: () => void; children: React.ReactNode; style?: StyleProp<ViewStyle>; disabled?: boolean; label?: string; testID?: string; pressScale?: number; haptic?: 'tap' | 'select' | 'none'; selected?: boolean }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === 'radio' ? { disabled: !!disabled, checked: !!selected } : { disabled: !!disabled, selected }}
      aria-checked={role === 'radio' ? !!selected : undefined}
      aria-selected={role === 'tab' ? !!selected : undefined}
      disabled={disabled}
      testID={testID}
      hitSlop={6}
      pressRetentionOffset={12}
      onPressIn={() => {
        s.set(withTiming(pressScale, { duration: DURATION.press, easing: EASE_OUT }));
        if (haptic === 'tap') tap();
        else if (haptic === 'select') select();
        if (haptic !== 'none') playSfx('tap');
      }}
      onPressOut={() => s.set(withTiming(1, { duration: DURATION.release, easing: EASE_OUT }))}
      onPress={() => onPress?.()}
    >
      <Animated.View style={[style, a, disabled && { opacity: 0.45 }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Button({ title, onPress, kind = 'primary', disabled, testID, icon }: { title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'quiet' | 'danger'; disabled?: boolean; testID?: string; icon?: React.ReactNode }) {
  const bg = kind === 'primary' ? colors.marigold : kind === 'danger' ? colors.coral : kind === 'secondary' ? colors.paper : 'transparent';
  const fg = kind === 'danger' ? '#FFFFFF' : colors.ink;
  return (
    <Squish onPress={onPress} disabled={disabled} label={title} testID={testID} style={[styles.button, { backgroundColor: bg }, kind !== 'quiet' && shadow.lift, kind === 'primary' && styles.primaryEdge]}>
      {icon}
      <Text style={[styles.buttonText, { color: fg }, kind === 'quiet' && { textDecorationLine: 'underline', fontSize: 16 }]}>{title}</Text>
    </Squish>
  );
}

export function ChoiceCard({ label, picture, onPress, state, size = 'm', testID }: { label?: string; picture?: PictureId; onPress: () => void; state?: 'idle' | 'right' | 'wrong' | 'hint'; size?: 's' | 'm'; testID?: string }) {
  const border = state === 'right' ? colors.success : state === 'wrong' ? colors.coral : state === 'hint' ? colors.marigold : 'transparent';
  const onlyText = !picture;
  return (
    <Squish onPress={onPress} label={label ?? picture} testID={testID} style={[styles.choice, shadow.card, { borderColor: border }, size === 's' && { minWidth: 76, minHeight: 76 }]}>
      {picture && <Picture id={picture} size={size === 's' ? 60 : 84} />}
      {label && (
        <Text style={[onlyText ? styles.choiceBig : styles.choiceLabel]} numberOfLines={1}>
          {label}
        </Text>
      )}
    </Squish>
  );
}

export function Bubble({ text, testID, compact }: { text: string; testID?: string; compact?: boolean }) {
  if (!text) return null;
  return (
    <View style={[styles.bubble, compact && { paddingVertical: space.s }, shadow.card]} testID={testID} accessibilityLiveRegion="polite">
      <Text style={[styles.bubbleText, compact && { fontSize: 15, lineHeight: 21 }]}>{text}</Text>
    </View>
  );
}

export function Badge({ text, tone = 'info' }: { text: string; tone?: 'info' | 'warn' | 'ok' }) {
  const bg = tone === 'warn' ? '#FFF1D6' : tone === 'ok' ? '#E2F5E7' : '#E3ECFF';
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={styles.badgeText}>{text}</Text>
    </View>
  );
}

/** Original LEON wordmark: a lit window (the "O") inside rounded letters. */
export function Wordmark({ size = 40, color = colors.ink }: { size?: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.12 }} accessibilityLabel="LEON">
      <Svg width={size * 1.05} height={size * 1.05} viewBox="0 0 42 42">
        <Circle cx={21} cy={21} r={20} fill={colors.marigold} />
        <Path d="M21 8a13 13 0 1 0 13 13" stroke={colors.ink} strokeWidth={4.2} strokeLinecap="round" fill="none" />
        <Circle cx={30} cy={12} r={3.4} fill={colors.coral} />
        <Rect x={17} y={17} width={8} height={8} rx={2.5} fill="#FFFFFF" />
      </Svg>
      <Text style={{ fontFamily: fonts.displayBold, fontSize: size * 0.9, color, letterSpacing: 1 }}>LEON</Text>
    </View>
  );
}

export function Card({ children, style, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  return (
    <View style={[styles.card, shadow.card, style]} testID={testID}>
      {children}
    </View>
  );
}

export function Meter({ value, color = colors.meadowDeep, label = 'progress' }: { value: number; color?: string; label?: string }) {
  return (
    <View style={styles.meter} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
      <View style={[styles.meterFill, { width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: TOUCH, borderRadius: radius.pill, paddingHorizontal: space.xxl, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.s },
  primaryEdge: { borderBottomWidth: 4, borderBottomColor: colors.marigoldDeep },
  buttonText: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
  choice: { minWidth: 104, minHeight: 104, padding: space.m, borderRadius: radius.l, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', borderWidth: 4, gap: 2 },
  choiceLabel: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.inkSoft },
  choiceBig: { fontFamily: fonts.reading, fontSize: 44, lineHeight: 54, color: colors.ink, paddingHorizontal: 8 },
  bubble: { backgroundColor: colors.paper, borderRadius: radius.l, borderBottomLeftRadius: 6, paddingVertical: space.m, paddingHorizontal: space.l, maxWidth: 560 },
  bubbleText: { fontFamily: fonts.bodyMedium, fontSize: 18, lineHeight: 26, color: colors.ink },
  badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  badgeText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },
  card: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.l },
  meter: { height: 10, borderRadius: 5, backgroundColor: colors.paperShade, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 5 },
});
