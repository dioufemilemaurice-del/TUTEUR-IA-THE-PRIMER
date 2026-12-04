# LEON — Competitive Research (early-reading apps, ages 4–7, US English)

Research date: 2026-12-03.

## Method and limits (read first)

- **Method:** web search only. Direct page fetching was **blocked in this research environment** (DNS refused for `apps.apple.com`, `ello.com`, `ycombinator.com`, `techcrunch.com`). So every claim below comes from search-engine result snippets of the cited URL. The full pages were **not read**.
- **Consequence:** treat prices, ratings and quotes as "reported by the cited page at time of indexing". Re-verify any number before it goes into a pitch, pricing decision or legal doc. Prices often differ between storefronts.
- Vendor claims (efficacy %, "beats Whisper/Google") are marked **[vendor claim]**. I found no independent benchmark for any of them.
- I did not invent data. Where something was not found, it says so. See **Not observed** at the end.

---

## 1. Ello (Read with Ello → Ello 2.0)

- **What it does:** the child reads physical or e-book decodable books aloud to an AI coach ("Ello", an elephant character), and the coach gives feedback. Targets roughly K–3 / ages 4–8. Sources: https://apps.apple.com/us/app/read-with-ello/id1536720182 , https://www.ello.com/decodables
- **Ello 2.0 (newer separate listing):** reading plus math for ages 4–9. "Daily Quests" last up to 15 min/day. The listing says no ads and no in-app purchases, and it is free to explore. Source: https://apps.apple.com/app/id6739630070 . Ello's homepage showed "Get Early Access to Ello 2.0", so the rollout may be in progress (https://ello.com/). Ello also published a guide titled "Read with Ello is now Ello: what changed?" (https://www.ello.com/guides/ello-app/read-with-ello-is-now-ello).
- **Pricing (conflicting):** the access page lists a 7-day trial, then $9.99/mo for e-books or $39.99/mo with paperbacks (https://www.ello.com/access). TechCrunch (Sept 2023) described $24.99/mo for 5 books a month (https://techcrunch.com/2023/09/07/ai-reading-coach-startup-ello-raises-15-million-to-bolster-child-literacy). Ello stated on LinkedIn that everything will have a free tier (https://linkedin.com/company/elloinc).
- **Onboarding:** the parent answers a short questionnaire, which estimates the reading level. The level then adapts automatically, and the parent can override it or match it to the school level. Readiness check: the child can read "I am a cat". Runs on iPhone/iPad iOS 14+, no desktop. Sources: https://www.ello.com/sf , https://www.ello.com/access
- **Voice/ASR:** the reported approach is child-speech recognition down to the phoneme level. Ello says its model outperforms OpenAI Whisper on child speech **[vendor claim]** (https://techcrunch.com/2023/09/07/ai-reading-coach-startup-ello-raises-15-million-to-bolster-child-literacy). Ello's own help guide admits it "can sometimes mishear" children, especially those with a speech difficulty, and that some young kids want a grown-up nearby at first (https://www.ello.com/guides/ello-app/read-with-ello-is-now-ello).
- **Pedagogy:** Science-of-Reading-aligned phonics scope and sequence, with decodable books (https://www.ello.com/decodables).
- **Lessons for LEON:**
  1. The closest analogue to LEON. Expect phoneme-level child ASR to be the moat *and* the top complaint source (see the register). Budget for a child-speech eval set from day one.
  2. Publicly acknowledge mishearing and design a graceful fallback (a parent nearby, "tap if Leon got it wrong").
  3. Keep the first session parent-assisted, with a cheap readiness check in place of a long test.
  4. Free tier plus paid upgrade appears to be where the category is moving (Ello 2.0, Khan Kids, Duolingo ABC are free).

## 2. Reading.com (Learn to Read – Reading.com)

- **What it does:** a **parent-led co-play** phonics app for ages 3–8. Lessons are fully scripted for the adult. It runs from alphabet knowledge to late-1st-grade reading, with about 99 lessons and 60 decodable digital storybooks. Source: https://apps.apple.com/us/app/learn-to-read-reading-com/id1534938305
- **Pricing:** in-app subscription. The US listing showed $12.99/mo and $77.99/yr, though another monthly figure ($19.99) also appeared, so verify. A family plan covers up to 3 profiles. Source: same listing.
- **Onboarding:** reviewers mention a ~5-minute placement test that can skip early lessons (same listing, user review).
- **Voice/ASR:** none found. The adult is the "listener".
- **Pedagogy:** systematic phonics with decodables and scripted adult prompts.
- **Lessons for LEON:**
  1. A parent-script mode is a credible fallback when ASR confidence is low. The adult becomes the judge.
  2. A short placement that can *skip* known content addresses "too easy" complaints.
  3. Users praise it precisely because it is *not* set-and-forget (reviewer quote paraphrased on the listing), so LEON should state its parent role honestly.

## 3. Reading Eggs (Blake eLearning)

- **What it does:** a game-based reading program. The core is 120 lessons, and the suite spans ages ~2–13 (Reading Eggspress covers 7–13). Sources: https://readingeggs.com/reading-program/ , https://www.techlearning.com/learning/classroom-tools/what-is-reading-eggs-and-how-can-i-use-it-to-teach
- **Pricing:** 30-day free trial (https://readingeggs.com/30day/). The international pricing page showed US$13.99/mo (https://international.readingeggs.com/pricing/). Web subscriptions are cancelled only via the Family Dashboard in a browser, not the app, at least 24 h before renewal. App-store purchases must be cancelled with Apple/Google (https://support.readingeggs.com/support/solutions/articles/237659-how-do-i-cancel-my-subscription-).
- **Onboarding:** a placement test gives an estimated reading age and a starting lesson, and it can be retaken (https://www.techlearning.com/learning/classroom-tools/what-is-reading-eggs-and-how-can-i-use-it-to-teach).
- **Voice/ASR:** none found.
- **Pedagogy:** sequenced lessons. Some reviewers say certain activities encourage guessing and that lessons move to not-yet-decodable words (https://www.mumsnet.com/talk/primary/2188336-Yr1-Teachers-Parents-opinions-on-Reading-Eggs).
- **Lessons for LEON:**
  1. A web-only cancel path that differs from the app is a recurring trust problem (see the register). Put cancel in-app or link to it directly.
  2. Avoid multiple-choice mechanics that can be gamed by guessing. Require production (say or blend), not only selection.
  3. Never put non-decodable words in "decode" tasks. Tag every word with the graphemes it requires.

## 4. Khan Academy Kids

- **What it does:** a broad early-learning app (ELA, math, SEL) for ages 2–8. It is free with no ads, subscriptions or IAP (nonprofit). Sources: https://www.khanacademy.org/kids/pricing , https://apps.apple.com/us/app/khan-academy-kids/id1378467217
- **Reading content:** letter recognition and sounds, phonics and blending, sight words, and comprehension (https://www.khanacademy.org/kids/ela). It is aligned to Common Core and the Head Start ELOF (App Store listing).
- **Onboarding:** an adaptive learning path where each child starts at their own level and moves at their own pace (https://www.khanacademy.org/kids/pricing).
- **Voice/ASR:** none found.
- **Design:** a character-led cast and a learning path. Common Sense Media parent reviews note occasional glitches (https://www.commonsensemedia.org/app-reviews/khan-academy-kids/user-reviews/adult).
- **Lessons for LEON:**
  1. The free benchmark is very high. LEON's paid value must come from what Khan Kids lacks (listening to the child read aloud, plus individual feedback).
  2. "No ads, no IAP" is a strong parent-trust signal worth matching in the child surface.

## 5. Lingokids

- **What it does:** a "Playlearning" app for ages 2–8 with 3,000+ activities, 650+ learning goals and licensed partners (e.g., Disney, Blippi, OUP). Source: https://apps.apple.com/app/lingokids/id1002043426
- **Pricing:** freemium. The free tier is capped daily (sources conflict on the limit: https://lingokids.com/home-pt vs https://www.positioniseverything.net/tools/lingokids/). The US listing showed Plus at $14.99 and Plus Yearly at $89.99 (https://apps.apple.com/us/app/lingokids-play-and-learn/id1002043426?l=el). Cancellation goes through the store (https://help.lingokids.com/hc/en-us/articles/360007745577-Cancelation-Process-App-Store).
- **Voice/ASR:** not determined.
- **Lessons for LEON:**
  1. A daily-cap freemium model drives conversion but also billing complaints (see the register). Make the trial end date and price explicit on one screen.
  2. Breadth (3,000+ activities) is not LEON's game. Depth in one skill is the differentiator.

## 6. Buddy.ai

- **What it does:** a voice-first animated AI character tutor, mainly for English as a second language, for ages 3–8. Sources: https://apps.apple.com/us/app/id1255783056 , https://techcrunch.com/2024/10/31/buddy-ai-is-using-ai-and-gaming-to-help-children-learn-english-as-a-second-language
- **Voice/ASR:** a proprietary child-speech recognizer ("BSR"). Reported training volume ranges from 5,000 to 25,000+ hours of children's speech depending on the source, and it reportedly "outperforms Google" on kids' speech **[vendor claim, inconsistent figures]**. Sources: https://www.eschoolnews.com/digital-learning/2025/04/25/what-i-learned-building-ai-tool-kids/ , https://www.unite.ai/buddy-ai-children-language-learning-speech-recognition/ , https://aimresearch.co/?p=12560 . TechCrunch notes that off-the-shelf ASR struggles with children and that COPPA compliance was a hurdle.
- **Pricing:** a subscription with a trial. Third-party figures vary (e.g., $12.49/mo, $49.99/yr per https://www.papora.com/learn-english/buddy-ai-reviews/), unverified.
- **Lessons for LEON:**
  1. Even with a large proprietary child-ASR, users still report "doesn't understand my 3-year-old" (register). Scope LEON to ages 4+ and constrained vocabulary, which is a much easier task than open conversation.
  2. Trial screens that don't show the renewal price generate complaints. Show the amount.
  3. Treat COPPA as a design input from the start.

## 7. Readability (Readability Tutor, e4Site)

- **What it does:** the child reads aloud, the app flags problem words and asks spoken comprehension questions, and parents get a dashboard. Aimed at K–6. Sources: https://apps.apple.com/us/app/readability-reading-tutor/id1477213383 , https://readabilitytutor.com
- **Pricing:** the listing showed $19.99/mo and $139.99/yr (may be outdated). Source: App Store listing above, via search snippet.
- **Voice/ASR:** the vendor FAQ says the app "may flag correct words", citing accents and dialects (https://www.readabilitytutor.com/faqs/why-readability-tutor-may-flag-correct-words). Claims 41% fluency improvement in 6 weeks **[vendor claim]**.
- **Lessons for LEON:**
  1. False rejections (correct word marked wrong) are the single most damaging ASR failure. LEON should prefer "accept when unsure" for well-attempted words.
  2. Wait time matters. Reviewers complain it either waits too long on unrecognized words or gives the answer too early (register).
  3. Publish an honest FAQ on misrecognition, as Readability did.

## 8. Duolingo ABC

- **What it does:** a free early-literacy app for preschool to grade 2. It has 700+ short lessons on letters, phonics, sight words and vocabulary, works offline, and has no ads or IAP. Sources: https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568 , https://apptopia.com/google-play/app/com.duolingo.literacy/about
- **Voice/ASR:** speech recognition for read-aloud games (letter sounds, words). Requires microphone permission and is enabled during setup (https://www.commonsense.org/education/reviews/duolingo-abc-learn-to-read , https://www.commonsensemedia.org/app-reviews/duolingo-abc-learn-to-read).
- **Design:** Duolingo-style bite-size lessons and rewards. One parent review raised concern about "dopamine hits". There is no multi-profile support, so it works best with one child per device (Common Sense Media, above).
- **Lessons for LEON:**
  1. Make microphone permission part of a guided parent setup, with a clear reason and a fallback if denied.
  2. Support multiple child profiles on one device (a common gap).
  3. Calibrate rewards. Parents notice and dislike excessive reward loops.

## 9. Brilliant (design reference, not a kids' reading app)

- **What it does:** interactive "learn by doing" STEM lessons. Its tutor character Koji can see on-screen state and what the learner tried, and stays on topic. Sources: https://brilliant.org/ , https://brilliant.org/help/features/how-does-koji-work/
- **Motion/design:** Koji is built with Rive state machines. One rig runs on iOS/Android/web, and the character reacts to live lesson states (e.g., nods, reactions scaled to problem difficulty). Koji has no mouth, so "who is talking" had to be animated explicitly. Rive events sync the streak animation with the counter. Rive was preferred over Lottie because designers own animations and developers only trigger states. Sources: https://rive.app/blog/brilliant-builds-its-math-and-coding-tutor-character-with-rive , https://rive.app/blog/how-brilliant-org-motivates-learners-with-rive-animations
- **Pricing:** Premium plus a Family plan of up to 6 accounts (https://brilliant.org/help/pricing-and-plans/what-s-the-brilliant-family-plan/). Dollar prices are not on the official help pages. Third-party sites cite ~$149/yr (unverified).
- **Lessons for LEON:**
  1. Use a state-machine character (Rive has a React Native runtime) driven by tutor state: listening / thinking / speaking / celebrating / encouraging.
  2. Always signal visually *who is speaking and when the mic is open*. This is critical for pre-readers.
  3. The tutor should "see" what the child attempted and react to it, not to a generic script.

## 10. Pok Pok (design reference)

- **What it does:** a Montessori-inspired digital toy box for ages 2–6. It has no winning or losing, no timers, scores or stars, a mostly language-free UI, soft colors, hand-drawn art and recorded sounds. Apple Design Award winner. Sources: https://developer.apple.com/news/?id=5bcex7xf , https://www.sketch.com/blog/pok-pok/ , https://playpokpok.com
- **Pricing:** not found in my searches.
- **Lessons for LEON:**
  1. A low-stimulation aesthetic (no flashing, no frantic audio) suits ages 4–5 and earns parent trust.
  2. A language-free navigation layer is needed because users can't read yet. Use icons, voice and the character.
  3. Avoid timers and punitive fail states in reading tasks.

## 11. SplashLearn

- **What it does:** game-based math and reading app. The App Store listing says ages 2–11 (https://apps.apple.com/KR/app/id672658828).
- **Pricing / cancellation:** subscription. Its help center says cancellation is not available in the mobile app and must be done on the website (parent account) or with Apple/Google/Amazon (https://support.splashlearn.com/hc/en-us/articles/12275167904018-How-parents-can-cancel-trial-or-a-subscription).
- **Voice/ASR, pedagogy detail:** not determined.
- **Lessons for LEON:** in-app cancel, or one tap to the store's manage page, plus a reminder before the trial converts.

---

## 12. YC Request for Startups — "The Primer"

- According to search snippets of https://www.ycombinator.com/rfs (page not directly fetched), the Fall 2026 RFS "The Primer" asks for an **adaptive AI tutor for children aged ~4–10, with reading/phonics as the initial focus**. It references the tutor in Neal Stephenson's *The Diamond Age*.
- A third-party mirror (https://modelence.com/yc-rfs-fall-2026/the-primer) attributes it to Andrew Miklas and suggests starting with an MVP. That is a secondary source, so verify on the YC page.
- **Implication for LEON:** the RFS frames the bar as *adaptive* tutoring (an instructional engine), not a chatbot. LEON's skill model, mastery logic and listening loop are the core, and the character/LLM layer is the interface.

---

## 13. Evidence-based pedagogy references

### IES / WWC Practice Guide: *Foundational Skills to Support Reading for Understanding in Kindergarten Through 3rd Grade* (Foorman et al., July 2016)
Source: https://ies.ed.gov/ncee/wwc/PracticeGuide/21 (EPUB: https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/wwc_foundationalreading_070516.epub). Each recommendation has implementation steps, obstacles and an evidence rating. I did **not** retrieve the evidence ratings.

1. **Teach academic language skills**, including inferential and narrative language and vocabulary.
2. **Develop awareness of the segments of sounds in speech and how they link to letters** (phonological/phonemic awareness tied to letters). Summary: https://www.collaborativeclassroom.org/blog/ieswwc-rec-pt-2-awareness-of-segments-of-snds-in-spch-2/
3. **Teach students to decode words, analyze word parts, and write and recognize words.**
4. **Ensure each student reads connected text every day** to support accuracy, fluency and comprehension.

**LEON mapping:** Rec 2 means phoneme tasks should be linked to graphemes, not sounds alone. Rec 3 calls for decoding plus encoding (spelling/building words). Rec 4 calls for a daily decodable read-aloud, which is where ASR adds value. Rec 1 calls for oral language talk around stories.

### UFLI Foundations (University of Florida Literacy Institute)
Sources: https://ufli.education.ufl.edu/foundations/ , https://ufli.education.ufl.edu/foundations-materials/

- **Structure (UFLI's materials page):** 148 lesson plans, made up of 10 "Getting Ready" (phonological awareness), 128 concept lessons and 10 review lessons. The manual is sold via Ventris Learning, and toolbox resources are free.
- **Early order (per a third-party chart, https://www.flyingthroughphonics.com/post/what-is-ufli-foundations, not verified on UFLI's own page):** Unit 1a introduces single letters roughly in the order **a, m, s, t, p, f, i, n, o, d, c, u, g, b**. Unit 1b (lessons ~18–34) introduces **e, k, h, r, l, w, j, y, x, qu, v, z**. The general pattern: high-utility continuous consonants and short vowels come first, so CVC words can be decoded early. Later phases (digraphs, VCe, vowel teams etc.) were not verified in this research.
- **Licensing constraints (https://ufli.education.ufl.edu/copyright/ , https://ufli.education.ufl.edu/faq/):** the manual is copyrighted and may not be duplicated in any form. UFLI's name and brand may not be used to market commercial products or to imply endorsement. UFLI suggests phrasing such as "created to align with UFLI's scope and sequence" rather than "UFLI-aligned". Commercial use requires written permission.
- **LEON rule:** do **not** copy UFLI lesson text, word lists, decodable passages, slides or assets. LEON writes its own sequence, informed by public research principles (continuous sounds early, short vowels early, cumulative decodables). Do not market LEON as "UFLI-aligned" without written permission.

---

## Parity check (2026-12-04)
| Seen in | Feature | LEON |
|---|---|---|
| Ello | Child reads book pages aloud, app listens | "I'll read" on every page; feedback only (D-030) |
| Reading.com | Parent judges in co-play | "A grown-up listens" setting |
| Duolingo ABC, Reading Eggs | Letter tracing | Sand Beach: letters (4 alphabets) and digits |
| Khan Kids, SplashLearn | Logic: patterns, shapes | Two free-play games |
| Duolingo ABC | Several child profiles | Profiles in the parent space |
| Ello 2.0 | Short daily sessions | Daily lesson time set by the parent |
| Reading.com | ~60 decodable books | 71 strictly checked books in 4 languages |

Still behind (needs budget): professional per-story illustration, recorded human voices and sung songs, a child-speech evaluation set.

## Not observed

- Could not open **any** page directly (WebFetch DNS-blocked for apps.apple.com, ello.com, ycombinator.com, techcrunch.com). Everything relies on search snippets.
- Not found: Pok Pok pricing, Lingokids and SplashLearn speech/ASR approach, Brilliant official dollar prices, Ello's exact onboarding questions, the full text of the YC RFS, IES evidence ratings, UFLI's own published scope-and-sequence chart and its later phases, and current App Store star ratings/counts for any app (not read reliably).
- No independent (non-vendor) benchmarks of child ASR accuracy for Ello, Buddy.ai, Readability or Duolingo ABC.
- No Reddit threads surfaced in searches for these apps.
