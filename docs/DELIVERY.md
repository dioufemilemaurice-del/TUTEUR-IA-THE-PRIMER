# Delivery report — v0.3 (2026-12-04)

v0.3 adds a world and a lot more to learn:
- Leon's Island, with its story, sparks, house, 4 mini-games and 3 songs;
- reading programmes in EN/FR/ES/PT and maths to 100;
- sounds and music, all synthesised in code;
- a weekly report for parents, and the parent space in 4 languages;
- an AI decodable-story generator, checked on the gateway and again on the device;
- end-to-end encrypted family sync, classes with a teacher space, and plans.

v0.2 redesigned the look and feel. See PROGRESS.md.

**The demo above was republished on 2026-12-04 with all of v0.3.** It now also contains the sounds and the music loops, inlined as data. In the demo, family sync, classes and AI stories stay hidden: they need connected mode and a server.

## 1. What you can open now
**Web demo on your phone (private):** https://claude.ai/artifact/QA2RpUtKTx54ySRA97dedy

- Only you can see it. Sharing it is your decision, from its page on claude.ai.
- It runs in **demo mode**: the scripted teacher, with no AI connected. This is labelled on every screen.
- Data stays in that browser (localStorage). "Parents → Delete everything" erases it.
- Inside the artifact frame the **microphone is blocked**. On "read aloud" items, use "I can't talk right now" to get the touch alternative. Speech *output* depends on your phone's browser voices.
- **Use invented test names, not a real child's data**, until the legal items in RELEASE_CHECKLIST are done.

How it was built: a single-bundle web export, inlined into one HTML file by `scripts/build-artifact.mjs`. Before publishing it was tested under a strict content-security policy from a nested URL: it loaded with no errors and with all fonts.

To rebuild:
```bash
LEON_SINGLE_BUNDLE=1 EXPO_OFFLINE=1 npx expo export --platform web --output-dir dist-single
node scripts/build-artifact.mjs dist-single dist-artifact/index.html
```

## 2. What works (verified)
| Area | Evidence |
|---|---|
| Intro slides → gate → privacy → child → goal → hand-off → child's studio → placement → golden reading → mistake → new explanation → restart → accurate recall → golden math with drag → journey → library → parent dashboard → export → delete all | Playwright E2E, 2/2 pass |
| Agent, memory, continuity, model switch, fallback, BKT, canvas contract, safety filters, migration | 37/37 Vitest pass |
| Gateway contract, CORS, size cap, rate limit, timeout, answer-leak rejection | Gateway tests with fake models |
| Gateway → real Anthropic API | The built gateway reached the API with a dummy key and got `AuthenticationError`, reported as an honest 502. A real response has **not** been obtained. |
| Typecheck, lint | clean |
| v0.3 (2026-12-04): 85/85 unit + server tests, 4/4 E2E: Spanish scenario through the island, house, games, songs and the parent space in ES→PT; AI story double-check with a stand-in gateway | Vitest, Playwright |

## 3. What is simulated or limited
- **Demo mode** uses the deterministic engine. It adapts and remembers, but it is not AI, and it says so.
- **TTS** uses synthetic voices. Isolated phonemes are approximations.
- **STT**: installed apps use the device's on-device recogniser through expo-speech-recognition (D-017; not yet tried on a real phone). On the web it works in a normal browser tab, not in the artifact frame. Without a recogniser, the child answers by touch.
- **Subscription** is a placeholder. Nothing can be bought.
- The **privacy policy** (in the app and in `store/`) is a draft awaiting legal review.

## 3b. Android APK built locally (v0.2)
An installable APK was compiled in the build environment, with no Expo account and no cost: `apercu/LEON-v0.3.2-build5-android.apk` (about 37 MB, arm64, Android 7+, targetSdk 36). Permissions: INTERNET, ACCESS_NETWORK_STATE, RECORD_AUDIO, VIBRATE, MODIFY_AUDIO_SETTINGS and WAKE_LOCK (the last two come from expo-audio and are normal permissions). It supersedes the earlier APKs. It is not in git; it was sent directly.
- **Signing:** signed with the Android *debug* key. That is fine for installing on your own phone (allow "install unknown apps"), but not for the Play Store, which needs a release key (EAS can manage it).
- **Testing:** **not yet run on a device or emulator.** This environment has no KVM, so no emulator can boot. The same JS bundle passes the web E2E tests.
- **How it was built:**
  - Android SDK (platform 37, build-tools 37, NDK 27.1) and JDK 17 installed.
  - `npx expo prebuild --platform android`, then `scripts/build-android-local.sh`.
  - Maven Central was rate-limiting this host, so `scripts/gradle-central-mirror.gradle` (copied to `~/.gradle/init.d/`) routes it through Google's official mirror.

**Phone-format preview:** `apercu/leon-sur-telephone.mp4` is a 1 min 46 s recording of a real run of the web build inside a phone frame (`scripts/record-phone-preview.cjs`).

## 3c. Store submission pack (version 0.2.0, build 2)
`store/` holds the listings (FR/EN), the privacy policy copies, the Data safety and App Privacy answers, the Kids Category and Families checklist, and the screenshot plan. Start with `store/README.md`. The `development` EAS profile was removed along with `expo-dev-client` (it pulled in the SYSTEM_ALERT_WINDOW permission); `preview` and `production` remain.

## 4. Blocked, and exactly how to unblock
| Deliverable | Blocker | What you do | What then happens |
|---|---|---|---|
| Android APK via EAS (store-ready, release-signed) | No Expo account access here (a debug-signed APK was built locally instead, see 3b) | Create an account at expo.dev → Account settings → Access tokens → create a token. Add it to the GitHub repo as the secret `EXPO_TOKEN`. | Run the "EAS preview build" workflow (Actions tab, manual) with platform `android`. EAS returns an installable APK link. Before the first build, run `npx eas-cli@latest init` once locally to link the project id into `app.json`. |
| iOS TestFlight | Needs an Apple Developer account (paid) | Enrol; then `npx eas-cli@latest build --profile production --platform ios` and `npx eas-cli@latest submit -p ios` from your machine (it asks for Apple credentials interactively) | The build appears in TestFlight for internal testers |
| Connected mode (real Claude) | No API key here (deliberately: keys never go in the app) | Deploy `server/` on any Node 20+ host with `ANTHROPIC_API_KEY` in its secret environment and `LEON_ALLOWED_ORIGINS` set: `cd server && npm ci && npm run build && npm start`. In the app: Parents → Teacher engine → Connected, gateway URL, Cloud AI on. | Run docs/AI_EVALUATIONS.md before giving it to testers |
| Family sync & classes (D-023, D-025) | Needs a hosted server + database (the store is in memory today) and a legal review for classes | Choose a host and database; we then replace `AccountStore` with a persistent one; move the family secret to the OS secure store | — |
| AI stories | Same API key as connected mode | as above | Story requests send only a reading unit + a theme |
| Sung songs, art, Wolof | People: composer + singer, illustrator (Higgsfield), Wolof reading expert + voice recordings (docs/WOLOF.md) | Commission them | Each replaces one component or data file |
| Public web release | Your validation (requested in the brief), plus the legal items | Complete RELEASE_CHECKLIST | — |
| Expo docs check | `docs.expo.dev` is not reachable from this build environment | Allow it in the environment's network settings, or check `eas.json` against the SDK 58 docs yourself | `eas.json` uses long-stable fields, but it was not checked against the current docs |

## 5. Repository
Branch `claude/trusting-gauss-yr41hz` on `dioufemilemaurice-del/TUTEUR-IA-THE-PRIMER`. CI (`.github/workflows/ci.yml`) runs typecheck, lint and tests on each push. The EAS workflow runs only when triggered manually.
