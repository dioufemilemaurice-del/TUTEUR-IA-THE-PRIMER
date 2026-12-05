import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

import { AccountStore } from './accounts';
import { AnthropicChooser } from './anthropic';
import { createGateway, RateLimiter } from './gateway';
import { AnthropicStoryWriter } from './story';
import { DEFAULT_TTS, ElevenLabsTts } from './tts';
import { AzurePronunciation } from './assess';
import { purchaseVerificationFromEnv } from './purchases';
import { costConfigFromEnv, CostEngine } from './costs';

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
 *
 * Cost control (server/src/costs.ts, docs/COST_CONTROL.md). Without a global AND a provider budget, no paid call is made:
 *   LEON_BUDGET_GLOBAL_USD        monthly cap for all paid providers together
 *   LEON_BUDGET_PROVIDERS_JSON    monthly cap per provider, e.g. {"anthropic":200,"elevenlabs":50,"azure-speech":30}
 *   LEON_BUDGET_PLANS_JSON        monthly allowance per subscription, default {"free":0,"plus-monthly":1.5,"plus-annual":1.5,"plus-family":1.5}
 *   LEON_BUDGET_ACCOUNT_USD       optional monthly ceiling for every family; LEON_BUDGET_ACCOUNTS_JSON per-family caps {"family:<id>":0.5}
 *   LEON_PRICES_JSON              price overrides (see DEFAULT_PRICES); an unpriced model is refused
 *   LEON_COST_CONCURRENCY (2), LEON_COST_RATE_PER_MIN (20), LEON_COST_MAX_RETRIES (2), LEON_COST_MAX_CONTEXT_TOKENS (8000), LEON_COST_CACHE_ENTRIES (256)
 *   LEON_KILL_ALL=1, LEON_KILL_PROVIDERS=anthropic,elevenlabs   kill switches
 *   LEON_COSTS_FILE               counters file (default: <accounts file>.costs.json when LEON_ACCOUNTS=file:…; otherwise in memory)
 *   ADMIN_TOKEN                   enables GET /v1/admin/costs and POST /v1/admin/costs/kill (Bearer); unset → 404
 */
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is not set. The gateway refuses to start without a server-side key.');
  process.exit(1);
}

const accountsMode = process.env.LEON_ACCOUNTS ?? '';
const accountsFile = accountsMode.startsWith('file:') ? accountsMode.slice(5) : null;
const accounts = accountsFile ? (existsSync(accountsFile) ? AccountStore.restore(readFileSync(accountsFile, 'utf8')) : new AccountStore()) : accountsMode === 'memory' ? new AccountStore() : undefined;
/** Debounced atomic write of a snapshot (tmp file + rename, mode 0600). */
function persister(file: string | null, snapshot: () => string | undefined): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return () => {
    if (!file || timer) return;
    timer = setTimeout(() => {
      timer = null;
      const data = snapshot();
      if (data === undefined) return;
      const tmp = `${file}.tmp`;
      writeFileSync(tmp, data, { mode: 0o600 });
      renameSync(tmp, file);
    }, 200);
  };
}
const persistAccounts = persister(accountsFile, () => accounts?.snapshot());

// Cost counters use the same snapshot mechanism as accounts (fails closed on a bad config).
const costConfig = costConfigFromEnv(process.env);
const costsFile = process.env.LEON_COSTS_FILE || (accountsFile ? `${accountsFile}.costs.json` : null);
const costs = costsFile && existsSync(costsFile) ? CostEngine.restore(readFileSync(costsFile, 'utf8'), costConfig) : new CostEngine(costConfig);
const persistCosts = persister(costsFile, () => costs.snapshot());
costs.onChange = persistCosts;
if (costConfig.globalCapUsd === undefined) console.warn('[costs] LEON_BUDGET_GLOBAL_USD is not set: no paid provider call will be made (local fallbacks only).');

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
  costs,
  onCostsChanged: persistCosts,
  adminToken: process.env.ADMIN_TOKEN || undefined,
});
server.listen(port, () => console.log(`LEON gateway listening on :${port} (origins: ${allowedOrigins.join(', ') || 'none'})`));
