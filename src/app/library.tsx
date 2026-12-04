import { Redirect } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { STORIES, type PictureId, type Story } from '@/core/curriculum/content';
import { SKILLS } from '@/core/curriculum/skills';
import { STORY_THEMES, storySkillFor, type StoryTheme } from '@/core/curriculum/story-check';
import { tr } from '@/core/types';
import { stickersFromEpisodes } from '@/core/rewards/stickers';
import { requestStory } from '@/services/stories';
import { speak, stopSpeaking } from '@/services/voice';
import { t } from '@/state/i18n';
import { store, useLeon } from '@/state/LeonContext';
import { Button, ChoiceCard, Screen, Squish } from '@/ui/components';
import { ILLUSTRATED, Picture } from '@/ui/illustrations';
import { NavBar } from '@/ui/NavBar';
import { Sticker, tiltFor } from '@/ui/stickers';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * Library: decodable stories that unlock only when their letters have been
 * taught. "Read to me" highlights each word as LEON reads (echo reading);
 * "I'll read" lets the child read, then answers a literal question.
 */
function Reader({ story, onClose }: { story: Story; onClose: () => void }) {
  const { learner, saveLearner } = useLeon();
  const [page, setPage] = useState(0);
  const [word, setWord] = useState(-1);
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const locale = learner!.profile.locale;
  const words = story.pages[page]!.text.split(' ');

  useEffect(() => () => stopSpeaking(), []);

  const readToMe = async () => {
    for (let i = 0; i < words.length; i++) {
      setWord(i);
      await speak(words[i]!, { locale, voice: learner!.identity.voice });
    }
    setWord(-1);
  };

  const answer = async (choice: string) => {
    const q = story.question!;
    const correct = choice === q.answer;
    const next = store.recordObservation(learner!, {
      skillId: 'en.comp.literal',
      outcome: correct ? 'correct' : 'incorrect',
      assisted: false,
      hintsUsed: 0,
      modality: 'touch',
      captureConfidence: 1,
      at: new Date().toISOString(),
    });
    await saveLearner(next);
    const msg = correct ? 'Yes! You found it in the story.' : `Let's look back. Page 2 says: "${story.pages[1]!.text}"`;
    setResult(msg);
    await speak(msg, { locale, voice: learner!.identity.voice });
  };

  return (
    <View style={{ flex: 1, padding: space.l, gap: space.m }} testID={`reader-${story.id}`}>
      <View style={styles.readerTop}>
        <Button title={t(locale, 'back')} kind="secondary" onPress={onClose} />
        <Text style={styles.pageNo}>{page + 1} / {story.pages.length}</Text>
      </View>
      {story.id.startsWith('ai-') && <Text style={styles.aiBadge} testID="ai-story-badge">{tr(locale, { en: 'Written with AI · checked by LEON', fr: 'Écrite avec l’IA · vérifiée par LEON', es: 'Escrita con IA · revisada por LEON', pt: 'Escrita com IA · verificada pelo LEON' })}</Text>}
      {!asking ? (
        <View style={[styles.page, shadow.card]}>
          <Picture id={story.pages[page]!.picture} size={150} />
          <Text style={styles.storyText} accessibilityLabel={story.pages[page]!.text}>
            {words.map((w, i) => (
              <Text key={i} style={i === word ? styles.wordOn : undefined}>
                {w}{i < words.length - 1 ? ' ' : ''}
              </Text>
            ))}
          </Text>
        </View>
      ) : (
        <View style={[styles.page, shadow.card]}>
          <Text style={styles.storyText}>{story.question!.prompt}</Text>
          <View style={{ gap: space.s, width: '100%' }}>
            {story.question!.choices.map((c) => (
              <ChoiceCard key={c} label={c} onPress={() => answer(c)} size="s" testID={`answer-${c}`} />
            ))}
          </View>
          {result && <Text style={styles.result}>{result}</Text>}
        </View>
      )}
      <View style={styles.readerActions}>
        {!asking && <Button title={t(locale, 'readToMe')} kind="secondary" onPress={readToMe} />}
        {!asking && page < story.pages.length - 1 && <Button title={t(locale, 'next')} onPress={() => { stopSpeaking(); setWord(-1); setPage(page + 1); }} testID="story-next" />}
        {!asking && page === story.pages.length - 1 && story.question && <Button title={t(locale, 'question')} onPress={() => setAsking(true)} testID="story-question" />}
      </View>
    </View>
  );
}

const THEME_PICTURE: Record<StoryTheme, PictureId> = { animals: 'pig', sea: 'fish', friends: 'ant', food: 'apple', space: 'moon', garden: 'melon', music: 'star' };

/** Connected mode only: Leon asks the gateway for a brand-new decodable story. */
function NewStory({ onStory }: { onStory: (s: Story) => void }) {
  const { learner, household } = useLeon();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const locale = learner!.profile.locale;
  const base = household.settings.serverUrl;
  const skillId = storySkillFor(learner!.skills, locale);
  if (household.settings.mode !== 'connected' || !base || !skillId) return null;
  const ask = async (theme: StoryTheme) => {
    setBusy(true);
    setMsg(tr(locale, { en: 'Leon is writing…', fr: 'Léon écrit…', es: 'Leon está escribiendo…', pt: 'Leon está escrevendo…' }));
    const story = await requestStory(base, skillId, theme);
    setBusy(false);
    if (story) {
      setMsg(null);
      onStory(story);
    } else setMsg(tr(locale, { en: 'No new story this time. Pick a book from the shelf!', fr: 'Pas de nouvelle histoire cette fois. Choisis un livre sur l’étagère !', es: 'Esta vez no hay historia nueva. ¡Elige un libro del estante!', pt: 'Desta vez não tem história nova. Escolha um livro da estante!' }));
  };
  return (
    <View style={[styles.newStory, shadow.card]} testID="new-story">
      <Text style={styles.h3}>{tr(locale, { en: 'A new story, just for now', fr: 'Une histoire toute neuve', es: 'Una historia nueva', pt: 'Uma história novinha' })}</Text>
      <Text style={styles.bookSub}>{tr(locale, { en: 'Written with AI, then checked by LEON: only letters you know.', fr: 'Écrite avec l’IA, puis vérifiée par LEON : seulement des lettres que tu connais.', es: 'Escrita con IA y revisada por LEON: solo letras que conoces.', pt: 'Escrita com IA e verificada pelo LEON: só letras que você conhece.' })}</Text>
      <View style={styles.themes}>
        {STORY_THEMES.map((th) => (
          <Squish key={th} onPress={() => !busy && ask(th)} disabled={busy} label={th} testID={`theme-${th}`} style={styles.theme}>
            <Picture id={THEME_PICTURE[th]} size={44} />
          </Squish>
        ))}
      </View>
      {msg && <Text style={styles.result}>{msg}</Text>}
    </View>
  );
}

export default function Library() {
  const { learner } = useLeon();
  const [open, setOpen] = useState<Story | null>(null);
  if (!learner) return <Redirect href="/welcome" />;
  const locale = learner.profile.locale;
  const isUnlocked = (s: Story) => {
    const st = learner.skills[s.requires];
    return !!st && (st.independentCorrect >= 1 || st.status === 'mastered');
  };
  // Books the child can read first; then only the next few locked ones, so the shelf stays short.
  const all = STORIES.filter((s) => s.locale === locale);
  const unlockedBooks = all.filter(isUnlocked);
  const order = (s: Story) => SKILLS.findIndex((k) => k.id === s.requires);
  const lockedBooks = all.filter((s) => !isUnlocked(s)).sort((a, b) => order(a) - order(b));
  const stories = [...unlockedBooks, ...lockedBooks.slice(0, 4)];
  const moreLocked = lockedBooks.length - 4;
  const stickers = stickersFromEpisodes(learner.episodes, ILLUSTRATED);
  if (open) {
    return (
      <Screen tint={colors.skyHigh}>
        <Reader story={open} onClose={() => setOpen(null)} />
      </Screen>
    );
  }
  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m }}>
        <Text style={styles.h1}>{t(locale, 'myLibrary')}</Text>
        <NewStory onStory={setOpen} />
        <View style={styles.shelf}>
          {stories.map((s) => {
            const unlocked = isUnlocked(s);
            return (
              <Squish key={s.id} onPress={() => unlocked && setOpen(s)} disabled={!unlocked} label={s.title} testID={`book-${s.id}`} style={[styles.book, shadow.card]}>
                <Picture id={s.pages[0]!.picture} size={92} />
                <Text style={styles.bookTitle}>{s.title}</Text>
                <Text style={styles.bookSub}>{unlocked ? `${s.pages.length} pages` : tr(locale, { fr: 'Bientôt : continue tes leçons', es: 'Pronto: sigue con tus lecciones', pt: 'Em breve: continue suas lições', en: 'Unlocks as you learn its letters' })}</Text>
              </Squish>
            );
          })}
        </View>
        {moreLocked > 0 && (
          <Text style={styles.bookSub} testID="more-books">
            {tr(locale, { en: `+ ${moreLocked} more books wake up as you learn`, fr: `+ ${moreLocked} autres livres se réveillent quand tu apprends`, es: `+ ${moreLocked} libros más despiertan mientras aprendes`, pt: `+ ${moreLocked} livros a mais acordam enquanto você aprende` })}
          </Text>
        )}

        <Text style={styles.h2} testID="sticker-album">{t(locale, 'myStickers')}</Text>
        {stickers.length === 0 ? (
          <Text style={styles.bookSub}>{t(locale, 'noStickers')}</Text>
        ) : (
          <View style={styles.album}>
            {stickers.map((st, i) => (
              <View key={st.episodeId} testID={`sticker-${i}`}>
                <Sticker id={st.picture} size={52} tilt={tiltFor(i)} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      <NavBar locale={locale} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.displayBold, fontSize: 32, color: colors.ink },
  h3: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
  newStory: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.m, gap: space.s },
  themes: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  theme: { width: 64, height: 64, borderRadius: radius.m, backgroundColor: colors.skyHigh, alignItems: 'center', justifyContent: 'center' },
  aiBadge: { alignSelf: 'center', fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.inkSoft, backgroundColor: '#FFF6E0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  h2: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, marginTop: space.m },
  album: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, padding: space.m, borderRadius: radius.l, backgroundColor: '#FFF6E0', borderWidth: 2, borderColor: '#F3DDAA', borderStyle: 'dashed' },
  shelf: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  book: { width: 160, padding: space.m, borderRadius: radius.l, backgroundColor: colors.paper, alignItems: 'center', gap: 4, borderLeftWidth: 10, borderLeftColor: colors.coral },
  bookTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, textAlign: 'center' },
  bookSub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft, textAlign: 'center' },
  readerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pageNo: { fontFamily: fonts.bodyMedium, color: colors.inkSoft },
  page: { flex: 1, backgroundColor: colors.paper, borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.l },
  storyText: { fontFamily: fonts.reading, fontSize: 36, lineHeight: 52, color: colors.ink, textAlign: 'center' },
  wordOn: { backgroundColor: '#FFE7A8', color: colors.consonant },
  result: { fontFamily: fonts.bodyMedium, fontSize: 18, color: colors.ink, textAlign: 'center' },
  readerActions: { flexDirection: 'row', gap: space.m, justifyContent: 'center', flexWrap: 'wrap' },
});
