# Codex Quota

[Français](README.fr.md) · [Changelog](CHANGELOG.md) · [Roadmap](https://github.com/edikabe/pi-roam-quota/blob/main/ROADMAP.md)

**See your remaining Codex subscription quota in the Coding sidebar.** The ring shows the available 5-hour and weekly windows. Click it to choose providers and how often the reading updates.

## Install

In Pi Roam 1.12 or later (1.x), open **Plugins → Add plugin** and paste:

```text
git:github.com/edikabe/pi-roam-quota
```

Sign in to Codex with ChatGPT on the machine running Pi Roam. **The displayed quota belongs to that machine’s local Codex account**, not necessarily to the account used by your current session. Sign in with the same account for matching results. The plugin does not read API credits.

## Use the gauge

Open a session using **OpenAI** or **OpenAI Codex** with OAuth and Use permission. Only Pi owners with Read access to the session see the gauge. It follows the main conversation. It stays hidden in a collapsed sidebar, outside sessions, with an API key or with an unsupported provider.

- **84% · 7d** means 84% remaining over the weekly window, not seven days until reset. Hover to see reset times and the last reading. The ring turns amber at 25% and red at 10%.
- Click the gauge or open **Your preferences → Codex Quota**. Both providers are enabled by default. Choose a refresh interval from 1 to 30 minutes (default: 5). Disabling a provider hides its gauge and stops its readings without disconnecting the provider.
- A dash means no valid reading. Check the local Codex login and the native npm dependency for your platform. From a development checkout, use `./node_modules/.bin/codex login` to sign in.

## Data and development

The bundled `@openai/codex` runs [Codex App Server](https://developers.openai.com/codex/app-server/) via stdio. No global installation is required. The plugin requests account status and limits, not a model response. It sends no conversation content and does not request Pi’s OAuth token. Tabs share a short in-memory cache. Placement depends on Coding’s footer DOM markers.

Run `npm ci` with optional dependencies, `npm test`, `npm run check` and `npm run test:page` (Chrome, simulated providers).
