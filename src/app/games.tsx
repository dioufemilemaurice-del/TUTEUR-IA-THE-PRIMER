import { Redirect, router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { EN_WORDS } from '@/core/curriculum/content';
import { wordPool } from '@/core/curriculum/programme';
import { buildRounds, countRounds, popRounds, stoneRounds, type GameId } from '@/core/games/rounds';
import { tr } from '@/core/types';
import { playSfx } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Button, Card, Screen, Squish } from '@/ui/components';
import { Rise, SparkleBurst } from '@/ui/motion';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

type L4 = { en: string; fr: string; es: string; pt: string };

const TITLES: Record<GameId, L4> = {
  'pop-the-sound': { en: 'Pop the sound', fr: 'Éclate le son', es: 'Revienta el sonido', pt: 'Estoure o som' },
  'firefly-count': { en: 'Firefly count', fr: 'Compte les lucioles', es: 'Cuenta luciérnagas', pt: 'Conte os vaga-lumes' },
  'build-the-word': { en: 'Build the word', fr: 'Construis le mot', es: 'Arma la palabra', pt: 'Monte a palavra' },
  'stepping-stones': { en: 'Stepping stones', fr: 'Les pierres du ruisseau', es: 'Piedras del arroyo', pt: 'Pedras do riacho' },
};

function Firefly({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 34 34">
      <Circle cx={17} cy={20} r={12} fill={colors.marigold} opacity={0.35} />
      <Ellipse cx={12} cy={13} rx={6} ry={4} fill="#FFFFFF" opacity={0.8} />
      <Ellipse cx={22} cy={13} rx={6} ry={4} fill="#FFFFFF" opacity={0.8} />
      <Circle cx={17} cy={20} r={6} fill={colors.marigold} stroke={colors.ink} strokeWidth={1.5} />
      <Path d="M14 12l-2-4M20 12l2-4" stroke={colors.ink} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

/**
 * Island mini-games: free play with what the child already knows. They never
 * change mastery and never give or cost sparks. A wrong tap just wiggles —
 * no score, no timer, no lives.
 */
export default function Games() {
  const { learner } = useLeon();
  const [game, setGame] = useState<GameId | null>(null);
  const [round, setRound] = useState(0);
  const [built, setBuilt] = useState<number[]>([]);
  const [burst, setBurst] = useState(0);
  const [seed] = useState(() => Date.now() % 100000);
  const locale = learner?.profile.locale ?? 'en-US';
  const voice = learner?.identity.voice;
  const T = (l: L4) => tr(locale, l);

  const pop = useMemo(() => (learner ? popRounds(learner, seed) : []), [learner, seed]);
  const count = useMemo(() => countRounds(seed), [seed]);
  const stones = useMemo(() => stoneRounds(seed + 7), [seed]);
  const build = useMemo(() => (learner ? buildRounds(learner, [...(locale === 'en-US' ? EN_WORDS.map((w) => w.word) : []), ...wordPool(locale)], seed) : []), [learner, locale, seed]);

  if (!learner) return <Redirect href="/welcome" />;

  const say = (text: string) => {
    stopSpeaking();
    void speak(text, { locale, voice });
  };
  const total = game === 'pop-the-sound' ? pop.length : game === 'firefly-count' ? count.length : game === 'stepping-stones' ? stones.length : build.length;
  const finished = game !== null && round >= total;

  const start = (g: GameId) => {
    setGame(g);
    setRound(0);
    setBuilt([]);
    playSfx('whoosh');
    if (g === 'pop-the-sound' && pop[0]) say(T({ en: `Pop the bubble that says ${pop[0].say}.`, fr: `Éclate la bulle qui fait ${pop[0].say}.`, es: `Revienta la burbuja que suena ${pop[0].say}.`, pt: `Estoure a bolha que faz ${pop[0].say}.` }));
    if (g === 'firefly-count') say(T({ en: 'How many fireflies?', fr: 'Combien de lucioles ?', es: '¿Cuántas luciérnagas?', pt: 'Quantos vaga-lumes?' }));
    if (g === 'stepping-stones') say(T({ en: 'Which stone is missing? Count along the stream.', fr: 'Quelle pierre manque ? Compte le long du ruisseau.', es: '¿Qué piedra falta? Cuenta a lo largo del arroyo.', pt: 'Qual pedra está faltando? Conte ao longo do riacho.' }));
    if (g === 'build-the-word' && build[0]) say(T({ en: `Build the word ${build[0].word}.`, fr: `Construis le mot ${build[0].word}.`, es: `Arma la palabra ${build[0].word}.`, pt: `Monte a palavra ${build[0].word}.` }));
  };

  const nextRound = () => {
    const r = round + 1;
    setRound(r);
    setBuilt([]);
    playSfx('chime');
    setBurst((b) => b + 1);
    if (r >= total) {
      setTimeout(() => playSfx('fanfare'), 400);
      say(T({ en: 'That was fun! Again?', fr: 'C’était chouette ! On rejoue ?', es: '¡Qué divertido! ¿Otra vez?', pt: 'Que divertido! De novo?' }));
      return;
    }
    if (game === 'pop-the-sound') say(pop[r]!.say);
    if (game === 'build-the-word') say(build[r]!.word);
  };

  const miss = () => playSfx('tryAgain');

  return (
    <Screen tint={colors.night}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Button title={T({ en: 'Island', fr: 'L’île', es: 'La isla', pt: 'A ilha' })} kind="secondary" onPress={() => (game ? setGame(null) : router.back())} testID="games-back" />
          {game && !finished && <Text style={styles.progress}>{round + 1} / {total}</Text>}
        </View>

        {!game && (
          <View style={styles.menu}>
            <Text style={styles.h1}>{T({ en: 'Games on the stage', fr: 'Les jeux de la scène', es: 'Juegos en el escenario', pt: 'Jogos no palco' })}</Text>
            {(Object.keys(TITLES) as GameId[]).map((g) => {
              const empty = g === 'build-the-word' && build.length === 0;
              return (
                <Squish key={g} onPress={() => (empty ? say(T({ en: 'Learn a few more sounds first, and this game wakes up.', fr: 'Apprends encore quelques sons, et ce jeu se réveille.', es: 'Aprende unos sonidos más y este juego se despierta.', pt: 'Aprenda mais alguns sons e este jogo acorda.' })) : start(g))} label={T(TITLES[g])} testID={`game-${g}`} style={[styles.gameCard, empty && { opacity: 0.55 }]}>
                  <Text style={styles.gameTitle}>{T(TITLES[g])}</Text>
                </Squish>
              );
            })}
          </View>
        )}

        {game && finished && (
          <Rise style={styles.center}>
            <SparkleBurst trigger={burst} radius={80} />
            <Text style={styles.h1}>{T({ en: 'Well played!', fr: 'Bien joué !', es: '¡Bien jugado!', pt: 'Muito bem!' })}</Text>
            <Button title={T({ en: 'Play again', fr: 'Rejouer', es: 'Jugar otra vez', pt: 'Jogar de novo' })} onPress={() => start(game)} testID="game-again" />
          </Rise>
        )}

        {game === 'pop-the-sound' && !finished && pop[round] && (
          <View style={styles.center}>
            <SparkleBurst trigger={burst} radius={60} />
            <Squish onPress={() => say(pop[round]!.say)} label="Listen" style={styles.listen} testID="game-listen">
              <Text style={styles.listenText}>🔊</Text>
            </Squish>
            <View style={styles.bubbles}>
              {pop[round]!.bubbles.map((b, i) => (
                <Squish key={`${round}-${b}`} onPress={() => (b === pop[round]!.target ? nextRound() : miss())} label={b} testID={`bubble-${i}`} style={[styles.bubble, { marginTop: (i % 2) * 24 }]}>
                  <Text style={styles.bubbleText}>{b}</Text>
                </Squish>
              ))}
            </View>
          </View>
        )}

        {game === 'firefly-count' && !finished && count[round] && (
          <View style={styles.center}>
            <SparkleBurst trigger={burst} radius={60} />
            <View style={styles.flies} testID="fireflies">
              {Array.from({ length: count[round]!.n }, (_, i) => (
                <View key={`${round}-${i}`} style={{ transform: [{ translateY: (i % 3) * 8 }] }}>
                  <Firefly />
                </View>
              ))}
            </View>
            <View style={styles.row}>
              {count[round]!.choices.map((c) => (
                <Squish key={`${round}-${c}`} onPress={() => (c === count[round]!.n ? nextRound() : miss())} label={String(c)} testID={`count-${c}`} style={styles.numBtn}>
                  <Text style={styles.numText}>{c}</Text>
                </Squish>
              ))}
            </View>
          </View>
        )}

        {game === 'stepping-stones' && !finished && stones[round] && (
          <View style={styles.center}>
            <SparkleBurst trigger={burst} radius={60} />
            <View style={styles.stream} testID="stones">
              {stones[round]!.stones.map((n, i) => (
                <View key={`${round}-${i}`} style={[styles.stone, i === stones[round]!.gap && styles.stoneGap, { marginTop: (i % 2) * 18 }]}>
                  <Text style={[styles.stoneText, i === stones[round]!.gap && { color: '#FFFFFF' }]}>{i === stones[round]!.gap ? '?' : n}</Text>
                </View>
              ))}
            </View>
            <View style={styles.row}>
              {stones[round]!.choices.map((c) => (
                <Squish key={`${round}-${c}`} onPress={() => (c === stones[round]!.stones[stones[round]!.gap] ? nextRound() : miss())} label={String(c)} testID={`stone-${c}`} style={styles.numBtn}>
                  <Text style={styles.numText}>{c}</Text>
                </Squish>
              ))}
            </View>
          </View>
        )}

        {game === 'build-the-word' && !finished && build[round] && (
          <View style={styles.center}>
            <SparkleBurst trigger={burst} radius={60} />
            <Card style={styles.slots}>
              {build[round]!.tiles.map((_, i) => (
                <View key={i} style={styles.slot}>
                  <Text style={styles.tileText}>{built[i] !== undefined ? build[round]!.scrambled[built[i]!] : ''}</Text>
                </View>
              ))}
            </Card>
            <View style={styles.row}>
              {build[round]!.scrambled.map((tile, i) => (
                <Squish
                  key={`${round}-${i}`}
                  disabled={built.includes(i)}
                  onPress={() => {
                    const want = build[round]!.tiles[built.length];
                    if (tile !== want) return miss();
                    const nb = [...built, i];
                    setBuilt(nb);
                    if (nb.length === build[round]!.tiles.length) setTimeout(nextRound, 350);
                  }}
                  label={tile}
                  testID={`tile-${i}`}
                  style={[styles.tile, built.includes(i) && { opacity: 0.3 }]}
                >
                  <Text style={styles.tileText}>{tile}</Text>
                </Squish>
              ))}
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
  menu: { gap: space.m },
  gameCard: { minHeight: 84, borderRadius: radius.l, backgroundColor: colors.marigold, justifyContent: 'center', paddingHorizontal: space.xl, ...shadow.card },
  gameTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  center: { alignItems: 'center', gap: space.xl, paddingTop: space.l },
  listen: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  listenText: { fontSize: 32 },
  bubbles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.m, maxWidth: 420 },
  bubble: { width: 78, height: 78, borderRadius: 39, backgroundColor: 'rgba(205,235,255,0.25)', borderWidth: 3, borderColor: '#CDEBFF', alignItems: 'center', justifyContent: 'center' },
  bubbleText: { fontFamily: fonts.reading, fontSize: 32, color: '#FFFFFF' },
  flies: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, maxWidth: 320, minHeight: 120 },
  row: { flexDirection: 'row', gap: space.m, flexWrap: 'wrap', justifyContent: 'center' },
  numBtn: { width: 76, height: 76, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  numText: { fontFamily: fonts.displayBold, fontSize: 32, color: colors.ink },
  stream: { flexDirection: 'row', gap: space.s, padding: space.m, borderRadius: radius.l, backgroundColor: 'rgba(120,190,255,0.25)' },
  stone: { width: 64, height: 54, borderRadius: 27, backgroundColor: '#CFC6B8', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 5, borderBottomColor: '#A79C8C' },
  stoneGap: { backgroundColor: 'transparent', borderWidth: 3, borderStyle: 'dashed', borderColor: '#FFFFFF', borderBottomWidth: 3 },
  stoneText: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.ink },
  slots: { flexDirection: 'row', gap: space.s, padding: space.m },
  slot: { width: 60, height: 70, borderRadius: radius.s, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.inkSoft, alignItems: 'center', justifyContent: 'center' },
  tile: { minWidth: 64, height: 70, paddingHorizontal: 10, borderRadius: radius.s, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  tileText: { fontFamily: fonts.reading, fontSize: 32, color: colors.ink },
});
