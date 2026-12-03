---
name: leon-pedagogy
description: Use before adding or changing skills, lessons, stories, explanations, praise lines or the knowledge model in LEON.
---
# LEON pedagogy rules

- A new skill goes in `src/core/curriculum/skills.ts` with an objective, prerequisites, stage, typical errors, at least two alternative explanations, a BKT parameter family and a mastery rule (pKnown + minimum independent correct answers). `validateSkillGraph` must pass.
- Stories use only taught graphemes plus listed heart words. Add a test with `undecodableWords()`.
- Prompts never reveal the answer. Explanations model the concept without naming the current item's answer.
- Per-item ladder: miss 1 → a different representation; miss 2 → do it together (assisted); miss 3 → move on and remediate. Do not skip steps.
- Evidence: independent = strong, assisted = weak, uncertain = none. Never turn a recognition problem into an "incorrect".
- Praise names the action, not the child; about one line in three is neutral.
- Content must be original. Do not copy published programmes (e.g. UFLI) or their word lists or stories.
- Update docs/CURRICULUM.md and run `npx vitest run`.
