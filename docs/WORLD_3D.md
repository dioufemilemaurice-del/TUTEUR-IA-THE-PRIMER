# The 3D world — « Un monde qui grandit avec toi » (v0.13)

Status: **vertical slice running on the web (WebGL), built for Android/iOS through expo-gl but not yet seen on a real device.** Everything below says which part is verified and how.

## 1. What the child gets
One seeded low-poly world per learner. In the middle sits a village that never changes shape (so a parent and a child can talk about "the well", "Bao's market"); around it, procedurally generated meadows, forests, hills, flowers, a beach and a river, chunk by chunk, forever.

- **Walk** by dragging; pinch or `+`/`−` to zoom; `↻` to turn; `⌂` to come back home.
- **Gather**: tap a tree (wood), a rock (stone), a flower; the farm gives apples and wheat over time (capped at 8 hours, never lost, never "rotting").
- **Build**: 32 original objects (houses, fences, wells, stations, bridges, windmill, lighthouse, animals…). Tap one in *Construire*, then tap the ground. Clear refusals: water, too steep, occupied, the track, the village, missing materials ("il manque 2 bois"), locked by a skill not met yet.
- **Speak & Build** (*Une idée !*): the child says or picks an idea ("un zoo avec des moutons près de la rivière"). The device turns it into a plan laid out as **gold ghosts** on real tiles; the child fills each ghost. Level 1 = picture chips; level 2 = free sentence, understood on the device; level 3 = optional AI (gateway, Plus, cost-controlled) — not enabled in this slice (§6).
- **A living village**: five original villagers (Pip the hedgehog farmer, Juno the badger train driver, Mira the mole librarian, Bao the frog grocer, Tiko the robot builder) follow day routines; the train runs the loop and stops at every station, including the ones the child builds near the track; cows, sheep and hens wander; day and night pass every 20 minutes.
- **Requests that need what the child is learning** (*Lieux* → gold bubbles): Bao needs 2 apples on the train; Juno needs 3 wagons; Mira's book needs a word read; tables for a party; compare two piles; left/right. They come from the knowledge model, never more than 3 at a time, never the same twice the same day.
- **Places to grow** (*Lieux*): 8 experiences (farm, railway, market, library, workshop, home, nature, dinosaur park), each with goals checked against the world itself.

## 2. Five longevity engines — what is actually built
| Engine | Idea kept | In code | Not yet |
|---|---|---|---|
| Experience registry | Many "places to play" in one world | `experiences.ts`: 8 experiences, goals as world predicates, next goal | New experiences delivered as data packs |
| Seeded chunks & building | Infinite, stable, versioned world | `terrain.ts`: seed per learner (FNV of id), `GEN_VERSION` kept in the save so a new generator never reshapes an old world; `state.ts`: place/remove/gather | Digging/terraforming; voxel editing |
| Living simulation | The world moves without you | `sim.ts`: NPC routines, train with stops, animals, day/night — all pure functions of time, so nothing needs to "run" while away | Production chains between buildings |
| Continuity & no guilt | Come back, everything waits | Collect capped, nothing decays, no streak, no timers that punish | Seasons, letters from villagers |
| Adaptive short sessions | 2-minute wins, lesson one tap away | Requests from BKT; *Leçon* button; the 2D island kept one tap away | Session-length tuning from the pilot |

No mechanic, name, character or asset is taken from the games that inspired the engines.

## 3. The bridge between world and brain (`src/core/world3d/bridge.ts`, `BRIDGE_VERSION = 1`)
World → brain: `WORLD_EVENT_OCCURRED`, `OBJECT_PLACED`, `PROJECT_CREATED`, `NPC_INTERACTION`, `LESSON_REQUESTED`, `CHILD_ANSWER_RECEIVED`, `WORLD_SAVED`.
Brain → world: `LEARNING_OPPORTUNITY_DETECTED`, `ASSESSMENT_VALIDATED`, `MASTERY_UPDATED`, `REVIEW_SCHEDULED`, `OPEN_LESSON`.

**Rule: the world can never set mastery.** Only `CHILD_ANSWER_RECEIVED` can change memory, and only after the brain checks the answer itself (`checkOpportunity`, deterministic). Up to 3 tries; a wrong try before the third records nothing; the third wrong one ends as "not yet" and costs nothing in the world. Placing, building, talking, saving are never evidence of knowledge (unit-tested: every other message leaves memory byte-identical).

Honest status: the screen sends `CHILD_ANSWER_RECEIVED` today; the other world→brain messages are typed and handled (as no-ops for memory) but not yet emitted by the screen — they are the contract a future renderer (Godot) will speak.

## 4. Evidence ladder for parents
`introduced → practised → with help → autonomous → mastery estimate → retained (≥ 7 days apart, new in v0.13) → used in a new situation`. "Retained" counts only independent correct observations spread over at least `RETENTION_DAYS = 7`. A world request answered right on the first try is an independent observation tagged `world`, so a lesson skill used in the village climbs to "used in a new situation".

## 5. Performance budgets (targets, not yet measured on device)
| Budget | Target | How the slice keeps it | Verified? |
|---|---|---|---|
| Frame rate | ≥ 30 FPS on a 2020 mid-range Android | flat shading, no textures, instanced props (one draw per part kind), 5×5 chunks around the camera, fog hides the edge | **Web only** (headless Chromium renders; FPS not measured). Device: **not verified** |
| Draw calls | < 150 | instancing; terrain = 1 mesh per chunk | counted by design, not profiled |
| Triangles | < 150 k | 17² vertices per chunk, low-poly models | by design |
| Memory | < 300 MB app total | no texture assets at all | not measured |
| Save size | < 64 KB per child | only the child's changes are saved (placed, removed keys, bag) — the world is regenerated from the seed | unit-tested shape; size not capped yet |
| Battery | 15-min session without heat | no physics, no post-processing; shadows on one light | not measured |

Device measurements are a blocker listed in `TESTING_NATIVE.md` (no emulator or device in this environment).

## 6. Cost control
Everything in the 3D world runs on the device: generation, simulation, requests, checks, Speak & Build levels 1–2, voice lines (system TTS). Paid AI would only be used for Speak & Build level 3 and is **not wired** in this slice, so 100 % of 3D-world interactions are free of paid AI today (target ≥ 95 %).

## 7. Offline
The world needs no network. Saved with the learner's encrypted record (`memory.world3d`). The e2e test reloads and finds wood, projects and buildings kept.

## 8. Fallbacks
No WebGL (old browser, some emulators) → an honest message and the 2D island (`/world`). The 2D island stays on Home ("Mon île").

## 9. Files
`src/core/world3d/` (pure TS, 28 unit tests), `src/ui/world3d/` (renderer), `src/app/world3d.tsx` (screen), `e2e/world3d.spec.ts`, screenshots 80–83.
