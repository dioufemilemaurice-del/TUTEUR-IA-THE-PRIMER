import { Redirect } from 'expo-router';
import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { COLORING_PAGES, PALETTE } from '@/core/media/coloring';
import { addRecording, pathFrom, saveDrawing, type Drawing } from '@/core/media/recordings';
import { newId } from '@/core/memory/store';
import { tr } from '@/core/types';
import { deleteClip, playClip, useVoiceNote } from '@/services/recorder';
import { playSfx } from '@/services/sound';
import { useLeon } from '@/state/LeonContext';
import { Button, Screen, Squish } from '@/ui/components';
import { goHome } from '@/ui/navigation';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

type L4 = { en: string; fr: string; es: string; pt: string };
const BOX = 300;

function Art({ d, size, onFill }: { d: Drawing; size: number; onFill?: (region: string) => void }) {
  const page = COLORING_PAGES.find((p) => p.id === d.page);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${BOX} ${BOX}`}>
      <Rect x={0} y={0} width={BOX} height={BOX} fill="#FFFFFF" />
      {page?.regions.map((r) => (
        <Path key={r.id} d={r.d} fill={d.fills[r.id] ?? '#FFFFFF'} stroke={colors.ink} strokeWidth={3} strokeLinejoin="round" onPress={onFill ? () => onFill(r.id) : undefined} />
      ))}
      {d.strokes.map((s, i) => (
        <Path key={i} d={s.d} stroke={s.color} strokeWidth={s.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}

/**
 * Drawing and colouring (D-066). Free drawing or an original colouring page;
 * the child can tell Leon about the drawing with their voice (kept on this
 * device only, with voice consent; D-067). No sharing, no upload.
 */
export default function Draw() {
  const { learner, saveLearner, household, track } = useLeon();
  const [current, setCurrent] = useState<Drawing | null>(null);
  const [color, setColor] = useState(PALETTE[0]!);
  const [tool, setTool] = useState<'brush' | 'fill'>('brush');
  const [width, setWidth] = useState(8);
  const [size, setSize] = useState(300);
  const [msg, setMsg] = useState<string | null>(null);
  const live = useRef<{ x: number; y: number }[]>([]);
  const [livePath, setLivePath] = useState('');
  const voice = useVoiceNote();
  const locale = learner?.profile.locale ?? 'en-US';
  const T = (l: L4) => tr(locale, l);
  const canRecord = !!household.consent?.voiceProcessing;
  const scale = BOX / size;
  const brush = tool === 'brush';
  const grant = (x: number, y: number) => {
    live.current = [{ x: x * scale, y: y * scale }];
    setLivePath(pathFrom(live.current));
  };
  const move = (x: number, y: number) => {
    live.current.push({ x: x * scale, y: y * scale });
    setLivePath(pathFrom(live.current));
  };
  const release = () => {
    if (current && live.current.length) setCurrent({ ...current, strokes: [...current.strokes, { color, width, d: pathFrom(live.current) }] });
    live.current = [];
    setLivePath('');
  };

  if (!learner) return <Redirect href="/welcome" />;

  const open = (page: string) => {
    track({ e: 'activity_start', k: 'game' });
    setCurrent({ id: newId('drawing'), at: new Date().toISOString(), page, fills: {}, strokes: [] });
    setTool(page === 'free' ? 'brush' : 'fill');
    setMsg(null);
    playSfx('whoosh');
  };
  const save = async () => {
    if (!current) return;
    await saveLearner({ ...saveDrawing(learner, current), playLog: [...(learner.playLog ?? []), { kind: 'game' as const, id: 'draw', at: new Date().toISOString() }].slice(-300) });
    track({ e: 'activity_done', k: 'game' });
    playSfx('chime');
    setMsg(T({ en: 'Saved in your gallery!', fr: 'Rangé dans ta galerie !', es: '¡Guardado en tu galería!', pt: 'Guardado na sua galeria!' }));
  };
  const talk = async () => {
    if (!current) return;
    if (!voice.recording) {
      const ok = await voice.start();
      if (!ok) setMsg(T({ en: 'The microphone is not available.', fr: 'Le micro n’est pas disponible.', es: 'El micrófono no está disponible.', pt: 'O microfone não está disponível.' }));
      return;
    }
    const id = newId('voice');
    const seconds = await voice.stop(id);
    if (seconds == null) return;
    if (current.voice) await deleteClip(current.voice);
    const next = { ...current, voice: id };
    setCurrent(next);
    const { memory, drop } = addRecording(saveDrawing(learner, next), { id, kind: 'drawing', refId: next.id, label: 'drawing', at: new Date().toISOString(), seconds }, new Date());
    for (const d of drop) await deleteClip(d.id);
    await saveLearner(memory);
    setMsg(T({ en: 'Leon kept your story with the drawing.', fr: 'Léon a gardé ton histoire avec le dessin.', es: 'Leon guardó tu historia con el dibujo.', pt: 'O Leon guardou sua história com o desenho.' }));
  };

  if (current) {
    return (
      <Screen tint={colors.skyHigh}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.head}>
            <Button title={T({ en: 'Gallery', fr: 'Galerie', es: 'Galería', pt: 'Galeria' })} kind="secondary" onPress={() => setCurrent(null)} testID="draw-back" />
            <Button title={T({ en: 'Save', fr: 'Ranger', es: 'Guardar', pt: 'Guardar' })} onPress={save} testID="draw-save" />
          </View>
          <View style={[styles.canvas, shadow.card]} onLayout={(e) => setSize(Math.min(e.nativeEvent.layout.width, 520))} onStartShouldSetResponder={() => brush}
            onMoveShouldSetResponder={() => brush}
            onResponderTerminationRequest={() => false}
            onResponderGrant={(e) => grant(e.nativeEvent.locationX, e.nativeEvent.locationY)}
            onResponderMove={(e) => move(e.nativeEvent.locationX, e.nativeEvent.locationY)}
            onResponderRelease={release}
            onResponderTerminate={release}
            testID="draw-canvas">
            <Art d={current} size={size} onFill={tool === 'fill' ? (r) => setCurrent({ ...current, fills: { ...current.fills, [r]: color } }) : undefined} />
            {livePath ? (
              <Svg width={size} height={size} viewBox={`0 0 ${BOX} ${BOX}`} style={StyleSheet.absoluteFill} pointerEvents="none">
                <Path d={livePath} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            ) : null}
          </View>
          <View style={styles.row}>
            {PALETTE.map((c) => (
              <Squish key={c} onPress={() => setColor(c)} selected={color === c} label={c} style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchOn]}>
                <View />
              </Squish>
            ))}
          </View>
          <View style={styles.row}>
            {current.page !== 'free' && (
              <Squish onPress={() => setTool('fill')} selected={tool === 'fill'} label="fill" testID="tool-fill" style={[styles.pill, tool === 'fill' && styles.pillOn]}>
                <Text style={styles.pillText}>🪣 {T({ en: 'Fill', fr: 'Remplir', es: 'Rellenar', pt: 'Pintar' })}</Text>
              </Squish>
            )}
            {[4, 8, 16].map((w) => (
              <Squish key={w} onPress={() => { setTool('brush'); setWidth(w); }} selected={tool === 'brush' && width === w} label={`brush ${w}`} testID={`tool-brush-${w}`} style={[styles.pill, tool === 'brush' && width === w && styles.pillOn]}>
                <View style={{ width: w + 4, height: w + 4, borderRadius: w, backgroundColor: color }} />
              </Squish>
            ))}
            <Squish onPress={() => setCurrent({ ...current, strokes: current.strokes.slice(0, -1) })} label="undo" style={styles.pill}>
              <Text style={styles.pillText}>↩︎</Text>
            </Squish>
          </View>
          {canRecord && (
            <View style={styles.row}>
              <Button title={voice.recording ? T({ en: '■ Stop', fr: '■ Stop', es: '■ Parar', pt: '■ Parar' }) : T({ en: '🎤 Tell Leon about it', fr: '🎤 Raconte ton dessin', es: '🎤 Cuéntale tu dibujo', pt: '🎤 Conte sobre o desenho' })} kind="secondary" onPress={talk} testID="draw-voice" />
              {current.voice && !voice.recording && <Button title="▶︎" kind="secondary" onPress={() => void playClip(current.voice!)} />}
            </View>
          )}
          {msg && <Text style={styles.msg} testID="draw-msg">{msg}</Text>}
        </ScrollView>
      </Screen>
    );
  }

  const drawings = learner.drawings ?? [];
  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Button title={T({ en: 'Back', fr: 'Retour', es: 'Volver', pt: 'Voltar' })} kind="secondary" onPress={goHome} />
        </View>
        <Text style={styles.h1}>{T({ en: 'Draw and colour', fr: 'Dessine et colorie', es: 'Dibuja y colorea', pt: 'Desenhe e pinte' })}</Text>
        <View style={styles.row}>
          <Squish onPress={() => open('free')} label="free" testID="draw-free" style={[styles.pageCard, { justifyContent: 'center' }]}>
            <Text style={{ fontSize: 40 }}>✏️</Text>
            <Text style={styles.pageName}>{T({ en: 'Blank page', fr: 'Page blanche', es: 'Hoja en blanco', pt: 'Folha em branco' })}</Text>
          </Squish>
          {COLORING_PAGES.map((p) => (
            <Squish key={p.id} onPress={() => open(p.id)} label={T(p.name)} testID={`draw-page-${p.id}`} style={styles.pageCard}>
              <Art d={{ id: p.id, at: '', page: p.id, fills: {}, strokes: [] }} size={110} />
              <Text style={styles.pageName}>{T(p.name)}</Text>
            </Squish>
          ))}
        </View>
        {drawings.length > 0 && <Text style={styles.h2}>{T({ en: 'My gallery', fr: 'Ma galerie', es: 'Mi galería', pt: 'Minha galeria' })}</Text>}
        <View style={styles.row}>
          {drawings.map((d) => (
            <Squish key={d.id} onPress={() => setCurrent(d)} label={d.page} style={styles.pageCard} testID="gallery-item">
              <Art d={d} size={110} />
              {d.voice && <Text style={styles.pageName}>🎤</Text>}
            </Squish>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.l, gap: space.l, paddingBottom: 60 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h1: { fontFamily: fonts.displayBold, fontSize: 30, color: colors.ink, textAlign: 'center' },
  h2: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  canvas: { width: '100%', maxWidth: 520, aspectRatio: 1, alignSelf: 'center', backgroundColor: '#FFFFFF', borderRadius: radius.m, overflow: 'hidden' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, justifyContent: 'center', alignItems: 'center' },
  swatch: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'rgba(0,0,0,0.15)' },
  swatchOn: { borderWidth: 5, borderColor: colors.ink },
  pill: { minWidth: 56, minHeight: 48, paddingHorizontal: space.m, borderRadius: radius.pill, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: colors.marigold },
  pillText: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.ink },
  pageCard: { width: 130, minHeight: 150, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', padding: space.s, gap: 4, ...shadow.card },
  pageName: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink, textAlign: 'center' },
  msg: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.ink, textAlign: 'center' },
});

export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
