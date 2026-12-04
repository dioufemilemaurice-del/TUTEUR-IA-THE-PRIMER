import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { tr } from '@/core/types';
import { buyItem, HOUSE_ITEMS, name, sparksAvailable } from '@/core/world/island';
import { playSfx } from '@/services/sound';
import { speak } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Button, Screen, Squish } from '@/ui/components';
import { Rise, SparkleBurst } from '@/ui/motion';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';
import { HouseItemArt, SparkIcon } from '@/ui/world';

/** Where each owned decoration sits in the room (fixed spots: nothing to drag, nothing to lose). */
const SPOTS: Record<string, { left: number; top: number }> = {
  rug: { left: 30, top: 74 },
  plant: { left: 4, top: 52 },
  lamp: { left: 80, top: 46 },
  shelf: { left: 6, top: 18 },
  kite: { left: 68, top: 6 },
  fishbowl: { left: 22, top: 50 },
  drum: { left: 64, top: 66 },
  telescope: { left: 80, top: 20 },
  hammock: { left: 40, top: 14 },
  globe: { left: 52, top: 50 },
};

/**
 * Leon's house: the child decorates it with sparks earned by learning.
 * Sparks are never sold; every item stays forever; no random rewards.
 */
export default function House() {
  const { learner, saveLearner, household } = useLeon();
  const [burst, setBurst] = useState(0);
  if (!learner) return <Redirect href="/welcome" />;
  const locale = learner.profile.locale;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const owned = learner.house?.owned ?? [];
  const sparks = sparksAvailable(learner);

  const buy = async (id: string) => {
    const r = buyItem(learner, id, new Date());
    const item = HOUSE_ITEMS.find((i) => i.id === id)!;
    if (!r.ok) {
      if (r.reason === 'not-enough') {
        const missing = item.price - sparks;
        void speak(
          T({
            en: `We need ${missing} more spark${missing > 1 ? 's' : ''} for that. Every lesson brings some.`,
            fr: `Il nous manque ${missing} étincelle${missing > 1 ? 's' : ''}. Chaque leçon en apporte.`,
            es: `Nos faltan ${missing} chispa${missing > 1 ? 's' : ''}. Cada lección trae algunas.`,
            pt: `Faltam ${missing} faísca${missing > 1 ? 's' : ''}. Cada lição traz algumas.`,
          }),
          { locale, voice: learner.identity.voice },
        );
      }
      return;
    }
    playSfx('spark');
    setBurst((b) => b + 1);
    await saveLearner(r.memory);
    void speak(T({ en: `Oh! A ${name(item, locale).toLowerCase()} for my house. Thank you!`, fr: `Oh ! ${name(item, locale)} pour ma maison. Merci !`, es: `¡Oh! ${name(item, locale)} para mi casa. ¡Gracias!`, pt: `Oh! ${name(item, locale)} para a minha casa. Obrigado!` }), { locale, voice: learner.identity.voice });
  };

  return (
    <Screen tint={colors.paperShade}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Button title={T({ en: 'Island', fr: 'L’île', es: 'La isla', pt: 'A ilha' })} kind="secondary" onPress={() => router.back()} testID="house-back" />
          <View style={styles.sparks} testID="house-sparks">
            <SparkIcon />
            <Text style={styles.sparkText}>{sparks}</Text>
          </View>
        </View>

        <View style={styles.room} testID="house-room">
          <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
            <Rect x={0} y={0} width={100} height={70} fill="#FFF1D6" />
            <Rect x={0} y={70} width={100} height={30} fill="#E7C08F" />
            <Path d="M0 70h100" stroke="#C99A62" strokeWidth={1} />
            <Rect x={38} y={12} width={24} height={20} rx={2} fill={colors.sky} stroke={colors.ink} strokeWidth={0.8} />
            <Path d="M50 12v20M38 22h24" stroke={colors.ink} strokeWidth={0.6} />
          </Svg>
          {owned.map((id) => (
            <View key={id} style={[styles.spot, { left: `${SPOTS[id]?.left ?? 40}%`, top: `${SPOTS[id]?.top ?? 40}%` }]} testID={`house-item-${id}`}>
              <HouseItemArt id={id} size={id === 'rug' ? 80 : 56} />
            </View>
          ))}
          <View style={styles.leon}>
            <SparkleBurst trigger={burst} radius={60} />
            <Teacher identity={learner.identity} pose={burst ? 'celebrate' : 'wave'} size={120} reduceMotion={household.settings.reduceMotion} />
          </View>
        </View>

        <Text style={styles.h2}>{T({ en: 'Decorate Leon’s house', fr: 'Décore la maison de Léon', es: 'Decora la casa de Leon', pt: 'Decore a casa do Leon' })}</Text>
        <View style={styles.shelf}>
          {HOUSE_ITEMS.map((i) => {
            const have = owned.includes(i.id);
            const can = !have && sparks >= i.price;
            return (
              <Rise key={i.id}>
                <Squish onPress={() => (have ? undefined : buy(i.id))} label={`${name(i, locale)}, ${i.price}`} testID={`buy-${i.id}`} style={[styles.item, have && styles.itemHave, !have && !can && styles.itemFar]}>
                  <HouseItemArt id={i.id} size={48} />
                  <Text style={styles.itemName} numberOfLines={1}>{name(i, locale)}</Text>
                  {have ? (
                    <Text style={styles.itemPrice}>✓</Text>
                  ) : (
                    <View style={styles.price}>
                      <SparkIcon size={14} />
                      <Text style={styles.itemPrice}>{i.price}</Text>
                    </View>
                  )}
                </Squish>
              </Rise>
            );
          })}
        </View>
        <Text style={styles.small}>{T({ en: 'Sparks come from lessons — every answer counts, right or wrong. They are never bought.', fr: 'Les étincelles viennent des leçons : chaque réponse compte, juste ou pas. Elles ne s’achètent jamais.', es: 'Las chispas salen de las lecciones: cada respuesta cuenta, bien o mal. Nunca se compran.', pt: 'As faíscas vêm das lições: cada resposta conta, certa ou errada. Elas nunca são compradas.' })}</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.l, gap: space.l, paddingBottom: 60, maxWidth: 720, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sparks: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.paper, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, ...shadow.lift },
  sparkText: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.ink },
  room: { height: 300, borderRadius: radius.l, overflow: 'hidden', ...shadow.card },
  spot: { position: 'absolute' },
  leon: { position: 'absolute', left: '36%', bottom: 4, alignItems: 'center' },
  h2: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  shelf: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  item: { width: 104, alignItems: 'center', padding: space.s, gap: 2, borderRadius: radius.m, backgroundColor: colors.paper, ...shadow.lift },
  itemHave: { backgroundColor: '#E8F7E4' },
  itemFar: { opacity: 0.6 },
  itemName: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.ink },
  price: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  itemPrice: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
