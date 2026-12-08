# Native tests (Android / iOS)

The web build is covered by Playwright (`e2e/`, run on every change). The
native app has its own end-to-end flows in `.maestro/`, written for
[Maestro](https://maestro.mobile.dev) against the same `testID`s:

| Flow | What it proves |
|---|---|
| `onboarding-first-lesson.yaml` | fresh install → onboarding (parental gate answered from the screen) → studio → first lesson → hand back → results → Today |
| `library-offline.yaml` | with airplane mode on, a read-together book opens and reaches its CC BY credits |
| `parent-delete-everything.yaml` | parent space behind the gate; "delete everything" returns to the first screen |
| `world-offline.yaml` | airplane mode: the beach, the stage, the village and the forest, then the adventure chapter (written for v0.12, not yet run on a device) |

Run on a phone or emulator with the APK installed:

```bash
maestro test .maestro
```

**Not run automatically yet.** The build machine has no hardware
virtualisation (`/dev/kvm`), so it cannot start an Android emulator, and no
phone is attached. Running these flows on every change needs either a device
cloud (Maestro Cloud, Firebase Test Lab, BrowserStack — paid) or a phone on a
self-hosted runner. Listed in `docs/NEEDS_PEOPLE_OR_MONEY.md`.

## 3D world (v0.13) — to run on a device
Not verified in this environment (no emulator, no device). On a low-end Android and an iPhone:
1. Home → « Mon monde »: the village appears (not the "no 3D" message). If the message shows, expo-gl failed: note the device and OS.
2. Drag, pinch, `+`/`−`, `↻`, `⌂`: the camera follows without stutter; measure FPS (Android GPU profiler / Xcode) for 2 minutes: target ≥ 30.
3. Build a fence, tap a tree, start *Une idée !* by voice: the ghosts appear; build one.
4. Airplane mode, kill the app, reopen: everything kept.
5. Play 15 minutes: note heat and battery drop.
6. Maestro: `.maestro/world-offline.yaml` covers the 2D island; a 3D flow can only tap buttons (the canvas is not in the accessibility tree).
