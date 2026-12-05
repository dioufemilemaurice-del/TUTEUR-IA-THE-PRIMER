# Cost control (gateway)

LEON's connected features call paid providers from the gateway: Anthropic (explanation choice and decodable story drafts), ElevenLabs (natural voice for book pages) and Azure AI Speech (read-aloud scoring). The **Cost Control Engine** (`server/src/costs.ts`, D-071) sits in front of every one of those calls. It decides whether a call may happen, reserves its estimated cost, and records what it really cost.

When it says no, **the child keeps playing locally**. The app already has a local path for every connected feature, and the gateway's answer tells it which one to use:

| Feature | Route | Local fallback in the app |
|---|---|---|
| Explanation after a miss | `POST /v1/explain` | Deterministic engine (`DeterministicProvider`), labelled "no AI" |
| New decodable story | `POST /v1/story` | A library story |
| Natural voice for a book page | `GET /v1/tts` | Pre-rendered clips, then the device voice |
| Read-aloud scoring | `POST /v1/assess` | On-device recognition; uncertain results never count against the child |

A blocked response looks like `{"error":"connected_feature_unavailable","fallback":"budget"}`. It has machine codes only. It never contains words for the child and never contains a purchase prompt. The app treats any non-200 as "use the local path". No app change was needed for this.

## Architecture

```
request ─► IP rate limit (gateway) ─► account id ─► handler ─► CostEngine.run()
                                                    │
   1. per-account rate limit (requests/minute)      │  fallback: rate_limited (429)
   2. response cache (non-personal content only)    │  hit: free, no provider call
   3. dedupe of identical in-flight requests        │  joiners share one call and one charge
   4. kill switches (global, per provider)          │  fallback: kill_switch (503)
   5. price known for provider+model?               │  fallback: price_unknown (503)
   6. context cap (estimated input + max_tokens)    │  fallback: context_too_large (413)
   7. per-account concurrency (default 2)           │  fallback: concurrency (429)
   8. ATOMIC reservation of the estimate against:   │  fallback: budget (503)
        global cap → provider cap → account cap
        (min of the plan allowance and any account cap)
   9. provider call; transient 429/5xx retried up to the retry cap, each retry reserved again
  10. commit the ACTUAL cost from the provider's usage, or release on failure
  11. reconciliation log (estimate vs actual), admin alerts at 50 / 80 / 100 % of the global cap
```

- **Account id.** A request with a family device token (`Authorization: Bearer <deviceToken>`) is billed to `family:<id>`. Any other request is billed to `anon:<hash of the IP>` on the free plan. Raw IPs are never stored.
- **Plan.** When `POST /v1/purchases/verify` confirms a subscription and the request carries a family device token, the engine records that family's plan until the store's expiry date. The plan ids come from `src/core/commerce/plans.ts`. Without a verified subscription, the account is on the free plan.
- **Estimate.** For token models, the input estimate is `ceil(prompt characters / 3) + 400` tokens, which includes the system prompt and the structured-output overhead. The output estimate is `max_tokens`, which bounds thinking plus text. TTS is estimated from the exact character count. Assessment is estimated from the converted WAV duration, which is at most 15 s.
- **Actual cost.** The Anthropic adapters report `usage` (input, output, cache write and cache read tokens) through a meter. They report it *before* checking the output, so a refused or rejected answer is still counted. For TTS the actual cost is the characters sent. For Azure it is the audio seconds. If a provider reports nothing, the engine commits the estimate. A timed-out (aborted) call is also committed at its estimate, because the provider may have billed it. Only a call that failed without being sent, or that was answered with an error, is released.
- **Atomicity.** The check and the reservation run in one synchronous block, so Node cannot interleave another request between them. Amounts are integer micro-dollars. A test fires 50 concurrent requests and checks that they cannot overspend. This holds for **one gateway instance**. Several instances need a shared counter, such as Redis `INCRBY` with a Lua check-and-reserve or a database row lock. That choice is still to be made, along with the accounts database (docs/DELIVERY.md).
- **Retries.** SDK-level retries are off (`maxRetries: 0`), so every attempt is visible to the engine and budgeted. Story re-drafts after a failed decodability check are separate paid calls. Their number is capped at `1 + LEON_COST_MAX_RETRIES`.
- **Model routing.** `pickModel(provider, requested, candidates)` picks the cheapest priced model whose tier is at least the requested model's tier. With the default table, each request keeps its model: Opus is tier 3 and Sonnet is tier 2. If a cheaper model of the same tier is priced, it is used, and the explain response's `model` field says which one ran.
- **Cache.** The cache is a small LRU (256 entries, 16 MB by default) keyed by SHA-256. It is used **only for TTS of screened book text**, which is not personal and is shared across families. Explanations (which may carry a filtered utterance), assessments (the child's voice) and stories (meant to vary) are never cached. Explanations and assessments are deduped only within the same account.

## Default limits

| Limit | Default | Variable |
|---|---|---|
| Global monthly cap | **none, so no paid call** | `LEON_BUDGET_GLOBAL_USD` |
| Per-provider monthly cap | **none, so no paid call to that provider** | `LEON_BUDGET_PROVIDERS_JSON` |
| Plan allowance per subscription per month | free $0, every Plus plan $1.50 | `LEON_BUDGET_PLANS_JSON` |
| Account ceiling (all accounts) | none, so the plan allowance applies | `LEON_BUDGET_ACCOUNT_USD` |
| Account caps (specific families) | none | `LEON_BUDGET_ACCOUNTS_JSON` |
| Concurrency per account | 2 | `LEON_COST_CONCURRENCY` |
| Requests per account per minute | 20 | `LEON_COST_RATE_PER_MIN` |
| Retries per paid call | 2 | `LEON_COST_MAX_RETRIES` |
| Max context (input estimate + max_tokens) | 8 000 tokens | `LEON_COST_MAX_CONTEXT_TOKENS` |
| Cache entries | 256 | `LEON_COST_CACHE_ENTRIES` |
| Kill switches | off | `LEON_KILL_ALL=1`, `LEON_KILL_PROVIDERS=anthropic,elevenlabs,azure-speech` |

Months are calendar months in UTC. Counters reset when a new month starts, and the previous month is kept for the dashboard.

## Prices

`DEFAULT_PRICES` in `server/src/costs.ts` holds **estimates**. Each one cites its official pricing page and is rounded up:

| Provider / model | Default (estimate) | Source |
|---|---|---|
| anthropic / claude-opus-5-5 | $5 in / $25 out per MTok (list $4 / $20, +25 %) | platform.claude.com/docs/en/about-claude/pricing |
| anthropic / claude-sonnet-5-5 | $2.50 / $12.50 per MTok (list $2 / $10, +25 %) | same |
| elevenlabs / eleven_multilingual_v2 | $0.30 per 1 000 characters (assumed, above the plan rates we know of) | elevenlabs.io/pricing/api |
| azure-speech / pronunciation-assessment | $0.0005 per second (≈ $1.80 per audio hour, assumed) | azure.microsoft.com/…/speech-services/ |

Replace them with your contracted rates:

```bash
LEON_PRICES_JSON='{"anthropic":{"claude-opus-5-5":{"inputPerMTokUsd":4,"outputPerMTokUsd":20,"tier":3}},
                   "elevenlabs":{"eleven_turbo_v2_5":{"perCharUsd":0.00015,"tier":1}}}'
```

A model set to `null` is removed. **A provider/model with no price is refused**, so `LEON_TTS_MODEL` must name a priced model. An invalid JSON value, a negative number or an unknown provider stops the gateway at start.

## Setting budgets

Here is a minimal production setup for 1 000 paying families:

```bash
LEON_BUDGET_GLOBAL_USD=1500
LEON_BUDGET_PROVIDERS_JSON='{"anthropic":1000,"elevenlabs":300,"azure-speech":200}'
# Optional: change the per-subscription allowance (default 1.50) or give free users a small trial allowance
LEON_BUDGET_PLANS_JSON='{"plus-monthly":1.5,"plus-annual":1.5,"plus-family":2.5}'
# Optional: stop one family that looks like abuse
LEON_BUDGET_ACCOUNTS_JSON='{"family:AbC123":0}'
```

Every layer must pass. An account's effective cap is the **lower** of its plan allowance and any account cap. Raising an account cap above the plan allowance does nothing. To give someone more, change the plan allowance or move them to a different plan.

## When a quota is hit

1. The engine refuses before any provider call and counts the refusal by reason (`blocked` on the dashboard).
2. The route answers `503 {"error":"connected_feature_unavailable","fallback":"budget"}`. Rate and concurrency refusals answer 429, an oversized context answers 413, and a failed provider call answers 502 with `fallback: "provider"`.
3. The app uses its local path (table above). The child sees the same activity with the deterministic explanation, a library book or the device voice. **Nothing is shown to the child about money, limits or subscriptions.** The deterministic explanation is still labelled as not AI (non-negotiable 5).
4. When the global cap reaches 50 %, 80 % and 100 %, the gateway logs one alert line per threshold per month (`[costs] ALERT global spend 80% of cap …`) and keeps it in memory for the dashboard. A request refused because of the global cap also triggers the 100 % alert.

## Kill switches

- At start: set `LEON_KILL_ALL=1` or `LEON_KILL_PROVIDERS=elevenlabs`.
- At runtime, without a restart (kept in the counters file):

```bash
curl -X POST https://gateway.example/v1/admin/costs/kill \
  -H "authorization: Bearer $ADMIN_TOKEN" -H 'content-type: application/json' \
  -d '{"target":"anthropic","on":true}'      # target: "all" | "anthropic" | "elevenlabs" | "azure-speech"
```

## Admin dashboard

`GET /v1/admin/costs` with `Authorization: Bearer $ADMIN_TOKEN` returns JSON with these fields:

- the month
- global spent, reserved, cap, percent and kill state
- the same per provider
- spend per plan
- the top 20 accounts, **as 12-character hashes only**
- paid request count and blocked counts by reason
- the limits
- cache hits
- alerts
- reconciliation: estimated vs actual for the month, plus the last 20 entries
- the price table in force

The token is compared in constant time, using SHA-256 of both values and `timingSafeEqual`. When `ADMIN_TOKEN` is unset, both admin routes answer **404**. Admin calls also go through the IP rate limiter. The routes send no CORS headers, so call them from a server or terminal, not a browser page.

## Persistence

The counters (current and previous month), the verified plans, the runtime kill switches, the alerts and the last 200 reconciliation entries are saved with the **same snapshot mechanism as the accounts store**. The engine produces a `snapshot()` string, and `main.ts` writes it atomically (temporary file, then rename, mode 0600, debounced 200 ms). The file is `LEON_COSTS_FILE`, or `<accounts file>.costs.json` when `LEON_ACCOUNTS=file:…`. Without either, counters live in memory and **reset on restart**, so production must set one. In-flight reservations are not persisted. A restart during a call loses only that call's reservation, never committed spend.

## Environment variables

| Variable | Meaning |
|---|---|
| `LEON_BUDGET_GLOBAL_USD` | Monthly global cap. Unset means no paid calls. |
| `LEON_BUDGET_PROVIDERS_JSON` | `{"anthropic":…, "elevenlabs":…, "azure-speech":…}` monthly caps. A missing provider means no paid calls to it. |
| `LEON_BUDGET_PLANS_JSON` | Per-subscription monthly allowance by plan (`free`, `plus-monthly`, `plus-annual`, `plus-family`). |
| `LEON_BUDGET_ACCOUNT_USD` | Optional ceiling for every account. |
| `LEON_BUDGET_ACCOUNTS_JSON` | Per-account caps, keyed `family:<id>` (or `anon:<hash>` from the dashboard). |
| `LEON_PRICES_JSON` | Price overrides (see above). |
| `LEON_COST_INSTANCES` | Number of gateway instances (default 1). Every money cap is divided by it, so the total across instances stays under each cap without a shared counter (D-079). Route a family to one instance (sticky on `Authorization`). |
| `LEON_COST_CONCURRENCY`, `LEON_COST_RATE_PER_MIN`, `LEON_COST_MAX_RETRIES`, `LEON_COST_MAX_CONTEXT_TOKENS`, `LEON_COST_CACHE_ENTRIES` | Limits (see the defaults above). |
| `LEON_KILL_ALL`, `LEON_KILL_PROVIDERS` | Kill switches. |
| `LEON_COSTS_FILE` | Counters file. |
| `ADMIN_TOKEN` | Enables the admin routes. Use a long random value from your secret manager. |

## Known limits

- One instance only (see Atomicity). The per-account rate limiter and the cache are also per instance.
- The app does not yet send the family device token to `/v1/explain`, `/v1/story`, `/v1/tts` and `/v1/assess`. Until it does, every call is anonymous (free plan, $0 by default), so connected AI stays off even for Plus families. The client change goes in `src/core/agent/providers.ts` (`RemoteProvider`) and `src/services/{voice,stories,cloudSpeech}.ts`. It must also send the token with `POST /v1/purchases/verify`.
- If a provider bills more than our estimate, for example because of a tokenizer change, the actual cost is recorded truthfully and logged (`actual above estimate`). The cap can then be exceeded by that difference. Watch the reconciliation totals and raise the price table if they drift.
- The prices are estimates until the operator sets contracted rates.

## Plans without family sync (D-079)
When the gateway confirms a LEON Plus purchase from a device that has no family token, it creates an empty family (random id, no data) or adds the device to the family already holding that subscription, and returns a `deviceToken` once. The app keeps it as `household.gatewayToken` and sends it on connected calls. A subscription's allowance is held by one family at a time: replaying the proof from another family moves it, never doubles it.
