# Release checklist

Legend: [x] done in this repo, [ ] still to do. The app has **not been released** anywhere.

## Engineering
- [x] Typecheck, lint, unit and gateway tests, E2E reference scenario all green
- [x] Demo mode works with no keys and is labelled
- [x] No secrets in the app bundle (keys only in the gateway environment)
- [x] `eas.json` with development / preview / production profiles
- [ ] First EAS build on real devices (needs an `EXPO_TOKEN`; see DELIVERY.md)
- [x] Native speech recognition (on-device module, D-046); [ ] re-check the uncertainty rules on real devices
- [x] Encrypted storage for on-device memory (phones D-052; web D-057 with a non-extractable WebCrypto key).
- [ ] Native e2e flows (`.maestro/`) pass on a real low-end Android phone and an iPhone (needs a device or a device cloud).
- [x] No crash-reporting SDK: a friendly error page and an on-device problem log visible to the parent (D-054). [ ] Decide after privacy review whether a store-provided crash report (Play Console vitals, App Store Connect) is enough.
- [ ] Accessibility audit with VoiceOver/TalkBack

## Content and pedagogy
- [ ] Recorded phoneme audio (replaces synthetic approximations)
- [ ] Review of curriculum and stories by a reading specialist
- [ ] Usability sessions with children, under an approved protocol, with parental consent

## Living world (v0.11)
- [x] World engine, missions, Speak & Build, world book: unit tests + airplane-mode e2e with no outside request
- [ ] 📱 Play the world on a low-end Android and an iPhone (tap targets, frame rate)
- [ ] 👤 Pilot with children: are missions and project sizes right? (PILOT_PROTOCOL)

## World of the directive (v0.12)
- [x] Nine territories, stations, adventure chapters with endings, illustrated world book, first creation: unit tests + e2e screenshots 64–74, 11a2
- [x] Paywall §29 audit: behind the parent gate; prices from the store, never hard-coded; trial and renewal terms shown before buying; restore; "Plus keeps the world — nothing is taken away when it ends"; no child-facing prompt; no countdown
- [x] Subscription lifecycle §30 (D-085): late purchase listener, daily store check, 3-day offline grace, honest states in the parent space
- [ ] 👤 Sandbox test of purchase → renewal → cancel → grace → expiry → refund on both stores (needs developer accounts and test users)

## 3D world (v0.13)
- [x] World logic pure TS with unit tests (`tests/core/world3d.test.ts`, 28).
- [x] e2e on WebGL: build, gather, Speak & Build ghosts, a request checked by the brain, kept after reload (`e2e/world3d.spec.ts`).
- [x] No network call from the 3D world (no `fetch` in `src/core/world3d`, `src/ui/world3d`, `src/app/world3d.tsx`).
- [x] Fallback to the 2D island without WebGL.
- [ ] **Native rendering through expo-gl seen on a real Android and iPhone** (not verified: no device here).
- [ ] FPS ≥ 30 on a low-end Android; heat and battery over 15 minutes.
- [ ] Accessibility of the 3D canvas: every action reachable from buttons (build sheet, places sheet, requests) — review with a screen reader on device.
- [ ] Godot spike (D-086) once LibGodot prebuilts are reachable.

## AI
- [ ] Run the AI_EVALUATIONS suite with a real key; record the results
- [ ] Deploy the gateway (HTTPS, secret manager, origin allow-list, monitoring without request bodies)
- [x] Cost control on every paid call (D-071). [ ] 👤 Set `LEON_BUDGET_GLOBAL_USD`, `LEON_BUDGET_PROVIDERS_JSON`, contracted `LEON_PRICES_JSON`, `LEON_COSTS_FILE` and `ADMIN_TOKEN` on the deployed gateway. [x] App sends the family device token on connected calls and purchase verification (v0.11).
- [ ] Confirm the provider's terms for products used by minors

## Legal and stores
- [ ] Privacy notice reviewed by counsel (current version is a draft)
- [ ] COPPA verifiable parental consent method; GDPR-K/CNIL review for France
- [ ] App Store Kids Category / Google Play Families requirements checked
- [x] Subscription implemented behind the parent gate, no dark patterns (D-049); [ ] not to be sold before the items above are done
- [ ] Explicit go/no-go from the product owner before any public release

## LEON Plus (v0.8.0)
- [ ] 👤 Create the subscription group and the products `app.leon.teacher.plus.monthly`, `.annual`, `.family` in App Store Connect and Play Console, with prices and an optional 7-day free trial.
- [x] Receipt verification on the gateway (D-053: Apple signed transactions via Apple's library, Play Developer API). [ ] 👤 Provide Apple root certificates, App Apple ID and a Play service account to the deployed gateway.
- [ ] 👤 Publish the subscription terms; check the auto-renew disclosure on the paywall against the current Apple 3.1.2 wording.
- [ ] Test buy, cancel, restore and expiry with sandbox / licence-test accounts on both stores.
- [x] The APK declares `com.android.vending.BILLING` (checked with aapt2, build 10). [ ] 👤 The Play listing mentions in-app purchases.


## v0.10.0 (competitor gaps)
- [x] Recordings stay on the device, opt-in, 30-day expiry, deleted with the child (D-067); microphone permission text updated.
- [ ] Test recording and playback on a real iPhone and Android phone (expo-audio + file move).
- [ ] Test drawing with a finger on a real phone (responder events inside the SVG).
- [ ] 👤 Reading specialist reviews: fluency wording, frequent-word lists (fr/es/pt), CM2 maths prompts.
- [ ] Deploy the updated gateway before telling teachers about suggestions (new routes).
