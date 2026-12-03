/**
 * LEON design tokens — "Sunlit Storybook" (docs/DESIGN_SYSTEM.md).
 * One dominant (sky), one support (meadow), one accent (marigold) plus coral
 * for vowels/attention. Ink is a deep indigo, never pure black.
 */
export const colors = {
  sky: '#CDEBFF',
  skyHigh: '#E9F6FF',
  skyDeep: '#8FCBF2',
  meadow: '#8ED08A',
  meadowDeep: '#5BB06C',
  meadowShade: '#3F8F55',
  marigold: '#FFB938',
  marigoldDeep: '#F29A12',
  coral: '#FF6F61',
  coralDeep: '#E2513F',
  ink: '#1F2A56',
  inkSoft: '#56608A',
  paper: '#FFFFFF',
  paperShade: '#EEF4FB',
  vowel: '#FF6F61',
  consonant: '#2F4BB8',
  success: '#2E9E5B',
  focus: '#2F4BB8',
  night: '#16204A',
} as const;

export const fonts = {
  display: 'Fredoka_600SemiBold',
  displayBold: 'Fredoka_700Bold',
  body: 'Lexend_400Regular',
  bodyMedium: 'Lexend_500Medium',
  reading: 'Lexend_600SemiBold',
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { s: 12, m: 18, l: 28, pill: 999 } as const;

export const type = {
  title: { fontFamily: fonts.displayBold, fontSize: 34, lineHeight: 38, color: colors.ink },
  heading: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 17, lineHeight: 25, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  subtitle: { fontFamily: fonts.bodyMedium, fontSize: 19, lineHeight: 27, color: colors.ink },
} as const;

export const shadow = {
  card: {
    shadowColor: '#1F2A56',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  lift: {
    shadowColor: '#1F2A56',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
} as const;

/** Minimum touch target for small hands (Apple HIG 44pt; we use more). */
export const TOUCH = 56;
