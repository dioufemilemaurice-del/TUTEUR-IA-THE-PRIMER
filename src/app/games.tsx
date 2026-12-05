import { Redirect, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { EN_WORDS } from '@/core/curriculum/content';
import { wordPool } from '@/core/curriculum/programme';
import { buildRounds, countRounds, patternRounds, popRounds, SHAPE_NAMES, shapeRounds, stoneRounds, type GameId, type Token } from '@/core/games/rounds';
import { tr } from '@/core/types';
import { playSfx } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Button, Card, Screen, Squish } from '@/ui/components';
import { Rise, SparkleBurst } from '@/ui/motion';
import { goHome } from '@/ui/navigation';
import { useRecordPlay } from '@/ui/play';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

type L4 = { en: string; fr: string; es: string; pt: string };

const TITLES: Record<GameId, L4> = {
  'pop-the-sound': { en: 'Pop the sound', fr: 'Éclate le son', es: 'Revienta el sonido', pt: 'Estoure o som' },
  'firefly-count': { en: 'Firefly count', fr: 'Compte les lucioles', es: 'Cuenta luciérnagas', pt: 'Conte os vaga-lumes' },
  'build-the-word': { en: 'Build the word', fr: 'Construis le mot', es: 'Arma la palabra', pt: 'Monte a palavra' },
  'stepping-stones': { en: 'Stepping stones', fr: 'Les pierres du ruisseau', es: 'Piedras del arroyo', pt: 'Pedras do riacho' },
  'what-comes-next': { en: 'What comes next?', fr: 'Qu’est-ce qui vient après ?', es: '¿Qué sigue?', pt: 'O que vem depois?' },
  'shape-hunt': { en: 'Shape hunt', fr: 'La chasse aux formes', es: 'Busca la forma', pt: 'Caça às formas' },
};

const FILL: Record<Token['color'], string> = { coral: colors.coral, sky: colors.skyDeep, meadow: colors.meadowDeep, marigold: colors.marigold };

/** Original flat shapes for the logic games. */
function ShapeArt({ t, size = 56 }: { t: Token; size?: number }) {
  const f = FILL[t.color];
  const st = { stroke: colors.ink, strokeWidth: 2.5, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 56 56">
      {t.shape === 'circle' && <Circle cx={28} cy={28} r={21} fill={f} {...st} />}
      {t.shape === 'square' && <Rect x={8} y={8} width={40} height={40} rx={3} fill={f} {...st} />}
      {t.shape === 'rectangle' && <Rect x={4} y={15} width={48} height={26} rx={3} fill={f} {...st} />}
      {t.shape === 'triangle' && <Path d="M28 6 51 48H5Z" fill={f} {...st} />}
      {t.shape === 'star' && <Path d="M28 5l6.5 14.5 15.5 1.6-11.7 10.4 3.4 15.4L28 39l-13.7 8 3.4-15.4L6 21.1l15.5-1.6Z" fill={f} {...st} />}
      {t.shape === 'heart' && <Path d="M28 48C12 37 5 28 5 19.5 5 12 11 7 17.5 7c4.6 0 8.3 2.7 10.5 6.3C30.2 9.7 33.9 7 38.5 7 45 7 51 12 51 19.5 51 28 44 37 28 48Z" fill={f} {...st} />}
    </Svg>
  );
}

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
const GAME_IDS: GameId[] = ['pop-the-sound', 'firefly-count', 'build-the-word', 'stepping-stones', 'what-comes-next', 'shape-hunt'];

export default function Games() {
  const { learner, track } = useLeon();
  const params = useLocalSearchParams<{ game?: string; daily?: string }>();
  const record = useRecordPlay();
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
  const patterns = useMemo(() => patternRounds(seed + 11), [seed]);
  const shapes = useMemo(() => shapeRounds(seed + 13), [seed]);
  const build = useMemo(() => (learner ? buildRounds(learner, [...(locale === 'en-US' ? EN_WORDS.map((w) => w.word) : []), ...wordPool(locale)], seed) : []), [learner, locale, seed]);


  const say = (text: string) => {
    stopSpeaking();
    void speak(text, { locale, voice });
  };
  const total =
    game === 'pop-the-sound' ? pop.length : game === 'firefly-count' ? count.length : game === 'stepping-stones' ? stones.length : game === 'what-comes-next' ? patterns.length : game === 'shape-hunt' ? shapes.length : build.length;
  const askShape = (r: number) => {
    const k = shapes[r]?.ask;
    if (!k) return;
    const star = k === 'star';
    say(T({ en: `Find the ${SHAPE_NAMES[k].en}.`, fr: `Trouve ${star ? 'l’' : 'le '}${SHAPE_NAMES[k].fr}.`, es: `Busca ${star ? 'la' : 'el'} ${SHAPE_NAMES[k].es}.`, pt: `Encontre ${star ? 'a' : 'o'} ${SHAPE_NAMES[k].pt}.` }));
  };
  const finished = game !== null && round >= total;

  const start = (g: GameId) => {
    track({ e: 'activity_start', k: 'game' });
    setGame(g);
    setRound(0);
    setBuilt([]);
    playSfx('whoosh');
    if (g === 'pop-the-sound' && pop[0]) say(T({ en: `Pop the bubble that says ${pop[0].say}.`, fr: `Éclate la bulle qui fait ${pop[0].say}.`, es: `Revienta la burbuja que suena ${pop[0].say}.`, pt: `Estoure a bolha que faz ${pop[0].say}.` }));
    if (g === 'firefly-count') say(T({ en: 'How many fireflies?', fr: 'Combien de lucioles ?', es: '¿Cuántas luciérnagas?', pt: 'Quantos vaga-lumes?' }));
    if (g === 'stepping-stones') say(T({ en: 'Which stone is missing? Count along the stream.', fr: 'Quelle pierre manque ? Compte le long du ruisseau.', es: '¿Qué piedra falta? Cuenta a lo largo del arroyo.', pt: 'Qual pedra está faltando? Conte ao longo do riacho.' }));
    if (g === 'what-comes-next') say(T({ en: 'Look at the pattern. What comes next?', fr: 'Regarde la suite. Qu’est-ce qui vient après ?', es: 'Mira la serie. ¿Qué sigue?', pt: 'Olhe a sequência. O que vem depois?' }));
    if (g === 'shape-hunt') askShape(0);
    if (g === 'build-the-word' && build[0]) say(T({ en: `Build the word ${build[0].word}.`, fr: `Construis le mot ${build[0].word}.`, es: `Arma la palabra ${build[0].word}.`, pt: `Monte a palavra ${build[0].word}.` }));
  };

  const nextRound = () => {
    const r = round + 1;
    setRound(r);
    setBuilt([]);
    playSfx('chime');
    setBurst((b) => b + 1);
    if (r >= total) {
      if (game) record('game', game);
      setTimeout(() => playSfx('fanfare'), 400);
      say(T({ en: 'That was fun! Again?', fr: 'C’était chouette ! On rejoue ?', es: '¡Qué divertido! ¿Otra vez?', pt: 'Que divertido! De novo?' }));
      return;
    }
    if (game === 'pop-the-sound') say(pop[r]!.say);
    if (game === 'build-the-word') say(build[r]!.word);
    if (game === 'shape-hunt') askShape(r);
  };

  const miss = () => playSfx('tryAgain');

  // Opened from "Today with Leon": go straight into the day's game.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || !learner || !params.game || !GAME_IDS.includes(params.game as GameId)) return;
    autoStarted.current = true;
    start(params.game as GameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [learner, params.game]);

  if (!learner) return <Redirect href="/welcome" />;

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
            <View style={styles.more}>
              {([
                ['/arcade', { en: '🏆 Games with levels', fr: '🏆 Jeux à niveaux', es: '🏆 Juegos con niveles', pt: '🏆 Jogos com níveis' }, 'more-arcade'],
                ['/arcade?together=1', { en: '👫 Play together', fr: '👫 Jouer à deux', es: '👫 Jugar juntos', pt: '👫 Jogar juntos' }, 'more-together'],
                ['/spelling', { en: '✍️ Spelling', fr: '✍️ Dictée', es: '✍️ Dictado', pt: '✍️ Ditado' }, 'more-spelling'],
                ['/draw', { en: '🎨 Draw', fr: '🎨 Dessiner', es: '🎨 Dibujar', pt: '🎨 Desenhar' }, 'more-draw'],
              ] as const).map(([href, title, id]) => (
                <Squish key={id} onPress={() => router.push(href)} label={T(title)} testID={id} style={styles.moreCard}>
                  <Text style={styles.moreTitle}>{T(title)}</Text>
                </Squish>
              ))}
            </View>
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
            <Button title={T({ en: 'Play again', fr: 'Rejouer', es: 'Jugar otra vez', pt: 'Jogar de novo' })} onPress={() => start(game)} testID="game-again" kind={params.daily ? 'secondary' : 'primary'} />
            {!!params.daily && <Button title={T({ en: 'Back to Leon', fr: 'Retour à Léon', es: 'Volver con Leon', pt: 'Voltar ao Leon' })} onPress={goHome} testID="game-home" />}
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

        {game === 'what-comes-next' && !finished && patterns[round] && (
          <View style={styles.center}>
            <SparkleBurst trigger={burst} radius={60} />
            <View style={styles.pattern} testID="pattern">
              {patterns[round]!.shown.map((t, i) => (
                <ShapeArt key={`${round}-${i}`} t={t} size={40} />
              ))}
              <View style={styles.patternGap}>
                <Text style={[styles.stoneText, { color: '#FFFFFF' }]}>?</Text>
              </View>
            </View>
            <View style={styles.row}>
              {patterns[round]!.choices.map((c, i) => {
                const a = patterns[round]!.answer;
                const right = c.shape === a.shape && c.color === a.color;
                return (
                  <Squish key={`${round}-${i}`} onPress={() => (right ? nextRound() : miss())} label={T(SHAPE_NAMES[c.shape])} testID={right ? 'pattern-right' : `pattern-${i}`} style={styles.numBtn}>
                    <ShapeArt t={c} />
                  </Squish>
                );
              })}
            </View>
          </View>
        )}

        {game === 'shape-hunt' && !finished && shapes[round] && (
          <View style={styles.center}>
            <SparkleBurst trigger={burst} radius={60} />
            <Squish onPress={() => askShape(round)} label="Listen" style={styles.listen} testID="shape-listen">
              <Text style={styles.listenText}>🔊</Text>
            </Squish>
            <Text style={styles.h1}>{T(SHAPE_NAMES[shapes[round]!.ask])}</Text>
            <View style={styles.row}>
              {shapes[round]!.choices.map((c, i) => (
                <Squish key={`${round}-${i}`} onPress={() => (c.shape === shapes[round]!.ask ? nextRound() : miss())} label={T(SHAPE_NAMES[c.shape])} testID={c.shape === shapes[round]!.ask ? 'shape-right' : `shape-${i}`} style={styles.shapeBtn}>
                  <ShapeArt t={c} size={64} />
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
  more: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  moreCard: { flexGrow: 1, flexBasis: 150, minHeight: 64, borderRadius: radius.l, backgroundColor: colors.paper, justifyContent: 'center', paddingHorizontal: space.l, ...shadow.card },
  moreTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.ink },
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
  pattern: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 6, padding: space.m, borderRadius: radius.l, backgroundColor: 'rgba(255,255,255,0.12)', maxWidth: 360 },
  patternGap: { width: 44, height: 44, borderRadius: 10, borderWidth: 3, borderStyle: 'dashed', borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  shapeBtn: { width: 92, height: 92, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  tile: { minWidth: 64, height: 70, paddingHorizontal: 10, borderRadius: radius.s, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  tileText: { fontFamily: fonts.reading, fontSize: 32, color: colors.ink },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
