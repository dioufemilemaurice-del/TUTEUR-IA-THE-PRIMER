import { Redirect } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { graphemeTable } from '@/core/curriculum/programme';
import { tr } from '@/core/types';
import {
  firstWrong,
  isSpelled,
  recordLevel,
  sentenceRounds,
  spellingLevels,
  spellingRounds,
  starsFor,
  unlockedLevels,
  type SpellingLevel,
} from '@/core/spelling/spelling';
import { playSfx } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Button, Card, Screen, Squish } from '@/ui/components';
import { SparkleBurst } from '@/ui/motion';
import { goHome } from '@/ui/navigation';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

type L4 = { en: string; fr: string; es: string; pt: string };
const freshSeed = () => Date.now() % 100000;

/**
 * Spelling (dictée) and sentence building (D-062). Leon says a word; the
 * child builds it with grapheme tiles. Miss 1: Leon says it again slowly;
 * miss 2: the next tile glows and they finish it together. Levels and stars
 * are practice only: they never change mastery.
 */
export default function Spelling() {
  const { learner, saveLearner, track } = useLeon();
  const [mode, setMode] = useState<'menu' | 'dictation' | 'sentences'>('menu');
  const [level, setLevel] = useState<SpellingLevel | null>(null);
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  const [round, setRound] = useState(0);
  const [built, setBuilt] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [burst, setBurst] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const locale = learner?.profile.locale ?? 'en-US';
  const T = (l: L4) => tr(locale, l);
  const levels = useMemo(() => spellingLevels(locale), [locale]);
  const open = useMemo(() => unlockedLevels(levels, learner?.spelling), [levels, learner?.spelling]);
  const rounds = useMemo(() => (level ? spellingRounds(level, seed) : []), [level, seed]);
  const sentences = useMemo(() => (learner && mode === 'sentences' ? sentenceRounds(learner, seed) : []), [learner, mode, seed]);
  if (!learner) return <Redirect href="/" />;
  const say = (text: string) => {
    stopSpeaking();
    void speak(text, { locale, voice: learner.identity.voice });
  };

  const startLevel = (l: SpellingLevel) => {
    track({ e: 'activity_start', k: 'game' });
    const s = freshSeed();
    setSeed(s);
    setLevel(l);
    setMode('dictation');
    setRound(0);
    setBuilt([]);
    setMisses(0);
    setFirstTry(0);
    setDone(null);
    const r = spellingRounds(l, s)[0];
    if (r) say(T({ en: `Spell: ${r.word}.`, fr: `Écris : ${r.word}.`, es: `Escribe: ${r.word}.`, pt: `Escreva: ${r.word}.` }));
  };
  const startSentences = () => {
    track({ e: 'activity_start', k: 'game' });
    setSeed(freshSeed());
    setMode('sentences');
    setRound(0);
    setBuilt([]);
    setMisses(0);
    setFirstTry(0);
    setDone(null);
    say(T({ en: 'Put the words in order to make a sentence.', fr: 'Remets les mots dans l’ordre pour faire une phrase.', es: 'Ordena las palabras para formar una frase.', pt: 'Coloque as palavras em ordem para formar uma frase.' }));
  };

  const finishRound = async (total: number, wasFirst: boolean) => {
    const ft = firstTry + (wasFirst ? 1 : 0);
    setFirstTry(ft);
    playSfx('chime');
    setBurst((b) => b + 1);
    const r = round + 1;
    setBuilt([]);
    setMisses(0);
    if (r < total) {
      setRound(r);
      if (mode === 'dictation') setTimeout(() => say(rounds[r]!.word), 400);
      return;
    }
    const stars = starsFor(ft, total);
    setDone(stars);
    setRound(r);
    setTimeout(() => playSfx('fanfare'), 400);
    say(T({ en: 'Level finished. Well spelled!', fr: 'Niveau terminé. Bien écrit !', es: 'Nivel terminado. ¡Bien escrito!', pt: 'Nível concluído. Bem escrito!' }));
    const id = mode === 'dictation' && level ? level.id : `${locale.slice(0, 2)}-sentences`;
    await saveLearner(recordLevel(learner, id, stars, new Date()));
    track({ e: 'activity_done', k: 'game' });
  };

  const tapTile = (tile: string) => {
    const r = rounds[round]!;
    const next = [...built, tile];
    if (firstWrong(r, next) !== -1) {
      const m = misses + 1;
      setMisses(m);
      playSfx('tryAgain');
      // Miss 1: hear it again, sound by sound. Miss 2 and after: the right tile glows (we finish together).
      if (m === 1) {
        const table = graphemeTable(locale);
        say(`${r.word}… ${r.tiles.map((t) => table[t]?.say ?? t).join(', ')}… ${r.word}`);
      }
      return;
    }
    setBuilt(next);
    if (isSpelled(r, next)) setTimeout(() => void finishRound(rounds.length, misses === 0), 300);
  };

  const tapWord = (w: string, i: number) => {
    const r = sentences[round]!;
    const want = r.words[built.length];
    if (w !== want) {
      setMisses((m) => m + 1);
      playSfx('tryAgain');
      return;
    }
    const next = [...built, `${i}`];
    setBuilt(next);
    if (next.length === r.words.length) setTimeout(() => void finishRound(sentences.length, misses === 0), 300);
  };

  const stars = (n: number) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Button title={T({ en: 'Back', fr: 'Retour', es: 'Volver', pt: 'Voltar' })} kind="secondary" onPress={() => (mode === 'menu' ? goHome() : setMode('menu'))} testID="spelling-back" />
          {mode !== 'menu' && done === null && <Text style={styles.progress}>{round + 1} / {mode === 'dictation' ? rounds.length : sentences.length}</Text>}
        </View>

        {mode === 'menu' && (
          <View style={{ gap: space.m }} testID="spelling-menu">
            <Text style={styles.h1}>{T({ en: 'Spelling', fr: 'Dictée', es: 'Dictado', pt: 'Ditado' })}</Text>
            <Squish onPress={startSentences} label="sentences" style={[styles.level, { backgroundColor: colors.marigold }]} testID="spelling-sentences">
              <Text style={styles.levelTitle}>{T({ en: 'Build a sentence', fr: 'Construis la phrase', es: 'Arma la frase', pt: 'Monte a frase' })}</Text>
              <Text style={styles.levelStars}>{stars(learner.spelling?.[`${locale.slice(0, 2)}-sentences`]?.stars ?? 0)}</Text>
            </Squish>
            {levels.map((l, i) => {
              const ok = open.has(l.id);
              return (
                <Squish key={l.id} disabled={!ok} onPress={() => startLevel(l)} label={l.title} style={[styles.level, !ok && { opacity: 0.45 }]} testID={`spell-level-${i}`}>
                  <Text style={styles.levelTitle}>
                    {i + 1}. {l.kind === 'frequent' ? '⭐ ' : ''}{l.title}
                  </Text>
                  <Text style={styles.levelStars}>{ok ? stars(learner.spelling?.[l.id]?.stars ?? 0) : '🔒'}</Text>
                </Squish>
              );
            })}
          </View>
        )}

        {mode === 'dictation' && done === null && rounds[round] && (
          <View style={styles.center}>
            <SparkleBurst trigger={burst} radius={60} />
            <Squish onPress={() => say(rounds[round]!.word)} label={T({ en: 'Hear the word', fr: 'Écouter le mot', es: 'Escuchar la palabra', pt: 'Ouvir a palavra' })} style={styles.listen} testID="spell-listen">
              <Text style={{ fontSize: 32 }}>🔊</Text>
            </Squish>
            <Card style={styles.slots}>
              {rounds[round]!.tiles.map((_, i) => (
                <View key={i} style={styles.slot}>
                  <Text style={styles.tileText}>{built[i] ?? ''}</Text>
                </View>
              ))}
            </Card>
            <View style={styles.row}>
              {rounds[round]!.bank.map((tile, i) => {
                const glow = misses >= 2 && tile === rounds[round]!.tiles[built.length];
                return (
                  <Squish key={`${round}-${i}`} onPress={() => tapTile(tile)} label={tile} testID={tile === rounds[round]!.tiles[built.length] ? 'spell-next' : `spell-tile-${i}`} style={[styles.tile, glow && styles.glow]}>
                    <Text style={styles.tileText}>{tile}</Text>
                  </Squish>
                );
              })}
            </View>
            {built.length > 0 && <Button title={T({ en: 'Undo', fr: 'Effacer', es: 'Borrar', pt: 'Apagar' })} kind="quiet" onPress={() => setBuilt(built.slice(0, -1))} />}
          </View>
        )}

        {mode === 'sentences' && done === null && sentences[round] && (
          <View style={styles.center}>
            <SparkleBurst trigger={burst} radius={60} />
            <Card style={[styles.slots, { flexWrap: 'wrap', minHeight: 80 }]}>
              <Text style={[styles.tileText, { fontSize: 24 }]} testID="sentence-built">{built.map((i) => sentences[round]!.scrambled[Number(i)]).join(' ')}</Text>
            </Card>
            <View style={styles.row}>
              {sentences[round]!.scrambled.map((w, i) => {
                const used = built.includes(`${i}`);
                const glow = misses >= 2 && w === sentences[round]!.words[built.length] && !used;
                return (
                  <Squish key={`${round}-${i}`} disabled={used} onPress={() => tapWord(w, i)} label={w} testID={w === sentences[round]!.words[built.length] && !used ? 'word-next' : `word-${i}`} style={[styles.tile, used && { opacity: 0.3 }, glow && styles.glow]}>
                    <Text style={[styles.tileText, { fontSize: 24 }]}>{w}</Text>
                  </Squish>
                );
              })}
            </View>
            <Button title={T({ en: 'Hear the sentence', fr: 'Écouter la phrase', es: 'Escuchar la frase', pt: 'Ouvir a frase' })} kind="secondary" onPress={() => say(sentences[round]!.sentence)} />
          </View>
        )}

        {done !== null && (
          <View style={styles.center} testID="spelling-done">
            <Text style={styles.h1}>{stars(done)}</Text>
            <Text style={styles.p}>{T({ en: `${firstTry} right on the first try.`, fr: `${firstTry} réussis du premier coup.`, es: `${firstTry} bien a la primera.`, pt: `${firstTry} certas de primeira.` })}</Text>
            <Button title={T({ en: 'Choose a level', fr: 'Choisir un niveau', es: 'Elegir un nivel', pt: 'Escolher um nível' })} onPress={() => setMode('menu')} testID="spelling-menu-again" />
          </View>
        )}
        {mode === 'sentences' && sentences.length === 0 && <Text style={styles.p}>{T({ en: 'Read a few books first!', fr: 'Lis d’abord quelques livres !', es: '¡Lee primero algunos libros!', pt: 'Leia alguns livros primeiro!' })}</Text>}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.l, gap: space.l, paddingBottom: 60 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progress: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.ink },
  h1: { fontFamily: fonts.displayBold, fontSize: 30, color: colors.ink, textAlign: 'center' },
  p: { fontFamily: fonts.body, fontSize: 18, color: colors.ink, textAlign: 'center' },
  level: { minHeight: 64, borderRadius: radius.l, backgroundColor: colors.paper, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.l, ...shadow.card },
  levelTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, flex: 1 },
  levelStars: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.marigoldDeep },
  center: { alignItems: 'center', gap: space.xl, paddingTop: space.l },
  listen: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  slots: { flexDirection: 'row', gap: space.s, padding: space.m },
  slot: { minWidth: 56, height: 68, borderRadius: radius.s, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.inkSoft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  row: { flexDirection: 'row', gap: space.m, flexWrap: 'wrap', justifyContent: 'center' },
  tile: { minWidth: 60, height: 66, paddingHorizontal: 10, borderRadius: radius.s, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  glow: { borderWidth: 4, borderColor: colors.marigold },
  tileText: { fontFamily: fonts.reading, fontSize: 30, color: colors.ink },
});

export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
