# Gemini Web Turbo Optimizer

![version](https://img.shields.io/badge/version-v1.0.0-4ade80?style=flat-square)
![target](https://img.shields.io/badge/target-gemini.google.com-8ab4f8?style=flat-square)
![license](https://img.shields.io/badge/license-MIT-gray?style=flat-square)

A local userscript that keeps long `gemini.google.com` sessions responsive by trimming older turns, capping tall code blocks, and stripping `backdrop-filter` blur.

*Unofficial tool. Not affiliated with or endorsed by Google.*

## Install

1. Install [Violentmonkey](https://violentmonkey.github.io/) or [Tampermonkey](https://www.tampermonkey.net/).
2. Open [`gemini-web-turbo-optimizer.user.js`](./gemini-web-turbo-optimizer.user.js) and click **Raw**.
3. Confirm the installation prompt in your userscript manager and reload `gemini.google.com`.

Manual instructions are in [SETUP.md](./SETUP.md).

## What it does

- **Old-turn trimming:** Hides turns older than `keepTurns` (`5` by default) using `display: none` so the browser spends less time laying out off-screen DOM nodes.
- **Staged chat open:** Paints the latest `2` turns first when switching to a chat, then restores the rest after `400ms` without jumping the scroll position.
- **Code block caps:**
  - Rounds the outer shell (`18px`) in both light and dark themes.
  - Caps tall `<pre>` blocks at `58vh` with internal scrollbars.
  - Starts large code blocks in older turns as a `190px` preview, with **Preview / Expand** and **Full / Cap** buttons.
- **No backdrop blur:** Disables `backdrop-filter` across the page while leaving normal animations intact.
- **Upward scroll clamp:** Keeps scroll inside the visible turns when trimming is enabled (passive, `requestAnimationFrame`-throttled).
- **Lazy media:** Sets `loading="lazy"` and `decoding="async"` on images in older turns.
- **Floating toggle:** Draggable `Optimize Gemini UI: ON/OFF` pill with a quick `+N hidden` / `Hide older` button. Position persists across reloads.

## Shortcuts

Uses `e.code` so shortcuts work on Windows, Linux, and macOS.

| Keys | Action |
| :--- | :--- |
| `Alt + Shift + O` | Toggle optimizer ON / OFF |
| `Alt + Shift + T` | Show / hide older turns |
| `Alt + Shift + G` | Toggle backdrop blur removal |
| `Alt + Shift + F` | Compact / expand all large code blocks |

Individual toggles and `Reset Floating Button Position` are also available from the Violentmonkey/Tampermonkey extension menu.

## Config

Edit `DEFAULTS` at the top of `gemini-web-turbo-optimizer.user.js`:

| Key | Default | Notes |
| :--- | :--- | :--- |
| `enabled` | `true` | Master toggle |
| `noAnim` | `true` | Disables `backdrop-filter` blur only |
| `capCodeHeight` | `true` | Caps code block height at `58vh` |
| `compactOldCode` | `true` | Previews large code in older turns at `190px` |
| `trimOldTurns` | `true` | Hides turns older than `keepTurns` |
| `scrollLimit` | `true` | Clamps upward scroll to the first visible turn |
| `keepTurns` | `5` | Recent turns kept visible (min `2`) |
| `firstPaintTurns` | `2` | Turns painted immediately on chat open |
| `largeSpanCount` | `200` | Syntax token (`<span>`) threshold for large code (min `40`) |
| `largeCharCount` | `2500` | Character fallback when no syntax spans exist (min `500`) |
| `btnX` / `btnY` | `null` | Saved floating button coordinates |

## Notes on implementation

- Injects at `document-start` and scopes styles under `html.vm-enabled`.
- Avoids setting `display`, `margin`, `border`, or `min-height` directly on Gemini's own wrappers so collapsed code blocks (such as behind *Show code*) do not leave empty gaps.
- Handles newly added `.conversation-container` and `code-block` nodes immediately; batches everything else through `requestIdleCallback` (~200ms).
- Skips collapsing the latest turn while a response is actively streaming.

## Privacy

Runs strictly client-side. No `fetch`/`XHR` calls, no external assets, no tracking. Uses `GM_getValue` / `GM_setValue` only for toggle states and button position.

## License

[MIT](./LICENSE)
