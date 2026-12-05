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
