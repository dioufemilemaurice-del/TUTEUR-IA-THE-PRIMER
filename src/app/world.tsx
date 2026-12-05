import { Redirect, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { Story } from '@/core/curriculum/content';
import { keepMyBook } from '@/core/reading/cocreate';
import { tr } from '@/core/types';
import { worldFor } from '@/core/world';
import { projectSteps, settleProjects, startProject, stepText, template } from '@/core/world/build';
import { is, kind, RECIPES, SAND_SHAPES, say, SHAPE_NAMES, stationOf, SUPPLIES, THEMES, ZONES, type Theme, type ZoneId } from '@/core/world/catalog';
import { act, basketOf, freeSlot, inside, isGrown, onGround, type Entity, type WorldAction, type WorldEvent, type WorldState } from '@/core/world/engine';
import { signWords } from '@/core/world/knowledge';
import { interestsOf, setInterest, THEME_NAMES, themeOf } from '@/core/world/themes';
import { ACTION_TEXT, bestLine, poseFor, refusalLine, type WorldPose } from '@/core/world/lines';
import { checkMission, finishMission, FRIENDS, missionLine, nextMission, TEMPLATES_ALL, type Mission } from '@/core/world/missions';
import { settleAdventure } from '@/core/world/adventures';
import { worldBook } from '@/core/world/story';
import { playSfx } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import { t } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Badge, Bubble, Button, Screen, Squish } from '@/ui/components';
import { PageArt } from '@/ui/world/PageArt';
import { SparkleBurst } from '@/ui/motion';
import { Scene } from '@/ui/world/Scene';
import { FriendArt, SpriteIcon } from '@/ui/world/sprites';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * Mon monde (D-073…D-077): the child's living world. Free play first: plant,
 * pick, carry, make, write, read. Leon's friends ask for help (missions that
 * use a skill, Adventure), and ideas become projects (Speak & Build). Every
 * change is saved at once, on the device, and nothing here needs a network.
 */

const clock = () => new Date();
const THEME_SPRITE: Record<Theme, string> = { nature: 'flower-plant', dinosaurs: 'dino', castles: 'tower', space: 'rocket', sea: 'boat', vehicles: 'cart' };
type Sheet = null | 'supplies' | 'craft' | 'sign' | 'books' | 'travel' | 'mission' | 'project' | 'draw' | 'hang';
/** Where to learn the skill a territory uses (the lesson that feeds the world). */
const LEARN_HERE: Partial<Record<ZoneId, { pathname: string; params?: Record<string, string> }>> = {
  village: { pathname: '/lesson', params: { plan: 'reading' } },
  forest: { pathname: '/lesson', params: { plan: 'math' } },
  library: { pathname: '/library' },
  stage: { pathname: '/songs' },
  harbour: { pathname: '/games' },
  beach: { pathname: '/trace' },
  house: { pathname: '/draw' },
};

export default function WorldScreen() {
  const { learner, household, saveLearner } = useLeon();
  const params = useLocalSearchParams<{ zone?: string; adventure?: string; project?: string; only?: string }>();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 520) - space.l * 2;
  const reduceMotion = household.settings.reduceMotion;
  const canHear = household.settings.soundOn;

  // The world opens grown for a new day; the project or mission asked for is started here.
  const [boot] = useState(() => {
    if (!learner) return null;
    const now = clock();
    const o = worldFor(learner, now);
    let world = o.world;
    let projectId: string | null = null;
    if (params.project && template(params.project)) {
      const s = startProject(learner, world, params.project, now)!;
      world = s.world;
      projectId = s.project.id;
    }
    const only = TEMPLATES_ALL.find((x) => x === params.only);
    const mission = params.adventure ? (only && nextMission(learner, world, now, { canHear, only })) || nextMission(learner, world, now, { canHear }) : null;
    return { world, events: o.events, projectId, mission, changed: o.isNew || o.events.length > 0 || !!projectId };
  });
  const [world, setWorld] = useState<WorldState | null>(boot?.world ?? null);
  const firstZone = (params.project && template(params.project)?.zone) || (ZONES.some((z) => z.id === params.zone) ? (params.zone as ZoneId) : 'garden');
  const [zone, setZone] = useState<ZoneId>(firstZone);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(boot?.mission ? 'mission' : boot?.projectId ? 'project' : null);
  const [mission, setMission] = useState<Mission | null>(boot?.mission ?? null);
  const [projectId] = useState<string | null>(boot?.projectId ?? null);
  const [line, setLine] = useState<string>(() => (boot && learner ? (bestLine(boot.events, learner.profile.locale) ?? tr(learner.profile.locale, { en: 'Welcome to your world! Tap something to see what it can do.', fr: 'Bienvenue dans ton monde ! Touche un objet pour voir ce qu’il sait faire.', es: '¡Bienvenido a tu mundo! Toca algo para ver qué puede hacer.', pt: 'Bem-vindo ao seu mundo! Toque em algo para ver o que ele faz.' })) : ''));
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [burst, setBurst] = useState(0);
  const [pose, setPose] = useState<WorldPose | 'wave'>('wave');
  const [reading, setReading] = useState<Story | null>(null);
  const [askLikes, setAskLikes] = useState(() => !!learner && interestsOf(learner).length === 0);

  useEffect(() => {
    // Save the opened world once (first visit, overnight growth, a new project).
    if (boot?.changed && learner && boot.world) void saveLearner({ ...learner, world: boot.world });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!learner || !world) return <Redirect href="/home" />;
  const locale = learner.profile.locale;
  const L = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const nameOf = (k: string, n = 1) => say(n === 1 ? kind(k).name : kind(k).plural, locale);

  const talk = (text: string) => {
    setLine(text);
    if (canHear) {
      stopSpeaking();
      void speak(text, { locale, voice: learner.identity.voice });
    }
  };

  const commit = async (w: WorldState, events: WorldEvent[], memory = learner) => {
    const projects = settleProjects(w, clock());
    // A chapter whose last step just happened ends here, with its keepsake.
    const chapter = settleAdventure(memory, projects.world, clock());
    const settled = { ...projects, world: chapter.world };
    setWorld(settled.world);
    if (chapter.finished) {
      setBurst((b) => b + 1);
      playSfx('fanfare');
      talk(L({ en: `Chapter finished: ${say(chapter.finished.title, locale)}! A trophy is waiting for you.`, fr: `Chapitre terminé : ${say(chapter.finished.title, locale)} ! Un trophée t’attend.`, es: `Capítulo terminado: ${say(chapter.finished.title, locale)}. ¡Te espera un trofeo!`, pt: `Capítulo terminado: ${say(chapter.finished.title, locale)}! Um troféu espera por você.` }));
      await saveLearner({ ...memory, world: settled.world });
      return;
    }
    const created = events.flatMap((e) => ('id' in e && (e.e === 'created' || e.e === 'crafted' || e.e === 'planted' || e.e === 'moved') ? [e.id] : []));
    setFresh(new Set(created));
    setPose(chapter.finished || projects.finished.length ? 'celebrate' : poseFor(events));
    const l = bestLine(events, locale);
    if (settled.finished.length) {
      setBurst((b) => b + 1);
      playSfx('fanfare');
      talk(L({ en: 'You finished your project! It stays in your world.', fr: 'Tu as fini ton projet ! Il reste dans ton monde.', es: '¡Terminaste tu proyecto! Se queda en tu mundo.', pt: 'Você terminou seu projeto! Ele fica no seu mundo.' }));
    } else if (l) {
      talk(l);
      if (events.some((e) => e.e === 'discovered')) {
        setBurst((b) => b + 1);
        playSfx('sparkle');
      } else playSfx('pop');
    }
    await saveLearner({ ...memory, world: settled.world });
  };

  const run = async (a: WorldAction) => {
    const r = act(world, a, clock());
    if (!r.ok) {
      setPose(poseFor([], true));
      playSfx('tap');
      talk(refusalLine(r.reason, locale));
      return false;
    }
    await commit(r.world, r.events);
    return true;
  };

  const pickLike = async (th: Theme) => {
    setAskLikes(false);
    talk(L({ en: 'Got it! Your friends will remember.', fr: 'C’est noté ! Tes amis s’en souviendront.', es: '¡Anotado! Tus amigos lo recordarán.', pt: 'Anotado! Seus amigos vão lembrar.' }));
    await saveLearner({ ...setInterest(learner, th, 'learner', clock()), world });
  };

  const basket = basketOf(world);
  const sel = selected ? world.entities[selected] : undefined;
  const selInBasket = sel?.in === 'basket';

  const onTile = async (slot: number, e: Entity | undefined) => {
    if (!e) {
      if (sel && selInBasket) {
        const ok = await run(is(sel.kind, 'seed') ? { t: 'plant', id: sel.id, zone, slot } : { t: 'place', id: sel.id, zone, slot });
        if (ok) setSelected(null);
      } else if (sel && sel.slot !== null && !is(sel.kind, 'fixed')) {
        if (await run({ t: 'move', id: sel.id, slot })) setSelected(null);
      } else setSelected(null);
      return;
    }
    if (sel && selInBasket && is(e.kind, 'container')) {
      if (await run({ t: 'put', ids: [sel.id], into: e.id })) setSelected(null);
      return;
    }
    setSelected(e.id === selected ? null : e.id);
    talk(nameOf(e.kind));
  };

  const labelFor = (slot: number, e: Entity | undefined) =>
    e ? `${nameOf(e.kind)}${e.label ? ` « ${e.label} »` : ''}` : L({ en: `Empty spot ${slot + 1}`, fr: `Place libre ${slot + 1}`, es: `Sitio libre ${slot + 1}`, pt: `Lugar livre ${slot + 1}` });

  // ── Actions for the selected ground thing ──
  const actions: { id: string; text: string; run: () => void }[] = [];
  if (sel && !selInBasket && !sel.in) {
    const k = sel.kind;
    if (is(k, 'plant') && !isGrown(sel)) actions.push({ id: 'water', text: say(ACTION_TEXT.water!, locale), run: () => void run({ t: 'water', id: sel.id }) });
    if (is(k, 'producer') && (!is(k, 'plant') || isGrown(sel))) actions.push({ id: 'harvest', text: say(ACTION_TEXT.harvest!, locale), run: () => void run({ t: 'harvest', id: sel.id }) });
    if (is(k, 'carriable')) actions.push({ id: 'pick', text: say(ACTION_TEXT.pick!, locale), run: () => void run({ t: 'pick', id: sel.id }).then((ok) => ok && setSelected(null)) });
    if (is(k, 'container') && !is(k, 'shelf') && basket.some((b) => b.id !== sel.id && (!is(b.kind, 'container') || is(k, 'vehicle'))))
      actions.push({ id: 'putAll', text: say(ACTION_TEXT.putAll!, locale), run: () => {
        const room = (kind(k).capacity ?? 0) - inside(world, sel.id).length;
        const ids = basket.filter((b) => b.id !== sel.id && (!is(b.kind, 'container') || is(k, 'vehicle'))).slice(0, Math.max(0, room)).map((b) => b.id);
        void run({ t: 'put', ids: ids.length ? ids : basket.slice(0, 1).map((b) => b.id), into: sel.id });
      } });
    if (is(k, 'container') && !is(k, 'shelf') && inside(world, sel.id).length) actions.push({ id: 'takeOut', text: say(ACTION_TEXT.takeOut!, locale), run: () => void run({ t: 'take-out', id: inside(world, sel.id)[0]!.id }) });
    if (is(k, 'sign')) actions.push({ id: 'write', text: say(ACTION_TEXT.write!, locale), run: () => setSheet('sign') });
    if (is(k, 'vehicle') && !is(k, 'fixed')) actions.push({ id: 'travel', text: say(ACTION_TEXT.travel!, locale), run: () => setSheet('travel') });
    if (is(k, 'shelf')) actions.push({ id: 'books', text: say(ACTION_TEXT.books!, locale), run: () => setSheet('books') });
    if (is(k, 'station')) actions.push({ id: 'craft', text: say(ACTION_TEXT.craft!, locale), run: () => setSheet('craft') });
    if (is(k, 'stage')) actions.push({ id: 'show', text: say(ACTION_TEXT.show!, locale), run: () => void perform(sel.id) });
    if (!is(k, 'fixed') && sel.by === 'child' && k !== 'book') actions.push({ id: 'remove', text: say(ACTION_TEXT.remove!, locale), run: () => void run({ t: 'remove', id: sel.id }).then((ok) => ok && setSelected(null)) });
  }

  const project = (world.projects ?? []).find((p) => p.id === projectId) ?? (world.projects ?? []).filter((p) => !p.doneAt).at(-1);
  const supplies = SUPPLIES.filter((s) => s.zone === zone);
  const here = onGround(world, zone);
  const stationsHere = new Set(here.filter((e) => is(e.kind, 'station')).map((e) => e.kind));
  const recipesHere = RECIPES.filter((r) => stationsHere.has(stationOf(r)));
  const stageHere = here.find((e) => is(e.kind, 'stage'));
  const hung = new Set(Object.values(world.entities).flatMap((e) => (e.drawingId ? [e.drawingId] : [])));
  const drawings = learner.drawings ?? [];
  const toHang = drawings.filter((d) => !hung.has(d.id)).slice(0, 8);
  const learnHere = LEARN_HERE[zone];

  /** Puts a new thing on the first free spot of this place (draw, hang). */
  const placeNew = async (make: (slot: number) => WorldAction) => {
    const slot = freeSlot(world, zone);
    if (slot === null) return talk(L({ en: 'This place is full! Put something away first.', fr: 'Cet endroit est plein ! Range un objet d’abord.', es: '¡Este lugar está lleno! Guarda algo primero.', pt: 'Este lugar está cheio! Guarde algo primeiro.' }));
    if (await run(make(slot))) setSheet(null);
  };

  const perform = async (stageId: string) => {
    if (await run({ t: 'perform', stage: stageId })) {
      setBurst((b) => b + 1);
      playSfx('fanfare');
    }
  };

  const makeWorldBook = async () => {
    const now = clock();
    const book = worldBook(world, locale, now, { teacherName: learner.identity.name, theme: themeOf(learner) });
    if (!book) {
      talk(L({ en: 'Let’s grow or build a few more things first, then we write the book!', fr: 'Faisons pousser ou construisons encore un peu, puis on écrit le livre !', es: 'Hagamos crecer o construyamos algo más y luego escribimos el libro.', pt: 'Vamos plantar ou construir mais um pouco e depois escrevemos o livro!' }));
      return;
    }
    const r = act(world, { t: 'add-book', storyId: book.id, title: book.title }, now);
    if (!r.ok) return talk(refusalLine(r.reason, locale));
    let w = r.world;
    if (project && !project.doneAt && template(project.template)?.steps.some((s) => s.t === 'book')) w = { ...w, projects: (w.projects ?? []).map((p) => (p.id === project.id ? { ...p, storyId: book.id } : p)) };
    await commit(w, r.events, keepMyBook(learner, book, now));
    setReading(book);
  };

  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={styles.wrap} testID="world">
        <View style={styles.top}>
          <Squish onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} label={t(locale, 'back')} style={styles.round} testID="world-home">
            <Text style={styles.roundText}>←</Text>
          </Squish>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={{ flex: 1 }}>
            {ZONES.map((z) => (
              <Squish key={z.id} role="tab" selected={zone === z.id} onPress={() => { setZone(z.id); setSelected(sel && selInBasket ? selected : null); setSheet((x) => (x === 'mission' ? x : null)); }} label={say(z.name, locale)} testID={`zone-${z.id}`} style={[styles.tab, zone === z.id && styles.tabOn]}>
                <View style={styles.tabIn}>
                  <SpriteIcon sprite={z.sprite} size={26} />
                  <Text style={styles.tabText} numberOfLines={1}>{say(z.name, locale)}</Text>
                </View>
              </Squish>
            ))}
          </ScrollView>
        </View>
        {household.settings.mode === 'demo' && <Badge text={t(locale, 'demoBadge')} />}

        <View style={styles.leonRow}>
          <Teacher identity={learner.identity} pose={pose} size={64} reduceMotion={reduceMotion} />
          <View style={{ flex: 1 }}>{!!line && <Bubble text={line} compact testID="world-line" />}</View>
        </View>

        {askLikes && (
          <View style={[styles.sheet, styles.likes, shadow.card]} testID="likes">
            <Text style={styles.h3}>{L({ en: 'What do you like?', fr: 'Qu’est-ce que tu aimes ?', es: '¿Qué te gusta?', pt: 'Do que você gosta?' })}</Text>
            <View style={styles.row}>
              {THEMES.map((th) => (
                <Squish key={th} onPress={() => void pickLike(th)} label={say(THEME_NAMES[th], locale)} testID={`like-${th}`} style={styles.card} haptic="select">
                  <SpriteIcon sprite={THEME_SPRITE[th]} size={56} />
                  <Text style={styles.cardText}>{say(THEME_NAMES[th], locale)}</Text>
                </Squish>
              ))}
            </View>
            <Button title={L({ en: 'Later', fr: 'Plus tard', es: 'Más tarde', pt: 'Depois' })} kind="quiet" onPress={() => setAskLikes(false)} testID="likes-later" />
          </View>
        )}

        <View style={styles.sceneBox}>
          <Scene world={world} zone={zone} W={W} drawings={drawings} selected={selected} target={!!sel && (selInBasket || !is(sel.kind, 'fixed'))} fresh={fresh} onTile={(s, e) => void onTile(s, e)} labelFor={labelFor} reduceMotion={reduceMotion} />
          {burst > 0 && !reduceMotion && <SparkleBurst trigger={burst} radius={120} />}
        </View>

        {actions.length > 0 && (
          <View style={styles.actions} testID="world-actions">
            {actions.map((a) => <Button key={a.id} title={a.text} kind={a.id === 'remove' ? 'quiet' : 'secondary'} onPress={a.run} testID={`act-${a.id}`} />)}
          </View>
        )}

        {/* The basket: what the child carries (tap one, then tap a spot or a container). */}
        <View style={[styles.basket, shadow.card]} testID="basket">
          <Text style={styles.h3}>{L({ en: 'My basket', fr: 'Mon panier', es: 'Mi cesta', pt: 'Minha cesta' })} · {basket.length}/12</Text>
          <View style={styles.basketRow}>
            {basket.length === 0 && <Text style={styles.small}>{L({ en: 'Empty. Pick fruit, take a seed, or make something!', fr: 'Vide. Récolte, prends une graine ou fabrique quelque chose !', es: 'Vacía. ¡Cosecha, toma una semilla o fabrica algo!', pt: 'Vazia. Colha, pegue uma semente ou fabrique algo!' })}</Text>}
            {basket.map((b) => (
              <Squish key={b.id} onPress={() => { setSelected(b.id === selected ? null : b.id); talk(nameOf(b.kind)); }} selected={b.id === selected} haptic="select" label={nameOf(b.kind)} testID={`basket-${b.kind}`} style={[styles.item, b.id === selected && styles.itemOn]}>
                <SpriteIcon sprite={kind(b.kind).sprite} label={b.label} full={inside(world, b.id).length} size={44} />
              </Squish>
            ))}
          </View>
          <View style={styles.actions}>
            {supplies.length > 0 && <Button title={L({ en: 'Supplies', fr: 'Réserve', es: 'Reserva', pt: 'Reserva' })} kind="secondary" onPress={() => setSheet(sheet === 'supplies' ? null : 'supplies')} testID="open-supplies" />}
            {recipesHere.length > 0 && <Button title={say(ACTION_TEXT.craft!, locale)} kind="secondary" onPress={() => setSheet(sheet === 'craft' ? null : 'craft')} testID="open-craft" />}
            {zone === 'beach' && <Button title={say(ACTION_TEXT.draw!, locale)} kind="secondary" onPress={() => setSheet(sheet === 'draw' ? null : 'draw')} testID="open-draw" />}
            {zone === 'house' && <Button title={say(ACTION_TEXT.hang!, locale)} kind="secondary" onPress={() => setSheet(sheet === 'hang' ? null : 'hang')} testID="open-hang" />}
            {stageHere && <Button title={say(ACTION_TEXT.show!, locale)} kind="secondary" onPress={() => void perform(stageHere.id)} testID="act-show" />}
            {zone === 'library' && <Button title={L({ en: 'Make a book about my world', fr: 'Fabriquer un livre sur mon monde', es: 'Hacer un libro sobre mi mundo', pt: 'Fazer um livro sobre o meu mundo' })} kind="secondary" onPress={() => void makeWorldBook()} testID="make-world-book" />}
          </View>
        </View>

        {sheet === 'supplies' && (
          <View style={[styles.sheet, shadow.card]} testID="supplies">
            {supplies.map((s) => (
              <Squish key={s.kind} onPress={() => void run({ t: 'take-supply', kind: s.kind, zone })} label={nameOf(s.kind)} testID={`supply-${s.kind}`} style={styles.card}>
                <SpriteIcon sprite={kind(s.kind).sprite} size={56} />
                <Text style={styles.cardText} numberOfLines={2}>{nameOf(s.kind)}</Text>
              </Squish>
            ))}
          </View>
        )}

        {sheet === 'craft' && (
          <View style={[styles.sheet, shadow.card]} testID="craft">
            {recipesHere.map((r) => {
              const ok = r.needs.every((n) => basket.filter((b) => b.kind === n.kind).length >= n.count);
              return (
                <Squish key={r.id} onPress={() => void run({ t: 'craft', recipe: r.id, zone })} label={`${nameOf(r.makes)}: ${r.needs.map((n) => `${n.count} ${nameOf(n.kind, n.count)}`).join(', ')}`} testID={`craft-${r.id}`} style={[styles.card, !ok && styles.cardDim]}>
                  <SpriteIcon sprite={kind(r.makes).sprite} size={52} />
                  <View style={styles.needs}>
                    {r.needs.map((n) => (
                      <View key={n.kind} style={styles.need}>
                        <SpriteIcon sprite={kind(n.kind).sprite} size={22} />
                        <Text style={styles.needText}>{n.count}</Text>
                      </View>
                    ))}
                  </View>
                </Squish>
              );
            })}
          </View>
        )}

        {sheet === 'draw' && zone === 'beach' && (
          <View style={[styles.sheet, shadow.card]} testID="draw-sheet">
            {SAND_SHAPES.map((sh) => (
              <Squish key={sh} onPress={() => void placeNew((slot) => ({ t: 'draw', zone, slot, shape: sh }))} label={say(SHAPE_NAMES[sh], locale)} testID={`draw-${sh}`} style={styles.card} haptic="select">
                <SpriteIcon sprite="sand-drawing" label={sh} size={64} />
              </Squish>
            ))}
          </View>
        )}

        {sheet === 'hang' && zone === 'house' && (
          <View style={[styles.sheet, shadow.card]} testID="hang-sheet">
            {toHang.length === 0 && <Text style={styles.small}>{drawings.length ? L({ en: 'All your drawings are already hanging!', fr: 'Tous tes dessins sont déjà accrochés !', es: '¡Todos tus dibujos ya están colgados!', pt: 'Todos os seus desenhos já estão pendurados!' }) : L({ en: 'No drawing yet. Draw one, then hang it here!', fr: 'Pas encore de dessin. Dessine, puis accroche-le ici !', es: 'Aún no hay dibujos. ¡Dibuja uno y cuélgalo aquí!', pt: 'Ainda não há desenhos. Desenhe um e pendure aqui!' })}</Text>}
            {toHang.map((d) => (
              <Squish key={d.id} onPress={() => void placeNew((slot) => ({ t: 'hang', drawingId: d.id, zone, slot }))} label={say(ACTION_TEXT.hang!, locale)} testID="hang-drawing" style={styles.card} haptic="select">
                <SpriteIcon sprite="picture" drawing={d} size={72} />
              </Squish>
            ))}
            {toHang.length === 0 && <Button title={L({ en: 'Draw', fr: 'Dessiner', es: 'Dibujar', pt: 'Desenhar' })} kind="quiet" onPress={() => router.push('/draw')} />}
          </View>
        )}

        {sheet === 'sign' && sel && is(sel.kind, 'sign') && <SignSheet onPick={(text) => void run({ t: 'write', id: sel.id, text }).then(() => setSheet(null))} />}

        {sheet === 'travel' && sel && (
          <View style={[styles.sheet, shadow.card]} testID="travel">
            {(kind(sel.kind).routes ?? []).filter((z) => z !== sel.zone).map((z) => (
              <Button key={z} title={say(ZONES.find((x) => x.id === z)!.name, locale)} kind="secondary" onPress={() => void run({ t: 'travel', id: sel.id, to: z }).then((ok) => { if (ok) { setZone(z); setSheet(null); } })} testID={`travel-${z}`} />
            ))}
          </View>
        )}

        {sheet === 'books' && sel && (
          <View style={[styles.sheet, shadow.card]} testID="books">
            {inside(world, sel.id).length === 0 && <Text style={styles.small}>{L({ en: 'No book yet. Make one about your world!', fr: 'Pas encore de livre. Fabriques-en un sur ton monde !', es: 'Aún no hay libros. ¡Haz uno sobre tu mundo!', pt: 'Ainda não há livros. Faça um sobre o seu mundo!' })}</Text>}
            {inside(world, sel.id).map((b) => {
              const story = (learner.myBooks ?? []).find((s) => s.id === b.storyId);
              return <Button key={b.id} title={`📘 ${b.label ?? ''}`} kind="secondary" disabled={!story} onPress={() => story && setReading(story)} testID="shelf-book" />;
            })}
          </View>
        )}

        {/* Adventure: a friend asks for help. */}
        {sheet === 'mission' && mission && (
          <MissionPanel
            key={mission.id}
            mission={mission}
            world={world}
            canHear={canHear}
            onDone={async (right, tries, givenIds) => {
              const now = clock();
              const r = finishMission(learner, world, mission, { right, tries, givenIds }, now);
              await commit(r.world, r.giftId ? [{ e: 'created', id: r.giftId, kind: mission.reward }] : [], r.memory);
              if (right) {
                setBurst((b) => b + 1);
                playSfx('chime');
                talk(L({ en: `Thank you! ${FRIENDS[mission.friend].name} gives you: ${nameOf(mission.reward)}.`, fr: `Merci ! ${FRIENDS[mission.friend].name} te donne : ${nameOf(mission.reward)}.`, es: `¡Gracias! ${FRIENDS[mission.friend].name} te da: ${nameOf(mission.reward)}.`, pt: `Obrigado! ${FRIENDS[mission.friend].name} te dá: ${nameOf(mission.reward)}.` }));
              } else talk(L({ en: 'We’ll try again another time. You still have everything.', fr: 'On réessaiera une autre fois. Tu as gardé toutes tes affaires.', es: 'Lo intentaremos otro día. Conservas todo.', pt: 'Tentamos outra vez. Você ficou com tudo.' }));
              setMission(null);
              setSheet(null);
            }}
            onClose={() => { setMission(null); setSheet(null); }}
          />
        )}

        {/* Speak & Build: the current project, read from the world itself. */}
        {project && sheet !== 'mission' && (
          <View style={[styles.sheet, styles.project, shadow.card]} testID="project">
            <View style={styles.row}>
              <SpriteIcon sprite={template(project.template)!.sprite} size={44} />
              <Text style={styles.h3}>{say(template(project.template)!.name, locale)}{project.doneAt ? ' ✓' : ''}</Text>
            </View>
            {projectSteps(world, project).map((s, i) => (
              <Squish key={i} onPress={() => talk(stepText(s, locale))} label={stepText(s, locale)} style={styles.step} testID={`project-step-${i}`}>
                <Text style={[styles.check, s.done && { color: colors.success }]}>{s.done ? '✓' : '○'}</Text>
                <SpriteIcon sprite={s.spec.t === 'sign' ? 'sign' : s.spec.t === 'book' ? 'book' : kind(s.spec.kind).sprite} size={36} />
                <Text style={styles.stepText}>{stepText(s, locale)}{s.need > 1 ? `  ${s.have}/${s.need}` : ''}</Text>
              </Squish>
            ))}
            {project.zone !== zone && <Button title={say(ZONES.find((z) => z.id === project.zone)!.name, locale)} kind="quiet" onPress={() => setZone(project.zone)} />}
          </View>
        )}

        <View style={styles.actions}>
          {!mission && (
            <Button
              title={L({ en: 'Help a friend', fr: 'Aider un ami', es: 'Ayudar a un amigo', pt: 'Ajudar um amigo' })}
              onPress={() => {
                const m = nextMission(learner, world, clock(), { canHear });
                if (!m) return talk(L({ en: 'Everyone is happy right now. Let’s play!', fr: 'Tout le monde est content pour l’instant. Jouons !', es: 'Todos están contentos ahora. ¡A jugar!', pt: 'Todos estão felizes agora. Vamos brincar!' }));
                setMission(m);
                setSheet('mission');
                setZone(FRIENDS[m.friend].zone === 'library' ? zone : FRIENDS[m.friend].zone);
              }}
              testID="start-mission"
            />
          )}
          <Button title={L({ en: 'I have an idea!', fr: 'J’ai une idée !', es: '¡Tengo una idea!', pt: 'Tenho uma ideia!' })} kind="secondary" onPress={() => router.replace('/idea')} testID="world-idea" />
          {learnHere && <Button title={L({ en: 'Learn here', fr: 'Apprendre ici', es: 'Aprender aquí', pt: 'Aprender aqui' })} kind="quiet" onPress={() => router.push(learnHere as never)} testID="learn-here" />}
        </View>
      </ScrollView>
      {reading && <Reader story={reading} onClose={() => setReading(null)} />}
    </Screen>
  );
}

/** Sign tiles: words the child has met in lessons (or first words read aloud by Leon). */
function SignSheet({ onPick }: { onPick: (text: string) => void }) {
  const { learner, household } = useLeon();
  const locale = learner!.profile.locale;
  const { words, shared } = useMemo(() => signWords(learner!), [learner]);
  const [chosen, setChosen] = useState<string[]>([]);
  const hear = (w: string) => household.settings.soundOn && void speak(w, { locale, voice: learner!.identity.voice });
  return (
    <View style={[styles.sheet, shadow.card]} testID="sign-sheet">
      <Text style={styles.small}>{shared ? tr(locale, { en: 'Leon reads the words with you. Pick one, two or three.', fr: 'Léon lit les mots avec toi. Choisis-en un, deux ou trois.', es: 'Leon lee las palabras contigo. Elige una, dos o tres.', pt: 'O Leon lê as palavras com você. Escolha uma, duas ou três.' }) : tr(locale, { en: 'Words you can read. Pick one, two or three.', fr: 'Des mots que tu sais lire. Choisis-en un, deux ou trois.', es: 'Palabras que sabes leer. Elige una, dos o tres.', pt: 'Palavras que você sabe ler. Escolha uma, duas ou três.' })}</Text>
      <Text style={styles.signPreview} testID="sign-preview">{chosen.join(' ') || '…'}</Text>
      <View style={styles.tiles}>
        {words.map((w) => (
          <Squish key={w} onPress={() => { if (chosen.length < 3) setChosen([...chosen, w]); if (shared) hear(w); }} label={w} testID={`word-${w}`} style={styles.tile} haptic="select">
            <Text style={styles.tileText}>{w}</Text>
          </Squish>
        ))}
      </View>
      <View style={styles.actions}>
        <Button title="↺" kind="quiet" onPress={() => setChosen([])} />
        <Button title={tr(locale, { en: 'Write it', fr: 'Écrire', es: 'Escribir', pt: 'Escrever' })} disabled={!chosen.length} onPress={() => onPick(chosen.join(' '))} testID="sign-write" />
      </View>
    </View>
  );
}

/** A friend's request. Checked on the device; a second miss ends kindly with nothing lost. */
function MissionPanel({ mission, world, canHear, onDone, onClose }: { mission: Mission; world: WorldState; canHear: boolean; onDone: (right: boolean, tries: number, givenIds: string[]) => void; onClose: () => void }) {
  const { learner } = useLeon();
  const locale = learner!.profile.locale;
  const L = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const [given, setGiven] = useState<string[]>([]);
  const [sides, setSides] = useState<[string[], string[]]>([[], []]);
  const [side, setSide] = useState<0 | 1>(0);
  const [tries, setTries] = useState(1);
  const [help, setHelp] = useState<string | null>(null);
  const line = missionLine(mission, locale);
  const say1 = (s: string) => canHear && void speak(s, { locale, voice: learner!.identity.voice });
  // The reading request is heard, not shown: showing the word would turn reading into matching shapes.
  const shown = mission.template === 'read-stall' ? L({ en: 'Listen: which sign says Mira’s word?', fr: 'Écoute : quel panneau dit le mot de Mira ?', es: 'Escucha: ¿qué letrero dice la palabra de Mira?', pt: 'Ouça: qual placa diz a palavra da Mira?' }) : line;
  useEffect(() => {
    say1(line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const k = mission.item;
  const avail = basketOf(world).filter((b) => b.kind === k && !given.includes(b.id) && !sides[0].includes(b.id) && !sides[1].includes(b.id));
  const needsGiving = mission.template === 'gather' || mission.template === 'add-more' || mission.template === 'share';
  const tryAnswer = (choice?: number | string) => {
    const ok = checkMission(mission, { given: given.length, sides: [sides[0].length, sides[1].length], choice });
    if (ok) return onDone(true, tries, [...given, ...sides[0], ...sides[1]]);
    playSfx('tryAgain');
    if (tries >= 2) return onDone(false, tries, []);
    setTries(tries + 1);
    setGiven([]);
    setSides([[], []]);
    const count = mission.template === 'gather' ? mission.n! : mission.template === 'share' ? mission.n! : null;
    const h = count
      ? L({ en: `Let’s count together: ${Array.from({ length: count }, (_, i) => i + 1).join(', ')}. Try again!`, fr: `On compte ensemble : ${Array.from({ length: count }, (_, i) => i + 1).join(', ')}. Essaie encore !`, es: `Contemos juntos: ${Array.from({ length: count }, (_, i) => i + 1).join(', ')}. ¡Otra vez!`, pt: `Vamos contar juntos: ${Array.from({ length: count }, (_, i) => i + 1).join(', ')}. Tente de novo!` })
      : L({ en: 'Almost! Let’s look again, slowly.', fr: 'Presque ! Regardons encore, doucement.', es: '¡Casi! Miremos otra vez, despacio.', pt: 'Quase! Vamos olhar de novo, devagar.' });
    setHelp(h);
    say1(h);
  };
  const icons = (n: number, kk = k) => (
    <View style={styles.icons}>{Array.from({ length: n }, (_, i) => <SpriteIcon key={i} sprite={kind(kk).sprite} size={28} />)}</View>
  );
  const where = (() => {
    if (!needsGiving || avail.length || given.length || sides[0].length || sides[1].length) return null;
    const tree = Object.values(world.entities).some((e) => kind(e.kind).produces?.kind === k);
    return tree
      ? L({ en: 'Pick some first: tap the plant, then “Pick”.', fr: 'Récolte-en d’abord : touche la plante, puis « Récolter ».', es: 'Primero cosecha: toca la planta y luego «Cosechar».', pt: 'Primeiro colha: toque na planta e depois em «Colher».' })
      : SUPPLIES.some((s) => s.kind === k)
        ? L({ en: 'Take some from the supplies.', fr: 'Prends-en dans la réserve.', es: 'Toma de la reserva.', pt: 'Pegue na reserva.' })
        : L({ en: 'Make some at the workshop.', fr: 'Fabrique-en à l’atelier.', es: 'Fabrica en el taller.', pt: 'Fabrique na oficina.' });
  })();
  return (
    <View style={[styles.sheet, styles.mission, shadow.card]} testID="mission">
      <View style={styles.row}>
        <FriendArt id={mission.friend} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={styles.h3}>{FRIENDS[mission.friend].name}</Text>
          <Text style={styles.missionText} testID="mission-line">{shown}</Text>
        </View>
        <Squish onPress={() => say1(line)} label={L({ en: 'Hear again', fr: 'Réécouter', es: 'Escuchar otra vez', pt: 'Ouvir de novo' })} style={styles.round}><Text style={styles.roundText}>🔊</Text></Squish>
      </View>
      {help && <Text style={styles.help} testID="mission-help">{help}</Text>}

      {(mission.template === 'add-more' || mission.template === 'take-away' || mission.template === 'compare' || mission.template === 'groups') && (
        <View style={styles.props}>
          {mission.template === 'compare' ? (
            <View style={styles.row}>
              {(['left', 'right'] as const).map((s, i) => (
                <Squish key={s} onPress={() => tryAnswer(s)} label={s} testID={`compare-${s}`} style={styles.crate}>
                  {icons(i === 0 ? mission.a! : mission.b!)}
                </Squish>
              ))}
            </View>
          ) : mission.template === 'groups' ? (
            <View style={styles.row}>{Array.from({ length: mission.a! }, (_, i) => <View key={i} style={styles.crate}>{icons(mission.b!)}</View>)}</View>
          ) : (
            <View style={styles.crate}>{icons(mission.template === 'take-away' ? mission.a! - mission.b! : mission.a!)}{mission.template === 'add-more' && icons(given.length)}</View>
          )}
        </View>
      )}

      {mission.template === 'read-stall' && (
        <View style={styles.row}>
          {mission.words!.map((w) => (
            <Squish key={w} onPress={() => tryAnswer(w)} label={L({ en: 'a sign', fr: 'un panneau', es: 'un letrero', pt: 'uma placa' })} testID={`stall-${w}`} style={styles.stall}>
              <SpriteIcon sprite="sign" label={w} size={88} />
            </Squish>
          ))}
        </View>
      )}

      {mission.template === 'order' && (
        <View style={styles.props}>
          {/* The order card: the written word only (reading, not matching sounds). */}
          <View style={styles.orderCard} testID="order-card"><Text style={styles.orderWord}>{mission.words![0]}</Text></View>
          <View style={styles.row}>
            {mission.choices!.map((c) => (
              <Squish key={String(c)} onPress={() => tryAnswer(c)} label={L({ en: 'a picture', fr: 'une image', es: 'una imagen', pt: 'uma imagem' })} testID={`order-${c}`} style={styles.choice} haptic="select">
                <SpriteIcon sprite={kind(String(c)).sprite} size={72} />
              </Squish>
            ))}
          </View>
        </View>
      )}
      {mission.template === 'skip-count' && (
        <View style={styles.row} testID="mission-piles">{Array.from({ length: mission.a! }, (_, i) => <View key={i} style={[styles.crate, styles.pile]}>{icons(mission.b!)}<Text style={styles.needText}>{mission.b! * (i + 1)}</Text></View>)}</View>
      )}
      {mission.template === 'make-ten' && (
        <View style={styles.tenFrame} testID="ten-frame">
          {Array.from({ length: 10 }, (_, i) => <View key={i} style={styles.tenCell}>{i < mission.a! && <SpriteIcon sprite={kind(k).sprite} size={26} />}</View>)}
        </View>
      )}
      {mission.template === 'doubles' && (
        <View style={styles.row} testID="mission-buckets">{[0, 1].map((i) => <View key={i} style={styles.crate}><SpriteIcon sprite="sand" size={32} />{icons(mission.a!)}</View>)}</View>
      )}

      {mission.template === 'gather' && <View style={styles.crate} testID="mission-crate">{icons(given.length)}</View>}
      {mission.template === 'share' && (
        <View style={styles.row}>
          {[0, 1].map((i) => (
            <Squish key={i} onPress={() => setSide(i as 0 | 1)} selected={side === i} label={`${i + 1}`} testID={`share-${i}`} style={[styles.crate, side === i && styles.itemOn]}>
              <SpriteIcon sprite="boat" size={36} />
              {icons(sides[i]!.length)}
            </Squish>
          ))}
        </View>
      )}

      {needsGiving && (
        <View style={styles.basketRow}>
          {avail.map((b) => (
            <Squish key={b.id} onPress={() => (mission.template === 'share' ? setSides(side === 0 ? [[...sides[0], b.id], sides[1]] : [sides[0], [...sides[1], b.id]]) : setGiven([...given, b.id]))} label={kind(b.kind).name.en} testID={`give-${b.kind}`} style={styles.item} haptic="select">
              <SpriteIcon sprite={kind(b.kind).sprite} size={40} />
            </Squish>
          ))}
          {where && <Text style={styles.small}>{where}</Text>}
        </View>
      )}

      {mission.choices && mission.template !== 'compare' && mission.template !== 'read-stall' && mission.template !== 'order' && (
        <View style={styles.row}>
          {mission.choices.map((c) => (
            <Squish key={String(c)} onPress={() => tryAnswer(c)} label={String(c)} testID={`choice-${c}`} style={styles.choice} haptic="select">
              <Text style={styles.choiceText}>{c}</Text>
            </Squish>
          ))}
        </View>
      )}

      <View style={styles.actions}>
        {(mission.template === 'gather' || mission.template === 'share') && <Button title={L({ en: 'Here you go!', fr: 'Voilà !', es: '¡Aquí tienes!', pt: 'Aqui está!' })} onPress={() => tryAnswer()} disabled={!given.length && !sides[0].length && !sides[1].length} testID="mission-give" />}
        {(given.length > 0 || sides[0].length > 0 || sides[1].length > 0) && <Button title="↺" kind="quiet" onPress={() => { setGiven([]); setSides([[], []]); }} />}
        <Button title={L({ en: 'Later', fr: 'Plus tard', es: 'Más tarde', pt: 'Depois' })} kind="quiet" onPress={onClose} testID="mission-later" />
      </View>
    </View>
  );
}

/** A book from the child's shelf, read aloud page by page. */
function Reader({ story, onClose }: { story: Story; onClose: () => void }) {
  const { learner, household } = useLeon();
  const locale = learner!.profile.locale;
  const [page, setPage] = useState(0);
  const p = story.pages[page]!;
  const read = () => household.settings.soundOn && void speak(p.text, { locale, voice: learner!.identity.voice, book: true });
  return (
    <View style={styles.reader} testID="world-reader">
      <View style={[styles.readerCard, shadow.card]}>
        <Text style={styles.h3}>{story.title}</Text>
        <PageArt page={p} size={140} />
        <Text style={styles.readerText} testID="world-reader-text">{p.text}</Text>
        <Text style={styles.small}>{tr(locale, { en: 'Read together: written from your world, not by AI.', fr: 'À lire ensemble : écrit à partir de ton monde, pas par une IA.', es: 'Para leer juntos: escrito desde tu mundo, no por IA.', pt: 'Para ler juntos: escrito a partir do seu mundo, não por IA.' })}</Text>
        <View style={styles.actions}>
          <Button title="🔊" kind="secondary" onPress={read} />
          {page > 0 && <Button title="←" kind="secondary" onPress={() => setPage(page - 1)} />}
          {page < story.pages.length - 1 ? <Button title="→" onPress={() => setPage(page + 1)} testID="world-reader-next" /> : <Button title={t(locale, 'continue')} onPress={onClose} testID="world-reader-close" />}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.l, gap: space.m, paddingBottom: space.xxxl, alignSelf: 'center', width: '100%', maxWidth: 560 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  round: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  roundText: { fontSize: 22, fontFamily: fonts.displayBold, color: colors.ink },
  tabs: { flexDirection: 'row', gap: space.xs, paddingRight: space.s },
  tabIn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tab: { minHeight: 44, paddingHorizontal: space.s, borderRadius: radius.pill, backgroundColor: colors.paper, justifyContent: 'center' },
  tabOn: { backgroundColor: colors.marigold },
  tabText: { fontFamily: fonts.display, fontSize: 14, color: colors.ink },
  leonRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 72 },
  sceneBox: { alignItems: 'center', borderRadius: radius.l, overflow: 'hidden' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, justifyContent: 'center' },
  basket: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.m, gap: space.s },
  basketRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, alignItems: 'center' },
  item: { width: 56, height: 56, borderRadius: radius.s, backgroundColor: colors.paperShade, alignItems: 'center', justifyContent: 'center' },
  itemOn: { backgroundColor: colors.marigold },
  h3: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft },
  sheet: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.m, gap: space.s, flexDirection: 'row', flexWrap: 'wrap' },
  card: { width: 96, minHeight: 96, borderRadius: radius.m, backgroundColor: colors.paperShade, alignItems: 'center', justifyContent: 'center', padding: space.xs },
  cardDim: { opacity: 0.5 },
  cardText: { fontFamily: fonts.body, fontSize: 12, color: colors.ink, textAlign: 'center' },
  needs: { flexDirection: 'row', gap: 4 },
  need: { flexDirection: 'row', alignItems: 'center' },
  needText: { fontFamily: fonts.displayBold, fontSize: 13, color: colors.ink },
  signPreview: { width: '100%', fontFamily: fonts.reading, fontSize: 28, color: colors.ink, textAlign: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'center' },
  tile: { minWidth: 64, minHeight: 56, paddingHorizontal: space.s, borderRadius: radius.s, backgroundColor: colors.skyHigh, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontFamily: fonts.reading, fontSize: 22, color: colors.ink },
  mission: { flexDirection: 'column' },
  likes: { flexDirection: 'column', alignItems: 'center' },
  project: { flexDirection: 'column' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap', justifyContent: 'center' },
  missionText: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  help: { fontFamily: fonts.body, fontSize: 16, color: colors.ink, backgroundColor: colors.skyHigh, borderRadius: radius.s, padding: space.s },
  props: { alignItems: 'center' },
  crate: { minWidth: 120, minHeight: 72, borderRadius: radius.m, backgroundColor: colors.paperShade, padding: space.s, alignItems: 'center', justifyContent: 'center', gap: 4 },
  icons: { flexDirection: 'row', flexWrap: 'wrap', maxWidth: 180, justifyContent: 'center' },
  stall: { width: 100, height: 100, alignItems: 'center', justifyContent: 'center', borderRadius: radius.m, backgroundColor: colors.paperShade },
  choice: { width: 96, height: 96, borderRadius: radius.m, backgroundColor: colors.skyHigh, alignItems: 'center', justifyContent: 'center' },
  orderCard: { minWidth: 160, paddingVertical: space.s, paddingHorizontal: space.l, borderRadius: radius.s, backgroundColor: colors.paper, borderWidth: 3, borderColor: colors.marigold, alignItems: 'center', marginBottom: space.s },
  orderWord: { fontFamily: fonts.reading, fontSize: 36, color: colors.ink },
  pile: { minWidth: 80 },
  tenFrame: { flexDirection: 'row', flexWrap: 'wrap', width: 5 * 44 + 8, alignSelf: 'center', borderWidth: 2, borderColor: colors.ink, borderRadius: radius.s, padding: 2 },
  tenCell: { width: 44, height: 44, borderWidth: 1, borderColor: colors.paperShade, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontFamily: fonts.displayBold, fontSize: 40, color: colors.ink },
  step: { flexDirection: 'row', gap: space.s, alignItems: 'center', minHeight: 48 },
  check: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.inkSoft, width: 20 },
  stepText: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  reader: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(31,42,86,0.35)', alignItems: 'center', justifyContent: 'center', padding: space.l },
  readerCard: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.l, gap: space.m, alignItems: 'center', maxWidth: 480, width: '100%' },
  readerText: { fontFamily: fonts.reading, fontSize: 24, lineHeight: 34, color: colors.ink, textAlign: 'center' },
});

export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
