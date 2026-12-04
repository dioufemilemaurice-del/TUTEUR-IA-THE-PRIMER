import { Redirect, router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { metGraphemes } from '@/core/games/rounds';
import { songsFor, type Song } from '@/core/songs/songs';
import { tr } from '@/core/types';
import { playMusic, stopMusic } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Button, Screen, Squish } from '@/ui/components';
import { Picture } from '@/ui/illustrations';
import { Rise } from '@/ui/motion';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * The Stage: Leon chants a song over an original backing tune, one line at a
 * time, and the line being sung lights up so the child can follow the words.
 * Songs end on their own; nothing here is scored.
 */
export default function Songs() {
  const { learner, track } = useLeon();
  const [song, setSong] = useState<Song | null>(null);
  const [line, setLine] = useState(-1);
  const run = useRef(0);
  const locale = learner?.profile.locale ?? 'en-US';
  const songs = useMemo(() => (learner ? songsFor(locale, metGraphemes(learner)) : []), [learner, locale]);

  useEffect(
    () => () => {
      run.current++;
      stopMusic();
      stopSpeaking();
    },
    [],
  );

  if (!learner) return <Redirect href="/welcome" />;
  const voice = learner.identity.voice;

  const sing = async (s: Song) => {
    const id = ++run.current;
    stopSpeaking();
    track({ e: 'activity_start', k: 'song' });
    setSong(s);
    playMusic(s.tune);
    for (let i = 0; i < s.lines.length; i++) {
      if (run.current !== id) return;
      setLine(i);
      await speak(s.lines[i]!.text, { locale, voice });
    }
    if (run.current !== id) return;
    track({ e: 'activity_done', k: 'song' });
    setLine(-1);
    stopMusic();
  };

  const stop = () => {
    run.current++;
    stopMusic();
    stopSpeaking();
    setLine(-1);
    setSong(null);
  };

  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Text style={styles.h1} accessibilityRole="header">{tr(locale, { en: 'The Stage', fr: 'La scène', es: 'El escenario', pt: 'O palco' })}</Text>
          <Button title={tr(locale, { en: 'Back', fr: 'Retour', es: 'Volver', pt: 'Voltar' })} kind="secondary" onPress={() => { stop(); router.back(); }} testID="songs-back" />
        </View>
        {!song ? (
          <View style={styles.list}>
            {songs.map((s) => (
              <Squish key={s.id} onPress={() => sing(s)} label={s.title} testID={`song-${s.id}`} style={[styles.songCard, shadow.card]}>
                <Picture id={s.lines.find((l) => l.picture)?.picture ?? 'star'} size={64} />
                <Text style={styles.songTitle}>{s.title}</Text>
              </Squish>
            ))}
            <Text style={styles.note}>{tr(locale, { en: 'Leon chants the words; the music is made for LEON.', fr: 'Léon scande les paroles ; la musique est composée pour LEON.', es: 'Leon recita las palabras al ritmo; la música está hecha para LEON.', pt: 'Leon canta falando as palavras; a música foi feita para o LEON.' })}</Text>
          </View>
        ) : (
          <Rise>
            <View style={[styles.sheet, shadow.card]} testID="song-sheet">
              <Text style={styles.h2}>{song.title}</Text>
              {song.lines.map((l, i) => (
                <View key={i} style={[styles.line, i === line && styles.lineOn]} testID={i === line ? 'line-on' : undefined}>
                  {l.picture && <Picture id={l.picture} size={36} />}
                  <Text style={[styles.lineText, i === line && styles.lineTextOn]}>{l.text}</Text>
                </View>
              ))}
              <View style={styles.actions}>
                <Button title={tr(locale, { en: 'Again', fr: 'Encore', es: 'Otra vez', pt: 'De novo' })} onPress={() => sing(song)} testID="song-again" />
                <Button title={tr(locale, { en: 'Other songs', fr: 'Autres chansons', es: 'Otras canciones', pt: 'Outras canções' })} kind="secondary" onPress={stop} testID="song-stop" />
              </View>
            </View>
          </Rise>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.l, gap: space.l, paddingBottom: 80 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h1: { fontFamily: fonts.displayBold, fontSize: 30, color: colors.ink },
  h2: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  songCard: { width: 150, padding: space.m, borderRadius: radius.l, backgroundColor: colors.paper, alignItems: 'center', gap: space.s, borderBottomWidth: 6, borderBottomColor: colors.marigold },
  songTitle: { fontFamily: fonts.display, fontSize: 17, color: colors.ink, textAlign: 'center' },
  note: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft, width: '100%' },
  sheet: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.l, gap: space.s },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s, padding: space.s, borderRadius: radius.m },
  lineOn: { backgroundColor: '#FFE7A8' },
  lineText: { flex: 1, fontFamily: fonts.reading, fontSize: 20, lineHeight: 28, color: colors.inkSoft },
  lineTextOn: { color: colors.ink },
  actions: { flexDirection: 'row', gap: space.m, flexWrap: 'wrap', marginTop: space.s },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
