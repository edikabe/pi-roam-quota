# Roadmap

## Shipped
[GitHub releases](https://github.com/edikabe/pi-roam-quota/releases) lists published versions and tags.

## 0.1.0 — validated scope
- [x] Show remaining quota and a color-coded ring in the Coding footer.
- [x] Follow the active session’s main model provider only.
- [x] Use the bundled official Codex App Server for both OpenAI and OpenAI Codex subscriptions. No direct quota endpoint or Pi token handling.
- [x] Verify the quota read with an existing local ChatGPT login and identify this source on hover.
- [x] Exclude API credits and key-based providers.
- [x] Validate the unified badge and tooltip with Julien.
- [x] Check session switching in browser tests for both provider types.
- [x] Add per-provider switches and a personal refresh interval (1–30 minutes, default 5).
- [x] Open preferences from the gauge and verify persistence in browser tests.
- [x] Validate the settings and live automatic refresh with Julien.

## Unscheduled ideas
- Claude, GitHub Copilot and Mistral: evaluate available subscription quota sources later (deferred, outside 0.1.0).
- All-provider overview (deferred).
