import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { EASE_OUT } from '../motion';
import { EN_GRAPHEMES } from '@/core/curriculum/content';
import { Picture } from '../illustrations';
import { colors, fonts, radius, shadow } from '../theme';
import type { SceneElement } from './scene';

// ── Manipulable object ─────────────────────────────────────────────────────

function Manipulable({
  object,
  index,
  x,
  y,
  size,
  draggable,
  pulse,
  arrive,
  reduceMotion,
}: {
  object: 'apple' | 'star' | 'block';
  index: number;
  x: number;
  y: number;
  size: number;
  draggable: boolean;
  pulse: number;
  arrive: number;
  reduceMotion: boolean;
}) {
  const tx = useSharedValue(x);
  const ty = useSharedValue(reduceMotion ? y : y - 220);
  const scale = useSharedValue(1);
  const lifted = useSharedValue(0);
  const ox = useSharedValue(x);
  const oy = useSharedValue(y);

  useEffect(() => {
    tx.set(withSpring(x, { duration: 450, dampingRatio: 0.8 }));
    ty.set(reduceMotion ? y : withDelay(index * 80, withSpring(y, { duration: 500, dampingRatio: 0.7 })));
  }, [x, y, index, arrive, tx, ty, reduceMotion]);

  useEffect(() => {
    if (pulse === 0) return;
    scale.set(
      withDelay(index * 520, withSequence(withTiming(1.28, { duration: 180, easing: EASE_OUT }), withSpring(1, { duration: 400, dampingRatio: 0.55 }))),
    );
  }, [pulse, index, scale]);

  // Gesture.Pan runs on the UI thread (Emil Kowalski's Expo rules: never PanResponder).
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(draggable)
        .onBegin(() => {
          ox.set(tx.get());
          oy.set(ty.get());
          lifted.set(withSpring(1, { duration: 250, dampingRatio: 0.8 }));
        })
        .onUpdate((g) => {
          tx.set(ox.get() + g.translationX);
          ty.set(oy.get() + g.translationY);
        })
        .onFinalize(() => {
          lifted.set(withSpring(0, { duration: 300, dampingRatio: 0.8 }));
        }),
    [draggable, tx, ty, ox, oy, lifted],
  );

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.get() }, { translateY: ty.get() }, { scale: scale.get() * (1 + lifted.get() * 0.12) }],
    zIndex: lifted.get() > 0.1 ? 10 : 1,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}
        accessibilityLabel={`${object} ${index + 1}`}
        testID={`object-${object}-${index}`}
      >
        <Picture id={object} size={size} />
      </Animated.View>
    </GestureDetector>
  );
}

export function ObjectsGroup({ el, width, height, reduceMotion }: { el: Extract<SceneElement, { kind: 'objects' }>; width: number; height: number; reduceMotion: boolean }) {
  const size = Math.min(64, Math.max(44, width / 9));
  const area = el.group === 'left' ? { x0: 0, w: width / 2 } : el.group === 'right' ? { x0: width / 2, w: width / 2 } : { x0: 0, w: width };
  const perRow = Math.max(1, Math.min(5, Math.floor(area.w / (size + 6))));
  const rows = Math.ceil(el.count / perRow);
  const top = height / 2 - (rows * (size + 8)) / 2;
  return (
    <>
      {Array.from({ length: el.count }, (_, i) => {
        const row = Math.floor(i / perRow);
        const inRow = Math.min(perRow, el.count - row * perRow);
        const rowWidth = inRow * (size + 6);
        const col = i % perRow;
        const x = area.x0 + (area.w - rowWidth) / 2 + col * (size + 6);
        const y = top + row * (size + 8);
        return (
          <Manipulable
            key={`${el.id}-${i}`}
            object={el.object}
            index={i}
            x={x}
            y={y}
            size={size}
            draggable={el.draggable}
            pulse={el.pulse}
            arrive={el.arrive}
            reduceMotion={reduceMotion}
          />
        );
      })}
    </>
  );
}

// ── Number line ────────────────────────────────────────────────────────────

export function NumberLine({ el, width }: { el: Extract<SceneElement, { kind: 'number-line' }>; width: number }) {
  const pad = 22;
  const steps = el.max - el.min;
  const unit = (width - pad * 2) / steps;
  const xOf = (n: number) => pad + (n - el.min) * unit;
  const y = 110;
  const hopper = useSharedValue(xOf(el.start));
  const jump = useSharedValue(0);
  useEffect(() => {
    hopper.set(withSpring(xOf(el.start + el.progress), { duration: 450, dampingRatio: 0.75 }));
    if (el.progress > 0) jump.set(withSequence(withTiming(-34, { duration: 200, easing: EASE_OUT }), withSpring(0, { duration: 400, dampingRatio: 0.6 })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [el.progress, el.start, width]);
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateX: hopper.get() - 18 }, { translateY: y - 58 + jump.get() }] }));
  const arcs = Array.from({ length: el.progress }, (_, i) => {
    const a = xOf(el.start + i);
    const b = xOf(el.start + i + 1);
    return `M${a} ${y - 6}Q${(a + b) / 2} ${y - 46} ${b} ${y - 6}`;
  });
  return (
    <View style={{ width, height: 160 }} testID="number-line">
      <Svg width={width} height={160}>
        <Line x1={pad - 8} y1={y} x2={width - pad + 8} y2={y} stroke={colors.ink} strokeWidth={4} strokeLinecap="round" />
        {Array.from({ length: steps + 1 }, (_, i) => {
          const n = el.min + i;
          const x = xOf(n);
          const isStart = n === el.start;
          return (
            <React.Fragment key={n}>
              <Line x1={x} y1={y - 9} x2={x} y2={y + 9} stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
              {isStart && <Circle cx={x} cy={y} r={9} fill={colors.marigold} />}
              <SvgText x={x} y={y + 34} fontSize={steps > 12 ? 14 : 18} fontWeight="700" fill={colors.ink} textAnchor="middle">
                {String(n)}
              </SvgText>
            </React.Fragment>
          );
        })}
        {arcs.map((d, i) => (
          <Path key={i} d={d} stroke={colors.coral} strokeWidth={3.5} strokeDasharray="6 6" fill="none" strokeLinecap="round" />
        ))}
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, hopStyle]}>
        <Picture id="star" size={36} />
      </Animated.View>
    </View>
  );
}

// ── Letters and words ──────────────────────────────────────────────────────

const isVowel = (g: string) => /^[aeiouyàâéèêëîïôûù]/i.test(g);

export function LetterCard({ el }: { el: Extract<SceneElement, { kind: 'letter' }> }) {
  const pop = useSharedValue(0.9);
  useEffect(() => {
    pop.set(0.9);
    pop.set(withSpring(1, { duration: 350, dampingRatio: 0.6 }));
  }, [el.grapheme, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  return (
    <Animated.View style={[styles.letterWrap, style]} testID={`letter-${el.grapheme}`}>
      <View style={[styles.letterCard, shadow.card]}>
        <Text style={[styles.letter, { color: isVowel(el.grapheme) ? colors.vowel : colors.consonant }]}>{el.grapheme}</Text>
      </View>
      {el.picture && (
        <View style={styles.letterPicture}>
          <Picture id={el.picture} size={112} />
        </View>
      )}
    </Animated.View>
  );
}

function Tile({ g, index, total, blended, highlighted }: { g: string; index: number; total: number; blended: boolean; highlighted: boolean }) {
  const offset = useSharedValue(blended ? 0 : 1);
  const lift = useSharedValue(0);
  useEffect(() => {
    offset.set(withDelay(blended ? 200 + index * 260 : 0, withSpring(blended ? 0 : 1, { duration: 450, dampingRatio: 0.8 })));
  }, [blended, index, offset]);
  useEffect(() => {
    lift.set(withSpring(highlighted ? 1 : 0, { duration: 350, dampingRatio: 0.6 }));
  }, [highlighted, lift]);
  const center = (total - 1) / 2;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (index - center) * 18 * offset.get() }, { translateY: -14 * lift.get() }, { scale: 1 + lift.get() * 0.12 }],
  }));
  const vowel = isVowel(g);
  return (
    <Animated.View style={[styles.tile, highlighted && styles.tileHighlight, style]}>
      <Text style={[styles.tileText, { color: vowel ? colors.vowel : colors.consonant }]}>{g}</Text>
      <View style={[styles.soundDot, { backgroundColor: vowel ? colors.vowel : colors.consonant, opacity: blended ? 0 : 1 }]} />
    </Animated.View>
  );
}

export function WordTiles({ el }: { el: Extract<SceneElement, { kind: 'word' }> }) {
  return (
    <View style={styles.wordWrap} testID={`word-${el.graphemes.join('')}`} accessibilityLabel={`word ${el.graphemes.join('')}`}>
      <View style={styles.wordRow}>
        {el.graphemes.map((g, i) => (
          <Tile key={`${g}-${i}`} g={g} index={i} total={el.graphemes.length} blended={el.blended} highlighted={el.highlight === i} />
        ))}
      </View>
      {/* Sound-slide track: the arrow learners trace while blending */}
      <Svg width={Math.max(120, el.graphemes.length * 84)} height={26}>
        <Path d={`M8 13H${Math.max(120, el.graphemes.length * 84) - 18}`} stroke={colors.marigold} strokeWidth={5} strokeLinecap="round" />
        <Path d={`M${Math.max(120, el.graphemes.length * 84) - 24} 4l12 9-12 9z`} fill={colors.marigold} />
      </Svg>
      {el.picture && <Picture id={el.picture} size={96} />}
    </View>
  );
}

export function phonemeSay(g: string): string {
  return EN_GRAPHEMES[g.toLowerCase()]?.say ?? g;
}

const styles = StyleSheet.create({
  letterWrap: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 20 },
  letterCard: { width: 150, height: 170, borderRadius: radius.l, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: fonts.reading, fontSize: 120, lineHeight: 140 },
  letterPicture: { backgroundColor: colors.skyHigh, borderRadius: radius.l, padding: 10 },
  wordWrap: { alignItems: 'center', gap: 6 },
  wordRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  tile: { minWidth: 72, height: 96, paddingHorizontal: 8, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  tileHighlight: { backgroundColor: '#FFF3D6' },
  tileText: { fontFamily: fonts.reading, fontSize: 62, lineHeight: 76 },
  soundDot: { position: 'absolute', bottom: 8, width: 8, height: 8, borderRadius: 4 },
});
