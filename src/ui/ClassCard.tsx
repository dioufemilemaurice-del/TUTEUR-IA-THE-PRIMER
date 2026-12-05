import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { decodableById } from '@/core/curriculum/books';
import { hasSkill, skillTitle } from '@/core/curriculum/skills';
import { tr } from '@/core/types';
import * as sync from '@/services/sync';
import { useLeon } from '@/state/LeonContext';
import { Squish } from '@/ui/components';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * "From your class" (D-070): books and lessons the teacher suggested, shown
 * only when this child was added to a class by a parent, in connected mode.
 * Entries are catalogue ids opened from the app's own copy; unknown ids and
 * other languages are ignored. No message from the teacher reaches the child.
 */
export function ClassCard() {
  const { learner, household } = useLeon();
  const [items, setItems] = useState<{ kind: 'book' | 'skill'; ref: string }[]>([]);
  const base = household.settings.mode === 'connected' ? household.settings.serverUrl : undefined;
  const fam = household.family;
  const member = fam?.classes?.find((c) => c.learnerId === learner?.profile.id);
  const locale = learner?.profile.locale ?? 'en-US';
  useEffect(() => {
    if (!base || !fam || !member) return;
    let live = true;
    void sync.classAssignments(base, fam, member.classCode, member.memberId).then((list) => {
      if (live) setItems(list.filter((a) => a.locale === locale && (a.kind === 'book' ? !!decodableById(a.ref) : hasSkill(a.ref))));
    });
    return () => {
      live = false;
    };
  }, [base, fam, member, locale]);
  if (!items.length) return null;
  const read = new Set(learner?.storiesRead ?? []);
  return (
    <View style={[styles.card, shadow.card]} testID="class-card">
      <Text style={styles.h}>{tr(locale, { en: 'From your class', fr: 'De la part de ta classe', es: 'De tu clase', pt: 'Da sua turma' })}</Text>
      <View style={styles.row}>
        {items.map((a) => {
          const title = a.kind === 'book' ? decodableById(a.ref)!.title : skillTitle(a.ref, locale);
          return (
            <Squish
              key={`${a.kind}:${a.ref}`}
              onPress={() => (a.kind === 'book' ? router.push({ pathname: '/library', params: { story: a.ref } }) : router.push({ pathname: '/lesson', params: { plan: 'skill', skill: a.ref } }))}
              label={title}
              style={styles.item}
            >
              <Text style={styles.t}>{a.kind === 'book' ? '📘' : '✏️'} {title}{a.kind === 'book' && read.has(a.ref) ? ' ✓' : ''}</Text>
            </Squish>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.m, gap: space.s },
  h: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  item: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.m, borderRadius: radius.pill, backgroundColor: colors.skyHigh },
  t: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
});
