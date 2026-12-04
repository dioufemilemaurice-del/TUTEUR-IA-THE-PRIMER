import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from './theme';

/** A chapter medal: earned only when every skill of the chapter is mastered. */
export function Medal({ size = 36, dim = false }: { size?: number; dim?: boolean }) {
  const gold = dim ? '#E4E9F2' : colors.marigold;
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" accessibilityLabel="medal">
      <Path d="M10 2h6l4 10h-6zM26 2h-6l-4 10h6z" fill={dim ? '#D7E3F0' : colors.coral} />
      <Circle cx={18} cy={22} r={11} fill={gold} stroke={dim ? '#C9D3E2' : colors.marigoldDeep} strokeWidth={2.5} />
      <Path d="m18 15.5 2 4.2 4.6.6-3.4 3.2.9 4.5-4.1-2.2-4.1 2.2.9-4.5-3.4-3.2 4.6-.6z" fill={dim ? '#C9D3E2' : '#FFFFFF'} />
    </Svg>
  );
}
