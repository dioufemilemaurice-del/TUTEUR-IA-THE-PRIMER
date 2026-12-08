# Safety and privacy

> **Status: engineering controls only.** This is not legal advice. The privacy policy in the app (Parent space → Privacy, source `src/core/safety/privacy-policy.ts`, store copy in `store/`) is a **draft** (`2026-12-draft-2`). Before any real child uses LEON, counsel must review COPPA (US), GDPR-K and the CNIL recommendations (FR/EU), store kids-category rules and the AI provider's terms for minors. Until then, the app warns parents not to enter real children's data.

## Data minimisation
| Data | Stored | Leaves the device |
|---|---|---|
| Child display name | on device | **never** (not sent to the gateway) |
| Age band, locale | on device | the band only, in connected mode |
| Answers, skill estimates, episodes | on device | no; the gateway receives only the current skill, target and strategy ids |
| Audio | **not stored** | iOS/Android: never (on-device recognition only, D-017). Web: the browser's speech service, only if the parent enabled voice processing |
| Learner utterance | not stored raw | in connected mode, filtered for injection and redacted (emails, phone numbers) before it is sent |

- Recordings (v0.10): only with voice consent, either because a parent turned on “Keep read-aloud recordings” or the child records a story on a drawing. Files stay on the device (not synced, not exported, not uploaded), reading clips expire after 30 days (40 max), and are deleted with the child’s data (D-067).
- Fluency numbers and spelling/game stars are observed facts kept on the device; they never change mastery (D-059, D-062, D-064).
- Teacher suggestions are catalogue ids only; no teacher text reaches a child (D-070).

## Consent
- A parent gate (multiplication question in words) protects setup, the parent space, settings, data export and deletion.
- Voice processing and cloud AI are **separate** switches, and cloud AI is **off** by default.
- A consent record keeps the notice version and the time of acceptance.

## AI controls
- API keys exist only in the gateway's environment. The app holds only a gateway URL.
- The model chooses among implemented strategies and writes one line. The gateway screens that line for unsafe content and answer leaks, and the app validates the actions.
- A model output that is refused, times out or is invalid becomes an error, and the app falls back to the deterministic engine. A fallback is never displayed as AI.
- The gateway uses a strict request schema, a 16 KB body cap, a per-IP rate limit (30/min by default), a CORS allow-list and `no-store` responses. It logs no request bodies.
- Every paid provider call passes the Cost Control Engine (D-071, docs/COST_CONTROL.md). When a budget, limit or kill switch blocks a call, the gateway returns only a machine code (`fallback`), and the app falls back to its local behaviour. No message about money, limits or subscriptions is shown to the child. Budget accounts are family ids or a hash of the IP, never a raw IP. Only TTS of book text is cached; anything carrying child data is never cached and is deduplicated only within the same account.

## Living world (v0.11)
- The world, signs, projects and interests are stored in the learner record only: encrypted at rest, in family sync if turned on, in the export, erased with everything else. Nothing in the world is sent anywhere.
- Signs accept only word tiles the child can decode (≤3 words, letters only): no free text.
- Speak & Build matches ideas on the device; no model, no recording. The microphone needs voice consent.
- Interests carry provenance (child or parent) and parents can remove them; they only change which supplies and mission items appear.
- The app sends the family device token (`Authorization: Bearer`) only to the configured LEON gateway, so the gateway can apply plan budgets; never to a third party.
- Parent exports of the world (book, picture, project summary, D-083) are behind the parental gate, built on the device and handed to the system print dialog; nothing is uploaded and the child's name is not printed.
- Adventures, trophies and the first creation are world entities like any other: same storage, export and deletion.

## 3D world (v0.13)
- Runs fully on the device; no request leaves it (no network code in the world modules).
- Saved inside the learner's encrypted record (`memory.world3d`); deleted with everything else by "Delete everything".
- Villagers' lines are fixed, localised strings; no model writes them. Speak & Build levels 1–2 understand the idea on the device; the sentence is not stored, only the resulting project title.
- The world never sets mastery (D-088); "not yet" takes nothing away; no timers that punish, no decay, no streaks.
- No purchase prompt in the world; Plus stays behind the parental gate.

## Child-facing rules
No ads, no behavioural tracking, no third-party analytics SDKs, no external links without a gate, no chat with strangers, no open-ended chat with the model, no streak pressure or loss-aversion, and no purchase prompts aimed at the child. LEON Plus (D-049) is offered only to a grown-up: every way into the paywall (`src/app/plus.tsx`) is from the parent space or the first-steps screen after the parental gate, and the paywall itself asks for the gate unless one was passed in the last 10 minutes (`src/services/grownUp.ts`, memory only). Prices and trials come from the store; terms and privacy links open from that gated screen. Child screens show locked Plus books as a neutral card with no price and no button. Learning is never locked. Purchase state is stored on the device only.

## Deletion
"Delete everything" removes every `leon/` key; the E2E test verifies that none remain. Deleting one child removes only that child.

## Known gaps (tracked in RELEASE_CHECKLIST)
- On phones, every `leon/` record is encrypted at rest (AES-256-GCM, device key in Keychain/Keystore, Android backup off; D-052). The **web** build seals them the same way with a WebCrypto AES-GCM key generated non-extractable and kept in IndexedDB (D-057); only where a browser frame has neither IndexedDB nor WebCrypto do records stay plain, and the privacy notice says so.
- The parent gate deters children but is not identity verification. COPPA "verifiable parental consent" requires an approved method.
- Family sync and school classes exist on the gateway (D-023), end-to-end encrypted for family data; the gateway still has to be deployed and reviewed before real use.
- Store receipts are verified on the gateway (D-053) only once the publisher supplies Apple root certificates, the App Apple ID and a Play service account; until then the device's own store answer is trusted.
