# World engine (v0.12)

The child's world in "Mon monde": nine territories — garden, workshop, library, harbour, house, Village of Sounds, Forest of Numbers, stage and beach (D-080). It is a small rule engine in pure TypeScript (`src/core/world/`). It runs entirely on the device, needs no network, and is covered by `tests/core/world.test.ts`.

## Model
- **Catalogue** (`catalog.ts`). About 34 kinds of thing, each with:
  - names in en/fr/es/pt and an original sprite;
  - traits: plantable, growable, harvestable, container, vehicle, craftable, writable, readable, giftable;
  - for some kinds, growth stages, a crop and a capacity.
  - Recipes: wood → bench / fence / birdhouse / crate / tower / flag / wheel; 4 wood + 2 wheels → cart; 3 apples → jam; 3 flowers → bouquet; rocket parts + star → rocket; and more.
  - Free, unlimited supplies per zone: seeds, a basket, a sign, a dinosaur, an egg, a star, a shell.
- **Stations.** A recipe is offered only in a zone where its station stands (workbench, stall, oven). The stage gives a `show`; the craft log records the recipe id, so adventures can count what was made where.
- **Adventures** (`adventures.ts`, D-081). `world.adventures` holds `{id, startedAt, doneAt?, keepsakeId?}`; each step is decided from log and mission evidence recorded after `startedAt`; `settleAdventure` gives a trophy to the house when the last step is done.
- **Zones.** 9 zones with 12 slots each, on a 4×3 isometric board.
- **Entities.** `{id, kind, zone, slot | null, in?, stage?, wateredOn?, harvestedOn?, label?, storyId?, by, at}`.
  - `in` is `'basket'` or the id of a container.
  - `by` records who made it: the child, Leon, a friend or the starter world.
- **WorldState.** `{v, seq, entities, lastDay, discovered, log (last 120), projects, done (missions)}`.
  - Limits: 400 entities, a basket of 12, and each container's own capacity.

## Actions → events (`engine.ts`)
`act(world, action, now)` is the only way to change the world.
- **Result.** It returns either `{ok, world, events}` or a typed refusal.
- **Actions:**
  - take-supply, plant, water, harvest, pick
  - place, move, put, take-out, travel
  - craft, write, shelve, add-book, remove
- **Refusals:**
  - basket-full, not-in-basket, slot-taken
  - wrong-place, not-ready, already-today
  - too-full, missing-ingredients, no-workbench
  - cannot, world-full, bad-text
- **Refusals are explained, never punished.** Each refusal has a kind line (`lines.ts`) that says what to do instead.
- **Time is gentle.** `openWorld` runs once per calendar day:
  - every growing plant grows one stage (watering is optional and only speeds nothing up);
  - nothing wilts or dies, and nothing is taken away while the child is gone.
- **Signs** accept up to 3 words, letters only, 24 characters at most. The words are chosen from tiles the child can decode (`knowledge.ts`), so free text never reaches the world.

## Persistence and migration
- **Where it lives.** The world is an optional field `LearnerMemory.world`. Because the field is optional, adding it needed no bump of `MEMORY_SCHEMA_VERSION`, and older records load unchanged.
- **Security and sync.** The world travels with the learner record, so it gets the same protection:
  - encryption at rest (D-052, D-057);
  - family sync;
  - export and "erase everything".
- **Repair.** The world has its own version (`WORLD_VERSION = 1`). `repairWorld` runs at every load:
  - it drops unknown kinds, items in a container that no longer exists, out-of-range slots and duplicate slots;
  - it caps the log;
  - a corrupt world becomes the starter world. Nothing is guessed.
- **Saving.** After every action the screen saves the learner, and the e2e test reloads the page and finds the world unchanged.
- **Future versions.** A future `WORLD_VERSION = 2` adds a step in `repairWorld` that upgrades version 1 data.

## Determinism
- **Randomness.** The engine uses no `Math.random`. Missions use a seeded mulberry32 generator, so the same memory, world and day give the same mission.
- **What tests pin.** The test suite checks:
  - same input → same output;
  - the world survives a JSON round trip;
  - capacity rules hold;
  - books are never given away.

## Offline and cost
Every world interaction runs locally, with no request and no AI:
- free play
- missions and their checks
- crafting
- Speak & Build matching (keyword matcher)
- signs
- the world book

The e2e test `e2e/world.spec.ts` plays the whole slice with the network cut and asserts that **no request left the device**.
- **Local share.** Ordinary world interactions are 100 % local by construction, which is above the ≥95 % target.
- **Paid calls.** The paid paths are the existing connected extras only (AI stories, natural voice, cloud reading assessment). They are optional, off for the free plan, and capped by the Cost Control Engine (D-071).
- **Web caveat.** The web export loads each screen's code on its first visit, so the world must be opened once while online. The phone apps carry all code inside the app.
