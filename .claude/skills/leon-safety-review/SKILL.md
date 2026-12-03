---
name: leon-safety-review
description: Use before merging any LEON change that touches data, AI calls, speech, the gateway, parent controls, purchases or external links. Produces a pass/fail list.
---
# LEON safety review

Check each item and report pass or fail with file:line:
1. No API key, token or provider SDK in the app bundle (`grep -r "sk-ant\|ANTHROPIC_API_KEY\|@anthropic-ai" src/` must be empty).
2. Nothing new leaves the device without consent (`consent.cloudAI` / `voiceProcessing`). The child's name is never sent.
3. Model output reaches the child only through `screenTeacherText` and `validateModelActions`.
4. Any fallback is labelled as non-AI. Demo mode is still labelled.
5. Settings, purchases, external links, export and delete are still behind `ParentGate`.
6. No ads, analytics SDKs, behavioural tracking, streak pressure, guilt lines or child-facing purchase prompts.
7. Deletion still removes every `leon/` key (the E2E test covers this, so run it).
8. Memory writes carry provenance. Nothing a model wrote can override an observed or parent fact.
9. Docs updated: SAFETY_AND_PRIVACY.md and RELEASE_CHECKLIST.md.
