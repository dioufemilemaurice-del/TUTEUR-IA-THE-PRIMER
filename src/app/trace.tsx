import { Redirect, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { inventory, PROGRAMMES } from '@/core/curriculum/programme';
import { tr } from '@/core/types';
import { BOX, DIGITS, glyphFor, scoreTrace, traceableLetters, type Pt } from '@/core/writing/letters';
import { playSfx } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Button, Screen, Squish } from '@/ui/components';
import { SparkleBurst } from '@/ui/motion';
import { goHome } from '@/ui/navigation';
import { useRecordPlay } from '@/ui/play';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

type L4 = { en: string; fr: string; es: string; pt: string };
const pts = (s: readonly Pt[]) => s.map(([x, y]) => `${x},${y}`).join(' ');

/**
 * The Sand Beach: trace letters and numbers with a finger. Free practice, like
 * the games: it never changes mastery and never gives or costs sparks. A trace
 * that is off the path is simply wiped like sand, with a gentle word.
 */
export default function Trace() {
  const { learner, household, track } = useLeon();
  const params = useLocalSearchParams<{ ch?: string; daily?: string }>();
  const record = useRecordPlay();
  const recorded = useRef<string | null>(null);
  const locale = learner?.profile.locale ?? 'en-US';
  const voice = learner?.identity.voice;
  const T = (l: L4) => tr(locale, l);
  const reduceMotion = !!household?.settings.reduceMotion;

  const letters = useMemo(() => {
    const p = PROGRAMMES.find((x) => x.locale === locale) ?? PROGRAMMES[0]!;
    return traceableLetters(inventory(p).map((g) => g.g));
  }, [locale]);
  const [tab, setTab] = useState<'letters' | 'numbers'>('letters');
  const list = tab === 'letters' ? letters : DIGITS;
  // Opened from "Today with Leon": straight to the letter of the day.
  const [ch, setCh] = useState<string | null>(() => (params.ch && glyphFor(params.ch) ? params.ch : null));
  const glyph = ch ? glyphFor(ch) : null;

  const [done, setDone] = useState<Pt[][]>([]);
  const [live, setLive] = useState<Pt[]>([]);
  const [result, setResult] = useState<'pass' | 'retry' | null>(null);
  const [demo, setDemo] = useState<Pt[][] | null>(null);
  const [burst, setBurst] = useState(0);
  const size = useRef(300);
  const liveRef = useRef<Pt[]>([]);
  const doneRef = useRef<Pt[][]>([]);
  const demoTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const say = (text: string) => {
    stopSpeaking();
    void speak(text, { locale, voice });
  };

  useEffect(() => {
    if (params.ch && glyphFor(params.ch)) {
      track({ e: 'activity_start', k: 'trace' });
      say(T({ en: `Let’s write ${params.ch}. Start at the green dot.`, fr: `On écrit ${params.ch}. Commence au point vert.`, es: `Vamos a escribir ${params.ch}. Empieza en el punto verde.`, pt: `Vamos escrever ${params.ch}. Comece no ponto verde.` }));
    }
    return () => {
      if (demoTimer.current) clearInterval(demoTimer.current);
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = () => {
    doneRef.current = [];
    liveRef.current = [];
    setDone([]);
    setLive([]);
    setResult(null);
  };

  const open = (c: string) => {
    track({ e: 'activity_start', k: 'trace' });
    reset();
    setCh(c);
    playSfx('whoosh');
    say(T({ en: `Let’s write ${c}. Start at the green dot.`, fr: `On écrit ${c}. Commence au point vert.`, es: `Vamos a escribir ${c}. Empieza en el punto verde.`, pt: `Vamos escrever ${c}. Comece no ponto verde.` }));
  };

  const finish = (strokes: Pt[][]) => {
    if (!glyph) return;
    const r = scoreTrace(glyph, strokes);
    if (r.pass) {
      setResult('pass');
      if (ch && recorded.current !== ch) {
        recorded.current = ch;
        record('trace', ch);
      }
      setBurst((b) => b + 1);
      playSfx('chime');
      say(r.hint
        ? T({ en: 'You wrote it! Next time, try starting at the green dot.', fr: 'Tu l’as écrit ! La prochaine fois, essaie de partir du point vert.', es: '¡Lo escribiste! La próxima vez, empieza en el punto verde.', pt: 'Você escreveu! Da próxima vez, comece no ponto verde.' })
        : T({ en: 'You wrote it! Beautiful.', fr: 'Tu l’as écrit ! C’est très beau.', es: '¡Lo escribiste! Muy bonito.', pt: 'Você escreveu! Ficou lindo.' }));
    } else {
      setResult('retry');
      playSfx('tryAgain');
      say(T({ en: 'The sand washed it away. Let’s follow the path again, slowly.', fr: 'La vague a tout effacé. On suit encore le chemin, doucement.', es: 'La ola lo borró. Sigamos el camino otra vez, despacio.', pt: 'A onda apagou. Vamos seguir o caminho de novo, devagar.' }));
      setTimeout(reset, 900);
    }
  };

  const toBox = (x: number, y: number): Pt => [Math.round((x / size.current) * BOX.w * 10) / 10, Math.round((y / size.current) * BOX.w * 10) / 10];

  // Plain responder props: the pad becomes the touch responder for the whole stroke.
  const grant = (x: number, y: number) => {
    liveRef.current = [toBox(x, y)];
    setLive(liveRef.current);
  };
  const move = (x: number, y: number) => {
    liveRef.current = [...liveRef.current, toBox(x, y)];
    setLive(liveRef.current);
  };
  const release = () => {
    const stroke = liveRef.current;
    liveRef.current = [];
    setLive([]);
    if (stroke.length < 2) return;
    doneRef.current = [...doneRef.current, stroke];
    setDone(doneRef.current);
    if (glyph && doneRef.current.length >= glyph.strokes.length) finish(doneRef.current);
  };

  const showMe = () => {
    if (!glyph || demo) return;
    reset();
    say(T({ en: 'Watch my finger.', fr: 'Regarde mon doigt.', es: 'Mira mi dedo.', pt: 'Olhe o meu dedo.' }));
    if (reduceMotion) {
      setDemo(glyph.strokes.map((s) => [...s]));
      setTimeout(() => setDemo(null), 1800);
      return;
    }
    let s = 0;
    let i = 1;
    const drawn: Pt[][] = [[]];
    demoTimer.current = setInterval(() => {
      const stroke = glyph.strokes[s];
      if (!stroke) {
        clearInterval(demoTimer.current!);
        demoTimer.current = null;
        setTimeout(() => setDemo(null), 700);
        return;
      }
      drawn[s] = stroke.slice(0, i + 1) as Pt[];
      setDemo(drawn.map((x) => [...x]));
      i += 1;
      if (i >= stroke.length) {
        s += 1;
        i = 1;
        drawn.push([]);
      }
    }, 70);
  };

  if (!learner) return <Redirect href="/welcome" />;

  const next = glyph ? glyph.strokes[Math.min(done.length, glyph.strokes.length - 1)] : null;
  const idx = ch ? list.indexOf(ch) : -1;

  return (
    <Screen tint="#F6E7C8">
      <ScrollView contentContainerStyle={styles.scroll} scrollEnabled={!ch}>
        <View style={styles.head}>
          <Button title={T({ en: 'Island', fr: 'L’île', es: 'La isla', pt: 'A ilha' })} kind="secondary" onPress={() => (ch ? setCh(null) : router.back())} testID="trace-back" />
        </View>

        {!ch && (
          <View style={{ gap: space.l }}>
            <Text style={styles.h1}>{T({ en: 'Write in the sand', fr: 'Écris dans le sable', es: 'Escribe en la arena', pt: 'Escreva na areia' })}</Text>
            <View style={styles.tabs}>
              <Squish onPress={() => setTab('letters')} selected={tab === 'letters'} style={[styles.tab, tab === 'letters' && styles.tabOn]} label="abc" testID="trace-tab-letters">
                <Text style={styles.tabText}>abc</Text>
              </Squish>
              <Squish onPress={() => setTab('numbers')} selected={tab === 'numbers'} style={[styles.tab, tab === 'numbers' && styles.tabOn]} label="123" testID="trace-tab-numbers">
                <Text style={styles.tabText}>123</Text>
              </Squish>
            </View>
            <View style={styles.grid}>
              {list.map((c) => (
                <Squish key={c} onPress={() => open(c)} label={c} style={styles.cell} testID={`trace-${c}`}>
                  <Text style={styles.cellText}>{c}</Text>
                </Squish>
              ))}
            </View>
          </View>
        )}

        {ch && glyph && (
          <View style={styles.center}>
            <View
              style={styles.pad}
              onLayout={(e) => (size.current = e.nativeEvent.layout.width)}
              testID="trace-pad"
              accessibilityLabel={T({ en: `Tracing pad for ${ch}`, fr: `Zone pour tracer ${ch}`, es: `Zona para trazar ${ch}`, pt: `Área para traçar ${ch}` })}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderTerminationRequest={() => false}
              onResponderGrant={(e) => grant(e.nativeEvent.locationX, e.nativeEvent.locationY)}
              onResponderMove={(e) => move(e.nativeEvent.locationX, e.nativeEvent.locationY)}
              onResponderRelease={release}
              onResponderTerminate={release}
            >
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <Svg width="100%" height="100%" viewBox={`0 0 ${BOX.w} ${BOX.h}`}>
                  <Line x1={4} x2={96} y1={BOX.ascender} y2={BOX.ascender} stroke="#E3CFA6" strokeWidth={0.8} />
                  <Line x1={4} x2={96} y1={BOX.xHeight} y2={BOX.xHeight} stroke="#D9BF8C" strokeWidth={0.8} strokeDasharray="3 3" />
                  <Line x1={4} x2={96} y1={BOX.baseline} y2={BOX.baseline} stroke="#B9965B" strokeWidth={1.2} />
                  {glyph.strokes.map((s, k) => (
                    <Polyline key={`g${k}`} points={pts(s)} fill="none" stroke="#E9D6AE" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                  {glyph.strokes.map((s, k) => (
                    <Polyline key={`c${k}`} points={pts(s)} fill="none" stroke="#C9AC74" strokeWidth={1} strokeDasharray="2 3" />
                  ))}
                  {(demo ?? []).map((s, k) => (
                    <Polyline key={`d${k}`} points={pts(s)} fill="none" stroke={colors.skyDeep} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                  {[...done, live].map((s, k) => (
                    <Polyline key={`m${k}`} points={pts(s)} fill="none" stroke={result === 'pass' ? colors.success : colors.marigoldDeep} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                  {next && result !== 'pass' && !demo && (
                    <>
                      <Circle cx={next[0]![0]} cy={next[0]![1]} r={5} fill={colors.meadowDeep} stroke="#FFFFFF" strokeWidth={1.5} />
                      {next[1] && <Circle cx={next[1]![0]} cy={next[1]![1]} r={1.6} fill={colors.meadowDeep} />}
                    </>
                  )}
                </Svg>
              </View>
              <SparkleBurst trigger={burst} radius={110} />
            </View>
            <Text style={styles.hint}>
              {T({ en: 'Strokes', fr: 'Traits', es: 'Trazos', pt: 'Traços' })}: {Math.min(done.length, glyph.strokes.length)} / {glyph.strokes.length}
            </Text>
            <View style={styles.row}>
              <Button title={T({ en: 'Show me', fr: 'Montre-moi', es: 'Muéstrame', pt: 'Me mostre' })} kind="secondary" onPress={showMe} testID="trace-show" />
              <Button title={T({ en: 'Wipe', fr: 'Effacer', es: 'Borrar', pt: 'Apagar' })} kind="quiet" onPress={reset} testID="trace-wipe" />
              {result === 'pass' && idx >= 0 && idx < list.length - 1 && <Button title={T({ en: 'Next', fr: 'Suivant', es: 'Siguiente', pt: 'Próximo' })} onPress={() => open(list[idx + 1]!)} testID="trace-next" />}
            </View>
            {result === 'pass' && !!params.daily && <Button title={T({ en: 'Back to Leon', fr: 'Retour à Léon', es: 'Volver con Leon', pt: 'Voltar ao Leon' })} onPress={goHome} testID="trace-home" />}
            {result === 'pass' && <Text style={styles.well} testID="trace-pass">{T({ en: 'You wrote it!', fr: 'Tu l’as écrit !', es: '¡Lo escribiste!', pt: 'Você escreveu!' })}</Text>}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.l, gap: space.l, paddingBottom: 60, minHeight: '100%' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h1: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink, textAlign: 'center' },
  tabs: { flexDirection: 'row', justifyContent: 'center', gap: space.m },
  tab: { minWidth: 96, height: 56, borderRadius: radius.pill, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  tabOn: { backgroundColor: colors.marigold },
  tabText: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.m },
  cell: { width: 64, height: 64, borderRadius: radius.m, backgroundColor: '#FFF8EA', alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  cellText: { fontFamily: fonts.reading, fontSize: 32, color: colors.ink },
  center: { alignItems: 'center', gap: space.m },
  pad: { width: 300, height: 330, borderRadius: radius.l, backgroundColor: '#F3DDB0', ...shadow.card, overflow: 'hidden' },
  hint: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.inkSoft },
  row: { flexDirection: 'row', gap: space.m, flexWrap: 'wrap', justifyContent: 'center' },
  well: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.success },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
