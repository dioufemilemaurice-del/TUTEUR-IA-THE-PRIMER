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
