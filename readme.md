<div align="center">

# ⚡ Gemini Web Turbo Optimizer

**Keep `gemini.google.com` fast, lightweight, and clutter-free — without touching your network or data.**

<p>
  <img src="https://img.shields.io/badge/Version-5.2.0-4ade80?style=for-the-badge&logo=javascript&logoColor=1e1f20" alt="Version 5.2.0" />
  <img src="https://img.shields.io/badge/Target-gemini.google.com-8ab4f8?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Target" />
  <img src="https://img.shields.io/badge/Privacy-100%25%20Local-34d399?style=for-the-badge&logo=shield&logoColor=1e1f20" alt="100% Local" />
  <img src="https://img.shields.io/badge/Dependencies-Zero-facc15?style=for-the-badge" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/License-MIT-a78bfa?style=for-the-badge" alt="MIT License" />
</p>

<p>
  <a href="#-quick-install"><b>⚡ Quick Install</b></a> •
  <a href="#-features"><b>✨ Features</b></a> •
  <a href="#-keyboard-shortcuts"><b>⌨️ Shortcuts</b></a> •
  <a href="#%EF%B8%8F-configuration"><b>⚙️ Configuration</b></a> •
  <a href="#-how-it-works"><b>🧠 How It Works</b></a> •
  <a href="#-privacy--security"><b>🔒 Privacy</b></a>
</p>

</div>

---

> **⚠️ Disclaimer:** This is an **unofficial community userscript** and is not affiliated with, endorsed by, or sponsored by Google.

---

## ✨ Features

<table>
  <tr>
    <td width="50%">
      <h3>✂️ Old-Turn Trimming</h3>
      Automatically hides older conversation turns with <code>display: none</code> (keeps the latest <b>5 turns</b> visible by default) so long chats stop bogging down the browser.
    </td>
    <td width="50%">
      <h3>🚀 Fast Chat Opening</h3>
      Renders the most recent <b>2 turns</b> first when a chat opens, then reveals the remaining kept turns after <code>400ms</code> without shifting your scroll position.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>💻 Smart Code Blocks</h3>
      Rounded <code>18px</code> shells with light/dark theme support, height capped at <b><code>58vh</code></b>, and automatic <b><code>190px</code> preview mode</b> for large code in older turns.
    </td>
    <td width="50%">
      <h3>🪟 No Backdrop Blur</h3>
      Disables expensive GPU <code>backdrop-filter</code> blur rules across the page while keeping native UI animations smooth and intact.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>🛑 Upward Scroll Limit</h3>
      Uses a passive, frame-throttled scroll listener to stop accidental upward scrolling past the first visible turn when trimming is active.
    </td>
    <td width="50%">
      <h3>🎛️ Draggable ON/OFF Pill</h3>
      Floating <b><code>Optimize Gemini UI: ON/OFF</code></b> pill with a quick <code>+N hidden / Hide older</code> button. Drag it anywhere—position persists across reloads.
    </td>
  </tr>
</table>

---

## ⚡ Quick Install

1. Install **[Violentmonkey](https://violentmonkey.github.io/)** *(recommended)* or **[Tampermonkey](https://www.tampermonkey.net/)** on Chrome, Edge, Brave, or Firefox.
2. Open **[`gemini-web-turbo-optimizer.user.js`](./gemini-web-turbo-optimizer.user.js)** in this repository.
3. Click the **Raw** button in the top-right corner.
4. Click **Confirm installation** when your userscript manager prompts you.
5. Open or refresh **[gemini.google.com](https://gemini.google.com/)**.

> Need manual installation steps? Check out the full **[SETUP.md](./SETUP.md)** guide.

---

## ⌨️ Keyboard Shortcuts

Works across **Windows, Linux, and macOS** (uses physical `e.code` keys so `Alt` remapping on macOS does not break shortcuts).

| Shortcut | Action |
| :--- | :--- |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>O</kbd> | Toggle Optimizer **ON / OFF** |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>T</kbd> | **Show / Hide** older conversation turns |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>G</kbd> | Toggle **No Backdrop Blur** |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>F</kbd> | **Compact / Expand** all large code blocks |

<details>
<summary><b>📋 Userscript Extension Menu Commands (click to expand)</b></summary>
<br>

Open your userscript manager icon while on `gemini.google.com` to access every toggle individually:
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

## ⚙️ Configuration

Customize defaults by editing the `DEFAULTS` object at the top of [`gemini-web-turbo-optimizer.user.js`](./gemini-web-turbo-optimizer.user.js):

| Option | Default | Description |
| :--- | :---: | :--- |
| `enabled` | `true` | Master switch for all optimizations |
| `noAnim` | `true` | Strips `backdrop-filter` blur effects (animations remain enabled) |
| `capCodeHeight` | `true` | Caps tall code blocks to `58vh` with internal scroll |
| `compactOldCode` | `true` | Collapses large code blocks in older turns to a `190px` preview |
| `trimOldTurns` | `true` | Hides conversation turns older than `keepTurns` |
| `scrollLimit` | `true` | Clamps upward scrolling at the first visible turn |
| `keepTurns` | `5` | Number of recent turns kept visible (minimum `2`) |
| `firstPaintTurns` | `2` | Turns drawn immediately on chat open before revealing the rest |
| `largeSpanCount` | `200` | Syntax token (`<span>`) threshold to classify code as large (minimum `40`) |
| `largeCharCount` | `2500` | Character threshold when no syntax spans exist (minimum `500`) |
| `btnX` / `btnY` | `null` | Saved coordinates of the floating toggle pill |

---

## 🧠 How It Works

```text
document-start
  ├── Injects scoped CSS rules under html.vm-enabled (no layout overrides on Gemini elements)
  ├── Watches DOM via MutationObserver
  │     ├── New turn / code-block → handled immediately before paint
  │     └── Background changes    → batched (~200ms) via requestIdleCallback
  ├── Detects streaming state so active responses aren't collapsed mid-generation
  ├── Marks images in older turns with loading="lazy" and decoding="async"
  └── Persists toggle states & button coordinates via GM_getValue / GM_setValue
