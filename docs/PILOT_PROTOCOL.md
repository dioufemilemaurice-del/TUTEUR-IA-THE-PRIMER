# Pilot protocol (draft — not started)

Status: **ready to review, not running.** No real child data is processed until the conditions in §1 are met (standing instruction: no real children's data before the required conditions are validated).

## 1. Conditions before the first family
- Legal review of consent wording and data handling (GDPR/GDPR-K in the EU, COPPA in the US, local law where families live).
- A named study lead (publisher side) and a contact address for families.
- Written parental consent; the child's assent asked in simple words by the parent.
- Ethics: families can stop at any time, without reason, and keep using LEON.

## 2. What is collected
Only what the parent chooses to share from **Parents → Pilot study → Show summary** (`src/core/analytics/pilot.ts`, format `leon-pilot-summary-v1`):
age band, language, weeks since first open, activation, minutes to first activity, completion rate, abandons by activity kind, return on day 1/7/30, active days (last 7), **real learning days (last 28)** — the central metric, daily paths completed, voluntary extras, skills mastered, mastered skills still remembered, chapter medals, and the 3-question parent survey (1–5).

Not collected: names, ids, answers, words read, audio, dates, device identifiers. A unit test fails if the summary contains a name, an id, a skill id or a date.

## 3. Design
- 10–20 families, children 4–7, 4 weeks, French and English first.
- Week 0: parent installs, completes setup; optional reminder at a time they choose (off by default).
- Weeks 1–4: normal use; no instructions on how often to play.
- End of week 2 and week 4: the parent answers the 3 questions and shares the summary through a channel they choose (e-mail to the study address).

## 4. Questions the pilot answers
1. Do children come back voluntarily (D7, active days, voluntary extras) without loss mechanics?
2. Is the return real learning (real learning days / active days)?
3. Where do children stop (abandons by kind) — and does the shorter-lesson adaptation reduce stops?
4. Do parents see what was learned (survey "sees")? Does it fit without pressure (survey "fits")?
5. The living world (v0.11): do children open « Mon monde » on their own, and do they play there without a mission (free play fun on its own)? Observed by the grown-up, not tracked remotely.
6. Do world missions turn into independent successes (the "used in a new situation" rung) for skills already met in lessons, and how often does a mission end in "not yet"? (the `world` counts in the device's aggregated summary: missions, independent, assisted, not yet, projects done, skills used in the world)
7. Can a 4-year-old who cannot read start a Speak & Build project by picture or by voice without help? Which ideas did children say that LEON could not build? (noted by the grown-up)

## 5. Analysis
Descriptive only at this size: medians and ranges per question; no claims of effect without a comparison group. Results are reported with the number of families and never extrapolated in store copy.

## 6. What changes after
- If abandons cluster on one activity kind → redesign that activity first.
- If "fits" is low → shorten the daily path (2 steps) or default the play step off.
- If D7 is high but real learning days are low → the rewards attract without teaching: rebalance.
