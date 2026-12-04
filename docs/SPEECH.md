# Children's speech: what the reference apps use, and what LEON does

Researched 2026-12-04. Sources are at the end; marketing claims are marked as such.

## 1. What others use

| Product | Speech technology (public information) | Notes |
|---|---|---|
| **Ello** | Proprietary recogniser trained on thousands of hours of children reading aloud (volunteer recordings), self-supervised learning | Built in-house; not available to others |
| **Amira Learning** (Pearson in Canada) | Proprietary ASR "built for children's voices"; picks among ~60 micro-interventions; reports down to the phoneme; LLM (Claude) for comprehension conversations | Efficacy figures come from the vendor |
| **Google Read Along** | Google's on-device speech recognition (Assistant stack); audio stays on the phone, works offline; **tuned for recall** (accepts more, so a child is rarely told "wrong" by mistake) | Free; model not available to third parties |
| **Microsoft Reading Coach / Reading Progress** | **Azure AI Speech pronunciation assessment** (per-word accuracy, omissions, insertions, mispronunciations) | Available to any developer; en-US, fr-FR, es-ES, pt-BR are all supported locales |
| **SoapBox Labs** | Kid-specific voice engine (ages 2+) | Acquired by Curriculum Associates (Nov 2023); **no new outside contracts** |
| **Research** | Whisper fine-tuned on children's speech (Kid-Whisper, MyST corpus: WER ≈ 8.6 % on medium); DrivenData children's ASR benchmark | MyST is licensed for academic research only — not for a commercial product |

## 2. What LEON does (v0.7.0)

Three layers, best available first; all keep **"uncertain never counts against the child"** (non-negotiable 3) and keep the judgement in LEON's own tested code (`src/core/agent/assessment.ts`, `src/core/agent/pronunciation.ts`).

1. **On-device recogniser** (default, all modes) — iOS/Android system recogniser with `requiresOnDeviceRecognition`, like Read Along: audio never leaves the phone. Matching is recall-tuned (any plausible hypothesis counts; a "not yet" needs a confident, single, clearly different word).
2. **Consented cloud scoring** (new, connected mode, off by default, parental gate) — the recording goes to the family's LEON gateway, converted to 16 kHz WAV, sent with the expected text to **Azure pronunciation assessment**; only per-word scores come back; audio is never stored or logged. LEON decides: read at accuracy ≥ 60; "not yet" only if the recogniser is ≥ 0.8 confident, the word was attempted and scored < 25; omissions and everything else are "uncertain".
3. **A grown-up listens** (Reading.com-style co-play) — no microphone at all; the adult taps "read it right / not yet".

## 3. What is still needed (people or money)

- An Azure Speech resource and a data-processing agreement with Microsoft covering children's audio (COPPA / GDPR-K review) before turning layer 2 on for real families.
- **Measure, don't assume**: record (with consent) a test set of children aged 4–7 reading LEON's words in each language and measure false "not yet" rates per layer. Target: false "not yet" < 2 %.
- A children's model of our own (Ello's route) needs thousands of consented hours — out of reach without a funded data programme. A commercially licensed children's corpus or a vendor such as SoapBox (closed to new customers) would be the alternatives.
- On-device Whisper (`whisper.rn`, quantised tiny/base) is technically possible with a development build but adult-trained Whisper is weak on 4–7-year-olds; without a commercially usable children's fine-tune it would not beat layer 1.

## Sources
- Ello: https://www.ello.com (technology pages); earlier research notes in docs/BENCHMARK.md
- Amira: Pearson Canada "How it works" / FAQ (pearsoncanadaschool.com/literacy/products/amira-learning); Claude customer story (claude.com/customers/amira)
- Google Read Along: Android Developers Blog, "On-device ML design insights" (2020) — android-developers.googleblog.com/2020/06/on-device-ML-design-insights.html
- Microsoft: Reading Coach language settings (support.microsoft.com); "Speech pronunciation assessment is generally available" (techcommunity.microsoft.com); Azure language support, pronunciation assessment tab (learn.microsoft.com/azure/ai-services/speech-service/language-support); REST short audio (learn.microsoft.com/azure/ai-services/speech-service/rest-speech-to-text-short)
- SoapBox Labs: Curriculum Associates press release (Nov 2023); EdWeek Market Brief; The Journal (Dec 2023)
- Kid-Whisper / MyST: arXiv "Kid-Whisper: Towards bridging the performance gap in automatic speech recognition for children vs. adults"; MyST licence (academic research)
- whisper.rn: github.com/mybigday/whisper.rn (Expo prebuild only, GGML models 75 MB+)
