<div align="center">

# Gemini Web Optimizer

**Lightweight userscript for keeping long `gemini.google.com` sessions fast and responsive.**

<p>
  <a href="[https://raw.githubusercontent.com/Tamil-Mutharasan/Gemini-Web-Optimizer/main/Gemini-Web-Optimizer.js](https://raw.githubusercontent.com/Tamil-Mutharasan/Gemini-Web-Optimizer/main/Gemini-Web-Optimizer.js)">
    <img src="[https://img.shields.io/badge/Install_Script-v1.0.0-22c55e?style=for-the-badge&logo=javascript&logoColor=000000](https://img.shields.io/badge/Install_Script-v1.0.0-22c55e?style=for-the-badge&logo=javascript&logoColor=000000)" alt="Install Script v1.0.0" />
  </a>
  <img src="[https://img.shields.io/badge/Target-gemini.google.com-3b82f6?style=for-the-badge](https://img.shields.io/badge/Target-gemini.google.com-3b82f6?style=for-the-badge)" alt="Target" />
  <img src="[https://img.shields.io/badge/Runtime-100%25_Client--Side-14b8a6?style=for-the-badge](https://img.shields.io/badge/Runtime-100%25_Client--Side-14b8a6?style=for-the-badge)" alt="Client-Side" />
  <a href="./LICENSE">
    <img src="[https://img.shields.io/badge/License-MIT-64748b?style=for-the-badge](https://img.shields.io/badge/License-MIT-64748b?style=for-the-badge)" alt="MIT License" />
  </a>
</p>

<p>
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="#what-it-does">Features</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#shortcuts">Shortcuts</a> &nbsp;·&nbsp;
  <a href="#configuration">Configuration</a> &nbsp;·&nbsp;
  <a href="./setup.md">Setup Guide</a>
</p>

</div>

> [!NOTE]
> **Unofficial tool.** Not affiliated with, endorsed by, or sponsored by Google.

---

## What It Does

<table>
  <tr>
    <td width="50%" valign="top">
      <b>Old-Turn Trimming</b><br/>
      Hides conversation turns older than <code>keepTurns</code> (default <code>5</code>) with <code>display: none</code> to cut off-screen DOM layout cost in long threads.
    </td>
    <td width="50%" valign="top">
      <b>Staged Chat Open</b><br/>
      Paints the latest <code>2</code> turns first when switching chats, then restores the remaining kept turns after <code>400ms</code> without shifting scroll position.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>Smart Code Block Caps</b><br/>
      Applies <code>18px</code> rounded shells (light &amp; dark theme), caps tall blocks at <code>58vh</code>, and starts large older code blocks as a <code>190px</code> preview with <b>Preview/Expand</b> and <b>Full/Cap</b> toggles.
    </td>
    <td width="50%" valign="top">
      <b>No Backdrop Blur</b><br/>
      Strips expensive GPU <code>backdrop-filter</code> blur rules across the page while keeping native UI animations intact.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>Upward Scroll Clamp</b><br/>
      Uses a passive, <code>requestAnimationFrame</code>-throttled listener to prevent scrolling past the first visible turn when trimming is active.
    </td>
    <td width="50%" valign="top">
      <b>Draggable Floating Toggle</b><br/>
      Move the <code>Optimize Gemini UI: ON/OFF</code> pill anywhere on screen. Includes a quick <code>+N hidden / Hide older</code> button and persists coordinates across reloads.
    </td>
  </tr>
</table>

---

## Install

1. Install **[Violentmonkey](https://violentmonkey.github.io/)** *(recommended)* or **[Tampermonkey](https://www.tampermonkey.net/)**.
2. Open **[`Gemini-Web-Optimizer.js`](./Gemini-Web-Optimizer.js)**, copy the script (or click **Raw**), and add it to your userscript manager.
3. Reload `https://gemini.google.com/`.

> [!TIP]
> Need step-by-step instructions? See **[setup.md](./setup.md)**.

---

## Architecture

```mermaid
flowchart LR
    A["document-start"] --> B["Scoped CSS<br/>html.vm-enabled"]
    A --> C["MutationObserver"]
    C -->|"New turn / code-block"| D["Immediate pass<br/>before paint"]
    C -->|"Other mutations"| E["Batched (~200ms)<br/>requestIdleCallback"]
    D --> F{"Response<br/>streaming?"}
    F -->|"Yes"| G["Skip collapsing<br/>latest turn"]
    F -->|"No"| H["Trim turns, lazy images<br/>& attach code controls"]
```

- **Safe collapsed blocks:** Never sets `display`, `margin`, `border`, or `min-height` directly on Gemini's own wrappers, so collapsed code (e.g. behind *Show code*) stays completely hidden with no empty gaps.
- **Lazy media:** Automatically sets `loading="lazy"` and `decoding="async"` on images inside older turns.

---

## Shortcuts

Uses physical `e.code` keys so shortcuts work identically on **Windows, Linux, and macOS**.

| Shortcut | Action |
| :--- | :--- |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>O</kbd> | Toggle optimizer **ON / OFF** |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>T</kbd> | **Show / hide** older turns |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>G</kbd> | Toggle **backdrop blur** removal |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>F</kbd> | **Compact / expand** all large code blocks |

<details>
<summary><b>Extension Menu Commands (9 toggles)</b></summary>
<br/>

Accessible from the Violentmonkey / Tampermonkey toolbar icon on `gemini.google.com`:

- `Optimize Gemini UI: ON / OFF (Alt+Shift+O)`
- `Toggle: Trim Old Turns (Alt+Shift+T)`
- `Toggle: Upward Scroll Limit`
- `Toggle: No Backdrop Blur (Alt+Shift+G)`
- `Toggle: Cap Code Height 58vh`
- `Toggle: Compact Preview on Old Code`
- `Compact All Large Code Blocks (Alt+Shift+F)`
- `Expand All Large Code Blocks`
- `Reset Floating Button Position`

</details>

---

## Configuration

Edit the `DEFAULTS` object at the top of [`Gemini-Web-Optimizer.js`](./Gemini-Web-Optimizer.js):

| Key | Default | Description |
| :--- | :---: | :--- |
| `enabled` | `true` | Master switch for all optimizations |
| `noAnim` | `true` | Disables `backdrop-filter` blur only |
| `capCodeHeight` | `true` | Caps tall `<pre>` blocks at `58vh` |
| `compactOldCode` | `true` | Collapses large code in older turns to `190px` |
| `trimOldTurns` | `true` | Hides turns older than `keepTurns` |
| `scrollLimit` | `true` | Clamps upward scroll to the first visible turn |
| `keepTurns` | `5` | Recent turns kept visible (min `2`) |
| `firstPaintTurns` | `2` | Turns painted immediately on chat open |
| `largeSpanCount` | `200` | Syntax token (`<span>`) threshold for large code (min `40`) |
| `largeCharCount` | `2500` | Character fallback when no syntax spans exist (min `500`) |
| `btnX` / `btnY` | `null` | Saved floating pill coordinates |

---

## Privacy

| Check | Details |
| :--- | :--- |
| **Network requests** | None (`fetch` / `XHR` not used) |
| **Telemetry / tracking** | None |
| **Local storage** | `GM_getValue` / `GM_setValue` for toggle states &amp; button position only |

---

## License

Released under the [MIT License](./LICENSE).
