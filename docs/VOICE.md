# Leon's voice

## Today
- **Phone voice** (expo-speech) everywhere, as before. Isolated phonemes ("mmm", "sss") are approximations; the phone voice often adds a vowel.
- **Pre-rendered clips** (new): `src/core/voice/clips.ts` lists every fixed line — sounds, taught words, heart words, hand-written stories (≈ 2 100 lines, ≈ 18 000 characters for 4 languages). `scripts/voice/render.mts` renders them with **ElevenLabs** (`eleven_multilingual_v2`) and regenerates `src/content/voice/clips.ts`; `speak()` plays a clip when one exists for the exact line and falls back to the phone voice otherwise. The key is read on the build machine only.
- **Book pages in connected mode** (new): `GET /v1/tts` on the gateway voices shared-reading pages with ElevenLabs; the key is a server environment variable; text is screened, ≤ 280 characters, cached; no child data is sent (never lines with the child's name).

## To switch it on (paid)
1. ElevenLabs paid plan (commercial licence). The fixed lines of all 4 languages cost < 20 000 characters to render once.
2. Choose one warm, clear voice per language in `scripts/voice/voices.json`; a native speaker approves it.
3. `ELEVENLABS_API_KEY=… npx tsx scripts/voice/render.mts` → commit `assets/voice/**` and `src/content/voice/clips.ts`.
4. Listen to every isolated sound in `docs/voice/QA_<locale>.md` with a reading specialist. TTS — ElevenLabs included — is not reliable on bare phonemes: replace any impure sound with a human recording (same file name).
5. Gateway: set `ELEVENLABS_API_KEY` and `LEON_TTS_VOICE_EN/FR/ES/PT`.

Phoneme control: ElevenLabs phoneme tags (IPA/CMU) work only for English and only on some models; other languages use alias rules. That is why sounds stay on the QA list.
