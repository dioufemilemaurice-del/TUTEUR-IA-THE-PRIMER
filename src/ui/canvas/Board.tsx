import React, { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors, radius } from '../theme';
import { LetterCard, NumberLine, ObjectsGroup, WordTiles } from './Primitives';
import type { Scene } from './scene';

/**
 * The LEON Canvas surface: a sunlit board with a meadow horizon on which the
 * teacher places primitives. Layout is computed from the live board size so
 * it works from a 320-pt phone to a tablet.
 */
export function Board({ scene, reduceMotion, children }: { scene: Scene; reduceMotion: boolean; children?: React.ReactNode }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const objects = scene.elements.filter((e) => e.kind === 'objects');
  const others = scene.elements.filter((e) => e.kind !== 'objects');

  return (
    <View style={styles.board} onLayout={onLayout} testID="leon-canvas">
      {size.w > 0 && (
        <Svg style={StyleSheet.absoluteFill} width={size.w} height={size.h}>
          <Defs>
            <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.skyHigh} />
              <Stop offset="1" stopColor={colors.sky} />
            </LinearGradient>
          </Defs>
          <Rect width={size.w} height={size.h} fill="url(#sky)" />
          <Path d={`M0 ${size.h * 0.82} Q${size.w * 0.3} ${size.h * 0.74} ${size.w * 0.62} ${size.h * 0.82} T${size.w} ${size.h * 0.8} V${size.h} H0z`} fill={colors.meadow} />
          <Path d={`M0 ${size.h * 0.9} Q${size.w * 0.45} ${size.h * 0.84} ${size.w} ${size.h * 0.9} V${size.h} H0z`} fill={colors.meadowDeep} />
        </Svg>
      )}
      <View style={styles.stack} key={scene.epoch}>
        {others.map((el) => {
          switch (el.kind) {
            case 'letter':
              return <LetterCard key={el.id} el={el} />;
            case 'word':
              return <WordTiles key={el.id} el={el} />;
            case 'number-line':
              return size.w > 0 ? <NumberLine key={el.id} el={el} width={size.w - 24} /> : null;
            default:
              return null;
          }
        })}
      </View>
      {size.w > 0 && objects.length > 0 && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {objects.length > 1 && <View style={[styles.divider, { left: size.w / 2 - 1, height: size.h * 0.6, top: size.h * 0.15 }]} />}
          {objects.map((el) => (el.kind === 'objects' ? <ObjectsGroup key={`${scene.epoch}-${el.id}`} el={el} width={size.w} height={size.h * 0.85} reduceMotion={reduceMotion} /> : null))}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, borderRadius: radius.l, overflow: 'hidden', backgroundColor: colors.sky, minHeight: 240 },
  stack: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 12, paddingBottom: 40 },
  divider: { position: 'absolute', width: 2, backgroundColor: '#FFFFFF', opacity: 0.7, borderRadius: 1 },
});
