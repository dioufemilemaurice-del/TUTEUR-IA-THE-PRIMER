# Avatar system — the teacher

Code: `src/ui/avatar/Teacher.tsx`, parts in `src/ui/avatar/parts.ts`. The child's editor is the studio, `src/app/studio.tsx`.

## Proportions (v0.2, "chibi")
- viewBox 0 0 200 240.
- Big head: ellipse centred at (100,94), radii 50×47. No visible neck.
- Short rounded torso from y 136 to 212, short legs, round shoes, and a ground shadow at y 234.
- Arms are rounded limbs with hands, one drawing per pose.
- `crop="head"` frames the head and shoulders (viewBox 18 −12 164 164). The studio thumbnails use it, so tall hats are not cut off.

## Layers (back to front)
Ground shadow → hair back → cape → legs and shoes → outfit → arms → head and ears → face (brows, eyes, blush, mouth) → hair front → accessory → hat.

Every hairstyle uses a shared hair cap, so no style shows a bald crown.

## Options
New options were appended to the end of each list, so stored indices stay valid.

| Part | Count |
|---|---|
| Skin tones | 8 |
| Hair colours | 9, including bubblegum, mint and grape |
| Hair styles | 8 (Curly cloud, Short crop, Top bun, Long waves, Twin puffs, Buzz cut, Ponytail, Spiky) |
| Outfits | 6 (Star tee, Overalls, Cardigan, Hoodie, Stripes, Hero cape), each in 8 colours |
| Accessories | 8, including freckles and heart glasses |
| Hats | 8 (none, cap, crown, beanie, wizard hat, headphones, flower crown, explorer hat) |
| Eyes | 4 (round, lashes, sparkly, sleepy) |

**Voices:** warm (pitch 1.0, rate 0.9), bright (1.2, 0.95), calm (0.9, 0.82). These are synthetic-voice settings, not a real person's voice.

## Poses
`idle`, `talk`, `listen`, `think`, `point`, `encourage`, `celebrate`, `oops`, and `wave` (a two-frame wave). Each pose sets the gaze, brows, arms and resting mouth.

## Life
- Breathing loop.
- Blinking at a random interval of 2.5–5.5 s.
- Lip-flap over 7 mouth shapes while the voice speaks.
- Celebrate hop: 220 ms ease-out up, then a spring down (`dampingRatio` 0.5).
- `still` turns off every timer and animation. Thumbnails use it.
- Reduce motion turns off breathing and the hop, and keeps blinking.

## Who chooses
The **child** chooses, in the studio, right after the grown-up hands over the phone. Grown-ups can reopen the studio from the parent space with "Change Leon's look". The studio is picture-only, so a child who cannot read can use it alone.

## Identity in memory
`TeacherIdentity` holds name, skin, hair, outfit, accessory, hat, eyes, voice and style, stored per learner. `hat` and `eyes` are optional fields, so no schema bump was needed. Each change adds an audit entry. Switching the AI model never changes the identity.

## Decision
SVG + Reanimated (DECISIONS D-004).
