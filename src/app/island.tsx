import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { dailyTime } from '@/core/parent/time';
import { tr } from '@/core/types';
import { CHAPTERS, finishedLessons, isOpen, name, openChapters, PLACES, sparksAvailable, type Chapter, type Place } from '@/core/world/island';
import { playSfx } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import { t } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Card, Screen, Squish } from '@/ui/components';
import { Rise } from '@/ui/motion';
import { NavBar } from '@/ui/NavBar';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';
import { IslandGround, PlaceGlyph, SparkIcon } from '@/ui/world';

/**
 * Leon's Island: the map the child explores. Places open with finished
 * lessons (never with money or time), chapters of the story open the same
 * way, and Leon reads every chapter aloud. Nothing here can be lost.
 */
export default function Island() {
  const { learner, household } = useLeon();
  const { width } = useWindowDimensions();
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [note, setNote] = useState<string | null>(null);
  if (!learner) return <Redirect href="/welcome" />;
  const locale = learner.profile.locale;
  const voice = learner.identity.voice;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const mapW = Math.min(width - space.l * 2, 560);
  const mapH = (mapW * 300) / 360;
  const done = finishedLessons(learner);
  const chapters = openChapters(learner);

  const say = (text: string) => {
    stopSpeaking();
    setNote(text);
    void speak(text, { locale, voice });
  };

  const go = (p: Place) => {
    if (!isOpen(p, learner)) {
      const left = p.opensAfter - done;
      say(
        T({
          en: `${name(p, locale)} is still asleep. ${left} more lesson${left > 1 ? 's' : ''} and it wakes up.`,
          fr: `${name(p, locale)} dort encore. Encore ${left} leçon${left > 1 ? 's' : ''} et elle se réveille.`,
          es: `${name(p, locale)} todavía duerme. ${left} lección${left > 1 ? 'es' : ''} más y se despierta.`,
          pt: `${name(p, locale)} ainda está dormindo. Mais ${left} lição${left > 1 ? 'ões' : ''} e acorda.`,
        }),
      );
      return;
    }
    if ((p.id === 'village' || p.id === 'forest') && dailyTime(learner, household.settings, new Date()).restNow) {
      return say(t(locale, 'restText'));
    }
    playSfx('whoosh');
    switch (p.id) {
      case 'village':
        return router.push({ pathname: '/lesson', params: { plan: 'reading' } });
      case 'forest':
        return router.push({ pathname: '/lesson', params: { plan: 'math' } });
      case 'library':
        return router.push('/library');
      case 'workshop':
        return router.push('/studio');
      case 'house':
        return router.push('/house');
      case 'stage':
        return router.push('/songs');
      case 'harbour':
        return router.push('/games');
      case 'beach':
        return router.push('/trace');
      case 'lighthouse':
        return readChapter(chapters[chapters.length - 1]!);
    }
  };

  const readChapter = (c: Chapter) => {
    stopSpeaking();
    setNote(null);
    setChapter(c);
    playSfx('page');
    void speak(tr(locale, c.text), { locale, voice });
  };

  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Text style={styles.h1} accessibilityRole="header">{T({ en: 'Leon’s Island', fr: 'L’île de Léon', es: 'La isla de Leon', pt: 'A ilha do Leon' })}</Text>
          <View style={styles.sparks} accessibilityLabel={T({ en: `${sparksAvailable(learner)} sparks`, fr: `${sparksAvailable(learner)} étincelles`, es: `${sparksAvailable(learner)} chispas`, pt: `${sparksAvailable(learner)} faíscas` })} testID="spark-count">
            <SparkIcon />
            <Text style={styles.sparkText}>{sparksAvailable(learner)}</Text>
          </View>
        </View>

        <View style={[styles.map, { width: mapW, height: mapH }]} testID="island-map">
          <IslandGround night={household.settings.reduceMotion ? false : new Date().getHours() >= 19} />
          {PLACES.map((p) => {
            const open = isOpen(p, learner);
            return (
              <View key={p.id} style={[styles.place, { left: (p.x / 360) * mapW - 30, top: (p.y / 300) * mapH - 34 }]}>
                <Squish onPress={() => go(p)} label={name(p, locale)} testID={`place-${p.id}`} style={styles.placeBtn}>
                  <PlaceGlyph id={p.id} size={52} locked={!open} />
                </Squish>
              </View>
            );
          })}
        </View>

        {note && (
          <Rise>
            <Card style={styles.note}>
              <Text style={styles.noteText} testID="island-note">{note}</Text>
            </Card>
          </Rise>
        )}

        <Text style={styles.h2}>{T({ en: 'The story', fr: 'L’histoire', es: 'La historia', pt: 'A história' })}</Text>
        <View style={styles.chapters}>
          {CHAPTERS.map((c) => {
            const open = chapters.includes(c);
            return (
              <Squish key={c.n} onPress={() => (open ? readChapter(c) : say(T({ en: 'This chapter is still asleep. Keep learning and it will wake up.', fr: 'Ce chapitre dort encore. Continue d’apprendre et il se réveillera.', es: 'Este capítulo todavía duerme. Sigue aprendiendo y se despertará.', pt: 'Este capítulo ainda está dormindo. Continue aprendendo e ele vai acordar.' })))} label={open ? tr(locale, c.title) : `${c.n}`} testID={`chapter-${c.n}`} style={[styles.chapter, !open && styles.chapterLocked, chapter?.n === c.n && styles.chapterOn]}>
                <Text style={styles.chapterN}>{c.n}</Text>
                {open && <Text style={styles.chapterTitle} numberOfLines={2}>{tr(locale, c.title)}</Text>}
              </Squish>
            );
          })}
        </View>
        {chapter && (
          <Rise key={chapter.n}>
            <Card style={{ gap: space.s }}>
              <Text style={styles.h3}>{tr(locale, chapter.title)}</Text>
              <Text style={styles.story} testID="chapter-text">{tr(locale, chapter.text)}</Text>
            </Card>
          </Rise>
        )}
      </ScrollView>
      <NavBar locale={locale} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.l, gap: space.l, paddingBottom: 120, alignItems: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', alignSelf: 'stretch' },
  h1: { fontFamily: fonts.displayBold, fontSize: 30, color: colors.ink },
  h2: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, alignSelf: 'flex-start' },
  h3: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
  sparks: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.paper, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, ...shadow.lift },
  sparkText: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.ink },
  map: { borderRadius: radius.l, overflow: 'hidden', ...shadow.card },
  place: { position: 'absolute', width: 60, height: 60 },
  placeBtn: { width: 60, height: 60, alignItems: 'center', justifyContent: 'center' },
  note: { alignSelf: 'stretch' },
  noteText: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.ink, lineHeight: 24 },
  chapters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, alignSelf: 'stretch' },
  chapter: { width: 104, minHeight: 72, borderRadius: radius.m, backgroundColor: colors.paper, padding: space.s, gap: 2, ...shadow.lift },
  chapterLocked: { backgroundColor: colors.paperShade, opacity: 0.7 },
  chapterOn: { borderWidth: 3, borderColor: colors.marigold },
  chapterN: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.marigoldDeep },
  chapterTitle: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },
  story: { fontFamily: fonts.reading, fontSize: 19, lineHeight: 30, color: colors.ink },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
