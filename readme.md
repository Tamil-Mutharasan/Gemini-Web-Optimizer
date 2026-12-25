<div align="center">

# Gemini Web Turbo Optimizer

**Lightweight userscript for keeping long `gemini.google.com` sessions fast and responsive.**

<p>
  <a href="https://raw.githubusercontent.com/Tamil-Mutharasan/Gemini-Web-Turbo-Optimizer/main/Gemini-Web-Turbo-Optimizer.js">
    <img src="https://img.shields.io/badge/Install_Script-v1.0.0-22c55e?style=for-the-badge&logo=javascript&logoColor=000000" alt="Install Script v1.0.0" />
  </a>
  <img src="https://img.shields.io/badge/Target-gemini.google.com-3b82f6?style=for-the-badge" alt="Target" />
  <img src="https://img.shields.io/badge/Runtime-100%25_Client--Side-14b8a6?style=for-the-badge" alt="Client-Side" />
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-64748b?style=for-the-badge" alt="MIT License" />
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
2. Open **[`Gemini-Web-Turbo-Optimizer.js`](./Gemini-Web-Turbo-Optimizer.js)**, copy the script (or click **Raw**), and add it to your userscript manager.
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
