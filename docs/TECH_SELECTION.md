# Technology selection for the 3D world (D-086)

The directive names Godot as the main candidate, "to be validated; if incompatible, compare and keep the existing work". This page records what was checked, from where, and what could not be checked.

Verification key: **npm** = read with `npm view` on 2026-12-08 (registry reachable). **blocked** = the official page could not be read from this session (the proxy refused the host: `godotengine.org`, `github.com` release pages, `kenney.nl`, `quaternius.com`, `polyhaven.com`). Nothing marked *blocked* is stated as fact.

## 1. Engine
| Option | Licence | How it would ship in LEON | Verdict now |
|---|---|---|---|
| **three.js 0.187 + @react-three/fiber 9.8.2 + expo-gl 58.0.4** | MIT (npm) | Same JS bundle, same TypeScript brain, same encrypted memory, same web demo. Runs today on the web; native through expo-gl | **Chosen for v0.13.** Works end to end in this environment; verified by e2e on WebGL |
| Godot 4 embedded via **@borndotcom/react-native-godot 1.0.1** | MIT (npm); Godot itself MIT (well known; official page *blocked*) | A Godot `.pck` inside the RN app; LibGodot native libraries fetched by the package's `download-prebuilt` script from GitHub releases; peer `react-native-worklets-core` 1.6.3 (MIT, npm) | **Deferred.** Prebuilts are on GitHub releases (*blocked* here) → cannot build or test; no device to measure; a second language (GDScript) and a second save format to keep in sync with the brain |
| Godot standalone app | MIT | Rewrite onboarding, lessons, paywall, parent space | Rejected: throws away 13 versions of tested work (directive: keep the existing) |
| Unity / Unreal | proprietary terms | — | Not considered: licence and runtime fees to review, bundle size for 4-year-olds' family phones |

**Why this is not a dead end for Godot.** The world logic lives in `src/core/world3d/` as pure TypeScript, independent of three.js. The renderer only draws state and reports events through the versioned bridge (`bridge.ts`). A Godot renderer would speak the same messages; the save format (`World3DState`, `v` + `gen`) already carries a generator version.

**What would unblock the Godot test** (no money needed, only access): network access to GitHub releases for the LibGodot prebuilts, plus one Android device or an emulator host. Then: a spike rendering the same seed in Godot, compared on FPS, APK size and cold start with the three.js slice.

## 2. Libraries looked at (OSINT)
| Need | Candidate | Licence | Status |
|---|---|---|---|
| Noise for terrain | simplex-noise 4.0.3 | MIT (npm) | **Used** |
| Voxel terrain (Godot) | Voxel Tools (Zylann) | MIT per its repo (*blocked*, not re-read) | Engine module: needs a custom Godot build. Not needed: LEON's world is a height field, not voxels |
| Big terrains (Godot) | Terrain3D | MIT per its repo (*blocked*) | Not needed at this scale |
| NPC behaviour (Godot) | LimboAI, Beehave | MIT per their repos (*blocked*) | LEON's villagers are pure functions of time (`sim.ts`), simpler and testable |
| Inventory (Godot) | GLoot | MIT per its repo (*blocked*) | Bag of 5 resources is enough |
| Dialogue (Godot) | Dialogue Manager | MIT per its repo (*blocked*) | Lines are screened, localised strings in TS |
| On-device speech | sherpa-onnx (node 2.0.3) | Apache-2.0 (npm) | Not used; the app already uses the OS recogniser (D-017). Candidate for offline kids ASR later; model licences to check one by one |
| Spaced repetition | ts-fsrs 6.0.1 (FSRS) | MIT (npm) | Not adopted: BKT + review plan already schedule reviews; FSRS models flash-card recall, not skill mastery. Revisit with pilot data (half-life regression likewise) |

## 3. Art sources looked at
| Source | Licence (as commonly published) | Status |
|---|---|---|
| Kenney | CC0 | *blocked*, not downloaded |
| Quaternius | CC0 | *blocked*, not downloaded |
| Poly Haven | CC0 | *blocked*, not downloaded |

None is used. Every model in `src/ui/world3d/models.tsx` is built from code primitives (boxes, cylinders, cones) — original, with no file asset, no texture and nothing to attribute. If CC0 packs are added later, each file goes in `LICENSES.md` with its source URL and the date the licence page was read.

## 4. Re-check before release
- Read the Godot licence and react-native-godot README from their official pages once reachable.
- Re-read every CC0 page on the day assets are imported.
- Measure the three.js slice on a low-end Android (≥ 30 FPS budget, `WORLD_3D.md` §5).
