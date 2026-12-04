# What code can't do: needs people or money

Everything else in the gap list is implemented in the repository. Each line
below names what is missing, why code can't replace it, and the exact next
step. Prices are the providers' public list prices as of late 2026. Check them
before you commit.

| # | Need | Why | Next step | Cost type |
|---|---|---|---|---|
| 1 | **ElevenLabs account and licensed voices** (one per language) | Pre-rendered clips and the book voice need a key and a voice the publisher has the right to use. The pipeline is ready (`scripts/voice/render.mts`, gateway `/v1/tts`). | Create the account. Choose voices from the Voice Library with commercial rights, or design voices. Put the ids in `scripts/voice/voices.json`, then run `NODE_USE_ENV_PROXY=1 npx tsx scripts/voice/render.mts`. About 18 000 characters for all four languages fit in a starter plan. | subscription |
| 2 | **Azure AI Speech resource** (cloud read-aloud scoring) | Children's-speech scoring at Ello or Amira quality needs either their proprietary models or a commercial pronunciation-assessment service. | Create a Speech resource (EU region for EU families) and sign Microsoft's DPA. Set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` on the gateway. Keep the feature off until legal review (packet 4) is done. | pay-per-hour of audio |
| 3 | **Hosting for the gateway** | Accounts, sync, classes, the teacher page, TTS and scoring all need an always-on HTTPS server. | One small container (Node 20 + ffmpeg) with a persistent volume for `LEON_ACCOUNTS=file:/data/accounts.json`, or a managed database once more than one instance runs. | monthly |
| 4 | **AI provider key** (explanations, new stories) | Connected mode. | Anthropic API key on the gateway only (`ANTHROPIC_API_KEY`). | pay-per-use |
| 5 | **Apple Developer Program and Google Play Console** | Store release, TestFlight, signed iOS builds (an iOS build needs macOS and Xcode or EAS). | Enrol, then follow `docs/RELEASE_CHECKLIST.md`. | yearly / one-off |
| 6 | **Legal review** (COPPA, GDPR/CNIL, LGPD, store kids policies) | The policy is a draft with `[bracketed]` fields. Cloud audio is the most sensitive point. | Packet 4 in `docs/REVIEW_PACKETS.md`. | counsel |
| 7 | **Reading specialists (4 languages) and a maths teacher** | Pedagogical validation cannot be self-certified. | Packets 1–2. | fees |
| 8 | **Speech-language pathologist and native speakers** | Phoneme audio and scoring thresholds. | Packet 3. | fees |
| 9 | **Illustrator** | The decodable books use LEON's original vector pictures. A larger, hand-drawn picture bank would lift quality to the level of paid apps. | Brief from `docs/ART_DIRECTION.md`; pictures go in `src/ui/pictures`. | fees |
| 10 | **Spanish picture books** | Few openly licensed Spanish early-reader books exist (StoryWeaver's API needs a partner key; GDL has none in Spanish). | Ask Pratham Books for StoryWeaver API access (free for non-profits) or commission translations. | time / fees |
| 11 | **Device QA** | Real phones (low-end Android, older iPads), TalkBack and VoiceOver. | Packet 5; a device lab or a cloud device service. | time / subscription |
| 12 | **Pilot with families** | Evidence that children learn; this needs consent and ethics. | `docs/PILOT_PROTOCOL.md`. | time |
| 13 | **Content cadence** | New books every week need an editor. The generator and the open-library importers do most of the work. | Re-run `scripts/import-open-library.mjs` and `scripts/import-gdl.mjs` monthly; an editor reviews new titles before release. | time |
| 14 | **LEON Plus in the stores** | The purchase code and paywall exist (D-049), but nothing can be sold until the publisher creates the products and verifies receipts server-side. | In App Store Connect and Play Console: paid-apps agreement, tax and bank forms; one subscription group with `app.leon.teacher.plus.monthly`, `.annual`, `.family`; set prices and (optionally) a 7-day free-trial offer; add the subscription terms URL. Then add receipt verification to the gateway (App Store Server API, Play Developer API) before release. Apple and Google take 15–30 %. | store fees + yearly |
