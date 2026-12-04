# LEON — store submission pack

Everything needed to submit LEON to the App Store and Google Play, prepared in the repository. **Nothing has been submitted.** The steps marked 👤 need the publisher's own accounts, payment or legal decisions.

| File | Use |
|---|---|
| `listing.en.md`, `listing.fr.md` | Name, subtitle, short and full descriptions, keywords, What's New |
| `privacy-policy.en.md`, `privacy-policy.fr.md` | Generated from `src/core/safety/privacy-policy.ts` (a test keeps them identical). Host them at a public URL for both stores. |
| `data-safety.md` | Answers for Google Play's Data safety form and Apple's App Privacy questions |
| `compliance-checklist.md` | Apple Kids Category (1.3, 5.1.1, 2.3.8) and Google Play Families checks, with how LEON meets each one |
| `screenshots.md` | Which screenshots to capture and the sizes each store needs |

## Order of operations
1. 👤 Legal review of the privacy policy (COPPA, GDPR/CNIL). Fill in the `[bracketed]` fields: publisher name, contact email, AI provider. Regenerate the store copies with `UPDATE_POLICY=1 npx vitest run tests/core/privacy-policy.test.ts`.
2. 👤 Host the policy at a public URL (for example GitHub Pages or the publisher's site).
3. 👤 Apple Developer Program ($99/year) and Google Play Console (one-time $25) accounts.
4. Build with EAS (`eas build --platform all --profile production`). Signing keys stay in EAS / the stores, never in the repository or in chat.
5. **Google Play:** personal developer accounts created after 13 Nov 2023 must run a **closed test with at least 12 testers opted in for 14 consecutive days** before production access. Plan for it. Fill in Target audience (ages 5 & under, 6–8), Content rating (IARC), Data safety (`data-safety.md`), and the privacy policy URL. The app targets API 36 (Android 16), which is what new apps need.
6. **App Store:** choose the Kids Category, age bands "5 and under" and "6–8", fill in App Privacy (`data-safety.md`), add the policy URL, upload screenshots, and submit through TestFlight first.
7. Other stores (Amazon Appstore, Samsung Galaxy Store, Huawei AppGallery) accept the same Android build. Each has its own kids/family declaration form. Use the same answers.
