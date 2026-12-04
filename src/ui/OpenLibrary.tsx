import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { canOpenBookLevel, FREE_OPEN_LEVELS } from '@/core/commerce/plans';
import { dailyPlan } from '@/core/daily/ritual';
import { attribution, coReadingPrompt, levelName, LEVELS, openBooks, sourceName, suggestedLevel, type OpenBook } from '@/core/library/open-books';
import { tr, type Locale } from '@/core/types';
import { cachedPicture, keepPicture } from '@/services/bookCache';
import { pictureUri, setPictureStore } from '@/services/openBooks';
import { speak, stopSpeaking } from '@/services/voice';
import { t } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Button, Squish } from './components';
import { StepIcon } from './TodayPath';
import { colors, fonts, radius, shadow, space } from './theme';

setPictureStore({ cached: cachedPicture, keep: keepPicture });

const PAGE = 12;
const SPINE = [colors.coral, colors.marigold, colors.meadowDeep, colors.consonant, '#8A63D2'];

/** Shows a book picture loaded on demand, with Leon's own picture as the fallback. */
function BookPicture({ book, page, size, allowed }: { book: OpenBook; page: number; size: number; allowed: boolean }) {
  const key = `${book.id}:${page}`;
  const [res, setRes] = useState<{ key: string; uri: string | null } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (allowed) void pictureUri(book, page).then((u) => live && setRes({ key: `${book.id}:${page}`, uri: u }));
    return () => {
      live = false;
    };
  }, [book, page, allowed]);
  const uri = allowed && res?.key === key ? res.uri : null;
  const failed = failedKey === key;
  if (!uri || failed)
    return (
      <View style={{ width: size, height: size * 0.75, borderRadius: radius.m, backgroundColor: '#F1EAFF', alignItems: 'center', justifyContent: 'center' }}>
        <StepIcon kind="reading" size={Math.round(size * 0.4)} color="#8A63D2" />
      </View>
    );
  // Book Dash pages carry a description of the picture: screen readers read it; others stay decorative.
  const alt = page >= 0 ? book.alt?.[page] : undefined;
  return (
    <Image
      source={{ uri }}
      onError={() => setFailedKey(key)}
      style={{ width: size, height: size * 0.75, borderRadius: radius.m }}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
      accessible={!!alt}
      accessibilityRole={alt ? 'image' : undefined}
      accessibilityLabel={alt}
      alt={alt ?? ''}
    />
  );
}

export function OpenReader({ book, onClose }: { book: OpenBook; onClose: () => void }) {
  const { learner, saveLearner, household, track } = useLeon();
  const locale = learner!.profile.locale;
  const allowed = household.settings.bookPictures !== false;
  const [page, setPage] = useState(0);
  const [sentence, setSentence] = useState(-1);
  const [tips, setTips] = useState(false);
  const last = page === book.p.length; // the credits page
  const sentences = useMemo(() => (book.p[page] ?? '').match(/[^.!?…]+[.!?…»"”]*\s*/g) ?? [book.p[page] ?? ''], [book, page]);
  const finished = useRef(false);
  const latest = useRef(learner!);
  useEffect(() => {
    latest.current = learner!;
  });
  useEffect(() => {
    track({ e: 'activity_start', k: 'story', x: dailyPlan(latest.current, new Date()).complete });
    return () => {
      stopSpeaking();
      if (!finished.current) track({ e: 'activity_abandon', k: 'story' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);
  useEffect(() => {
    if (!last || finished.current) return;
    finished.current = true;
    const m = latest.current;
    const at = new Date().toISOString();
    void saveLearner({ ...m, storyLog: [...(m.storyLog ?? []), { storyId: book.id, at }].slice(-300), storiesRead: [...new Set([...(m.storiesRead ?? []), book.id])] });
    track({ e: 'activity_done', k: 'story' });
    track({ e: 'story_read', k: 'story' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last]);

  const readToMe = async () => {
    for (let i = 0; i < sentences.length; i++) {
      setSentence(i);
      await speak(sentences[i]!.trim(), { locale, voice: learner!.identity.voice, book: true });
    }
    setSentence(-1);
  };
  const go = (to: number) => {
    stopSpeaking();
    setSentence(-1);
    setPage(to);
  };

  return (
    <View style={{ flex: 1, padding: space.l, gap: space.m }} testID={`open-reader-${book.id}`}>
      <View style={styles.top}>
        <Button title={t(locale, 'back')} kind="secondary" onPress={onClose} />
        <Text style={styles.pageNo}>{last ? '♥' : `${page + 1} / ${book.p.length}`}</Text>
      </View>
      <Text style={styles.together}>{tr(locale, { en: 'Read together · a book to share', fr: 'On lit ensemble · un livre à partager', es: 'Leemos juntos · un libro para compartir', pt: 'Lemos juntos · um livro para compartilhar' })}</Text>
      {!last ? (
        <View style={[styles.page, shadow.card]}>
          <BookPicture book={book} page={page} size={260} allowed={allowed} />
          <ScrollView style={{ maxHeight: 200, width: '100%' }} contentContainerStyle={{ alignItems: 'center' }}>
            <Text style={[styles.text, book.p[page]!.length > 120 && { fontSize: 22, lineHeight: 32 }]} accessibilityLabel={book.p[page]}>
              {sentences.map((s, i) => (
                <Text key={i} style={i === sentence ? styles.on : undefined}>
                  {s}
                </Text>
              ))}
            </Text>
          </ScrollView>
        </View>
      ) : (
        <View style={[styles.page, shadow.card]} testID="book-credits">
          <Text style={styles.title}>{book.t}</Text>
          <Text style={styles.thanks}>{tr(locale, { en: 'Thank you to the people who made this book!', fr: 'Merci aux personnes qui ont créé ce livre !', es: '¡Gracias a quienes hicieron este libro!', pt: 'Obrigado a quem fez este livro!' })}</Text>
          <Text style={styles.credits}>{attribution(book, locale)}</Text>
        </View>
      )}
      {tips && !last && (
        <View style={styles.tip} testID="coreading-tip">
          <Text style={styles.tipHead}>{tr(locale, { en: 'For the grown-up', fr: 'Pour l’adulte', es: 'Para el adulto', pt: 'Para o adulto' })}</Text>
          <Text style={styles.tipText}>{coReadingPrompt(book, page, locale)}</Text>
        </View>
      )}
      <View style={styles.actions}>
        {!last && <Button title={t(locale, 'readToMe')} kind="secondary" onPress={readToMe} testID="open-read-to-me" />}
        {!last && <Button title={tips ? tr(locale, { en: 'Hide tips', fr: 'Masquer l’aide', es: 'Ocultar ayuda', pt: 'Ocultar dicas' }) : tr(locale, { en: 'Grown-up tips', fr: 'Aide adulte', es: 'Ayuda adulto', pt: 'Dicas adulto' })} kind="quiet" onPress={() => setTips(!tips)} testID="coreading-toggle" />}
        {page > 0 && <Button title="‹" kind="quiet" onPress={() => go(page - 1)} testID="open-prev" />}
        {!last && <Button title={t(locale, 'next')} onPress={() => go(page + 1)} testID="open-next" />}
      </View>
    </View>
  );
}

/** The shared-reading shelf: levels, then books in pages of 12 ("more books"). */
export function OpenShelf({ locale, onOpen, mastered }: { locale: Locale; onOpen: (b: OpenBook) => void; mastered: number }) {
  const { household } = useLeon();
  const all = useMemo(() => openBooks(locale), [locale]);
  const open = (l: number) => canOpenBookLevel(l, household.entitlement, new Date());
  const [lv, setLv] = useState<number>(() => (open(suggestedLevel(mastered)) ? suggestedLevel(mastered) : FREE_OPEN_LEVELS[0]!));
  const [shown, setShown] = useState(PAGE);
  const books = all.filter((b) => b.lv === lv);
  const allowed = household.settings.bookPictures !== false;
  return (
    <View style={{ gap: space.m }} testID="open-shelf">
      <Text style={styles.sub}>
        {tr(locale, {
          en: `${all.length} picture books to read together, from open libraries. Leon reads, you look and talk.`,
          fr: `${all.length} albums à lire ensemble, issus de bibliothèques libres. Léon lit, vous regardez et vous parlez.`,
          es: `${all.length} libros ilustrados para leer juntos, de bibliotecas abiertas. Leon lee; ustedes miran y hablan.`,
          pt: `${all.length} livros ilustrados para ler juntos, de bibliotecas abertas. Leon lê; vocês olham e conversam.`,
        })}
      </Text>
      <View style={styles.levels} accessibilityRole="tablist">
        {LEVELS.map((l) => (
          <Squish key={l} onPress={() => { setLv(l); setShown(PAGE); }} role="tab" selected={l === lv} testID={`level-${l}`} style={[styles.level, l === lv && styles.levelOn]}>
            <Text style={[styles.levelText, l === lv && { color: '#FFFFFF' }]}>{levelName(l, locale)}</Text>
            <Text style={[styles.levelCount, l === lv && { color: '#FFFFFF' }]}>{open(l) ? all.filter((b) => b.lv === l).length : '🔒'}</Text>
          </Squish>
        ))}
      </View>
      {!open(lv) ? (
        // Child-facing: no price, no button, no purchase — just where a grown-up can look (App Store 1.3).
        <View style={[styles.locked, shadow.card]} testID="shelf-locked">
          <Text style={styles.bookTitle}>
            {tr(locale, { en: `${books.length} more books are waiting here`, fr: `${books.length} autres livres attendent ici`, es: `${books.length} libros más esperan aquí`, pt: `${books.length} livros a mais esperam aqui` })}
          </Text>
          <Text style={styles.sub}>
            {tr(locale, { en: 'They are part of LEON Plus. A grown-up can look at it in the Parents space.', fr: 'Ils font partie de LEON Plus. Un adulte peut regarder dans l’espace Parents.', es: 'Forman parte de LEON Plus. Un adulto puede mirarlo en el espacio de Familias.', pt: 'Eles fazem parte do LEON Plus. Um adulto pode ver no espaço dos Responsáveis.' })}
          </Text>
        </View>
      ) : (
      <View style={styles.shelf}>
        {books.slice(0, shown).map((b, i) => (
          <Squish key={b.id} onPress={() => onOpen(b)} testID={`open-book-${b.id}`} style={[styles.book, shadow.card, { borderLeftColor: SPINE[i % SPINE.length] }]}>
            <BookPicture book={b} page={-1} size={110} allowed={allowed} />
            <Text style={styles.bookTitle} numberOfLines={2}>{b.t}</Text>
            <Text style={styles.bookSub} numberOfLines={1}>{sourceName(b)}</Text>
          </Squish>
        ))}
      </View>
      )}
      {open(lv) && books.length > shown && <Button title={tr(locale, { en: 'More books', fr: 'Plus de livres', es: 'Más libros', pt: 'Mais livros' }) + ` (${books.length - shown})`} kind="secondary" onPress={() => setShown(shown + PAGE)} testID="more-open-books" />}
    </View>
  );
}

const styles = StyleSheet.create({
  locked: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.l, gap: space.s, alignItems: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pageNo: { fontFamily: fonts.bodyMedium, color: colors.inkSoft },
  together: { alignSelf: 'center', fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.inkSoft, backgroundColor: '#F1EAFF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  page: { flex: 1, backgroundColor: colors.paper, borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', padding: space.l, gap: space.m },
  text: { fontFamily: fonts.reading, fontSize: 28, lineHeight: 40, color: colors.ink, textAlign: 'center' },
  on: { backgroundColor: '#FFE7A8' },
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink, textAlign: 'center' },
  thanks: { fontFamily: fonts.bodyMedium, fontSize: 18, color: colors.ink, textAlign: 'center' },
  credits: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: colors.inkSoft, textAlign: 'center' },
  tip: { backgroundColor: '#F1EAFF', borderRadius: radius.m, padding: space.m, gap: 4 },
  tipHead: { fontFamily: fonts.bodyMedium, fontSize: 12, color: '#5B3FA8' },
  tipText: { fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  actions: { flexDirection: 'row', gap: space.m, justifyContent: 'center', flexWrap: 'wrap' },
  sub: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft },
  levels: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  level: { paddingHorizontal: space.m, paddingVertical: space.s, borderRadius: radius.pill, backgroundColor: colors.paper, flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 48 },
  levelOn: { backgroundColor: colors.consonant },
  levelText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.ink },
  levelCount: { fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft },
  shelf: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  book: { width: 160, padding: space.m, borderRadius: radius.l, backgroundColor: colors.paper, alignItems: 'center', gap: 4, borderLeftWidth: 10, minHeight: 200 },
  bookTitle: { fontFamily: fonts.display, fontSize: 16, color: colors.ink, textAlign: 'center' },
  bookSub: { fontFamily: fonts.body, fontSize: 11, color: colors.inkSoft, textAlign: 'center' },
});
