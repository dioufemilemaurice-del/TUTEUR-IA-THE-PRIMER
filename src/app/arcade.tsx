import { Redirect, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import {
  ARCADE,
  clockRounds,
  closePair,
  flip,
  LEVELS,
  levelKey,
  levelOpen,
  makeTenRounds,
  missingLetterRounds,
  newPairs,
  pairCards,
  pairsDone,
  recordArcade,
  starsOf,
  timesRounds,
  type ArcadeId,
  type PairsGame,
  type QuizRound,
} from '@/core/games/levels';
import { tr } from '@/core/types';
import { playSfx } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Button, Screen, Squish } from '@/ui/components';
import { Rise, SparkleBurst } from '@/ui/motion';
import { goHome } from '@/ui/navigation';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

type L4 = { en: string; fr: string; es: string; pt: string };
const freshSeed = () => Date.now() % 100000;
const TITLES: Record<ArcadeId, L4> = {
  'missing-letter': { en: 'The missing letter', fr: 'La lettre qui manque', es: 'La letra que falta', pt: 'A letra que falta' },
  'make-ten': { en: 'Make the number', fr: 'Fais le compte', es: 'Completa el número', pt: 'Complete o número' },
  'times-race': { en: 'Times tables', fr: 'Les tables', es: 'Las tablas', pt: 'A tabuada' },
  'what-time': { en: 'What time is it?', fr: 'Quelle heure est-il ?', es: '¿Qué hora es?', pt: 'Que horas são?' },
  'memory-pairs': { en: 'Memory pairs', fr: 'Le jeu des paires', es: 'Parejas', pt: 'Jogo da memória' },
};

/** An original analogue clock (hour hand moves with the minutes). */
function Clock({ h, m, size = 180 }: { h: number; m: number; size?: number }) {
  const c = size / 2;
  const hand = (deg: number, len: number) => ({ x2: c + len * Math.sin((deg * Math.PI) / 180), y2: c - len * Math.cos((deg * Math.PI) / 180) });
  return (
    <Svg width={size} height={size} accessibilityLabel="clock">
      <Circle cx={c} cy={c} r={c - 4} fill="#FFFFFF" stroke={colors.ink} strokeWidth={4} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return <Line key={i} x1={c + (c - 16) * Math.sin(a)} y1={c - (c - 16) * Math.cos(a)} x2={c + (c - 8) * Math.sin(a)} y2={c - (c - 8) * Math.cos(a)} stroke={colors.ink} strokeWidth={i % 3 === 0 ? 4 : 2} />;
      })}
      <Line x1={c} y1={c} {...hand(((h % 12) + m / 60) * 30, c * 0.5)} stroke={colors.coral} strokeWidth={7} strokeLinecap="round" />
      <Line x1={c} y1={c} {...hand(m * 6, c * 0.78)} stroke={colors.consonant} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={c} cy={c} r={6} fill={colors.ink} />
    </Svg>
  );
}

function Dots({ n }: { n: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 52, gap: 3, justifyContent: 'center' }}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.coral }} />
      ))}
    </View>
  );
}

/**
 * Levelled games (D-064) and the two-player pairs game (D-065). Free play:
 * no mastery change, no sparks. "Play together" is turn-taking on one device.
 */
export default function Arcade() {
  const { learner, saveLearner, track } = useLeon();
  const params = useLocalSearchParams<{ together?: string }>();
  const [game, setGame] = useState<ArcadeId | null>(null);
  const [level, setLevel] = useState(1);
  const [seed, setSeed] = useState(1);
  const [round, setRound] = useState(0);
  const [right, setRight] = useState(0);
  const [missed, setMissed] = useState(false);
  const [burst, setBurst] = useState(0);
  const [stars, setStars] = useState<number | null>(null);
  const [pairs, setPairs] = useState<PairsGame | null>(null);
  const [players, setPlayers] = useState<1 | 2>(params.together ? 2 : 1);
  const [theme, setTheme] = useState<'letters' | 'numbers'>('numbers');
  const locale = learner?.profile.locale ?? 'en-US';
  const T = (l: L4) => tr(locale, l);
  const say = (text: string) => {
    stopSpeaking();
    void speak(text, { locale, voice: learner?.identity.voice });
  };

  const rounds: QuizRound[] = useMemo(() => {
    if (!learner || !game) return [];
    if (game === 'missing-letter') return missingLetterRounds(learner, level, seed);
    if (game === 'make-ten') return makeTenRounds(locale, level, seed);
    if (game === 'times-race') return timesRounds(level, seed);
    if (game === 'what-time') return clockRounds(level, seed);
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, level, seed]);

  // Close two different open cards after a short look.
  useEffect(() => {
    if (!pairs || pairs.open.length < 2) return;
    const t = setTimeout(() => setPairs((g) => (g ? closePair(g) : g)), 900);
    return () => clearTimeout(t);
  }, [pairs]);

  if (!learner) return <Redirect href="/welcome" />;

  const start = (g: ArcadeId, lv: number) => {
    track({ e: 'activity_start', k: 'game' });
    const s = freshSeed();
    setGame(g);
    setLevel(lv);
    setSeed(s);
    setRound(0);
    setRight(0);
    setMissed(false);
    setStars(null);
    playSfx('whoosh');
    if (g === 'memory-pairs') {
      setPairs(newPairs(pairCards(learner, lv, s, theme), players));
      say(players === 2 ? T({ en: 'Take turns: find two cards that go together.', fr: 'Chacun son tour : trouvez deux cartes qui vont ensemble.', es: 'Por turnos: encontrad dos cartas que van juntas.', pt: 'Cada um na sua vez: encontrem duas cartas que combinam.' }) : T({ en: 'Find two cards that go together.', fr: 'Trouve deux cartes qui vont ensemble.', es: 'Encuentra dos cartas que van juntas.', pt: 'Encontre duas cartas que combinam.' }));
      return;
    }
    const first = g === 'missing-letter' ? missingLetterRounds(learner, lv, s)[0] : undefined;
    if (first?.say) say(T({ en: `Which letter is missing in ${first.say}?`, fr: `Quelle lettre manque dans ${first.say} ?`, es: `¿Qué letra falta en ${first.say}?`, pt: `Que letra falta em ${first.say}?` }));
    if (g === 'what-time') say(T({ en: 'Look at the clock. What time is it?', fr: 'Regarde l’horloge. Quelle heure est-il ?', es: 'Mira el reloj. ¿Qué hora es?', pt: 'Olhe o relógio. Que horas são?' }));
  };

  const finish = async (score: number, total: number) => {
    const s = starsOf(score, total);
    setStars(s);
    setTimeout(() => playSfx('fanfare'), 300);
    await saveLearner(recordArcade(learner, game!, level, s, new Date()));
    track({ e: 'activity_done', k: 'game' });
  };

  const choose = (id: string) => {
    const r = rounds[round]!;
    if (id !== r.answer) {
      setMissed(true);
      playSfx('tryAgain');
      return;
    }
    const score = right + (missed ? 0 : 1);
    setRight(score);
    setMissed(false);
    playSfx('chime');
    setBurst((b) => b + 1);
    const next = round + 1;
    setRound(next);
    if (next >= rounds.length) return void finish(score, rounds.length);
    const nr = rounds[next]!;
    if (game === 'missing-letter' && nr.say) say(nr.say);
  };

  const tapCard = (i: number) => {
    if (!pairs) return;
    const g = flip(pairs, i);
    if (g === pairs) return;
    playSfx(g.found.filter(Boolean).length > pairs.found.filter(Boolean).length ? 'chime' : 'pop');
    setPairs(g);
    if (pairsDone(g)) {
      setBurst((b) => b + 1);
      const total = g.cards.length / 2;
      if (g.players === 2) say(T({ en: `Well played, both of you! ${g.scores[0]} and ${g.scores[1]} pairs.`, fr: `Bravo à tous les deux ! ${g.scores[0]} et ${g.scores[1]} paires.`, es: `¡Bien jugado los dos! ${g.scores[0]} y ${g.scores[1]} parejas.`, pt: `Muito bem, vocês dois! ${g.scores[0]} e ${g.scores[1]} pares.` }));
      void finish(total, total);
    }
  };

  const starText = (n: number) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const r = rounds[round];

  return (
    <Screen tint={colors.night}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Button title={T({ en: 'Back', fr: 'Retour', es: 'Volver', pt: 'Voltar' })} kind="secondary" onPress={() => (game && !params.together ? setGame(null) : goHome())} testID="arcade-back" />
          {game && game !== 'memory-pairs' && stars === null && <Text style={styles.progress}>{round + 1} / {rounds.length}</Text>}
        </View>

        {!game && (
          <View style={{ gap: space.m }} testID="arcade-menu">
            <Text style={styles.h1}>{T({ en: 'Games with levels', fr: 'Jeux à niveaux', es: 'Juegos con niveles', pt: 'Jogos com níveis' })}</Text>
            {(params.together ? (['memory-pairs'] as ArcadeId[]) : ARCADE).map((g) => (
              <View key={g} style={styles.gameCard}>
                <Text style={styles.gameTitle}>{T(TITLES[g])}</Text>
                <View style={styles.row}>
                  {Array.from({ length: LEVELS }, (_, i) => i + 1).map((lv) => {
                    const ok = levelOpen(learner.arcade, g, lv);
                    const st = learner.arcade?.[levelKey(g, lv)] ?? 0;
                    return (
                      <Squish key={lv} disabled={!ok} onPress={() => start(g, lv)} label={`${T(TITLES[g])} ${lv}`} testID={`arcade-${g}-${lv}`} style={[styles.levelBtn, !ok && { opacity: 0.4 }]}>
                        <Text style={styles.levelN}>{ok ? lv : '🔒'}</Text>
                        {ok && <Text style={styles.levelStars}>{starText(st)}</Text>}
                      </Squish>
                    );
                  })}
                </View>
                {g === 'memory-pairs' && (
                  <View style={styles.row}>
                    {(['numbers', 'letters'] as const).map((th) => (
                      <Squish key={th} onPress={() => setTheme(th)} selected={theme === th} label={th} style={[styles.pill, theme === th && styles.pillOn]}>
                        <Text style={styles.pillText}>{th === 'numbers' ? T({ en: 'Numbers', fr: 'Nombres', es: 'Números', pt: 'Números' }) : T({ en: 'Letters', fr: 'Lettres', es: 'Letras', pt: 'Letras' })}</Text>
                      </Squish>
                    ))}
                    {([1, 2] as const).map((p) => (
                      <Squish key={p} onPress={() => setPlayers(p)} selected={players === p} label={`${p}`} testID={`players-${p}`} style={[styles.pill, players === p && styles.pillOn]}>
                        <Text style={styles.pillText}>{p === 1 ? T({ en: '1 player', fr: '1 joueur', es: '1 jugador', pt: '1 jogador' }) : T({ en: '2 players', fr: '2 joueurs', es: '2 jugadores', pt: '2 jogadores' })}</Text>
                      </Squish>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {stars !== null && (
          <Rise style={styles.center}>
            <SparkleBurst trigger={burst} radius={80} />
            <Text style={styles.h1} testID="arcade-stars">{starText(stars)}</Text>
            <Text style={styles.p}>{T({ en: 'Well played!', fr: 'Bien joué !', es: '¡Bien jugado!', pt: 'Muito bem!' })}</Text>
            {level < LEVELS && <Button title={T({ en: 'Next level', fr: 'Niveau suivant', es: 'Siguiente nivel', pt: 'Próximo nível' })} onPress={() => start(game!, level + 1)} testID="arcade-next" />}
            <Button title={T({ en: 'Play again', fr: 'Rejouer', es: 'Jugar otra vez', pt: 'Jogar de novo' })} kind="secondary" onPress={() => start(game!, level)} />
          </Rise>
        )}

        {game && game !== 'memory-pairs' && stars === null && r && (
          <View style={styles.center}>
            <SparkleBurst trigger={burst} radius={60} />
            {r.clock ? <Clock h={r.clock.h} m={r.clock.m} /> : <Text style={styles.big} testID="arcade-prompt">{r.prompt}</Text>}
            {r.say && game === 'missing-letter' && (
              <Squish onPress={() => say(r.say!)} label="Listen" style={styles.listen}>
                <Text style={{ fontSize: 28 }}>🔊</Text>
              </Squish>
            )}
            <View style={styles.row}>
              {r.choices.map((c) => (
                <Squish key={`${round}-${c.id}`} onPress={() => choose(c.id)} label={c.label} testID={c.id === r.answer ? 'arcade-right' : `arcade-${c.id}`} style={styles.choice}>
                  <Text style={styles.choiceText}>{c.label}</Text>
                </Squish>
              ))}
            </View>
          </View>
        )}

        {game === 'memory-pairs' && stars === null && pairs && (
          <View style={styles.center}>
            {pairs.players === 2 && (
              <View style={styles.row} testID="pairs-scores">
                {[0, 1].map((p) => (
                  <View key={p} style={[styles.player, pairs.turn === p && styles.playerOn]}>
                    <Text style={[styles.playerText, pairs.turn !== p && { color: '#FFFFFF' }]}>{T({ en: `Player ${p + 1}`, fr: `Joueur ${p + 1}`, es: `Jugador ${p + 1}`, pt: `Jogador ${p + 1}` })}: {pairs.scores[p]}</Text>
                  </View>
                ))}
              </View>
            )}
            <View style={[styles.row, { maxWidth: 420 }]}>
              {pairs.cards.map((c, i) => {
                const shown = pairs.found[i] || pairs.open.includes(i);
                return (
                  <Squish key={i} onPress={() => tapCard(i)} disabled={shown} label={shown ? c.face.value : '?'} testID={`pair-${i}-${c.key}`} style={[styles.card, pairs.found[i] && { backgroundColor: colors.meadow }]}>
                    {!shown ? <Text style={styles.choiceText}>?</Text> : c.face.kind === 'dots' ? <Dots n={Number(c.face.value)} /> : <Text style={[styles.choiceText, { fontSize: c.face.value.length > 3 ? 16 : 28 }]}>{c.face.value}</Text>}
                  </Squish>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.l, gap: space.l, paddingBottom: 60, minHeight: '100%' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progress: { fontFamily: fonts.displayBold, fontSize: 18, color: '#FFFFFF' },
  h1: { fontFamily: fonts.displayBold, fontSize: 28, color: '#FFFFFF', textAlign: 'center' },
  p: { fontFamily: fonts.body, fontSize: 18, color: '#FFFFFF', textAlign: 'center' },
  big: { fontFamily: fonts.reading, fontSize: 48, color: '#FFFFFF', letterSpacing: 4 },
  gameCard: { borderRadius: radius.l, backgroundColor: colors.marigold, padding: space.l, gap: space.s, ...shadow.card },
  gameTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  row: { flexDirection: 'row', gap: space.s, flexWrap: 'wrap', justifyContent: 'center' },
  levelBtn: { width: 58, height: 62, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  levelN: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  levelStars: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.marigoldDeep },
  pill: { paddingHorizontal: space.m, minHeight: 48, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: colors.paper },
  pillOn: { backgroundColor: colors.consonant },
  pillText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
  center: { alignItems: 'center', gap: space.xl, paddingTop: space.l },
  listen: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  choice: { minWidth: 84, height: 76, paddingHorizontal: 12, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  choiceText: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  card: { width: 76, height: 88, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  player: { paddingHorizontal: space.l, paddingVertical: space.s, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.15)' },
  playerOn: { backgroundColor: colors.marigold },
  playerText: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.ink },
});

export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
