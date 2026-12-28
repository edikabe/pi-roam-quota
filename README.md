# Codex Quota

[Français](README.fr.md) · [Roadmap](ROADMAP.md)

For Pi Roam 1.12. Only Pi owners with Read access to the open session can see the badge. The expanded Coding footer follows the session’s main conversation, not subagents. No session or no supported provider means no badge.

The gauge shows **subscription quota**, not API credits. Both built-in providers require OAuth and Use permission. No API-key or third-party provider badge.

For both **OpenAI** and **OpenAI Codex** with ChatGPT sign-in, the bundled `@openai/codex` runs [App Server](https://developers.openai.com/codex/app-server/) via stdio on the Pi server. No global installation required. It uses that machine’s local Codex login, **which may differ from your session**. The tooltip identifies this source. Owners with session access can see this local quota. Install optional npm dependencies for your platform and sign in to Codex with ChatGPT locally (from the checkout: `./node_modules/.bin/codex login`). No conversation or generation request is sent. Tabs share a short in-memory cache.

Every five minutes while displayed, the ring shows remaining quota (84% · 7d), turning amber at 25% and red at 10%. The duration is the quota window (5h or 7d), not a countdown. Hover for reset times. A dash means unavailable. Placement depends on Coding’s footer DOM markers.

Development: `npm ci`, `npm test`, `npm run check`, `npm run test:page` (Chrome, simulated provider).
