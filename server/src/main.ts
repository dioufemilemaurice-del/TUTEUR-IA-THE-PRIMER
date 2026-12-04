import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

import { AccountStore } from './accounts';
import { AnthropicChooser } from './anthropic';
import { createGateway, RateLimiter } from './gateway';
import { AnthropicStoryWriter } from './story';
import { DEFAULT_TTS, ElevenLabsTts } from './tts';
import { AzurePronunciation } from './assess';
import { purchaseVerificationFromEnv } from './purchases';

/**
 * Environment:
 *   ANTHROPIC_API_KEY      required — read by the Anthropic SDK, server-side only
 *   PORT                   default 8787
 *   LEON_ALLOWED_ORIGINS   comma-separated web origins allowed to call (native apps send no Origin)
 *   LEON_RATE_PER_MIN      default 30 requests per client IP per minute
 *   LEON_ACCOUNTS          'memory' (dev) or 'file:/path/accounts.json' (persisted, single instance) enables families/sync/schools
 *   ELEVENLABS_API_KEY     optional — enables GET /v1/tts (natural voice for book pages); server-side only
 *   LEON_TTS_VOICE_EN/FR/ES/PT  ElevenLabs voice ids the publisher is licensed to use
 *   LEON_TTS_MODEL         default eleven_multilingual_v2
 *   AZURE_SPEECH_KEY, AZURE_SPEECH_REGION  optional — enables POST /v1/assess (children's read-aloud scoring); needs ffmpeg on PATH
 *   POST /v1/purchases/verify (LEON Plus receipts) is on when either store is set up:
 *   APPLE_ROOT_CA_FILES    comma-separated paths to Apple root certificates (.cer, from apple.com/certificateauthority)
 *   APPLE_APP_ID           numeric App Apple ID (needed to accept Production transactions); APPLE_BUNDLE_ID default app.leon.teacher
 *   GOOGLE_PLAY_SERVICE_ACCOUNT_FILE  path to the Play Console service-account JSON; ANDROID_PACKAGE default app.leon.teacher
 *   LEON_ALLOW_TEST_PURCHASES=1  accept sandbox / licence-tester purchases (testing only)
 */
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is not set. The gateway refuses to start without a server-side key.');
  process.exit(1);
}

const accountsMode = process.env.LEON_ACCOUNTS ?? '';
const accountsFile = accountsMode.startsWith('file:') ? accountsMode.slice(5) : null;
const accounts = accountsFile ? (existsSync(accountsFile) ? AccountStore.restore(readFileSync(accountsFile, 'utf8')) : new AccountStore()) : accountsMode === 'memory' ? new AccountStore() : undefined;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const persistAccounts = () => {
  if (!accountsFile || !accounts || saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const tmp = `${accountsFile}.tmp`;
    writeFileSync(tmp, accounts.snapshot(), { mode: 0o600 });
    renameSync(tmp, accountsFile);
  }, 200);
};

const port = Number(process.env.PORT ?? 8787);
const allowedOrigins = (process.env.LEON_ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const server = createGateway({
  chooser: new AnthropicChooser(),
  allowedOrigins,
  limiter: new RateLimiter(Number(process.env.LEON_RATE_PER_MIN ?? 30), 60_000),
  storyWriter: new AnthropicStoryWriter(),
  // 'memory' loses families and classes on restart; 'file:' keeps them (single instance).
  accounts,
  onAccountsChanged: persistAccounts,
  tts: process.env.ELEVENLABS_API_KEY
    ? new ElevenLabsTts(process.env.ELEVENLABS_API_KEY, {
        model: process.env.LEON_TTS_MODEL ?? DEFAULT_TTS.model,
        voices: { 'en-US': process.env.LEON_TTS_VOICE_EN ?? '', 'fr-FR': process.env.LEON_TTS_VOICE_FR ?? '', 'es-ES': process.env.LEON_TTS_VOICE_ES ?? '', 'pt-BR': process.env.LEON_TTS_VOICE_PT ?? '' },
      })
    : undefined,
  assess: process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION ? new AzurePronunciation(process.env.AZURE_SPEECH_KEY, process.env.AZURE_SPEECH_REGION) : undefined,
  purchases: purchaseVerificationFromEnv(process.env),
});
server.listen(port, () => console.log(`LEON gateway listening on :${port} (origins: ${allowedOrigins.join(', ') || 'none'})`));
