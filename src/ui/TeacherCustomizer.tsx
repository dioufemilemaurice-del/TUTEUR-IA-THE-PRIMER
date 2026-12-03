import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { TeacherIdentity } from '@/core/memory/schema';
import { speak } from '@/services/voice';
import { Teacher } from './avatar/Teacher';
import { ACCESSORIES, HAIR_COLORS, HAIR_STYLES, OUTFIT_COLORS, OUTFITS, SKIN_TONES, VOICES } from './avatar/parts';
import { Squish } from './components';
import { colors, fonts, radius, shadow, space } from './theme';

/**
 * LEON Identity editor. Every combination is valid by construction (shared
 * skeleton), the default teacher is always one tap away, and a preview speaks
 * with the chosen voice.
 */

type Tab = 'look' | 'hair' | 'clothes' | 'voice';

function Swatch({ color, selected, onPress, label }: { color: string; selected: boolean; onPress: () => void; label: string }) {
  return (
    <Squish onPress={onPress} label={label} style={[styles.swatch, { backgroundColor: color, borderColor: selected ? colors.ink : '#FFFFFF' }]}>
      <View />
    </Squish>
  );
}

function Chip({ text, selected, onPress, testID }: { text: string; selected: boolean; onPress: () => void; testID?: string }) {
  return (
    <Squish onPress={onPress} label={text} testID={testID} style={[styles.chip, selected && styles.chipOn]}>
      <Text style={[styles.chipText, selected && { color: '#FFFFFF' }]}>{text}</Text>
    </Squish>
  );
}

export function TeacherCustomizer({ value, onChange, locale }: { value: TeacherIdentity; onChange: (v: TeacherIdentity) => void; locale: 'en-US' | 'fr-FR' }) {
  const [tab, setTab] = useState<Tab>('look');
  const [speaking, setSpeaking] = useState(false);
  const set = (patch: Partial<TeacherIdentity>) => onChange({ ...value, ...patch });
  const fr = locale === 'fr-FR';
  const tabs: { id: Tab; label: string }[] = [
    { id: 'look', label: fr ? 'Visage' : 'Face' },
    { id: 'hair', label: fr ? 'Cheveux' : 'Hair' },
    { id: 'clothes', label: fr ? 'Tenue' : 'Clothes' },
    { id: 'voice', label: fr ? 'Voix' : 'Voice' },
  ];

  const preview = async (voice: TeacherIdentity['voice']) => {
    set({ voice });
    setSpeaking(true);
    await speak(fr ? `Bonjour, je suis ${value.name}.` : `Hi, I'm ${value.name}. Let's learn together.`, { locale, voice });
    setSpeaking(false);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.preview}>
        <Teacher identity={value} pose={speaking ? 'talk' : 'idle'} speaking={speaking} size={170} />
      </View>
      <View style={styles.tabs}>
        {tabs.map((t) => (
          <Chip key={t.id} text={t.label} selected={tab === t.id} onPress={() => setTab(t.id)} testID={`tab-${t.id}`} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.panel}>
        {tab === 'look' && (
          <>
            <Text style={styles.label}>{fr ? 'Teint' : 'Skin'}</Text>
            <View style={styles.row}>
              {SKIN_TONES.map((s, i) => (
                <Swatch key={s.label} color={s.base} label={s.label} selected={value.skin === i} onPress={() => set({ skin: i })} />
              ))}
            </View>
            <Text style={styles.label}>{fr ? 'Accessoire' : 'Accessory'}</Text>
            <View style={styles.row}>
              {ACCESSORIES.map((a, i) => (
                <Chip key={a} text={a} selected={value.accessory === i} onPress={() => set({ accessory: i })} />
              ))}
            </View>
            <Text style={styles.label}>{fr ? 'Prénom du professeur (facultatif)' : 'Teacher’s name (optional)'}</Text>
            <TextInput
              value={value.name}
              onChangeText={(name) => set({ name: name.replace(/[^\p{L} '-]/gu, '').slice(0, 16) })}
              style={styles.input}
              placeholder="Leon"
              accessibilityLabel="Teacher name"
              onBlur={() => !value.name.trim() && set({ name: 'Leon' })}
            />
          </>
        )}
        {tab === 'hair' && (
          <>
            <Text style={styles.label}>{fr ? 'Coiffure' : 'Style'}</Text>
            <View style={styles.row}>
              {HAIR_STYLES.map((h, i) => (
                <Chip key={h} text={h} selected={value.hairStyle === i} onPress={() => set({ hairStyle: i })} testID={`hair-${i}`} />
              ))}
            </View>
            <Text style={styles.label}>{fr ? 'Couleur' : 'Colour'}</Text>
            <View style={styles.row}>
              {HAIR_COLORS.map((c, i) => (
                <Swatch key={c.label} color={c.base} label={c.label} selected={value.hairColor === i} onPress={() => set({ hairColor: i })} />
              ))}
            </View>
          </>
        )}
        {tab === 'clothes' && (
          <>
            <Text style={styles.label}>{fr ? 'Tenue' : 'Outfit'}</Text>
            <View style={styles.row}>
              {OUTFITS.map((o, i) => (
                <Chip key={o} text={o} selected={value.outfit === i} onPress={() => set({ outfit: i })} />
              ))}
            </View>
            <Text style={styles.label}>{fr ? 'Couleur' : 'Colour'}</Text>
            <View style={styles.row}>
              {OUTFIT_COLORS.map((c, i) => (
                <Swatch key={c.label} color={c.base} label={c.label} selected={value.outfitColor === i} onPress={() => set({ outfitColor: i })} />
              ))}
            </View>
          </>
        )}
        {tab === 'voice' && (
          <>
            <Text style={styles.label}>{fr ? 'Voix (synthèse de l’appareil)' : 'Voice (on-device speech)'}</Text>
            <View style={styles.row}>
              {VOICES.map((v) => (
                <Chip key={v.id} text={v.label} selected={value.voice === v.id} onPress={() => preview(v.id)} />
              ))}
            </View>
            <Text style={styles.label}>{fr ? 'Style pédagogique' : 'Teaching style'}</Text>
            <View style={styles.row}>
              {(['playful', 'calm', 'curious'] as const).map((s) => (
                <Chip key={s} text={s} selected={value.style === s} onPress={() => set({ style: s })} />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: space.m },
  preview: { alignItems: 'center', backgroundColor: colors.skyHigh, borderRadius: radius.l, paddingTop: space.m, overflow: 'hidden' },
  tabs: { flexDirection: 'row', gap: space.s, justifyContent: 'center', flexWrap: 'wrap' },
  panel: { gap: space.s, paddingBottom: space.xl },
  label: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.inkSoft, marginTop: space.s },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  swatch: { width: 48, height: 48, borderRadius: 24, borderWidth: 4, ...shadow.lift },
  chip: { paddingHorizontal: 16, minHeight: 44, borderRadius: radius.pill, backgroundColor: colors.paper, justifyContent: 'center', ...shadow.lift },
  chipOn: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
  input: { fontFamily: fonts.body, fontSize: 17, backgroundColor: colors.paper, borderRadius: radius.m, paddingHorizontal: 16, minHeight: 48, color: colors.ink },
});
