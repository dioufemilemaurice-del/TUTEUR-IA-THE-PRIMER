'use no memo'; // imperative camera and gesture refs; see eslint.config.js
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { tr, type Locale } from '@/core/types';
import { say } from '@/core/world/catalog';
import { capabilities } from '@/core/world/knowledge';
import {
  act3d, BUILDABLE, brainHandle, chunkOf, composeProject, EXPERIENCES, generator, MAX_TRIES, nextGoal, npc, objectDef, openWorld3D, opportunities, opportunityLine, projectDone3d, projectNeeds, RESOURCES, understand3d, VILLAGE, doorOf, markBuilt,
  type Action3D, type Event3D, type Opportunity, type Prop, type Refusal3D, type Resource, type Unlocks, type World3DState,
} from '@/core/world3d';
import { playSfx } from '@/services/sound';
import { listenOnce, speak, speechInputAvailable } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Bubble, Button, Squish } from '@/ui/components';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';
import { Canvas } from '@/ui/world3d/fiber';
import { Icon3D } from '@/ui/world3d/icons';
import { Scene3D, type CameraState } from '@/ui/world3d/Scene3D';

/**
 * Mon monde — the open 3D world (directive §11–§13, §20–§22, D-086).
 *
 * One world, three ways in: explore (tap things to gather, visit, talk),
 * build (pick a picture, tap the ground), and "I have an idea" (Speak &
 * Build: say or tap an idea, see it laid out as golden outlines, build it
 * piece by piece). Gold markers show where a villager could use the child's
 * help: those situations come from the world and the knowledge model, and are
 * checked by the teaching brain only (`brainHandle`). Everything runs on the
 * device and is saved in the child's encrypted record.
 */

type Sheet = null | 'build' | 'idea' | 'places' | 'opp';
const clock = () => new Date();

function hasWebGL(): boolean {
  if (Platform.OS !== 'web') return true;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function World3DScreen() {
  const params = useLocalSearchParams<{ sheet?: string }>();
  const { learner, household, saveLearner } = useLeon();
  const locale = (learner?.profile.locale ?? 'fr-FR') as Locale;
  const T = (en: string, fr: string, es: string, pt: string) => tr(locale, { en, fr, es, pt });
  const [world, setWorld] = useState<World3DState | null>(() => (learner ? openWorld3D(learner, clock()) : null));
  // The latest world, for callbacks that outlive a render (camera moves, timers).
  const wref = useRef(world);
  wref.current = world;
  const [sheet, setSheet] = useState<Sheet>(params.sheet === 'idea' ? 'idea' : null);
  const [placing, setPlacing] = useState<string | null>(null);
  const [line, setLine] = useState('');
  const [opp, setOpp] = useState<Opportunity | null>(null);
  const [tick, setTick] = useState(0);
  const cam = useRef<CameraState>({ x: world?.focus.x ?? 0, z: world?.focus.z ?? 2, dist: 34, yaw: 0.6 });
  const [focusChunk, setFocusChunk] = useState(() => chunkOf(cam.current.x, cam.current.z));
  const [webgl] = useState(hasWebGL);
  const soundOn = household.settings.soundOn;

  const say1 = useCallback(
    (text: string, spoken?: string) => {
      setLine(text);
      if (soundOn && learner) void speak(spoken ?? text, { locale, voice: learner.identity.voice });
    },
    [soundOn, learner, locale],
  );

  // The village changes every few minutes: re-check situations without saving anything.
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 30_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (world && learner)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one greeting when the village opens
      say1(T('Welcome to your village! Tap a tree to gather wood, or tap a gold bubble: someone needs your help.', 'Bienvenue dans ton village ! Touche un arbre pour ramasser du bois, ou une bulle dorée : quelqu’un a besoin de toi.', '¡Bienvenido a tu pueblo! Toca un árbol para juntar madera, o una burbuja dorada: alguien necesita tu ayuda.', 'Bem-vindo à sua vila! Toque numa árvore para pegar madeira, ou numa bolha dourada: alguém precisa de você.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unlocks: Unlocks = useMemo(() => {
    if (!learner) return {};
    const c = capabilities(learner);
    return { count10: c.countUpTo >= 10, add10: c.addWithin >= 10, read10: c.readWords.length >= 10, groups: c.canMakeGroups };
  }, [learner]);
  // `tick` re-reads the clock: villagers' needs change with the time of day.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const opps = useMemo(() => (learner && world ? opportunities(learner, world, clock(), { canHear: soundOn }) : []), [learner, world, soundOn, tick]);
  const project = world?.projects.find((p) => !p.doneAt) ?? null;

  const save = useCallback(
    async (w: World3DState) => {
      wref.current = w;
      setWorld(w);
      if (learner) await saveLearner({ ...learner, world3d: w });
    },
    [learner, saveLearner],
  );

  const refusalLine = (r: Refusal3D, missing?: Partial<Record<Resource, number>>) => {
    switch (r) {
      case 'water':
        return T('Things would sink in the water. Try on the grass!', 'Ça coulerait dans l’eau. Essaie sur l’herbe !', 'Se hundiría en el agua. ¡Prueba en la hierba!', 'Afundaria na água. Tente na grama!');
      case 'too-steep':
        return T('Too steep here. Let’s find flatter ground.', 'C’est trop en pente ici. Cherchons un endroit plus plat.', 'Aquí hay mucha pendiente. Busquemos un sitio plano.', 'Aqui é muito inclinado. Vamos achar um lugar plano.');
      case 'occupied':
      case 'village':
        return T('Something is already there.', 'Il y a déjà quelque chose ici.', 'Ya hay algo ahí.', 'Já tem algo aqui.');
      case 'track':
        return T('That’s the train track! Let’s keep it clear.', 'Ce sont les rails du train ! Laissons-les libres.', '¡Es la vía del tren! Dejémosla libre.', 'São os trilhos do trem! Vamos deixar livre.');
      case 'needs': {
        const parts = Object.entries(missing ?? {}).map(([k, n]) => `${n} ${resName(k as Resource, locale)}`);
        return T(`We need ${parts.join(' and ')} more. Trees give wood, rocks give stone.`, `Il nous faut encore ${parts.join(' et ')}. Les arbres donnent du bois, les rochers des pierres.`, `Nos falta ${parts.join(' y ')}. Los árboles dan madera, las rocas piedras.`, `Precisamos de mais ${parts.join(' e ')}. Árvores dão madeira, pedras dão pedra.`);
      }
      case 'locked':
        return T('We’ll build this one when you’ve learned a bit more. Your lessons will open it!', 'On construira celui-ci quand tu auras appris encore un peu. Tes leçons vont l’ouvrir !', 'Lo construiremos cuando aprendas un poco más. ¡Tus lecciones lo abrirán!', 'Vamos construir este quando você aprender mais um pouco. Suas lições vão abrir!');
      case 'full':
        return T('The bag is full!', 'Le sac est plein !', '¡La bolsa está llena!', 'A bolsa está cheia!');
      default:
        return '';
    }
  };

  const run = useCallback(
    async (a: Action3D, after?: (w: World3DState, ev: Event3D[]) => World3DState) => {
      const world = wref.current;
      if (!world) return null;
      const r = act3d(world, a, clock(), unlocks);
      if (r.refused) {
        const l = refusalLine(r.refused, r.missing);
        if (l) say1(l);
        playSfx('tryAgain');
        return null;
      }
      const w = after ? after(r.world, r.events) : r.world;
      await save(w);
      for (const e of r.events) {
        if (e.t === 'gathered') {
          playSfx('pop');
          say1(T(`+${e.n} ${resName(e.res, 'en-US')}!`, `+${e.n} ${resName(e.res, 'fr-FR')} !`, `¡+${e.n} ${resName(e.res, 'es-ES')}!`, `+${e.n} ${resName(e.res, 'pt-BR')}!`));
        } else if (e.t === 'placed') {
          playSfx('chime');
          say1(T('Built! It’s yours, it will stay here.', 'Construit ! C’est à toi, ça restera ici.', '¡Construido! Es tuyo, se quedará aquí.', 'Construído! É seu, vai ficar aqui.'));
        } else if (e.t === 'removed') say1(T('Taken down. You got your materials back.', 'Démonté. Tu as récupéré tes matériaux.', 'Desmontado. Recuperaste tus materiales.', 'Desmontado. Você recuperou seus materiais.'));
        else if (e.t === 'collected') {
          playSfx('chime');
          say1(T(`The farm gave ${e.res.apple ?? 0} apples and ${e.res.wheat ?? 0} wheat.`, `La ferme a donné ${e.res.apple ?? 0} pommes et ${e.res.wheat ?? 0} épis de blé.`, `La granja dio ${e.res.apple ?? 0} manzanas y ${e.res.wheat ?? 0} trigo.`, `A fazenda deu ${e.res.apple ?? 0} maçãs e ${e.res.wheat ?? 0} trigo.`));
        } else if (e.t === 'wagon-added') say1(T(`The train now has ${e.wagons} wagons!`, `Le train a maintenant ${e.wagons} wagons !`, `¡El tren tiene ahora ${e.wagons} vagones!`, `O trem agora tem ${e.wagons} vagões!`));
      }
      return w;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [world, unlocks, save, say1, locale],
  );

  // ── Camera gestures: one finger moves, two fingers zoom ──────────────────
  const startRef = useRef({ x: 0, z: 0, dist: 24 });
  const moveTo = useCallback((x: number, z: number) => {
    cam.current.x = x;
    cam.current.z = z;
    const c = chunkOf(x, z);
    setFocusChunk((f) => (f.cx === c.cx && f.cz === c.cz ? f : c));
  }, []);
  const onMoved = () => {
    if (!wref.current) return;
    const { x, z } = cam.current;
    // Visiting places: an experience's home, or the river, the first time the view reaches it.
    let w = wref.current;
    for (const e of EXPERIENCES) {
      const l = VILLAGE.find((v) => v.id === e.home)!;
      const d = doorOf(l);
      if (Math.hypot(d.x - x, d.z - z) < 6 && !w.visited[e.id]) w = act3d(w, { t: 'visit', experience: e.id }, clock()).world;
    }
    const g = generator(w.seed, w.gen);
    if (!w.visited.river && g.height(x, z) < 0.2 && Math.hypot(x, z) > 18) {
      w = act3d(w, { t: 'visit', experience: 'river' }, clock()).world;
      say1(T('The river! Listen to the water.', 'La rivière ! Écoute l’eau.', '¡El río! Escucha el agua.', 'O rio! Escute a água.'));
    }
    w = act3d(w, { t: 'focus', x, z }, clock()).world;
    void save(w);
  };
  const flyTo = (x: number, z: number) => {
    moveTo(x, z);
    setTimeout(onMoved, 50);
  };

  const pan = Gesture.Pan()
    .minDistance(10)
    .runOnJS(true)
    .onStart(() => (startRef.current = { ...startRef.current, x: cam.current.x, z: cam.current.z }))
    .onUpdate((e) => {
      const k = cam.current.dist / 420;
      const yaw = cam.current.yaw;
      const dx = -e.translationX * k;
      const dz = -e.translationY * k;
      moveTo(startRef.current.x + dx * Math.cos(yaw) + dz * Math.sin(yaw), startRef.current.z - dx * Math.sin(yaw) + dz * Math.cos(yaw));
    })
    .onEnd(() => onMoved());
  const pinch = Gesture.Pinch()
    .runOnJS(true)
    .onStart(() => (startRef.current.dist = cam.current.dist))
    .onUpdate((e) => (cam.current.dist = Math.max(10, Math.min(60, startRef.current.dist / e.scale))));
  const gestures = Gesture.Simultaneous(pan, pinch);

  // ── Taps in the world ───────────────────────────────────────────────────
  const onTapGround = (x: number, z: number) => {
    if (!placing) return;
    const d = objectDef(placing)!;
    void run({ t: 'place', def: placing, x: Math.floor(x - (d.size[0] - 1) / 2), z: Math.floor(z - (d.size[1] - 1) / 2), rot: 0 });
  };
  const onTapProp = (p: Prop) => {
    if (placing) return onTapGround(p.x, p.z);
    void run({ t: 'gather', key: p.key });
  };
  const onTapPlaced = (id: string) => {
    if (id.startsWith('landmark:')) {
      const lid = id.slice(9);
      const e = EXPERIENCES.find((x) => x.home === lid);
      if (lid.startsWith('farm')) {
        void run({ t: 'collect' }).then((w) => {
          if (!w) say1(T('Nothing to pick yet. Come back a bit later: the trees are growing apples.', 'Rien à cueillir pour l’instant. Reviens un peu plus tard : les arbres font des pommes.', 'Aún no hay nada. Vuelve más tarde: los árboles están haciendo manzanas.', 'Nada para colher ainda. Volte mais tarde: as árvores estão fazendo maçãs.'));
        });
        return;
      }
      if (lid === 'station') {
        void run({ t: 'add-wagon' });
        return;
      }
      if (e) say1(`${say(e.name, locale)} — ${say(e.goals.find((g) => world && !g.done(world))?.text ?? e.practises, locale)}`);
      return;
    }
    if (placing) return;
    const p = world?.placed.find((q) => q.id === id);
    if (p) say1(T(`Your ${say(objectDef(p.def)!.name, 'en-US')}. Tap "take down" in the build menu to move it.`, `Ton ${say(objectDef(p.def)!.name, 'fr-FR')}. Pour le déplacer, choisis « démonter » dans le menu construire.`, `Tu ${say(objectDef(p.def)!.name, 'es-ES')}. Para moverlo, elige «desmontar» en construir.`, `Seu ${say(objectDef(p.def)!.name, 'pt-BR')}. Para mudar, escolha «desmontar» em construir.`));
    if (p && placing === null && sheet === 'build') void run({ t: 'remove', id });
  };
  const onTapGhost = (i: number) => {
    if (!project) return;
    const it = project.items[i];
    if (!it) return;
    void run({ t: 'place', def: it.def, x: it.x, z: it.z, rot: it.rot }, (w, ev) => {
      const placed = ev.find((e) => e.t === 'placed') as { id: string } | undefined;
      let w2 = placed ? markBuilt(w, placed.id) : w;
      const pr = w2.projects.find((p) => p.id === project.id);
      if (pr && projectDone3d(pr)) {
        w2 = { ...w2, projects: w2.projects.map((p) => (p.id === pr.id ? { ...p, doneAt: clock().toISOString() } : p)) };
        playSfx('fanfare');
        setTimeout(() => say1(T(`You did it! "${pr.title}" is finished.`, `Tu as réussi ! « ${pr.title} » est terminé.`, `¡Lo lograste! «${pr.title}» está terminado.`, `Você conseguiu! "${pr.title}" está pronto.`)), 400);
      }
      return w2;
    });
  };
  const onTapNpc = (id: string) => {
    const n = npc(id);
    if (!n) return;
    const o = opps.find((x) => x.npc === id);
    if (o) return openOpp(o);
    // What villagers recall comes only from what really happened in this world.
    const mine = world?.placed.filter((p) => p.by === 'child') ?? [];
    const last = mine.at(-1);
    const recall = last ? T(` I saw your ${say(objectDef(last.def)!.name, 'en-US')}. It looks great!`, ` J’ai vu ton ${say(objectDef(last.def)!.name, 'fr-FR')}. Il est super !`, ` Vi tu ${say(objectDef(last.def)!.name, 'es-ES')}. ¡Qué bonito!`, ` Vi seu ${say(objectDef(last.def)!.name, 'pt-BR')}. Ficou ótimo!`) : '';
    say1(`${n.name}, ${say(n.role, locale)}.${recall}`);
  };
  const openOpp = (o: Opportunity) => {
    setOpp(o);
    setSheet('opp');
    say1(opportunityLine(o, locale), opportunityLine(o, locale, true));
  };

  if (!learner || !world) return null;
  const goal = nextGoal(world);
  const needs = project ? projectNeeds(world, project) : {};

  return (
    <View style={styles.root} testID="world3d">
      {webgl ? (
        <GestureDetector gesture={gestures}>
          <View style={StyleSheet.absoluteFill} collapsable={false} testID="world3d-canvas">
            <Canvas shadows dpr={[1, 2]} camera={{ fov: 42, near: 0.5, far: 160, position: [10, 20, 18] }} gl={{ antialias: true, preserveDrawingBuffer: Platform.OS === 'web' }}>
              <Scene3D
                world={world}
                cam={cam}
                ghosts={project?.items ?? []}
                opportunities={opps}
                placing={placing}
                load={0}
                focusChunk={focusChunk}
                onTapGround={onTapGround}
                onTapProp={onTapProp}
                onTapPlaced={onTapPlaced}
                onTapGhost={onTapGhost}
                onTapNpc={onTapNpc}
                onTapOpportunity={openOpp}
              />
            </Canvas>
          </View>
        </GestureDetector>
      ) : (
        <View style={styles.noGl} testID="world3d-nogl">
          <Text style={styles.h}>{T('This device cannot draw the 3D world.', 'Cet appareil ne peut pas afficher le monde en 3D.', 'Este dispositivo no puede mostrar el mundo 3D.', 'Este aparelho não consegue mostrar o mundo 3D.')}</Text>
          <Button title={T('Open my island instead', 'Ouvrir mon île à la place', 'Abrir mi isla', 'Abrir minha ilha')} onPress={() => router.replace('/world')} testID="world3d-fallback" />
        </View>
      )}

      {/* Top bar: back, the bag, situations */}
      <View style={styles.top} pointerEvents="box-none">
        <Squish onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} label={T('Back', 'Retour', 'Volver', 'Voltar')} style={styles.round} testID="world3d-home">
          <Text style={styles.roundText}>‹</Text>
        </Squish>
        <View style={[styles.bag, shadow.card]} testID="world3d-bag">
          {RESOURCES.map((r) => (
            <View key={r} style={styles.bagItem} accessibilityLabel={`${world.bag[r]} ${resName(r, locale)}`}>
              <Icon3D id={r === 'stone' ? 'stone' : r} size={26} />
              <Text style={styles.bagN} testID={`bag-${r}`}>{world.bag[r]}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.bubbleWrap} pointerEvents="box-none">
        <Bubble text={line} testID="world3d-line" compact />
        {placing && (
          <View style={styles.placingRow}>
            <Icon3D id={placing} size={34} />
            <Text style={styles.placingText}>{T('Tap the ground to build', 'Touche le sol pour construire', 'Toca el suelo para construir', 'Toque o chão para construir')}</Text>
            <Squish onPress={() => setPlacing(null)} label={T('Stop building', 'Arrêter', 'Parar', 'Parar')} style={styles.smallBtn} testID="placing-done">
              <Text style={styles.smallBtnText}>✓</Text>
            </Squish>
          </View>
        )}
        {project && (
          <View style={[styles.project, shadow.card]} testID="world3d-project">
            <Text style={styles.projectTitle}>{project.title}</Text>
            <Text style={styles.small}>
              {project.items.filter((i) => i.placedId).length} / {project.items.length}
              {Object.keys(needs).length ? `  ·  ${T('still need', 'il manque', 'falta', 'falta')} ${Object.entries(needs).map(([k, n]) => `${n} ${resName(k as Resource, locale)}`).join(', ')}` : ''}
            </Text>
            <Text style={styles.small}>{T('Tap the gold outlines to build.', 'Touche les formes dorées pour construire.', 'Toca las formas doradas para construir.', 'Toque as formas douradas para construir.')}</Text>
          </View>
        )}
      </View>

      {/* Zoom and turn, for small hands (no pinch needed) */}
      <View style={styles.side} pointerEvents="box-none">
        {[
          ['+', 'zoom-in', () => (cam.current.dist = Math.max(10, cam.current.dist - 5))],
          ['−', 'zoom-out', () => (cam.current.dist = Math.min(60, cam.current.dist + 6))],
          ['↻', 'turn', () => (cam.current.yaw += Math.PI / 4)],
          ['⌂', 'recentre', () => flyTo(0, 2)],
        ].map(([s, id, f]) => (
          <Squish key={id as string} onPress={f as () => void} label={id as string} style={styles.round} testID={`cam-${id}`}>
            <Text style={styles.roundText}>{s as string}</Text>
          </Squish>
        ))}
      </View>

      {/* The three ways in, plus a direct lesson */}
      <View style={styles.bar} pointerEvents="box-none">
        <BarBtn icon="house" label={T('Build', 'Construire', 'Construir', 'Construir')} on={sheet === 'build'} onPress={() => setSheet(sheet === 'build' ? null : 'build')} testID="w3-build" />
        <BarBtn icon="idea" label={T('Idea!', 'Une idée !', '¡Idea!', 'Ideia!')} on={sheet === 'idea'} onPress={() => setSheet(sheet === 'idea' ? null : 'idea')} testID="w3-idea" />
        <BarBtn icon="station" label={T('Places', 'Lieux', 'Lugares', 'Lugares')} on={sheet === 'places'} onPress={() => setSheet(sheet === 'places' ? null : 'places')} testID="w3-places" badge={opps.length} />
        <BarBtn icon="sign" label={T('Lesson', 'Leçon', 'Lección', 'Lição')} on={false} onPress={() => router.push('/lesson')} testID="w3-lesson" />
      </View>

      {sheet === 'build' && (
        <BuildSheet
          locale={locale}
          world={world}
          unlocks={unlocks}
          onPick={(id) => {
            setPlacing(id);
            setSheet(null);
            say1(T(`Now tap the ground where the ${say(objectDef(id)!.name, 'en-US')} goes.`, `Maintenant, touche le sol là où tu veux ${say(objectDef(id)!.name, 'fr-FR')}.`, `Ahora toca el suelo donde va ${say(objectDef(id)!.name, 'es-ES')}.`, `Agora toque o chão onde vai ${say(objectDef(id)!.name, 'pt-BR')}.`));
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'idea' && (
        <IdeaSheet
          locale={locale}
          onIdea={(text) => {
            const plan = understand3d(text);
            const p = composeProject(world, plan, locale, clock());
            if (!p) {
              say1(T('I don’t know how to build that yet. Here are things I can build: a zoo, a castle, a farm, a restaurant, a town, a train…', 'Je ne sais pas encore construire ça. Voici ce que je sais faire : un zoo, un château, une ferme, un restaurant, une ville, un train…', 'Todavía no sé construir eso. Sé hacer: un zoo, un castillo, una granja, un restaurante, un pueblo, un tren…', 'Ainda não sei construir isso. Sei fazer: um zoológico, um castelo, uma fazenda, um restaurante, uma cidade, um trem…'));
              return;
            }
            setSheet(null);
            const cur = wref.current!;
            let w: World3DState = { ...cur, projects: [...cur.projects.filter((q) => q.doneAt), p].slice(-30) };
            if (plan.wagons) w = act3d(w, { t: 'add-wagon' }, clock()).world;
            void save(w);
            if (p.items[0]) flyTo(p.items[0].x, p.items[0].z);
            const n = projectNeeds(w, p);
            say1(T(`Let’s build: ${p.title}! Tap the gold outlines.`, `On construit : ${p.title} ! Touche les formes dorées.`, `¡Construimos: ${p.title}! Toca las formas doradas.`, `Vamos construir: ${p.title}! Toque as formas douradas.`) + (Object.keys(n).length ? ' ' + refusalLine('needs', n) : ''));
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'places' && (
        <View style={[styles.sheet, shadow.lift]} testID="w3-places-sheet">
          <ScrollView contentContainerStyle={{ gap: space.s }}>
            {opps.map((o) => (
              <Squish key={o.id} onPress={() => (flyTo(VILLAGE.find((l) => l.id === o.at)!.x, VILLAGE.find((l) => l.id === o.at)!.z), openOpp(o))} style={[styles.row, styles.rowGold]} testID={`opp-${o.kind}`} label={opportunityLine(o, locale)}>
                <Text style={styles.rowIcon}>❗</Text>
                <Text style={styles.rowText}>{opportunityLine(o, locale)}</Text>
              </Squish>
            ))}
            {EXPERIENCES.map((e) => {
              const l = VILLAGE.find((v) => v.id === e.home)!;
              const done = e.goals.filter((g) => g.done(world)).length;
              return (
                <Squish key={e.id} onPress={() => (setSheet(null), flyTo(l.x, l.z), say1(`${say(e.name, locale)} — ${say(e.goals.find((g) => !g.done(world))?.text ?? e.practises, locale)}`))} style={styles.row} testID={`place-${e.id}`} label={say(e.name, locale)}>
                  <Icon3D id={e.objects[0] ?? 'house'} size={36} />
                  <Text style={styles.rowText}>{say(e.name, locale)}</Text>
                  <Text style={styles.small}>{'★'.repeat(done)}{'☆'.repeat(e.goals.length - done)}</Text>
                </Squish>
              );
            })}
            {goal && <Text style={styles.small}>{T('Next idea:', 'Prochaine idée :', 'Siguiente idea:', 'Próxima ideia:')} {say(goal.goal.text, locale)} ({say(goal.experience.name, locale)})</Text>}
          </ScrollView>
          <Button title={T('Close', 'Fermer', 'Cerrar', 'Fechar')} kind="secondary" onPress={() => setSheet(null)} testID="w3-places-close" />
        </View>
      )}
      {sheet === 'opp' && opp && (
        <OppPanel
          o={opp}
          locale={locale}
          onSpeak={() => say1(opportunityLine(opp, locale), opportunityLine(opp, locale, true))}
          onAnswer={async (answer, tries) => {
            const now = clock();
            const r = brainHandle({ memory: learner, world }, { v: 1, type: 'CHILD_ANSWER_RECEIVED', opportunity: opp, answer, tries, at: now.toISOString() }, now);
            const v = r.out.find((m) => m.type === 'ASSESSMENT_VALIDATED');
            const right = answer === opp.answer;
            if (!v) {
              playSfx('tryAgain');
              say1(T('Not quite. Let’s look again together.', 'Pas tout à fait. Regardons encore ensemble.', 'Casi. Miremos otra vez juntos.', 'Quase. Vamos olhar de novo juntos.'));
              return 'again';
            }
            setWorld(r.state.world);
            await saveLearner({ ...r.state.memory, world3d: r.state.world });
            if (right) {
              playSfx('fanfare');
              const gift = Object.entries(opp.reward).map(([k, n]) => `${n} ${resName(k as Resource, locale)}`).join(', ');
              say1(T(`Thank you! Here’s a present: ${gift}.`, `Merci ! Voici un cadeau : ${gift}.`, `¡Gracias! Un regalo: ${gift}.`, `Obrigado! Um presente: ${gift}.`));
            } else say1(T(`It was ${opp.answer}. We’ll try again another day. Nothing is lost!`, `C’était ${opp.answer === 'left' ? 'celle de gauche' : opp.answer === 'right' ? 'celle de droite' : opp.answer}. On réessaiera un autre jour. Rien n’est perdu !`, `Era ${opp.answer}. Lo intentaremos otro día. ¡No se pierde nada!`, `Era ${opp.answer}. Tentamos outro dia. Nada se perde!`));
            return right ? 'right' : 'done';
          }}
          onClose={() => (setSheet(null), setOpp(null))}
        />
      )}
    </View>
  );
}

function BarBtn({ icon, label, on, onPress, testID, badge }: { icon: string; label: string; on: boolean; onPress: () => void; testID: string; badge?: number }) {
  return (
    <View style={styles.barCell}>
      <Squish onPress={onPress} label={label} style={[styles.barBtn, shadow.card, on && styles.barBtnOn]} testID={testID} selected={on}>
        <Icon3D id={icon} size={38} />
        <Text style={styles.barText} numberOfLines={1} adjustsFontSizeToFit>
          {label}
        </Text>
        {!!badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </Squish>
    </View>
  );
}

const RES_NAMES: Record<Resource, { en: string; fr: string; es: string; pt: string }> = {
  wood: { en: 'wood', fr: 'bois', es: 'madera', pt: 'madeira' },
  stone: { en: 'stone', fr: 'pierres', es: 'piedras', pt: 'pedras' },
  apple: { en: 'apples', fr: 'pommes', es: 'manzanas', pt: 'maçãs' },
  flower: { en: 'flowers', fr: 'fleurs', es: 'flores', pt: 'flores' },
  wheat: { en: 'wheat', fr: 'blé', es: 'trigo', pt: 'trigo' },
};
const resName = (r: Resource, l: Locale) => say(RES_NAMES[r], l);

function BuildSheet({ locale, world, unlocks, onPick, onClose }: { locale: Locale; world: World3DState; unlocks: Unlocks; onPick: (id: string) => void; onClose: () => void }) {
  const T = (en: string, fr: string, es: string, pt: string) => tr(locale, { en, fr, es, pt });
  return (
    <View style={[styles.sheet, shadow.lift]} testID="w3-build-sheet">
      <ScrollView horizontal={false} contentContainerStyle={styles.grid}>
        {BUILDABLE.map((o) => {
          const locked = !!o.unlock && !unlocks[o.unlock];
          const short = Object.entries(o.needs ?? {}).some(([k, n]) => world.bag[k as Resource] < (n as number));
          return (
            <Squish key={o.id} onPress={() => onPick(o.id)} label={say(o.name, locale)} style={[styles.tile, (locked || short) && { opacity: 0.55 }]} testID={`build-${o.id}`}>
              <Icon3D id={o.id} size={48} />
              <View style={styles.needs}>
                {locked ? (
                  <Text style={styles.small}>🔒</Text>
                ) : (
                  Object.entries(o.needs ?? {}).map(([k, n]) => (
                    <View key={k} style={styles.need}>
                      <Text style={styles.needN}>{n as number}</Text>
                      <Icon3D id={k} size={16} />
                    </View>
                  ))
                )}
              </View>
            </Squish>
          );
        })}
      </ScrollView>
      <Text style={styles.small}>{T('To take something down, tap it while this menu is open.', 'Pour démonter quelque chose, touche-le pendant que ce menu est ouvert.', 'Para desmontar algo, tócalo con este menú abierto.', 'Para desmontar algo, toque nele com este menu aberto.')}</Text>
      <Button title={T('Close', 'Fermer', 'Cerrar', 'Fechar')} kind="secondary" onPress={onClose} testID="w3-build-close" />
    </View>
  );
}

const IDEAS: { id: string; icon: string; text: { en: string; fr: string; es: string; pt: string } }[] = [
  { id: 'zoo', icon: 'cow', text: { en: 'a zoo', fr: 'un zoo', es: 'un zoo', pt: 'um zoológico' } },
  { id: 'castle', icon: 'tower', text: { en: 'a castle', fr: 'un château', es: 'un castillo', pt: 'um castelo' } },
  { id: 'farm', icon: 'barn', text: { en: 'a farm', fr: 'une ferme', es: 'una granja', pt: 'uma fazenda' } },
  { id: 'restaurant', icon: 'table', text: { en: 'a restaurant by the river', fr: 'un restaurant près de la rivière', es: 'un restaurante cerca del río', pt: 'um restaurante perto do rio' } },
  { id: 'town', icon: 'house', text: { en: 'a town', fr: 'une ville', es: 'un pueblo', pt: 'uma cidade' } },
  { id: 'train', icon: 'wagon', text: { en: 'a train', fr: 'un train', es: 'un tren', pt: 'um trem' } },
  { id: 'dino', icon: 'dino', text: { en: 'two dinosaurs and six fences', fr: 'deux dinosaures et six barrières', es: 'dos dinosaurios y seis vallas', pt: 'dois dinossauros e seis cercas' } },
  { id: 'space', icon: 'rocket', text: { en: 'a rocket', fr: 'une fusée', es: 'un cohete', pt: 'um foguete' } },
];

function IdeaSheet({ locale, onIdea, onClose }: { locale: Locale; onIdea: (text: string) => void; onClose: () => void }) {
  const T = (en: string, fr: string, es: string, pt: string) => tr(locale, { en, fr, es, pt });
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const canListen = speechInputAvailable();
  return (
    <View style={[styles.sheet, shadow.lift]} testID="w3-idea-sheet">
      <Text style={styles.h}>{T('What shall we build?', 'Qu’est-ce qu’on construit ?', '¿Qué construimos?', 'O que vamos construir?')}</Text>
      <View style={styles.grid}>
        {IDEAS.map((i) => (
          <Squish key={i.id} onPress={() => onIdea(say(i.text, locale))} label={say(i.text, locale)} style={styles.tile} testID={`idea3d-${i.id}`}>
            <Icon3D id={i.icon} size={48} />
          </Squish>
        ))}
      </View>
      <View style={styles.inputRow}>
        <TextInput value={text} onChangeText={setText} placeholder={T('Or a grown-up types the idea…', 'Ou un adulte écrit l’idée…', 'O un adulto escribe la idea…', 'Ou um adulto escreve a ideia…')} style={styles.input} testID="idea3d-text" onSubmitEditing={() => text.trim() && onIdea(text)} />
        {canListen && (
          <Squish
            onPress={() => {
              setListening(true);
              const l = listenOnce(locale, 7000);
              void l.promise.then((r) => {
                setListening(false);
                if (r.kind === 'heard' && r.hypotheses[0]?.transcript) onIdea(r.hypotheses[0].transcript);
              });
            }}
            label={T('Say it', 'Dis-le', 'Dilo', 'Fale')}
            style={[styles.smallBtn, listening && { backgroundColor: colors.coral }]}
            testID="idea3d-mic"
          >
            <Text style={styles.smallBtnText}>🎤</Text>
          </Squish>
        )}
        <Squish onPress={() => text.trim() && onIdea(text)} label="OK" style={styles.smallBtn} testID="idea3d-go">
          <Text style={styles.smallBtnText}>✓</Text>
        </Squish>
      </View>
      <Button title={T('Close', 'Fermer', 'Cerrar', 'Fechar')} kind="secondary" onPress={onClose} testID="w3-idea-close" />
    </View>
  );
}

/**
 * A villager's request, shown with real things to look at (concrete →
 * picture → number): apples to load one by one, wagons, tables of guests,
 * crates, book covers. Three tries; then Leon shows the answer and nothing
 * is lost.
 */
function OppPanel({ o, locale, onAnswer, onSpeak, onClose }: { o: Opportunity; locale: Locale; onAnswer: (a: number | string, tries: number) => Promise<'again' | 'right' | 'done'>; onSpeak: () => void; onClose: () => void }) {
  const T = (en: string, fr: string, es: string, pt: string) => tr(locale, { en, fr, es, pt });
  const [tries, setTries] = useState(1);
  const [load, setLoad] = useState(0);
  const [state, setState] = useState<'ask' | 'right' | 'done'>('ask');
  const [wrong, setWrong] = useState<(number | string)[]>([]);
  const answer = async (a: number | string) => {
    if (state !== 'ask') return;
    const r = await onAnswer(a, tries);
    if (r === 'again') {
      setWrong((w) => [...w, a]);
      setTries((t) => Math.min(MAX_TRIES, t + 1));
      if (o.kind === 'deliver') setLoad(0);
    } else setState(r);
  };
  const dots = (n: number, colour = '#E5483B') => (
    <View style={styles.dots}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={[styles.dot, { backgroundColor: colour }]} />
      ))}
    </View>
  );
  const who = npc(o.npc);
  const showCount = state !== 'ask' || tries >= MAX_TRIES;
  return (
    <View style={[styles.sheet, shadow.lift]} testID="w3-opp">
      <View style={styles.oppHead}>
        <Text style={styles.h}>{who?.name}</Text>
        <Squish onPress={onSpeak} label={T('Listen again', 'Réécouter', 'Escuchar otra vez', 'Ouvir de novo')} style={styles.smallBtn} testID="opp-listen">
          <Text style={styles.smallBtnText}>🔊</Text>
        </Squish>
      </View>
      <Text style={styles.oppLine}>{opportunityLine(o, locale)}</Text>
      {o.kind === 'deliver' && (
        <View style={{ gap: space.s, alignItems: 'center' }}>
          <View style={[styles.wagonBox]} testID="opp-wagon">
            {dots(load)}
            {showCount && <Text style={styles.small}>{Array.from({ length: load }, (_, i) => i + 1).join(' ')}</Text>}
          </View>
          <View style={styles.choiceRow}>
            <Squish onPress={() => setLoad((n) => Math.min(10, n + 1))} label={T('Put an apple', 'Mettre une pomme', 'Poner una manzana', 'Pôr uma maçã')} style={styles.bigBtn} testID="opp-add">
              <Icon3D id="apple" size={52} />
            </Squish>
            <Squish onPress={() => setLoad((n) => Math.max(0, n - 1))} label={T('Take one out', 'En enlever une', 'Quitar una', 'Tirar uma')} style={styles.bigBtn} testID="opp-remove">
              <Text style={styles.big}>↩</Text>
            </Squish>
            <Squish onPress={() => void answer(load)} label={T('Send the train', 'Envoyer le train', 'Enviar el tren', 'Enviar o trem')} style={[styles.bigBtn, { backgroundColor: colors.marigold }]} testID="opp-send">
              <Icon3D id="wagon" size={52} />
            </Squish>
          </View>
        </View>
      )}
      {o.kind === 'wagons' && (
        <View style={styles.choiceRow}>
          <View style={styles.wagonBox}>{dots(o.a!)}</View>
          <Text style={styles.big}>+</Text>
          <View style={styles.wagonBox}>{dots(o.b!)}</View>
        </View>
      )}
      {o.kind === 'left' && (
        <View style={styles.wagonBox}>
          <View style={styles.dots}>
            {Array.from({ length: o.a! }, (_, i) => (
              <View key={i} style={[styles.dot, { backgroundColor: '#E5483B', opacity: i >= o.a! - o.b! ? 0.25 : 1 }]} />
            ))}
          </View>
        </View>
      )}
      {o.kind === 'tables' && (
        <View style={styles.choiceRow}>
          {Array.from({ length: o.a! }, (_, i) => (
            <View key={i} style={styles.tableBox}>
              {dots(o.b!, '#4E78B8')}
            </View>
          ))}
        </View>
      )}
      {o.kind === 'compare' && (
        <View style={styles.choiceRow}>
          {(['left', 'right'] as const).map((side) => (
            <Squish key={side} onPress={() => void answer(side)} label={side} style={[styles.crate, wrong.includes(side) && { opacity: 0.4 }]} testID={`opp-${side}`}>
              {dots(side === 'left' ? o.a! : o.b!)}
            </Squish>
          ))}
        </View>
      )}
      {o.kind === 'book' && (
        <View style={styles.choiceRow}>
          {o.choices!.map((c) => (
            <Squish key={String(c)} onPress={() => void answer(c)} label={String(c)} style={[styles.book, wrong.includes(c) && { opacity: 0.4 }, showCount && c === o.answer && styles.hint]} testID={`opp-book-${c}`}>
              <Text style={styles.bookWord}>{String(c)}</Text>
            </Squish>
          ))}
        </View>
      )}
      {(o.kind === 'wagons' || o.kind === 'left' || o.kind === 'tables') && (
        <View style={styles.choiceRow}>
          {o.choices!.map((c) => (
            <Squish key={String(c)} onPress={() => void answer(c)} label={String(c)} style={[styles.num, wrong.includes(c) && { opacity: 0.4 }, showCount && c === o.answer && styles.hint]} testID={`opp-choice-${c}`}>
              <Text style={styles.numText}>{String(c)}</Text>
            </Squish>
          ))}
        </View>
      )}
      <Button title={state === 'ask' ? T('Later', 'Plus tard', 'Luego', 'Depois') : T('Back to my village', 'Retour au village', 'Volver al pueblo', 'Voltar à vila')} kind="secondary" onPress={onClose} testID="opp-close" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.sky },
  noGl: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.l },
  top: { position: 'absolute', top: space.l, left: space.m, right: space.m, flexDirection: 'row', alignItems: 'center', gap: space.s },
  round: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.card },
  roundText: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  bag: { flex: 1, flexDirection: 'row', justifyContent: 'space-around', backgroundColor: colors.paper, borderRadius: radius.pill, paddingVertical: space.xs, paddingHorizontal: space.s },
  bagItem: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  bagN: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.ink, minWidth: 16 },
  bubbleWrap: { position: 'absolute', top: 84, left: space.m, right: 76, gap: space.s },
  placingRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, backgroundColor: colors.paper, borderRadius: radius.l, padding: space.s, ...shadow.card },
  placingText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
  project: { backgroundColor: '#FFF6E0', borderRadius: radius.m, padding: space.m, gap: 2 },
  projectTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  side: { position: 'absolute', right: space.m, top: 84, gap: space.s },
  bar: { position: 'absolute', bottom: space.l, left: space.m, right: space.m, flexDirection: 'row', justifyContent: 'space-between', gap: space.s },
  barCell: { flex: 1 },
  barBtn: { minHeight: 76, borderRadius: radius.l, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xs },
  barBtnOn: { backgroundColor: '#FFF1D0', borderWidth: 3, borderColor: colors.marigold },
  barText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },
  badge: { position: 'absolute', top: 4, right: 8, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#FFFFFF', fontFamily: fonts.displayBold, fontSize: 13 },
  sheet: { position: 'absolute', left: space.s, right: space.s, bottom: space.s, maxHeight: '72%', backgroundColor: colors.paper, borderRadius: radius.l, padding: space.l, gap: space.m },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, justifyContent: 'center' },
  tile: { width: 76, minHeight: 84, borderRadius: radius.m, backgroundColor: colors.paperShade, alignItems: 'center', justifyContent: 'center', padding: 4 },
  needs: { flexDirection: 'row', gap: 4, minHeight: 18 },
  need: { flexDirection: 'row', alignItems: 'center' },
  needN: { fontFamily: fonts.displayBold, fontSize: 12, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
  h: { fontFamily: fonts.display, fontSize: 22, color: colors.ink, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 56, borderRadius: radius.m, backgroundColor: colors.paperShade, paddingHorizontal: space.m },
  rowGold: { backgroundColor: '#FFF1D0' },
  rowIcon: { fontSize: 22 },
  rowText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
  inputRow: { flexDirection: 'row', gap: space.s, alignItems: 'center' },
  input: { flex: 1, minHeight: 52, borderRadius: radius.m, borderWidth: 2, borderColor: colors.paperShade, paddingHorizontal: space.m, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  smallBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.marigold, alignItems: 'center', justifyContent: 'center' },
  smallBtnText: { fontSize: 22 },
  oppHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  oppLine: { fontFamily: fonts.bodyMedium, fontSize: 18, lineHeight: 26, color: colors.ink },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, justifyContent: 'center', alignItems: 'center' },
  wagonBox: { minWidth: 120, minHeight: 70, borderRadius: radius.m, backgroundColor: '#F3E2CF', padding: space.s, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#B57A4C' },
  tableBox: { width: 92, minHeight: 70, borderRadius: 46, backgroundColor: '#FFF6E6', padding: space.s, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#B57A4C' },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', maxWidth: 160 },
  dot: { width: 22, height: 22, borderRadius: 11 },
  bigBtn: { width: 84, height: 84, borderRadius: radius.l, backgroundColor: colors.paperShade, alignItems: 'center', justifyContent: 'center' },
  big: { fontFamily: fonts.displayBold, fontSize: 34, color: colors.ink },
  crate: { width: 130, minHeight: 100, borderRadius: radius.m, backgroundColor: '#F3E2CF', borderWidth: 3, borderColor: '#B57A4C', alignItems: 'center', justifyContent: 'center', padding: space.s },
  book: { width: 96, height: 120, borderRadius: radius.s, backgroundColor: '#E3ECFF', borderLeftWidth: 10, borderLeftColor: colors.consonant, alignItems: 'center', justifyContent: 'center' },
  bookWord: { fontFamily: fonts.reading, fontSize: 24, color: colors.ink },
  num: { width: 76, height: 76, borderRadius: radius.m, backgroundColor: colors.paperShade, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: fonts.displayBold, fontSize: 30, color: colors.ink },
  hint: { borderWidth: 4, borderColor: colors.marigold },
});

export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
