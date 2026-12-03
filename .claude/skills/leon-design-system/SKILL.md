---
name: leon-design-system
description: Use before creating or restyling any LEON screen, component, illustration or teacher part. Covers Sunlit Storybook tokens, touch sizes, child-screen rules and originality.
---
# LEON design system

1. Use tokens from `src/ui/theme.ts` only: no new hex values in screens. Vowels use `colors.vowel`, consonants `colors.consonant`, always with the dot cue.
2. Use the components in `src/ui/components.tsx` (`Squish`, `Button`, `ChoiceCard`, `Bubble`, `Badge`) before writing new ones.
3. Touch targets are ≥ `TOUCH` (56). Answer cards are ≥ 96. There is one primary action per screen.
4. Child screens have no scores, coins, streaks, red error states or purchase prompts. A miss is shown with the `oops` pose and a new explanation.
5. Every motion must carry meaning (docs/MOTION_DESIGN.md) and respect `reduceMotion`. Use the tokens in `src/ui/motion.tsx`:
   - `EASE_OUT`, `DURATION`, and `Rise` for entrances. Animate transform and opacity only, never from scale 0.
   - `Gesture.Pan`, never PanResponder.
   - Every pressable goes through `Squish` (scale 0.97; `haptic='select'` for picks).
6. Child-facing choices are picture-only (see the studio); words are for grown-ups.
6. Illustrations are original SVG in `src/ui/illustrations.tsx`. A new picture must be recognisable at 48 pt and unambiguous for its first sound. Never trace or imitate an existing brand's characters.
7. Keep the demo badge visible in demo mode.
8. Check the result: export the web build and screenshot at iPhone 13 size (see the Playwright config). Look for clipped text, especially in `Bubble`.
