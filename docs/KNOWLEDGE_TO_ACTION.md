# Knowledge-to-Action (v0.11)

What the child learns in lessons becomes a power in the world, and the world gives the child real reasons to use it. Code: `src/core/world/knowledge.ts` and `missions.ts`.

## Capabilities come from the knowledge model
`capabilities(memory)` reads the BKT mastery and returns what the world may ask for:
- **Counting:** up to 5, 7 or 10.
- **Arithmetic:** adding within N, taking away within N.
- **Other maths:** sharing in two, comparing, making groups.
- **Reading:** the words the child can decode (`signWords`) and the reading skill to observe.
  - Children who cannot read yet still get the first-unit words, read aloud. They are marked "shared" (assisted), never independent.

Nothing in the world requires a skill the child has not met.

## Friends' missions
- **Friends.** Four original characters, each at home in one zone:
  - Pip the hedgehog baker (garden)
  - Nora the heron captain (harbour)
  - Tiko the robot builder (workshop)
  - Mira the mole librarian (library)
- **Templates.** gather, add-more, take-away, share, compare, groups, read-stall.
- **Choosing a mission.** `nextMission` weighs each candidate by why it is worth doing:
  - review is due: 4
  - currently learning: 3
  - known and ready to be used in a new context: 2
  - first step: 0.6
- **Avoiding repeats.** The last 3 missions are skipped, and each mission is checked for feasibility (`obtainable`) against what the world can provide.
- **Checks are deterministic** (`checkMission`). The child gives real objects from the basket:
  - The crate never shows the count; the child counts.
  - The read-stall speaks the word but never shows it.
- **Outcomes:**
  - Right first time → independent.
  - Right after one retry → assisted.
  - A second miss → "not yet". Leon counts with the child and nothing is lost.
  - Uncertain speech is never used.
- **Rewards.** A reward is a real object in the world (a gift from the friend), never coins or a streak.

## Evidence goes back into the knowledge model
`recordWorldUse` turns each answered mission into two records:
- a BKT observation with `context: 'world'` (assisted evidence is weak, as in lessons);
- a `LessonEpisode` with provider `world`, so memory and recall stay sourced from what really happened (non-negotiable 4).

## Evidence ladder for parents
`evidenceLadder(memory, skillId)` returns the rungs a skill has reached, each from recorded facts only:
1. **introduced:** the skill has been met.
2. **practised:** at least one attempt.
3. **with help:** at least one assisted success.
4. **on their own:** at least one independent success.
5. **mastered:** the BKT estimate is at or above the mastery threshold (shown as an estimate).
6. **used in the world:** at least one independent success in a world mission.

The parent space shows the ladder per skill (`WorldCard` in `src/app/parent.tsx`), together with the friends helped (and how many without help), the projects finished and the interests the child chose.
