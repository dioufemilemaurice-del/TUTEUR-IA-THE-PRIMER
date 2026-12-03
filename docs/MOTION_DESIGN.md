# Motion design

Principle: **motion explains**. An animation exists only if it carries meaning, such as groups joining, sounds sliding together or an object being counted.

| Motion | Meaning | Implementation |
|---|---|---|
| Teacher rises in on welcome | Arrival | spring, damping 11 |
| Breathing / blinking | Alive, attentive | Reanimated loops |
| Objects drop in one by one (110 ms stagger) | "Here are N things" | `Manipulable` arrive |
| Pulse per object (520 ms stagger) | Counting one-to-one | `pulse` sequence 1 → 1.28 → 1 |
| Drag with lift (scale 1.12, raised z) | "You can move this" | PanResponder + shared values |
| Number-line hop arcs | Adding as moving forward | SVG arcs |
| Tiles split then slide together, arrow underneath | Blending | `WordTiles` |
| Squish on press + light haptic | Touch acknowledged | `Squish` |

**Timing:** speech and animation are sequenced by `useLessonRunner`. The next action waits for speech to end, so the child is never asked to listen and watch two different things.

**Reduce motion:** a parent setting. Objects appear in place, with no drop, breathing or lift. Pulses remain, because they carry the counting meaning, but they are shorter.

**Never:** shaking a wrong answer, flashing, auto-advancing before the child can act, or celebration that lasts longer than about 1.5 s.
