# Release checklist

Legend: [x] done in this repo, [ ] still to do. The app has **not been released** anywhere.

## Engineering
- [x] Typecheck, lint, unit and gateway tests, E2E reference scenario all green
- [x] Demo mode works with no keys and is labelled
- [x] No secrets in the app bundle (keys only in the gateway environment)
- [x] `eas.json` with development / preview / production profiles
- [ ] First EAS build on real devices (needs an `EXPO_TOKEN`; see DELIVERY.md)
- [ ] Native speech recognition (dev build + speech module), then re-check the uncertainty rules on device
- [ ] Encrypted storage for on-device memory
- [ ] Crash reporting chosen with a privacy review (none is included today)
- [ ] Accessibility audit with VoiceOver/TalkBack

## Content and pedagogy
- [ ] Recorded phoneme audio (replaces synthetic approximations)
- [ ] Review of curriculum and stories by a reading specialist
- [ ] Usability sessions with children, under an approved protocol, with parental consent

## AI
- [ ] Run the AI_EVALUATIONS suite with a real key; record the results
- [ ] Deploy the gateway (HTTPS, secret manager, origin allow-list, monitoring without request bodies)
- [ ] Confirm the provider's terms for products used by minors

## Legal and stores
- [ ] Privacy notice reviewed by counsel (current version is a draft)
- [ ] COPPA verifiable parental consent method; GDPR-K/CNIL review for France
- [ ] App Store Kids Category / Google Play Families requirements checked
- [ ] Subscription: implement only after the above, behind the parent gate, with no dark patterns
- [ ] Explicit go/no-go from the product owner before any public release

## LEON Plus (v0.8.0)
- [ ] 👤 Create the subscription group and the products `app.leon.teacher.plus.monthly`, `.annual`, `.family` in App Store Connect and Play Console, with prices and an optional 7-day free trial.
- [ ] Verify receipts on the gateway (App Store Server API / Play Developer API) before trusting a purchase in production.
- [ ] 👤 Publish the subscription terms; check the auto-renew disclosure on the paywall against the current Apple 3.1.2 wording.
- [ ] Test buy, cancel, restore and expiry with sandbox / licence-test accounts on both stores.
- [ ] Check that the APK declares `com.android.vending.BILLING` and that the Play listing mentions in-app purchases.

