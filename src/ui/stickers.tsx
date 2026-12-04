import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PictureId } from '@/core/curriculum/content';
import { playSfx } from '@/services/sound';
import { Picture } from './illustrations';
import { Rise, SparkleBurst } from './motion';
import { colors, fonts, radius, shadow } from './theme';

/** A die-cut sticker: thick white border, slight tilt, like a real sticker. */
export function Sticker({ id, size = 72, tilt = 0 }: { id: PictureId; size?: number; tilt?: number }) {
  return (
    <View style={[styles.sticker, { width: size + 16, height: size + 16, transform: [{ rotate: `${tilt}deg` }] }]}>
      <Picture id={id} size={size} />
    </View>
  );
}

/** End-of-lesson gift: Leon hands over this lesson's sticker. */
export function StickerGift({ id, line }: { id: PictureId; line: string }) {
  // The sparkle lands just after the end-of-lesson fanfare.
  useEffect(() => {
    const t = setTimeout(() => playSfx('sparkle'), 900);
    return () => clearTimeout(t);
  }, []);
  return (
    <Rise style={styles.gift}>
      <View>
        <SparkleBurst trigger={1} radius={70} />
        <Sticker id={id} size={64} tilt={-6} />
      </View>
      <Text style={styles.line} testID="sticker-gift">{line}</Text>
    </Rise>
  );
}

/** Stable tilt per position so the album looks hand-placed but never jitters. */
export const tiltFor = (i: number) => [-6, 4, -2, 7, -4, 3][i % 6]!;

const styles = StyleSheet.create({
  sticker: { borderRadius: radius.l, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  line: { fontFamily: fonts.display, fontSize: 19, color: colors.ink, flexShrink: 1 },
});
