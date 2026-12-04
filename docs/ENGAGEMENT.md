# Engagement: making children want to come back — for real learning

Mission (2026-12-04): learn from Duolingo's engagement design, do better for 4–7-year-olds, and never trade learning or wellbeing for "time in app". Central metric: **voluntary regularity × real progress**.

## 1. Audit (before v0.5.0)

Screenshots: `docs/screenshots/before/` (11, 12, 15, 17) vs `docs/screenshots/30–35`.

| Area | Before | Gap |
|---|---|---|
| Pedagogy engine | BKT + mastery rule (pKnown + independent correct), spaced review (interval × 2^streak), remediation, interleaved retrieval | Solid. The gaps were in how the child meets it. |
| Home | Recall bubble, Leon, two equal buttons ("Let's read", "Let's count") | No daily path, no clear "what now", no visible accumulation, nothing for "come back tomorrow" |
| Lesson | Leon speaks praise / re-teaches | No immediate visual feedback, no run count, end screen = sticker + "Done": no "what I can do now", no next step |
| Journey | One flat list of up to 80 stones | Reads as a to-do list; no "you are here"; stones not tappable |
| Review | Due skills reached only through the subject's next lesson | No dedicated warm-up of retrieval practice |
| Return after absence | Recall mentions the gap | No easy start |
| Parent | Skill cards (observed vs estimated), weekly report | No concrete "can do", no rhythm, no usage numbers |
| Analytics | None | No way to know activation, completion or return — even locally |

## 2. Duolingo: what is verified vs. what is hypothesis

Verified (public Duolingo sources):
- **Separating the daily goal from the streak** and making the streak easier to keep raised 14-day retention by 3.3% — Duolingo blog, "How we improved the streak" (blog.duolingo.com/improving-the-streak).
- **Streak Wager** raised D7 retention by 14%; **Streak Freeze** adds slack (Duolingo cites UPenn/UCLA research on habit flexibility) — making.duolingo.com articles on streak experiments.
- A **milestone animation** gave +1.7% D7 — same series.
- The **2022 path** puts spaced repetition and practice on the path itself, with a **Practice Hub** for review — blog.duolingo.com/new-duolingo-home-screen-design and the Practice Hub guide.
- Earlier "cracked skill → golden" decay visualisation (2019) made review visible.
- A **session generator** picks exercises per learner (IEEE Spectrum feature on Duolingo's AI).
- Characters (e.g. Lily) are animated with **Rive state machines** authored by creative technologists — rive.app blog on the Lily video call, blog.duolingo.com/world-character-visemes.

Hypotheses / not adopted:
- Freelancer posts about Duolingo internals: unverified, not used.
- Loss-aversion mechanics (streak loss, wagers, leagues, hearts/energy): proven for adults, **rejected** for 4–7-year-olds (non-negotiable 7).

## 3. Design decisions (D-032 → D-036)

1. **Today with Leon** — a 2–3 step daily path built by the curriculum engine: warm-up (retrieval of due/fragile skills) → reading → numbers, + a book of the day. One button, straight into the activity. Lesson end → "Next: …".
2. **Garden, not streak** — one flower per learning day, never lost; parent-set weekly aim; no "you missed".
3. **Feedback** — green/warm banner, "N in a row", success haptic, never red or a buzzer; lesson end states what the child can now do (only from real mastery).
4. **Journey in chapters** — current chapter open, "You are here", tap-to-practise open stones.
5. **On-device analytics** — counted locally, shown to the parent, deletable, never sent.

How LEON goes beyond Duolingo for this age: the path is chosen by real mastery (not engagement optimisation), the reward is a decodable book the child *can* read, Leon remembers what was hard last time and says so, no loss mechanics at all, honest "computer program" self-description in demo mode.

## 4. Architecture

```
src/core/daily/ritual.ts       dailyPlan, storyOfTheDay, garden, daysAway, learningDays
src/core/curriculum/engine.ts  reviewCandidates, planReview (warm-up), planForSkill (journey)
src/core/progress/cando.ts     canDo (concrete statements), lessonSummary
src/core/progress/journey.ts   journeyView (chapters, you-are-here)
src/core/personality/states.ts leonReact: greet / welcome-back / next-step / day-complete / poke / goodbye
src/core/analytics/events.ts   logEvent, metrics (on-device)
src/core/agent/session.ts      Turn.feedback (outcome + streak), data only
src/ui/TodayPath.tsx           TodayPath, GardenRow, StepIcon, openStep
src/state/LeonContext.tsx      track() → household.events
```
All pure core modules are unit-tested (`tests/core/engagement.test.ts`). Leon's character states: the lesson engine drives listen/talk/think/point/encourage/celebrate/oops; `leonReact` covers greeting, welcome back, next step, day complete, poke and goodbye. There is no sad or guilt state.

Motion: existing tokens (`src/ui/motion.tsx`, docs/MOTION_DESIGN.md) — banner and summary rise in (320 ms ease-out), day-complete sparkle (650 ms), all reduced with the parent or system setting.

## 5. Metrics (definitions)

| Metric | Definition |
|---|---|
| Activation | an `activity_start` exists; seconds from first open to first activity |
| Completion | `activity_done` / `activity_start` (lessons and stories) |
| Abandons by kind | `activity_abandon` grouped by activity kind |
| D1 / D7 / D30 | active on that day after the first open; `null` until the day has come |
| Active days (7) | days with an `app_open` or activity in the last 7 |
| Voluntary extras | activities started when the day's path was already complete |
| **Real learning days (28)** — central | days in the last 28 with a finished lesson containing ≥ 1 independent correct answer |
| Still remembered | mastered skills not fallen back to learning |
| Parent satisfaction | not measured (needs a consented survey) |

No figure in this repository, the store copy or the demo is fabricated; real values exist only on a family's device.

## 6. Validation

- Unit: `npx vitest run` (engagement suite + all previous suites).
- E2E: `e2e/reference-scenario.spec.ts` › *daily ritual*: home shows Today with Leon and the garden → one tap starts the warm-up → feedback banner → lesson summary with "on your own" and today's path → "Next: Lecture" chains to reading → home shows the warm-up ticked and "Continuer", a flower today → Leon's poke line changes → journey chapters with "You are here" and tap-to-practise → parent progress card with can-do and usage numbers → "delete usage numbers" empties the events.

## 7. Limits

- No real children have used this version: the effect on regularity is a hypothesis until a consented pilot.
- (v0.6.0) Reminders exist only on the phone app, not in the web demo.
- The character is SVG + Reanimated with code-driven poses, not a Rive state machine.
- `realLearningDays28` counts days, not minutes or difficulty.

## 8. Prioritised backlog

v0.6.0 status: items 2, 3, 4 (as chapter medals) and 7 are done (D-037–D-039); item 1 is prepared as a pilot kit + protocol (D-040) and waits for legal review and families; items 5 and 6 need paid specialists.


1. Consented pilot (10–20 families) measuring the central metric; parent satisfaction survey.
2. Parent-opt-in gentle reminder at a chosen time (one per day max, never guilt wording, off by default).
3. Put tracing and one game into the daily path as an optional "play" step, tracked.
4. Chapter-end story: finishing a chapter opens a special book or island chapter.
5. Rive (or Lottie) character state machine authored by a motion designer (👤 paid).
6. Recorded voice lines for feedback and greetings (👤 paid voice actor).
7. Adaptive path length from observed fatigue (abandon points per kind).
