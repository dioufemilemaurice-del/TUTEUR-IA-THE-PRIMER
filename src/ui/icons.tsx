import React from 'react';
import Svg, { Path } from 'react-native-svg';

import { colors } from './theme';

/** Shared line icons (picture-only UI for pre-readers). */
export function SpeakerIcon({ size = 26, color = colors.ink }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26">
      <Path d="M4 10h5l6-5v16l-6-5H4z" fill={color} />
      <Path d="M18 9c2 2 2 6 0 8M21 6c4 4 4 10 0 14" stroke={color} strokeWidth={2.4} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
