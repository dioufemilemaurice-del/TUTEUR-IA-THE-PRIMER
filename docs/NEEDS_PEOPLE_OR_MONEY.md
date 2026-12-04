# What is left: it all costs money

Every weak point that code could fix is fixed (see `docs/PROGRESS.md`, phase
14). What remains below needs a paid account, a paid service or a paid
professional. Each line says why code can't replace it and the exact next
step. Prices are the providers' public list prices as of late 2026; check
them before committing.

| # | Need | Why code can't do it | Next step | What you pay |
|---|---|---|---|---|
| 1 | **Natural voices** (ElevenLabs, one licensed voice per language) | Pre-rendered clips and the book voice need a key and a voice the publisher has the right to use. The pipeline is ready (`scripts/voice/render.mts`, gateway `/v1/tts`); the device voice is used until then. | Create the account, pick voices with commercial rights, put their ids in `scripts/voice/voices.json`, run `NODE_USE_ENV_PROXY=1 npx tsx scripts/voice/render.mts`. About 18 000 characters for all four languages fit in a starter plan. | monthly subscription |
| 2 | **Children's speech scoring** (Azure AI Speech) | Reliable scoring of 4–7-year-olds' reading needs a commercial pronunciation-assessment service (or a proprietary model). On-device recognition is used meanwhile, and an uncertain result never counts against the child. | Speech resource (EU region for EU families), Microsoft DPA, `AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION` on the gateway; keep it off until #6. | per hour of audio |
| 3 | **Gateway hosting** | Accounts, sync, classes, the teacher page, voices, scoring and receipt checks need an always-on HTTPS server. | One small container (Node 20 + ffmpeg) with a persistent volume (`LEON_ACCOUNTS=file:/data/accounts.json`). | monthly |
| 4 | **AI provider key** (explanations, new stories) | Connected mode. The key lives only on the gateway. | `ANTHROPIC_API_KEY` on the gateway. | per use |
| 5 | **Store accounts and LEON Plus products** | Store release, TestFlight, signed iOS builds (macOS + Xcode or EAS) and in-app subscriptions. Purchase code, paywall and receipt verification exist (D-049, D-053). | Apple Developer Program + Play Console; paid-apps agreements; products `app.leon.teacher.plus.monthly`, `.annual`, `.family`; Apple root certificates + `APPLE_APP_ID` and a Play service account on the gateway. Then `docs/RELEASE_CHECKLIST.md`. Stores keep 15–30 %. | yearly / one-off + commission |
| 6 | **Legal review** (COPPA, GDPR/CNIL, LGPD, kids-store rules, subscription terms) | The privacy policy is a draft with `[bracketed]` fields; a parental gate is in place but verifiable parental consent rules must be confirmed by counsel. | Packet 4 in `docs/REVIEW_PACKETS.md`. | counsel fees |
| 7 | **Reading specialists (4 languages), a maths teacher, a speech-language pathologist** | Pedagogical and phoneme validation, and evidence of efficacy, cannot be self-certified. | Packets 1–3. | fees |
| 8 | **Illustrator and animator** | LEON's original vector pictures and procedural motion work; hand-drawn books and a rigged, lip-synced Leon (e.g. Rive) need an artist. | Brief from `docs/ART_DIRECTION.md`; pictures in `src/ui/pictures`. | fees |
| 9 | **Translators / native editors** (Spanish, Portuguese, Wolof) | Spanish has 76 picture books, Portuguese 86; the LEON adaptations are flagged “review pending”. Wolof is scaffolded only. StoryWeaver's 1 400 Spanish books need a partner account; LEON does not get around its login. | A native early-years editor per language reviews the adaptations; commission Wolof content and more translations; ask Pratham Books for API access. | fees |
| 10 | **Real devices** (low-end Android, older iPads, TalkBack / VoiceOver) | The build machine cannot run an emulator. The native flows in `.maestro/` are written and wait for a device. | A device cloud (Maestro Cloud, Firebase Test Lab, BrowserStack) or a small phone lab; run `maestro test .maestro`; packet 5. | subscription / hardware |
| 11 | **Pilot with families** | Evidence that children learn needs consent, ethics review and families' time. | `docs/PILOT_PROTOCOL.md`. | ethics review + family incentives |
| 12 | **Content editor** | New books every week need a person to review what the importers and the generator produce. | Monthly re-run of `scripts/import-open-library.mjs`, `scripts/import-gdl.mjs`, `scripts/import-bookdash.mjs`; the editor approves new titles. | salary / fees |
