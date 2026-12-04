# Kids store compliance checklist

Sources read on 2026-12-03: Apple App Review Guidelines 1.3, 2.3.8, 5.1.1, 5.1.4; Google Play Families Policies; Play target API level; Play testing requirements for new personal accounts. ✅ = done in code, 👤 = the publisher must do it.

## Apple — Kids Category (guideline 1.3)
| Requirement | LEON |
|---|---|
| No links out of the app, purchases or other distractions, unless behind a parental gate | ✅ No external links. Settings, data export/deletion and the future subscription are in the parent space behind `ParentGate`. |
| No third-party analytics or advertising | ✅ None in `package.json`. Unused template packages were removed (expo-web-browser, expo-image, expo-device, expo-symbols, expo-glass-effect, @expo/ui, expo-dev-client). |
| No personal or device information sent to third parties | ✅ Speech recognition is on-device by default. Connected mode sends no name or identifiers. ⚠️ The optional cloud read-aloud scoring (connected mode, separate parent switch, off by default) sends short audio to the publisher's gateway and Azure: keep it off in a Kids-category release until a DPA and legal review cover it (docs/SPEECH.md). |
| Parental gate that children can't pass by chance; consider a voice prompt for pre-readers | ✅ A multiplication question spelled out in words, answered on a keypad. A speaker button reads what the gate is for, and in the parent space it is spoken on arrival. |
| Privacy policy in App Store Connect and inside the app (5.1.1(i)) | ✅ In the app: Parent space → "Read the privacy policy", and the link in the setup privacy step. 👤 Host the public URL. |
| "For Kids" / "For Children" wording only in the Kids Category (2.3.8) | ✅ The listing avoids those words. |
| Age bands | 👤 Choose "5 and under" and "6–8". |
| Purpose strings for mic and speech | ✅ In `app.json` (they say audio stays on the device unless a parent turns on cloud scoring). |
| Export compliance | ✅ `ITSAppUsesNonExemptEncryption: false`. |

## Google Play — Families
| Requirement | LEON |
|---|---|
| Accurate Target audience, Data safety and IARC answers | 👤 Use `data-safety.md`. Target audience: 5 & under, 6–8. |
| No AAID, no AD_ID permission when targeting API 33+ | ✅ `android.blockedPermissions` blocks `AD_ID` (both names). |
| No location for apps that solely target children | ✅ Location permissions are blocked. |
| Only SDKs approved for child-directed services | ✅ Expo/React Native modules only. No ad, analytics or login SDKs. |
| No ads (if ads: certified SDKs only, no interest-based ads) | ✅ No ads at all. |
| No manipulative monetisation; virtual and real money kept distinct | ✅ No purchases in 0.2.0. Stickers are free, never lost, with no streaks. |
| COPPA / GDPR compliance | 👤 Legal review of the draft policy before any real child data. |
| Target API level: new apps target Android 16 (API 36) | ✅ targetSdk 36 (verified in the built APK). |
| Closed test: 12 testers for 14 days (personal accounts created after 13 Nov 2023) | 👤 Recruit testers before applying for production. |
| Unneeded sensitive permissions | ✅ `SYSTEM_ALERT_WINDOW` (pulled in by expo-dev-client) is removed and blocked. Remaining permissions (v0.3 APK, checked with aapt2): INTERNET, ACCESS_NETWORK_STATE, VIBRATE, RECORD_AUDIO (read-aloud), and from expo-audio MODIFY_AUDIO_SETTINGS and WAKE_LOCK (normal permissions, used to play sounds and music; no data access). |

## Still open before a public release
- 👤 Legal review; publisher name and contact in the policy.
- Encrypted on-device storage for the household record (see docs/SAFETY_AND_PRIVACY.md).
- Real device testing on iPhone and Android. The APK has not run on a device yet: there is no emulator in the build environment.
- In-app purchases (if any) via StoreKit / Play Billing, only in the parent space.
