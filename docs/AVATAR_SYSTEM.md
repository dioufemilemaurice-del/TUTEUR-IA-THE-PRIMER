# Avatar system — the teacher

Code: `src/ui/avatar/Teacher.tsx`, parts in `src/ui/avatar/parts.ts`, editor in `src/ui/TeacherCustomizer.tsx`.

## Layers (back to front)
1. Hair back
2. Body / outfit (with sleeve-arms)
3. Neck
4. Head
5. Ears
6. Face: brows, eyes with pupils and highlights, blush, mouth
7. Hair front
8. Accessory

Every hairstyle uses a shared hair cap, so no style shows a bald crown.

## Options
- Skin tones: 6 (Peach → Ebony)
- Hair colours: 6
- Hair styles: 6 (Curly cloud, Short crop, Top bun, Long waves, Twin puffs, Shaved)
- Outfits: 4, each in 6 colours
- Accessories: 6 (none, round glasses, flower, headband, bow tie, star earrings)
- Voices: warm (pitch 1.0, rate 0.9), bright (1.2, 0.95), calm (0.9, 0.82). These are synthetic-voice settings, not a real person's voice.

## Poses
`idle`, `talk`, `listen`, `think`, `point`, `encourage`, `celebrate`, `oops`. Each pose sets gaze, brows, arm position and the resting mouth.

## Life
- Breathing: Reanimated scale loop.
- Blinking: random interval of 2.5–5.5 s, with an occasional double blink.
- Lip-flap: 7 mouth shapes at about 115 ms while the voice is speaking. The flap is driven by the speech start and end callbacks.
- Reduce-motion turns off breathing and lift and keeps blinking.

## Identity in memory
`TeacherIdentity` (name, skin, hair, outfit, accessory, voice, style) is stored per learner, with an audit entry for each change. Switching the AI model never changes it.

## Decision
SVG + Reanimated was chosen over Rive and Skia for v0.1 (DECISIONS D-004). It needs no native module beyond what Expo Go ships, the parts are composable in code, and it renders on the web.
