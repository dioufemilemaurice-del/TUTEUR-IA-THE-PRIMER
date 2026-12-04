# Data safety (Google Play) and App Privacy (Apple) answers

Based on the code in this repository (rows below updated for version 0.8.0). Re-check if connected mode, analytics, accounts or purchases are added.

## What the app does with data
| Data | Where it lives | Sent off the device? |
|---|---|---|
| Child's first name or nickname, age band, language | device (AsyncStorage) | never |
| Answers, skill estimates, lesson history, teacher look | device | never |
| Microphone audio (only after the parent enables voice) | processed by the OS on-device recogniser; not stored | **no** on iOS/Android (`requiresOnDeviceRecognition`). Devices without on-device recognition get tap answers. |
| Connected mode (off by default) | — | skill id, age band and exercise context go to the publisher's LEON gateway, then to the AI provider. No name, no audio, no device identifiers. |
| Natural book voice (connected mode) | gateway memory cache of audio for book text | the text of the book page being read (book text only) goes to the gateway, then to the TTS provider (ElevenLabs). No child data. |
| Cloud read-aloud scoring (connected mode + a separate parent switch, off by default) | not stored: held in memory for the request | **yes**: a few seconds of the child's voice + the expected text go to the gateway, then to Azure AI Speech pronunciation assessment; only per-word scores come back. 👤 Must be declared as **Audio › Voice or sound recordings**, collected, processed ephemerally, purpose App functionality, not shared for other purposes. Needs a DPA with the provider and legal review before release. |
| Open-library pictures (on by default, parent switch) | — | the device requests picture files from the public servers of the libraries (GitHub-hosted image banks of African Storybook / StoryWeaver / Global Storybooks and of Book Dash, Global Digital Library). Only the IP address, as for any web request; no child data. |

| New AI stories (connected mode) | — | a reading-unit id and a theme word only. |
| Family sync (opt-in, needs the publisher's server) | server stores ciphertext + version | yes, **end-to-end encrypted**: the publisher cannot read it (key derived from a family secret kept on the family's devices). |
| Class sharing (opt-in, parent taps "Share counts") | server | a parent-chosen alias + 4 counts (lessons, skills mastered, focus, language). Shared with that class's teacher. |

No advertising ID (AD_ID permission blocked), no location, no contacts, no analytics or crash SDKs, no account required. **Purchases (0.8.0)**: the LEON Plus subscription is paid through Apple / Google; the app stores only the active plan and its end date on the device and sends nothing to the publisher. Under Play's definition this is not collection by the developer; if receipt verification is added on the gateway, declare **Financial info › Purchase history**, collected, not shared, purpose App functionality. Apple: *Purchases*, App Functionality, not linked, not used for tracking — only once a receipt is sent to the publisher's server.

## Google Play — Data safety form
- **Does your app collect or share any of the required user data types?**
  - *Demo mode only (default build):* **No.** Data processed only on the device is not "collected" under Play's definition. Audio is processed on-device and never leaves the device.
  - *If connected mode is offered in the release:* **Yes — "App activity › Other user-generated content"** is collected (the exercise context sent to the gateway), **not shared**, processed ephemerally, purpose "App functionality". Answer this way before shipping connected mode.
  - *If family sync / classes are offered:* end-to-end encrypted sync data does not need to be declared as collected under Play's definition (the developer cannot read it) — **confirm with the current Play help page before submitting**. Class sharing **is** collection and sharing: "App activity › App interactions" (the 4 counts), shared with the teacher the parent chose, purpose "App functionality", user-initiated, deletable (delete the family). 👤 Legal review needed before enabling classes in a release.
- **Is all data encrypted in transit?** Yes. The gateway URL must be HTTPS in production.
- **Can users request data deletion?** Yes, in the app: Parent space → Privacy & data → Delete.
- **Committed to the Families Policy:** Yes.

## Apple — App Privacy
- **Data Used to Track You:** none.
- **Data Linked to You:** none.
- **Data Not Linked to You:**
  - demo-only build: **Data Not Collected**.
  - with connected mode: *Other User Content*, App Functionality, not linked, not used for tracking.
  - with cloud read-aloud scoring offered: also *Audio Data*, App Functionality, not linked, not used for tracking. 👤 Legal review first.
- **Privacy manifest:** `ios.privacyManifests` in `app.json` declares `NSPrivacyTracking = false`, no collected data types, and the required-reason APIs used by React Native and Expo (UserDefaults CA92.1, FileTimestamp C617.1, SystemBootTime 35F9.1, DiskSpace E174.1). Apple emails the publisher after upload if a reason is missing. Fix it in `app.json` then.
