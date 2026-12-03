# Motion design

Principle: **motion explains**. An animation exists only if it carries meaning, such as groups joining, sounds sliding together or an object being counted.

| Motion | Meaning | Implementation |
|---|---|---|
| Teacher hops onto the meadow on welcome, waving | Arrival (the one authored entrance) | spring `{duration 700, dampingRatio 0.62}` |
| Breathing / blinking | Alive, attentive | Reanimated loops |
| Objects drop in one by one (80 ms stagger) | "Here are N things" | `Manipulable` arrive |
| Pulse per object (520 ms stagger) | Counting one-to-one | `pulse` sequence 1 → 1.28 → 1 |
| Drag with lift (scale 1.12, raised z) | "You can move this" | `Gesture.Pan` on the UI thread |
| Number-line hop arcs | Adding as moving forward | SVG arcs |
| Tiles split then slide together, arrow underneath | Blending | `WordTiles` |
| Squish on press (scale 0.97, 120 ms ease-out) + haptic on press-in | Touch acknowledged | `Squish` |
| Onboarding step rises in (opacity + 16 px + scale 0.96 → 1, 320 ms) | Next step | `Rise`, re-keyed per step |
| Progress bar fill slides (translateX, 420 ms) | How far along | `ProgressBar` |
| Letter tiles c-a-t slide together and apart | Blending, shown rather than told | `LetterTiles` |
| Studio pick: hop + 8-star sparkle burst (650 ms) + selection haptic | "You made this" | `SparkleBurst`, `celebrate` pose |

**Tokens** (`src/ui/motion.tsx`, after Emil Kowalski's rules for Expo):
- `EASE_OUT = bezier(0.23, 1, 0.32, 1)` for anything entering or responding. `EASE_IN_OUT = bezier(0.77, 0, 0.175, 1)` for on-screen movement. Never ease-in on UI.
- Durations: press 120 ms, release 180 ms, state 180 ms, entrance 320 ms.
- Entrances start at scale 0.96 with opacity 0, never at scale 0.
- Only transform and opacity are animated, never width or height.
- Springs are written as `{ duration, dampingRatio }`. Shared values use `.get()` and `.set()`.
- One haptic per meaningful event: `selectionAsync` for picks, a light impact for commits. Haptics are never the only feedback, and they are off on the web.

**Timing:** speech and animation are sequenced by `useLessonRunner`. The next action waits for speech to end, so the child is never asked to listen and watch two different things.

**Reduce motion:** a parent setting, plus the system setting through `useReducedMotion`. Entrances keep only the opacity fade. Sparkles and looping illustrations stop. Objects appear in place, with no drop, breathing or lift. Pulses remain, because they carry the counting meaning, but they are shorter.

**Never:** shaking a wrong answer, flashing, auto-advancing before the child can act, or celebration that lasts longer than about 1.5 s.
