# B cut

A free, open source video editor that runs entirely in your browser. Your videos never leave your device.

**B cut is a fork of [OpenCut](https://github.com/OpenCut-app/OpenCut)** (specifically the archived [`opencut-classic`](https://github.com/opencut-app/opencut-classic) codebase), with additional fixes and features focused on Korean-language support and usability. See [Credits](#credits).

## Why?

- **Privacy**: Your videos stay on your device — everything runs locally in the browser.
- **Free**: No paywalls, no account required to edit.
- **Open source**: MIT licensed. Fork it, self-host it, build on it.

## Features added in this fork

- **Korean (Hangul) support**: Fixed an IME bug that crashed the on-canvas text editor while composing Korean/Japanese/Chinese; added Korean UI font fallback and Korean (`ko`) to the auto-caption language list.
- **Font picker**: Replaced the plain font-name text input with a searchable dropdown (1,900+ Google Fonts with live previews), working **My fonts** / **Favorites** tabs, per-font favoriting, and the ability to **add your own font files** (`.ttf` / `.otf` / `.woff` / `.woff2`), stored locally and re-applied on reload.
- **Clearer errors**: Video preview relies on WebCodecs, which browsers only enable in a **secure context**. Opening the app over a plain-http LAN IP silently disables it; B cut now detects this and shows an actionable banner instead of a misleading "unsupported codec" message.

## Getting started

### Prerequisites

- [Bun](https://bun.sh/docs/installation)

> Docker is **not required** for the editor. Projects and media are stored locally in the browser (IndexedDB). Docker/Postgres/Redis are only needed for optional account/auth features.

### Setup

```bash
# 1. Clone
git clone https://github.com/uncleB-dev/b-cut.git
cd b-cut

# 2. Environment file (defaults work out of the box)
cp apps/web/.env.example apps/web/.env.local   # Windows PowerShell: Copy-Item apps/web/.env.example apps/web/.env.local

# 3. Install & run
bun install
bun run dev:web
```

Then open **http://localhost:3000** (or **http://127.0.0.1:3000**).

> ⚠️ **Use `localhost` or `127.0.0.1`, not a LAN IP address.** Browsers only enable video decoding (WebCodecs) in a secure context. `http://localhost` and `http://127.0.0.1` qualify; a plain-http address like `http://192.168.x.x` does not, and video preview will be disabled there.

## Project structure

- `apps/web/` — Next.js web application (the editor)
- `apps/desktop/` — native desktop shell (in progress, opt-in)
- `rust/` — platform-agnostic core (GPU compositor, effects, WASM bindings)
- `docs/` — architecture and subsystem documentation

## Credits

B cut is built on the excellent work of the **OpenCut** project and its contributors.

- Upstream: [opencut-app/opencut-classic](https://github.com/opencut-app/opencut-classic) (archived) and the active rewrite at [opencut-app/opencut](https://github.com/opencut-app/opencut).
- OpenCut is MIT licensed; this fork preserves the original copyright and license (see [LICENSE](LICENSE)).

This is an independent fork and is **not** affiliated with or endorsed by the OpenCut project. The "OpenCut" name and logo belong to their respective owners.

## License

[MIT](LICENSE) — © 2025–2026 OpenCut contributors, and B cut contributors for changes in this fork.
