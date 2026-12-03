import { AnthropicChooser } from './anthropic';
import { createGateway, RateLimiter } from './gateway';

/**
 * Environment:
 *   ANTHROPIC_API_KEY      required — read by the Anthropic SDK, server-side only
 *   PORT                   default 8787
 *   LEON_ALLOWED_ORIGINS   comma-separated web origins allowed to call (native apps send no Origin)
 *   LEON_RATE_PER_MIN      default 30 requests per client IP per minute
 */
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is not set. The gateway refuses to start without a server-side key.');
  process.exit(1);
}

const port = Number(process.env.PORT ?? 8787);
const allowedOrigins = (process.env.LEON_ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const server = createGateway({
  chooser: new AnthropicChooser(),
  allowedOrigins,
  limiter: new RateLimiter(Number(process.env.LEON_RATE_PER_MIN ?? 30), 60_000),
});
server.listen(port, () => console.log(`LEON gateway listening on :${port} (origins: ${allowedOrigins.join(', ') || 'none'})`));
