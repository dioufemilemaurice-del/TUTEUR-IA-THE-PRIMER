# Screenshots

Capture them from a real build (simulator or device) or from the web export with `node scripts/record-phone-preview.cjs`. Never mock UI that doesn't exist.

| Store | Required sizes |
|---|---|
| App Store | 6.9" iPhone (1320×2868 or 1290×2796) and 13" iPad (2064×2752) if iPad support is kept (`supportsTablet: true`) |
| Google Play | 2–8 phone screenshots (16:9 or 9:16, 320–3840 px), a 512×512 icon (`assets/images/icon.png` scaled), and a 1024×500 feature graphic |

Suggested sequence (the e2e test already produces these frames in `docs/screenshots/`):
1. The child builds Leon (studio)
2. Leon greets the child
3. A reading lesson with letter tiles
4. A different explanation when something is tricky
5. Moving objects in a math lesson
6. Sticker gift / sticker album
7. Journey path
8. Parent space (behind the gate)

v0.12 world sequence (real frames from `e2e/world.spec.ts` and the reference scenario, in `docs/screenshots/`):
9. `64-world-garden.png` — the child's garden
10. `70-world-village.png` / `71-world-forest.png` — Village of Sounds, Forest of Numbers
11. `65-world-mission.png` — a friend asks for help
12. `72-adventure-chapter.png` — an adventure chapter
13. `67-world-book.png` — the book of my world
14. `11a2-first-creation.png` — the first flower, in onboarding
15. `73-parent-world-export.png` — parent exports (behind the gate)

The web frames are 390×844 (iPhone 13 at ×2 = 780×1688): re-capture at the store sizes above on a simulator before submitting.
