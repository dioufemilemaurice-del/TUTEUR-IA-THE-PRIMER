import { router, usePathname } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { Locale } from '@/core/types';
import { t } from '@/state/i18n';
import { Squish } from './components';
import { colors, fonts, radius, shadow } from './theme';

/** Four destinations, pictogram-first so pre-readers can navigate by shape. */
function Icon({ name, on }: { name: 'teacher' | 'island' | 'journey' | 'library'; on: boolean }) {
  const c = on ? colors.ink : colors.inkSoft;
  const fill = on ? colors.marigold : 'none';
  if (name === 'teacher')
    return (
      <Svg width={30} height={30} viewBox="0 0 30 30">
        <Circle cx={15} cy={11} r={7} fill={fill} stroke={c} strokeWidth={2.4} />
        <Path d="M5 27c1-6 5-9 10-9s9 3 10 9" fill={fill} stroke={c} strokeWidth={2.4} strokeLinecap="round" />
      </Svg>
    );
  if (name === 'island')
    return (
      <Svg width={30} height={30} viewBox="0 0 30 30">
        <Path d="M3 22c3-6 8-8 12-8s9 2 12 8Z" fill={on ? colors.meadow : 'none'} stroke={c} strokeWidth={2.4} strokeLinejoin="round" />
        <Path d="M15 14V5m0 0c-3 0-5 2-6 4m6-4c3 0 5 2 6 4" stroke={c} strokeWidth={2.2} strokeLinecap="round" fill="none" />
        <Path d="M2 26c3-2 5 2 8 0s5 2 8 0 5 2 8 0" stroke={c} strokeWidth={2} strokeLinecap="round" fill="none" />
      </Svg>
    );
  if (name === 'journey')
    return (
      <Svg width={30} height={30} viewBox="0 0 30 30">
        <Path d="M5 25c6 0 4-8 10-8s4-8 10-8" stroke={c} strokeWidth={2.6} strokeLinecap="round" strokeDasharray="1 5" fill="none" />
        <Circle cx={5} cy={25} r={3} fill={c} />
        <Path d="m25 3 2.2 4.4 4.8.7-3.5 3.3.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.3 4.8-.7z" fill={on ? colors.marigold : c} transform="translate(-3 0) scale(0.9)" />
      </Svg>
    );
  return (
    <Svg width={30} height={30} viewBox="0 0 30 30">
      <Rect x={4} y={6} width={7} height={20} rx={2} fill={fill} stroke={c} strokeWidth={2.2} />
      <Rect x={12} y={4} width={7} height={22} rx={2} fill={on ? colors.coral : 'none'} stroke={c} strokeWidth={2.2} />
      <Path d="m21 8 5-1 3 18-5 1z" fill={on ? colors.meadow : 'none'} stroke={c} strokeWidth={2.2} strokeLinejoin="round" />
    </Svg>
  );
}

export function NavBar({ locale }: { locale: Locale }) {
  const path = usePathname();
  const items = [
    { id: 'teacher' as const, href: '/home' as const, label: t(locale, 'myTeacher') },
    { id: 'island' as const, href: '/island' as const, label: t(locale, 'myIsland') },
    { id: 'journey' as const, href: '/journey' as const, label: t(locale, 'myJourney') },
    { id: 'library' as const, href: '/library' as const, label: t(locale, 'myLibrary') },
  ];
  return (
    <View style={[styles.bar, shadow.card]} accessibilityRole="tablist">
      {items.map((it) => {
        const on = path === it.href;
        return (
          <Squish key={it.id} onPress={() => router.replace(it.href)} role="tab" selected={on} label={it.label} testID={`nav-${it.id}`} style={[styles.item, on && styles.itemOn]}>
            <Icon name={it.id} on={on} />
            <Text style={[styles.label, on && { color: colors.ink }]}>{it.label}</Text>
          </Squish>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.paper, borderRadius: radius.l, margin: 12, padding: 6, justifyContent: 'space-around' },
  item: { alignItems: 'center', minWidth: 88, minHeight: 56, justifyContent: 'center', borderRadius: radius.m, paddingVertical: 4 },
  itemOn: { backgroundColor: '#FFF4DC' },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.inkSoft },
});
