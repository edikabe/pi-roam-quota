# OpenAI subscription quota

**Keep ChatGPT sign-in and Codex separate.** I found no verified way in `@earendil-works/pi-ai` 1.12.0 to read remaining ChatGPT 5-hour or weekly percentages from a regular Responses API call. The plugin labels its separate local Codex source; it does not calculate the balance from token counts.

- **OpenAI → Sign in with ChatGPT** uses `api.openai.com/v1` with direct token sharing. `onResponse` forwards HTTP headers; the adapter recognizes subscription and workspace exhaustion errors, not a remaining balance. [Provider](../node_modules/@earendil-works/pi-ai/dist/providers/openai.js#L11) · [OAuth](../node_modules/@earendil-works/pi-ai/dist/auth/oauth/openai-chatgpt.js#L23) · [Responses](../node_modules/@earendil-works/pi-ai/dist/api/openai-responses.js#L154)
- **API throttling:** `x-ratelimit-remaining-requests` and `x-ratelimit-remaining-tokens` and their `x-ratelimit-reset-*` counterparts describe request/token limits, not subscription percentages. [OpenAI rate limits](https://developers.openai.com/api/docs/guides/rate-limits/)
- **Codex** uses a separate ChatGPT backend. Pi forwards HTTP headers on SSE, not the WebSocket path, and can read `resets_at` on a limit error. Neither establishes a ChatGPT balance. [Provider](../node_modules/@earendil-works/pi-ai/dist/providers/openai-codex.js#L10) · [Transport](../node_modules/@earendil-works/pi-ai/dist/api/openai-codex-responses.js#L208) · [Error handling](../node_modules/@earendil-works/pi-ai/dist/api/openai-codex-responses.js#L1251)
- **Codex-only option:** [OpenAI Codex App Server](https://developers.openai.com/codex/app-server/) exposes `account/rateLimits/read` (JSON-RPC, not a Responses REST endpoint). Match windows by `windowDurationMins` (300 or 10080), compute `100 - usedPercent`, and display `resetsAt` when available. Do not assume Codex windows apply to direct ChatGPT sign-in.

## What the plugin can observe in Pi Roam 1.12

The low-level SDK callback is not the plugin hook. [Generation](../node_modules/@earendil-works/pi-durable/dist/harness/generation.js#L150) uses [conversation stream settings](../node_modules/@earendil-works/pi-durable/dist/harness/types.d.ts#L653), which do not offer `onResponse`. The [afterResponse hook](../node_modules/@earendil-works/pi-durable/dist/harness/types.d.ts#L1099) receives an [AssistantMessage](../node_modules/@earendil-works/pi-ai/dist/types.d.ts#L401), not the raw HTTP response. Its usage is per request, not the subscription balance.

## Live diagnostic — OpenAI, ChatGPT sign-in

A minimal streaming Responses request with structured user input, `store: false` and no `max_output_tokens` returned HTTP 200 and `response.completed`. No response header or streamed field matching the quota filters identified a subscription balance, time window or reset. This applies to the tested request only. An earlier HTTP 400 response was inconclusive. The temporary diagnostic was removed; it did not persist credentials or response content.

## Local App Server trial

Tested the official `@openai/codex` CLI 0.180.0 on macOS arm64 in a temporary directory. `codex app-server --listen stdio://` accepted `initialize`, `initialized`, `account/read` (`refreshToken: false`), then `account/rateLimits/read`. The existing local ChatGPT login returned a `codex` bucket with a weekly window (`windowDurationMins: 10080`), `usedPercent` and `resetsAt` (Unix seconds). No 5-hour window was present. No inference request or Pi Roam token was needed. This is the CLI account, not proof of identity with the Pi Roam session. For both OpenAI and OpenAI Codex OAuth, the plugin now uses only this source. The worker reports a boolean eligibility flag, never session credentials.
