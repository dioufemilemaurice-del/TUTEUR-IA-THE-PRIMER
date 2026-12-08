# Progress

## 2026-12-08 — phase 18: a world that grows with you (v0.13.0, build 17)
**Done**
- 3D world core, pure TypeScript (`src/core/world3d/`): seeded, versioned chunked terrain with 7 biomes and a river; 32 original buildable objects with needs, skills and unlocks; build/gather/collect/remove with clear refusals; villagers, train and animals as functions of time; 8 places with goals; Speak & Build plans laid out on real tiles (D-087).
- Versioned world ↔ brain bridge; the world can never set mastery (D-088).
- New "retained" rung on the parent evidence ladder (≥ 7 days apart, D-089).
- Renderer on three.js / react-three-fiber / expo-gl (D-086): low-poly primitives only, no asset files (D-090); fallback to the 2D island without WebGL; Home opens the 3D village, "Mon île" keeps the 2D world (D-091). Screenshots 80–83.
- Technology selection with Godot evaluated and deferred for concrete, listed reasons (`docs/TECH_SELECTION.md`); `docs/WORLD_3D.md` (engines, bridge, budgets, cost, offline).
- Game design: five loops and three reference children; pilot protocol: seven family questions, crossover comparison, delayed assessment at week 6.
- Repository audit with real counts (`docs/REPOSITORY_AUDIT.md`).
- Tests: 304 unit tests (28 for the 3D world); `e2e/world3d.spec.ts` (build, gather, idea ghosts, a request checked by the brain, kept after reload). Full Playwright run on the web export: 12/12 passed (8.3 min). The single-file demo was also checked: the 3D village renders under the demo's strict content policy, with no page error.

- Android release APK built locally: `apercu/LEON-v0.13.0-build17-android.apk` (versionCode 17, 0.13.0, 43.1 MB, +2.2 MB over build 16 for three.js and `libexpo-gl.so`); permissions identical to build 16 (aapt2 diff). Built, not run on a device.
- Demo republished with the 3D village.

**Not verified (needs a device, access or people)**
- Native rendering through expo-gl, FPS ≥ 30, heat and battery on a real phone (no emulator or device in this environment).
- Godot spike: LibGodot prebuilts are on GitHub releases, unreachable here.
- Licence pages of Godot, Kenney, Quaternius, Poly Haven could not be read (blocked hosts); nothing from them is used.
- Speak & Build level 3 (optional AI) is not wired in the 3D world.
- Pilot with real families (conditions in `PILOT_PROTOCOL.md` §1 first).

## 2026-12-05 — phase 17: the world of the directive (v0.12.0)
**Done**
- Nine territories with their own ground, friends, supplies and stations; "Learn here" from each (D-080). Screenshots 64–71.
- Village of Sounds orders (read the word, pick the thing), Forest of Numbers skip-count piles, make-ten frame and doubles.
- Adventure chapters with a real ending, trophy and next chapter (D-081, `/adventure`, screenshot 72).
- Illustrated world book with the child's own drawings; theme-chosen big project and book title (D-082).
- Leon's pose reacts to what happens in the world (wave, cheer, think, comfort).
- Parent exports of the world (book, picture, projects), gated and local; 30-day report with world facts (D-083, screenshots 73–74).
- First creation in onboarding (D-084, screenshot 11a2).
- Subscription lifecycle: late purchases, daily store check, 3-day offline grace, honest states (D-085).
- Tests: 276 unit tests; `e2e/world.spec.ts` and the reference scenario extended.

**Still to do (needs money or people)**
- Store sandbox testing of purchase, renewal, grace and refund with real test accounts (Apple/Google developer accounts).
- Pilot with real children (chapter length, mission difficulty) — `docs/PILOT_PROTOCOL.md`.
- Legal review of the privacy policy and store data forms.
- Native device testing of the world screen on low-end Android.

## 2026-12-05 — phase 16: a world worth returning to (v0.11.0)
**Done**
- Living world: garden, workshop, library, harbour; free play (plant, water, harvest, craft, carry, travel, write signs, shelve books); growth by day, never decay (D-073, `docs/WORLD_ENGINE.md`).
- Three modes from Home: « Continuer mon aventure », « Mon monde », « J'ai une idée ! » (`docs/GAME_DESIGN.md`).
- Knowledge → action: friends' missions from the knowledge model, deterministic checks, world evidence back into BKT; parent evidence ladder (D-074, D-075, `docs/KNOWLEDGE_TO_ACTION.md`).
- Interests chosen by the child (or skipped), removable by parents (D-076).
- Speak & Build on the device, honest when it does not know (D-077, `docs/SPEAK_AND_BUILD.md`); a book about my world.
- The app now sends the family device token to the gateway (stories, natural voice, cloud reading, explanations, purchase verification), so the Cost Control Engine can apply plan allowances.
- Art bible and pipeline evaluation (`docs/ART_BIBLE.md`), licence register (`docs/LICENSES.md`).
- Tests: `tests/core/world.test.ts` (25); `e2e/world.spec.ts` plays the slice in airplane mode, asserts no request leaves the device, reloads and finds the world kept.

**Still to do**
- Families without family sync have no device token: their connected calls count as the free plan (paid AI off).
- Test with real children (pilot protocol) before tuning missions and project sizes.
- Native device testing of the world screen (gestures, performance on low-end Android).
- On the web, each screen must be opened once online before airplane mode (native apps carry all code).

## 2026-12-05 — gateway cost control and finance model
**Done**
- Cost Control Engine `server/src/costs.ts` wired into every paid call (explain, story, TTS, assessment): price table with cited, rounded-up estimates (`LEON_PRICES_JSON`), estimate before each call, atomic reserve → commit actual usage / release, reconciliation log, global / provider / plan / account monthly caps (fail closed), concurrency and rate per account, in-flight dedupe, TTS-only cache, retry and context caps, model routing, kill switches, 50/80/100 % alerts, `GET /v1/admin/costs` + `POST /v1/admin/costs/kill` behind `ADMIN_TOKEN`, counters persisted like accounts (D-071, `docs/COST_CONTROL.md`).
- Blocked calls answer `{fallback: <reason>}`; the app keeps its local behaviour; nothing is shown to the child.
- Finance model `server/src/finance.ts` + `server/finance-report.ts` (`cd server && npm run finance`) → `docs/FINANCE_MODEL.md` (D-072).
- Tests: `server/costs.test.ts`, `server/finance.test.ts`.

**Still to do**
- ~~The app must send the family device token~~ done in phase 16.
- A shared counter before running more than one gateway instance.
- Contracted prices from the publisher.

## 2026-12-05 — phase 15: what the other apps had and LEON did not (v0.10.0)
**Done** (the 12 code-doable points of the competitor review)
1. Reading fluency (words per minute, accuracy, trend) in the parent space (D-059).
2. Questions answered aloud after a book, with picture choices as fallback (D-061).
3. Placement by reading words aloud, or judged by a grown-up (D-060).
4. Books made with the child, decodable, on the device, not AI (D-068).
5. Spelling programme by phonics unit + Dolch / frequent words, and sentence building (D-062).
6. Maths to CM2 / grade 5: 14 new skills (D-063).
7. Five new levelled games (5 levels each) (D-064).
8. Memory pairs for two players (D-065).
9. Drawing and colouring, with the child’s voice on a drawing (D-066, D-067).
10. Printable certificates from recorded achievements (D-069).
11. Teacher suggestions with level filter on the teacher page; “From your class” in the app (D-070).
12. Read-aloud recordings a parent can listen to later, on the device only, opt-in, 30 days (D-067).
- Open content integrated: Dolch sight-word lists (public domain). Not integrated: Dubois-Buyse and Manulex (licence unclear), UFLI (forbidden).
- Tests: 6 new unit test files and a gateway test; new e2e `e2e/new-activities.spec.ts`. Privacy policy draft-5.

**Still needs money or people**: unchanged (`docs/NEEDS_PEOPLE_OR_MONEY.md`); in addition, a reading specialist should review the fluency wording and the French/Spanish/Portuguese frequent-word lists.

## 2026-12-04 — phase 14: every code-fixable weak point (v0.9.2)
**Done**
- Onboarding: 11 screens (source question removed), hello bubbles instead of flags, readable first plan (“the sounds **o, u, r** — first words: …”) (D-056).
- One error boundary per screen; the problem log names the real screen (D-056).
- Offline pictures capped at 30 books and 150 MB, with size and “free this space” in the parent space (D-056).
- Records on the web are encrypted too, with a non-extractable browser key (D-057); e2e checks that nothing is readable at rest.
- 258 picture descriptions translated for the Book Dash adaptations (es, pt, fr), screened (D-058).
- Native e2e flows for Maestro (`.maestro/`, `docs/TESTING_NATIVE.md`) (D-058).
- `docs/NEEDS_PEOPLE_OR_MONEY.md` now lists only what costs money.

**Still needs money**: everything in `docs/NEEDS_PEOPLE_OR_MONEY.md` (voices, children's speech scoring, gateway hosting, AI key, store accounts, legal review, specialists, illustrator/animator, translators, device lab, pilot, editor).

## 2026-12-04 — phase 13: robustness (v0.9.1)
**Done**
- Friendly error page instead of a blank screen, with an on-device problem log in the parent space (D-054); checked by forcing a crash in a throw-away route.
- First results no longer say “0 out of 0” when the child stopped before answering.
- Library books keep their pictures on the phone (last 30 books) and work offline after the first reading (D-055).
- Privacy policy updated for both.

## 2026-12-04 — phase 12: content where the others get it, encryption, receipts (v0.9.0)
**Done**
- **Books** (D-051): Storybooks Canada human translations (es/fr/pt), Book Dash (30 English, 2 French originals, every page illustrated, picture descriptions read by screen readers), LEON adaptations of Book Dash books into Spanish (22), Portuguese (22) and French (20). Shared-reading shelf ≈ 780 books: en 483, fr 137, es 76 (was 47), pt 86 (was 64).
- **Encrypted storage on phones** (D-052): AES-256-GCM per record, device key in Keychain/Keystore, migration of old plain records, Android backup off.
- **Receipt verification** (D-053): gateway `/v1/purchases/verify` for App Store and Google Play, used by the app on purchase and restore when a gateway is set.
- Privacy policy, safety gaps, release checklist and NEEDS updated.

**Still needs people or money**: StoryWeaver account / API key; native-speaker review of the adaptations; Apple root certificates, App Apple ID and Play service account on a deployed gateway; plus the earlier list.

## 2026-12-04 — phase 11: Duolingo-style start and LEON Plus (v0.8.0)
**Done**
- **New start** (D-050): welcome with "Get started" / "I already have a family account"; a 12-step setup where Leon asks one question per screen (language, how you heard, why, gate, privacy, child, level, first subject, daily goal, personalised path, reminder, hand-off); "just starting" skips placement; after the first lesson the child hands the phone back and the grown-up sees honest first results and where progress is kept.
- **Join a family** from the welcome screen (6-digit code + family secret, encrypted progress pulled to the new phone).
- **LEON Plus** (D-049): free vs Plus split (learning always free), store purchases through expo-iap (StoreKit 2 / Play Billing), paywall with store prices, trial timeline only when the store offers one, trial reminder, restore, manage, terms; parent-space subscription section; Plus features gated (library levels 2–4, printables, extra profiles, family sync, connected voice/scoring/AI stories) with price-free locks on child screens; labelled demo unlock on the web.
- **Tests**: commerce core unit tests; e2e rewritten for the new onboarding (shared helpers), first-steps and paywall in the reference scenario, paywall + demo unlock in the library test, axe audit extended to every setup step, first steps and the paywall.
- **Spanish picture books**: 24 more LEON adaptations of CC BY African Storybook titles (23 → 47 in Spanish), same pages and pictures, flagged “adaptation, review pending”.
- Store documents updated for purchases (compliance checklist, data safety, privacy policy).

**Still needs people or money**: store products and prices in App Store Connect / Play Console, receipt verification on the hosted gateway, legal review of the subscription terms (NEEDS_PEOPLE_OR_MONEY #14), plus the earlier list.

## 2026-12-04 — phase 10: content at scale, voice, children's speech, gaps (v0.7.0)
**Done**
- **Open library** (“We read together”): 649 openly licensed picture books (en 463, fr 107, es 23, pt 56) from African Storybook, Pratham Books / Global ASP and the Global Digital Library, CC BY only, deduplicated, safety-screened, 4 levels with a suggested level, credits page, sentence-highlighted read-to-me, co-reading prompts for the grown-up, pictures fetched on demand (parent switch) (D-041).
- **Generated decodable books**: 2 960 (en 1 360, fr 560, es 480, pt 560), every word checked against the unit, shown as “Little books to practise” and used as story of the day (D-042).
- **Voice pipeline**: build-time ElevenLabs rendering with QA sheets per language, bundled-clip player, gateway `/v1/tts` for book pages, device voice fallback (D-043). *Blocked*: no ElevenLabs key or licensed voice ids yet (the credential form was closed without a key).
- **Children's read-aloud**: research (docs/SPEECH.md); optional cloud pronunciation assessment via the gateway (`/v1/assess`, Azure), deterministic recall-tuned scoring, separate parent switch, off by default (D-044).
- **Maths to grade 2**: add/subtract within 100, 2-digit addition, equal groups (D-045).
- **Printables**: tracing, word cards, mini-books; web printing from a sandboxed frame (D-046).
- **Teacher dashboard** at `/teacher` on the gateway, removing a child, persisted accounts (D-047).
- **Accessibility**: axe audit e2e on 9 screens, fixes to roles, names and labels (D-048).
- **Docs**: STANDARDS (CCSS, French cycle 2, LOMLOE, BNCC), REVIEW_PACKETS, NEEDS_PEOPLE_OR_MONEY; privacy policy draft-3, store forms and mic text updated.

**Still needs people or money**: see `docs/NEEDS_PEOPLE_OR_MONEY.md` (ElevenLabs voices, Azure Speech + DPA, hosting, legal review, specialists, illustrator, Spanish books, device QA, pilot).

## 2026-12-04 — phase 9: engagement backlog (v0.6.0)
**Done**
- Optional "play" step in Today with Leon (trace today's letter / today's game), opened directly; games, songs and tracing now emit activity events (D-037).
- Lesson length adapts to recent early stops (3 ↔ 5 questions); chapter medals from real mastery in journey, recap and parent space (D-038).
- Parent-opt-in daily reminder (local notification, off by default, guilt-free wording tested) (D-039).
- Pilot kit: parent survey, aggregated name-free summary, `docs/PILOT_PROTOCOL.md` (not started: needs legal review and consent) (D-040).
- Privacy policy updated (reminder).

**Still needs people or money**: pilot families + legal review; Rive character by a motion designer (👤 paid); recorded voices (👤 paid).

## 2026-12-04 — phase 8: daily engagement (v0.5.0)
**Done**
- "Today with Leon" on the home screen: warm-up (spaced review) → reading → numbers, + book of the day; one button starts the next step; the lesson end chains to the next step (D-032).
- Garden instead of a streak: a flower per learning day, never lost; parent-set weekly aim (D-033). Welcome back after a break without guilt; Leon's poke lines (facts, jokes) never repeat back to back.
- Answer banner + "N in a row" + success haptics; lesson end with "what you can do now", on-your-own count, sparks and today's path; day-complete sparkle (off with reduced motion) (D-034).
- Journey in chapters with "You are here", a status legend and tap-to-practise (D-035).
- Parent space: what the child can do, what needs practice, next goals, rhythm, on-device usage numbers with delete (D-036).
- On-device analytics events (open, onboarding, activity start/done/abandon, daily complete, story read).
- Tests: engagement core (ritual, review plan, garden, can-do, Leon states, metrics, journey); e2e daily-ritual scenario with screenshots 30–35; before/after screenshots in `docs/screenshots/before/`.
- See `docs/ENGAGEMENT.md` for the audit, sources, architecture, limits and backlog.

**Not done (see ENGAGEMENT.md backlog)**: reminders/notifications, a Rive character state machine, games/songs/tracing in the activity metrics, real retention data (needs a consented pilot).

## 2026-12-04 — phase 7: parity with the reference apps
**Done**
- Grown-up listening mode for read-aloud words (parent setting).
- Sand Beach on the island: trace every letter of the 4 alphabets (accents included) and 0–9; "show me" demo; tested shapes and check.
- Games: "What comes next?" (patterns) and "Shape hunt".
- Stories: "I'll read" listens to a whole page (only with voice consent) and highlights heard words; comprehension counted in the story's language; feedback localized.
- 14 new original illustrations (cat, dog, frog, bird, snail, boat, horse, cake, train, flower, crown, mouse, turtle, hat) placed on 137 story pages.
- Daily lesson time (off / 10 / 15 / 20 / 30 min) with a kind rest card; +10 min behind the gate.
- Honesty fix: demo greeting no longer says "AI teacher".
- Privacy policy updated (page reading, grown-up mode, tracing not recorded).

## 2026-12-04 — phase 6: more maths, 24 more stories
**Done**
- Maths: 6 new skills (17 in v2): doubles to 10, make 10, share in two, count by twos, count by fives, take away within 20. Each has a generator (unlimited items), titles in 4 languages, existing explanation strategies only, and a parent tip for doubles/halves/make 10.
- Stories v4 (`src/core/curriculum/stories-v4.ts`): 24 new decodable books (EN 5, FR 7, ES 6, PT 6), under the same strict grapheme and heart-word checks as v3. Library: 71 books (EN 25, FR 18, ES 14, PT 14).
- Checks: tsc, lint, 90 unit + 17 gateway tests, 4/4 E2E.

**Next**: reading specialists and native speakers review the new stories (👤 paid); illustrations per story (Higgsfield, 👤 paid).

## 2026-12-04 — phase 5: many more stories and words
**Done**
- **33 new decodable stories**: 13 EN, 8 FR, 6 ES, 6 PT. The library now has 47 (20 EN, 11 FR, 8 ES, 8 PT), each with a comprehension question.
- **Book 2 of the island story**: 8 new chapters in 4 languages (the Isle of Echoes: the boat, the reading wind, the fog, the Echolings, the first new word). That makes 18 chapters.
- **Practice words: about 480 → 768.** Every unit in every language has 4–10 more words.
- **Stricter checks** (D-028): words and v3 stories are checked grapheme by grapheme. This found and fixed "canon"; two words I first wrote ("fini", "cheminée") were refused and replaced. Test-of-the-test: a story with "sheep" too early is refused.
- The library shelf stays short: readable books first, then the next 4.
- Checks: 90/90 unit + server tests, 4/4 E2E, typecheck and lint clean.

**Waiting on 👤:** review of the new stories and words by reading teachers in each language. Pictures are still the 18 drawn in code, reused across stories.

## 2026-12-04 — phase 4: parent space in four languages, Wolof plan
**Done**
- **Parent space in EN/FR/ES/PT** with a language picker (D-027): every section, button, message, status and plan. A test checks that nothing is missing.
- The default child name follows the language.
- **Wolof**: a draft letter inventory and a plan (`docs/WOLOF.md`) listing what the expert, voice recordings and families must provide. It is not taught, and a test keeps it out of the app.
- Checks: 85/85 unit + server tests, 4/4 E2E (the Spanish scenario now opens the parent space in Spanish and switches it to Portuguese; screenshot 26), typecheck and lint clean.

**Waiting on 👤:** native-speaker review of the ES/PT text; a Wolof reading expert; recorded Wolof voices.

## 2026-12-04 — phase 3: songs and a new game
**Done**
- **The Stage** (`/songs`, opened from the island): 3 songs in 4 languages — the sound song (built from the letters this child has met), fireflies counting to ten and back, goodnight island. Leon chants each line over an original synthesised tune, and the line lights up. Music follows the parent's sound setting (D-026).
- **Stepping stones**: a new maths game (find the missing stone, numbers up to 20). No score, no timer.
- Checks: 82/82 unit + server tests, 4/4 E2E (Spanish scenario now plays stepping stones and a song; screenshots 24–25), typecheck and lint clean.

**Waiting on 👤:** sung versions (composer + singer). The loops have been checked by tests (level, seamless loop), not yet by a human ear.

## 2026-12-04 — phase 2b: AI stories in the app, classes, teacher space
**Done**
- **"A new story" in the library** (connected mode): the child picks a theme picture; LEON sends only the reading unit and the theme. The story is checked again on the device and labelled "Written with AI · checked by LEON". If it fails, the child is told kindly and goes back to the shelf (D-025).
- **Classes**: a parent joins a class with an alias and shares four counts when they choose. A **teacher space** creates a class and shows aliases + counts. A parent can **delete the family** from the server.
- Privacy policy (in app + store copies) and data-safety notes updated for stories, sync and classes.
- New E2E: a stand-in gateway returns one decodable and one undecodable story; only the first is shown (screenshot 23). Checks: 77/77 unit + server tests, 4/4 E2E, typecheck and lint clean.

## 2026-12-04 — phase 2: parent space v2, families, schools, AI stories (gateway)
**Done**
- **Weekly report** at the top of the parent space (`src/core/parent/weekly.ts`): lessons, minutes, answers, what started, what was mastered, which explanations helped, what comes next, and 1–3 home activities in the child's language. Built only from recorded episodes; with no data it says so.
- **Family & devices**: create a family, add a device with a 6-digit code, send/receive progress. Sync is end-to-end encrypted; the gateway only stores ciphertext (D-023).
- **Schools (gateway)**: a teacher creates a class code; a family can share an alias + four counts only.
- **AI decodable stories (gateway)**: `/v1/story` asks the model for a story on a fixed theme, then checks every word against what the child has been taught; it retries with precise feedback and gives up honestly after 3 tries.
- **Plans** shown to parents (D-024); no purchase is wired.
- Checks: 73/73 unit + server tests, 3/3 E2E, typecheck and lint clean.

**Blocked on the publisher (💳):** hosting + database for accounts, an API key in the gateway's secrets, store accounts for subscriptions.

## 2026-12-04 — phase 1: Leon's Island, sparks, house, mini-games
**Done**
- **The island** (`/island`, new tab), with 8 places drawn in code:
  - house, Village of Sounds, Number Forest, Library Tree, workshop, stage, harbour, Lighthouse of Words;
  - a place opens after a number of finished lessons; tapping a closed one makes Leon say how many lessons are left, kindly.
- **The story**: 10 original chapters in 4 languages (the Great Hush, the Letterlings, the Chiffrons…), read aloud by Leon, opened by finished lessons (D-022).
- **Sparks and Leon's house** (`/house`): 10 decorations bought with sparks and kept forever. Sparks are earned by effort and never sold.
- **3 mini-games** (`/games`): pop the sound, firefly count, build the word. They only use letters the child has met, have no score, timer or lives, and don't affect mastery.
- Checks: 64/64 unit tests, 3/3 E2E (the Spanish scenario now visits the island, a chapter, the house and a game), typecheck and lint clean.

**Waiting on art (👤 Higgsfield):** the map, places, decorations and the Lettrins/Chiffrons are drawn in code as placeholders; each one is a single component to swap.


## 2026-12-04 — phase 1: a lot more to learn, in four languages
**Done**
- **Reading programmes v2** (D-020), with original sequences and every word checked by a test:
  - **English**: 18 new units after m-a-s-t-p-i-n: c o d, g h u, b e f r, l k ck, j w v x, y z qu, double letters, sh, ch/tch, th, wh/ng/nk, blends, ee/ea, ai/ay, oa/ow, oo, ar/or, er/ir/ur. About 250 words and 4 groups of heart words.
  - **French**: 11 new units (o u r … ai gn ph qu, including ou on an en in oi au eau), with 3 groups of mots outils.
  - **Spanish (new, beta)**: 10 units, from the vowels to ñ, ll, ch, rr, qu, z, y.
  - **Brazilian Portuguese (new, beta)**: 10 units, from the vowels to ch, lh, nh, ão, ã, ss, rr, qu.
  - In total: about 480 decodable words and about 200 new skills.
- **Maths to 100**: 11 new skills:
  - count to 10;
  - compare to 10 and to 100;
  - what comes next / before;
  - take away within 5 and within 10;
  - add within 20;
  - count by tens;
  - tens and ones;
  - add tens.
  - Practice is generated, so it never runs out.
- **New explanations**: take-away, number path, letter-by-letter spelling for heart words. Every explanation is now spoken in the child's language; maths explanations were English-only before.
- **New exercise types for every language**:
  - "hear the sound, find the letters";
  - "read this word" aloud, with "find the word from its sounds" as the touch fallback;
  - heart words: the word is spoken but hidden from the subtitle.
- **11 new decodable stories**: 5 EN, 2 FR, 2 ES, 2 PT.
- **Spanish and Portuguese in the child's world**: Leon's lines, praise, recall, the parental gate, the studio and the UI strings. Setup offers 4 languages and announces Wolof honestly (D-021).
- Checks: 58/58 unit tests (12 new), 3/3 E2E (Spanish scenario new), typecheck and lint clean.

**Still to do (bible targets):** 60 books per language (16 so far), Portuguese/Spanish/French specialist review, recorded phoneme audio.


## 2026-12-04 — phase 1 of the product bible: sounds
**Done**
- **The product bible** ("LEON — Bible produit v1", a Claude Doc) covers the world, characters, rewards, music, learning modes, AI, content, languages, parents, accounts and schools, the business model, simplicity and the build plan.
- **Original sound kit** (D-019): 10 synthesised sounds (tap, pop, chime, try-again, sparkle, spark, fanfare, page, whoosh, count), 256 KB in total. They are wired in:
  - every button gives a tap;
  - lessons give a chime when the child is right, two soft notes on a first miss, a tick per counted object, a pop when objects appear and a page turn for stories;
  - a fanfare plays at the end, then a sparkle with the sticker.
  - The parent's sound switch mutes everything.
- Checks: 46/46 unit tests (3 new), 2/2 E2E, typecheck and lint clean.
- Not yet heard on a real phone (no device here).


## 2026-12-04 — store readiness (version 0.2.0, build 2)
**Done**
- **Original LEON icons and splash**, drawn from the real Leon SVG: iOS icon, Android adaptive foreground, background and monochrome layers, favicon. The Expo template images were removed.
- **Read-aloud on phones:** expo-speech-recognition, **on-device only** (D-017). The expected word is used as a hint; uncertain results still never count against the child.
- **Sticker album** (D-016): Leon gives a sticker after every finished lesson. The album is in the Library. There are no streaks and nothing can be lost.
- **Privacy policy in the app** (EN/FR, Parent space and the setup privacy step). Store copies are in `store/`, kept identical by a test.
- **Parental gate speaks** for pre-readers: a speaker button, and the line is spoken on arrival in the parent space.
- **Config for the stores:**
  - version 0.2.0, iOS buildNumber 2, Android versionCode 2;
  - privacy manifest;
  - blocked permissions: SYSTEM_ALERT_WINDOW, AD_ID, location, storage;
  - 7 unused template packages removed.
- **`store/`** holds the submission pack: FR/EN listings, Data safety and App Privacy answers, the Kids Category and Families checklist, and the screenshot plan.
- Help text no longer calls the demo engine "AI".
- Checks: 43/43 unit tests, 2/2 E2E, typecheck and lint clean.

**Blocked on the publisher (👤):** developer accounts, legal review and the policy URL, the Play closed test (12 testers × 14 days), testing on a real device.

## 2026-12-03 — v0.2.0 (look and feel)
**Done**
- Leon redrawn with chibi proportions: big head, rounded body, hands, shoes, ground shadow. New wave pose. Options grew to 8 skins, 9 hair colours, 8 hair styles, 6 outfits × 8 colours, 8 extras, 8 hats and 4 eye styles.
- **The child builds their own Leon** in a picture-only studio (`/studio`). It has drawn category tabs, live mini-Leon thumbnails, a hop with a sparkle burst, a selection haptic, occasional spoken cheers, voice previews and a "Surprise me" die. Parents reopen it from the parent space.
- **New grown-up onboarding**:
  - 3 animated, skippable intro slides (Leon waving, letter tiles blending, safety shield) with an EN/FR toggle.
  - An animated progress bar and the parental gate in a card.
  - The privacy summary as icon rows, with two toggles and the full details one tap away. The draft-notice and real-child-data warning are kept.
  - Illustrated cards for age, language and goal.
  - A hand-off screen, then the studio, then the warm-up game.
- Motion pass after Emil Kowalski's Expo rules: one set of tokens (`src/ui/motion.tsx`), `Squish` at 0.97, `Gesture.Pan` instead of PanResponder, `.get()`/`.set()` everywhere, springs written as `{duration, dampingRatio}`, and reduced motion respected.
- Scenery: a cottage with door and chimney, trees and flowers. The welcome no longer calls the demo "an AI teacher".
- Android APK compiled locally (debug-signed, arm64), not yet tested on a device. Phone-frame video of a real run: `apercu/leon-sur-telephone.mp4`.
- E2E updated for the new flow; 2/2 pass. 37/37 unit tests pass; typecheck and lint are clean.

**Next** (unchanged from v0.1, below)

## 2026-12-03 — v0.1.0
**Done**
- Pure-TS core: curriculum (24 skills EN/FR/math), BKT with the three LEON rules, canvas action contract v1.0.0, agent session with the per-item ladder, providers with validation and fallback, memory schema v2 with provenance, migration (refuses newer versions), export and delete.
- App: welcome, parent gate, consent, child profile, teacher customiser, goal, placement, golden reading and golden math, home with data-based recall, journey, library (3 decodable stories), parent space, customise.
- Original SVG teacher with eight poses, breathing, blinking and lip-flap. 18 original illustrations.
- Gateway (`server/`): the official Anthropic SDK, structured output, strict validation, safety screening, answer-leak guard, rate limit, CORS, body cap. Tested with fakes.
- Tests: 37 unit/gateway, 2 E2E (reference scenario + French). Lint clean.
- `eas.json` (development/preview/production), CI workflow, manual EAS workflow.
- Private web demo published as a claude.ai artifact.
- Full docs set and `.claude/skills/leon-*`.

**Next**
1. First EAS Android build (needs `EXPO_TOKEN`).
2. Deploy the gateway with a real key; run the AI evaluations.
3. Native speech recognition in a dev build.
4. Recorded phoneme audio.
5. Encrypted on-device storage; accessibility audit.
6. Legal review → verifiable parental consent → then, and only then, tests with real families.
