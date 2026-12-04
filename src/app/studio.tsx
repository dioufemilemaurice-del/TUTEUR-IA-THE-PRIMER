import { router, useLocalSearchParams } from 'expo-router';
import type { Locale } from '@/core/types';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { TeacherIdentity } from '@/core/memory/schema';
import { speak, stopSpeaking } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { ACCESSORIES, EYES, HAIR_COLORS, HAIR_STYLES, HATS, OUTFIT_COLORS, OUTFITS, SKIN_TONES, VOICES, type Pose } from '@/ui/avatar/parts';
import { Teacher } from '@/ui/avatar/Teacher';
import { Button, Screen, Squish, tap } from '@/ui/components';
import { Rise, SparkleBurst } from '@/ui/motion';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * "Build your Leon" — the child's studio. Picture-only choices so a
 * non-reader can do it alone: tabs are drawn icons, options are tiny Leons.
 * Every pick gets a hop, a sparkle burst and a selection haptic; Leon speaks
 * now and then (not every pick: delight stays rare).
 */

type Cat = 'skin' | 'hairStyle' | 'hairColor' | 'eyes' | 'hat' | 'outfit' | 'outfitColor' | 'accessory' | 'voice';
const CATS: Cat[] = ['hairStyle', 'hairColor', 'skin', 'eyes', 'hat', 'outfit', 'outfitColor', 'accessory', 'voice'];

const COUNT: Record<Exclude<Cat, 'voice'>, number> = {
  skin: SKIN_TONES.length,
  hairStyle: HAIR_STYLES.length,
  hairColor: HAIR_COLORS.length,
  eyes: EYES.length,
  hat: HATS.length,
  outfit: OUTFITS.length,
  outfitColor: OUTFIT_COLORS.length,
  accessory: ACCESSORIES.length,
};

const CAT_LABEL: Record<Cat, [string, string]> = {
  hairStyle: ['Hair', 'Coiffure'],
  hairColor: ['Hair colour', 'Couleur des cheveux'],
  skin: ['Skin', 'Peau'],
  eyes: ['Eyes', 'Yeux'],
  hat: ['Hats', 'Chapeaux'],
  outfit: ['Clothes', 'Habits'],
  outfitColor: ['Clothes colour', 'Couleur des habits'],
  accessory: ['Extras', 'Accessoires'],
  voice: ['Voice', 'Voix'],
};

const CHEERS: Record<Locale, string[]> = {
  'es-ES': ['¡Me encanta!', '¡Qué guay!', '¡Mírame!', '¡Buena elección!', 'Me queda perfecto.'],
  'pt-BR': ['Adorei!', 'Que legal!', 'Olha só pra mim!', 'Boa escolha!', 'Ficou perfeito.'],
  'en-US': ['Ooh, I love it!', 'So cool!', 'Look at me!', 'Wow, nice pick!', 'That feels just right.'],
  'fr-FR': ['Oh, j’adore !', 'Trop bien !', 'Regarde-moi !', 'Super choix !', 'Ça me va très bien.'],
};
const VOICE_SAMPLE: Record<Locale, string> = { 'es-ES': '¡Hola! Soy Leon. ¡Aprendamos juntos!', 'pt-BR': 'Oi! Eu sou o Leon. Vamos aprender juntos!', 'en-US': 'Hi! I’m Leon. Let’s learn together!', 'fr-FR': 'Coucou ! Je suis Léon. On apprend ensemble ?' };

/* ------------------------------ tab icons ------------------------------- */

function CatIcon({ cat, on }: { cat: Cat; on: boolean }) {
  const ink = on ? '#FFFFFF' : colors.ink;
  const fill = on ? colors.marigold : colors.paperShade;
  return (
    <Svg width={30} height={30} viewBox="0 0 30 30">
      {cat === 'hairStyle' && <Path d="M5 18C4 8 11 4 15 4s11 4 10 14c-2-4-5-6-10-6S7 14 5 18z" fill={ink} />}
      {cat === 'hairColor' && (
        <G>
          <Path d="M15 3C10 10 7 14 7 18a8 8 0 0 0 16 0c0-4-3-8-8-15z" fill={on ? '#FFFFFF' : HAIR_COLORS[2].base} />
          <Circle cx={12} cy={18} r={2} fill={on ? colors.marigold : HAIR_COLORS[2].shine} />
        </G>
      )}
      {cat === 'skin' && (
        <G>
          <Circle cx={15} cy={15} r={11} fill={on ? '#FFFFFF' : SKIN_TONES[2].base} />
          <Circle cx={11} cy={14} r={1.6} fill={colors.ink} />
          <Circle cx={19} cy={14} r={1.6} fill={colors.ink} />
          <Path d="M11 19c2 2 6 2 8 0" stroke={colors.ink} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        </G>
      )}
      {cat === 'eyes' && (
        <G>
          <Ellipse cx={15} cy={15} rx={12} ry={8} fill={on ? '#FFFFFF' : fill} stroke={ink} strokeWidth={2} />
          <Circle cx={15} cy={15} r={4.5} fill={on ? colors.ink : colors.ink} />
          <Circle cx={16.5} cy={13.5} r={1.4} fill="#FFFFFF" />
        </G>
      )}
      {cat === 'hat' && <Path d="M4 21h22l-3-12-5 5-3-8-3 8-5-5z" fill={ink} />}
      {cat === 'outfit' && <Path d="M10 5l-7 4 3 6 3-1v12h12V14l3 1 3-6-7-4c-1 2-3 3-5 3s-4-1-5-3z" fill={ink} />}
      {cat === 'outfitColor' && (
        <G>
          <Path d="M15 3a12 12 0 1 0 0 24c2 0 2-2 1-3s0-3 2-3h3a6 6 0 0 0 6-6C27 8 22 3 15 3z" fill={on ? '#FFFFFF' : fill} stroke={ink} strokeWidth={1.6} />
          <Circle cx={9} cy={13} r={2.4} fill={colors.coral} />
          <Circle cx={14} cy={8} r={2.4} fill={colors.marigold} />
          <Circle cx={20} cy={10} r={2.4} fill={colors.consonant} />
          <Circle cx={9} cy={20} r={2.4} fill={colors.meadowDeep} />
        </G>
      )}
      {cat === 'accessory' && (
        <G stroke={ink} strokeWidth={2.4} fill="none">
          <Circle cx={9} cy={16} r={5} />
          <Circle cx={21} cy={16} r={5} />
          <Path d="M14 16h2M4 15l-2-2M26 15l2-2" strokeLinecap="round" />
        </G>
      )}
      {cat === 'voice' && (
        <G>
          <Path d="M5 11h4l6-5v18l-6-5H5z" fill={ink} />
          <Path d="M19 10c2 3 2 7 0 10M22 7c4 5 4 11 0 16" stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
        </G>
      )}
    </Svg>
  );
}

/* --------------------------------- tiles -------------------------------- */

function Swatch({ color }: { color: string }) {
  return (
    <Svg width={52} height={52} viewBox="0 0 52 52">
      <Circle cx={26} cy={26} r={22} fill={color} />
      <Ellipse cx={19} cy={17} rx={7} ry={4.5} fill="#FFFFFF" opacity={0.35} />
    </Svg>
  );
}

function VoiceWave({ id }: { id: string }) {
  const h = id === 'bright' ? [10, 22, 30, 22, 14, 26] : id === 'calm' ? [8, 12, 16, 14, 10, 8] : [12, 18, 24, 18, 14, 20];
  return (
    <Svg width={64} height={36} viewBox="0 0 64 36">
      {h.map((v, i) => (
        <Rect key={i} x={4 + i * 10} y={18 - v / 2} width={6} height={v} rx={3} fill={colors.consonant} />
      ))}
    </Svg>
  );
}

/* -------------------------------- screen -------------------------------- */

export default function Studio() {
  const params = useLocalSearchParams<{ next?: string; goal?: string; level?: string }>();
  const { learner, saveLearner } = useLeon();
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const [identity, setIdentity] = useState<TeacherIdentity | undefined>(learner?.identity);
  const [cat, setCat] = useState<Cat>('hairStyle');
  const [pose, setPose] = useState<Pose>('wave');
  const [speaking, setSpeaking] = useState(false);
  const [burst, setBurst] = useState(0);
  const [saving, setSaving] = useState(false);
  const picks = useRef(0);
  const poseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const locale = learner?.profile.locale ?? 'en-US';
  const fr = locale === 'fr-FR';
  const onboarding = params.next === 'placement';
  const stageSize = Math.min(220, Math.max(150, height * 0.26));
  const tileSize = width >= 600 ? 96 : 84;

  useEffect(() => {
    if (!identity) return;
    const t = setTimeout(() => setPose('idle'), 1600);
    return () => clearTimeout(t);
    // Wave once on arrival only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => {
    if (poseTimer.current) clearTimeout(poseTimer.current);
    stopSpeaking();
  }, []);

  const say = (text: string, voice: TeacherIdentity['voice']) => {
    stopSpeaking();
    setSpeaking(true);
    void speak(text, { locale, voice }).then(() => setSpeaking(false));
  };

  const hop = () => {
    setPose('celebrate');
    setBurst((b) => b + 1);
    if (poseTimer.current) clearTimeout(poseTimer.current);
    poseTimer.current = setTimeout(() => setPose('idle'), 900);
  };

  const pick = (next: Partial<TeacherIdentity>) => {
    if (!identity) return;
    const updated = { ...identity, ...next };
    setIdentity(updated);
    hop();
    picks.current += 1;
    if (next.voice) say(VOICE_SAMPLE[locale], next.voice);
    else if (picks.current % 3 === 1) say(CHEERS[locale][Math.floor(picks.current / 3) % CHEERS[locale].length]!, updated.voice);
  };

  const surprise = () => {
    if (!identity) return;
    const r = (n: number) => Math.floor(Math.random() * n);
    pick({
      skin: r(SKIN_TONES.length),
      hairStyle: r(HAIR_STYLES.length),
      hairColor: r(HAIR_COLORS.length),
      eyes: r(EYES.length),
      hat: Math.random() < 0.5 ? 0 : r(HATS.length),
      outfit: r(OUTFITS.length),
      outfitColor: r(OUTFIT_COLORS.length),
      accessory: Math.random() < 0.4 ? 0 : r(ACCESSORIES.length),
    });
  };

  const done = async () => {
    if (!learner || !identity || saving) return;
    setSaving(true);
    tap();
    hop();
    say(fr ? 'C’est moi ! Allons-y !' : 'That’s me! Let’s go!', identity.voice);
    await saveLearner({ ...learner, identity, audit: [...learner.audit, { at: new Date().toISOString(), action: 'identity', detail: 'teacher appearance chosen in studio' }] });
    setTimeout(() => {
      stopSpeaking();
      if (onboarding) {
        const subject = params.goal === 'math' ? 'math' : 'reading';
        // A child who is just starting skips the placement check (Duolingo's "I'm new" path).
        router.replace({ pathname: '/lesson', params: params.level === 'new' ? { plan: subject } : { plan: 'placement', then: subject } });
      }
      else if (router.canGoBack()) router.back();
      else router.replace('/home');
    }, reduceMotion ? 300 : 1100);
  };

  const options = useMemo(() => {
    if (!identity) return [];
    if (cat === 'voice') return VOICES.map((v, i) => ({ key: v.id, i, selected: identity.voice === v.id }));
    const cur = (identity[cat] ?? 0) as number;
    return Array.from({ length: COUNT[cat] }, (_, i) => ({ key: String(i), i, selected: cur === i }));
  }, [identity, cat]);

  if (!learner || !identity) return null;

  const renderTile = (i: number) => {
    if (cat === 'hairColor') return <Swatch color={HAIR_COLORS[i]!.base} />;
    if (cat === 'outfitColor') return <Swatch color={OUTFIT_COLORS[i]!.base} />;
    if (cat === 'voice') return <VoiceWave id={VOICES[i]!.id} />;
    const look = { ...identity, [cat]: i };
    if (cat === 'outfit') return <Teacher identity={look} still size={tileSize * 0.7} />;
    return <Teacher identity={look} still crop="head" size={tileSize * 0.8} />;
  };

  return (
    <Screen tint={colors.skyHigh}>
      <View style={styles.top}>
        {!onboarding ? (
          <Squish onPress={() => router.back()} label={fr ? 'Retour' : 'Back'} style={styles.round} testID="studio-back">
            <Svg width={22} height={22} viewBox="0 0 22 22">
              <Path d="M14 4l-7 7 7 7" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </Squish>
        ) : (
          <View style={{ width: 48 }} />
        )}
        <Text style={styles.title} accessibilityRole="header">{fr ? 'Crée ton Léon' : 'Build your Leon'}</Text>
        <Squish onPress={surprise} label={fr ? 'Surprise !' : 'Surprise me'} style={styles.round} haptic="select" testID="studio-surprise" pressScale={0.92}>
          <Svg width={28} height={28} viewBox="0 0 28 28">
            <Rect x={3} y={3} width={22} height={22} rx={6} fill={colors.coral} />
            <Circle cx={9} cy={9} r={2.3} fill="#FFFFFF" />
            <Circle cx={14} cy={14} r={2.3} fill="#FFFFFF" />
            <Circle cx={19} cy={19} r={2.3} fill="#FFFFFF" />
            <Circle cx={19} cy={9} r={2.3} fill="#FFFFFF" />
            <Circle cx={9} cy={19} r={2.3} fill="#FFFFFF" />
          </Svg>
        </Squish>
      </View>

      <View style={[styles.stage, { height: stageSize * 1.2 + 24 }]}>
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice">
          <Circle cx={200} cy={150} r={130} fill="#FFFFFF" opacity={0.65} />
          <Circle cx={200} cy={150} r={96} fill="#FFF4D6" />
          <Ellipse cx={200} cy={286} rx={150} ry={26} fill={colors.meadow} />
          <Ellipse cx={200} cy={282} rx={110} ry={16} fill={colors.meadowDeep} opacity={0.35} />
        </Svg>
        <SparkleBurst trigger={burst} radius={stageSize * 0.62} />
        <Teacher identity={identity} pose={pose} speaking={speaking} size={stageSize} reduceMotion={reduceMotion} />
      </View>

      <View style={[styles.sheet, shadow.card]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.tabs}>
          {CATS.map((c) => (
            <Squish key={c} onPress={() => setCat(c)} label={CAT_LABEL[c][fr ? 1 : 0]} selected={cat === c} haptic="select" testID={`tab-${c}`} style={[styles.tab, cat === c && styles.tabOn]}>
              <CatIcon cat={c} on={cat === c} />
            </Squish>
          ))}
        </ScrollView>
        <Text style={styles.catLabel}>{CAT_LABEL[cat][fr ? 1 : 0]}</Text>
        <ScrollView contentContainerStyle={styles.grid} style={{ flex: 1 }}>
          <Rise key={cat} distance={10} style={styles.gridInner}>
            {options.map((o) => (
              <Squish
                key={o.key}
                onPress={() => (cat === 'voice' ? pick({ voice: VOICES[o.i]!.id }) : pick({ [cat]: o.i } as Partial<TeacherIdentity>))}
                label={labelFor(cat, o.i, fr)}
                selected={o.selected}
                haptic="select"
                pressScale={0.94}
                testID={`opt-${cat}-${o.i}`}
                style={[styles.tile, { width: tileSize, height: tileSize }, o.selected && styles.tileOn]}
              >
                {renderTile(o.i)}
              </Squish>
            ))}
          </Rise>
        </ScrollView>
        <View style={styles.footer}>
          <Button title={fr ? 'C’est moi !' : 'That’s me!'} onPress={done} disabled={saving} testID="studio-done" />
        </View>
      </View>
    </Screen>
  );
}

function labelFor(cat: Cat, i: number, fr: boolean): string {
  const base =
    cat === 'skin' ? SKIN_TONES[i]?.label
    : cat === 'hairStyle' ? HAIR_STYLES[i]
    : cat === 'hairColor' ? HAIR_COLORS[i]?.label
    : cat === 'eyes' ? EYES[i]
    : cat === 'hat' ? HATS[i]
    : cat === 'outfit' ? OUTFITS[i]
    : cat === 'outfitColor' ? OUTFIT_COLORS[i]?.label
    : cat === 'accessory' ? ACCESSORIES[i]
    : VOICES[i]?.label;
  return `${CAT_LABEL[cat][fr ? 1 : 0]}: ${base ?? i + 1}`;
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.l, paddingTop: space.s },
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  stage: { alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6, overflow: 'visible' },
  sheet: { flex: 1, backgroundColor: colors.paper, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, paddingTop: space.m },
  tabs: { paddingHorizontal: space.l, gap: space.s },
  tab: { width: 54, height: 54, borderRadius: 18, backgroundColor: colors.paperShade, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.ink },
  catLabel: { fontFamily: fonts.display, fontSize: 18, color: colors.inkSoft, paddingHorizontal: space.l, paddingTop: space.m, paddingBottom: space.xs },
  grid: { paddingHorizontal: space.l, paddingBottom: space.m },
  gridInner: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, justifyContent: 'center' },
  tile: { borderRadius: radius.m, backgroundColor: colors.skyHigh, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: 'transparent' },
  tileOn: { borderColor: colors.marigold, backgroundColor: '#FFF4D6' },
  footer: { paddingHorizontal: space.l, paddingVertical: space.m, borderTopWidth: 1, borderTopColor: colors.paperShade },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
