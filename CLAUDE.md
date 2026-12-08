# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A collection of animated, single-page `.html` tutorials for non-technical end users. Each tutorial is one self-contained file in `tutorials/`. There is no package manager, linter or test suite. All CSS and JS are inline, and pages have no external dependencies, so they work offline when opened directly. A small static website (see **Website** below) lists every tutorial so users can watch them in a browser.

On-screen copy should stay plain and short.

## Requirements for every new tutorial

- **"Create a new tutorial"** means creating a new `tutorials/<topic>-tutorial.html` file. Never overwrite or repurpose an existing tutorial.
- **Format.** One self-contained `.html` motion tutorial with inline CSS/JS, no external dependencies, and an animated mock of the real app UI.
- **Accuracy.** Base every step, menu name, label and tip on the app's official documentation, and represent it faithfully. Do not invent, add or imply steps, options or behavior the docs don't support. If the docs are unclear or say a feature has limits (plan, platform, admin setting), reflect that rather than guess.
- **Content.** Simple and easy to understand: short step titles, one plain instruction per step, and an optional short tip.
- **Smooth motion.** All steps flow seamlessly. Use a single persistent cursor that is never reset or re-created between steps, glides between targets with no jumps, and follows the continuity invariant so the screen never flashes or re-renders between consecutive steps.
- **Auto replay.** The tutorial auto-plays all steps on load and loops back to step 1 after the last step.
- **Two buttons:**
  - **▶ Play**: auto-plays the full tutorial and repeats.
  - **■ Stop**: stops auto-play and lets the current motion finish.
- **Three languages.** English, Simplified Chinese (`zh-Hans`) and Traditional Chinese (`zh-Hant`), with the EN / 简体 / 繁體 switch in the header (see **Languages** below). Copy the language block from an existing tutorial and translate every shell text: title, header, badge, notes, source note, step titles, instructions, tips, group labels and the Done message.
- **Step list.** The user can click any step to run its motion.
  - While playing, clicking a step jumps there, continues auto-play and repeats the full loop.
  - While stopped, clicking a step plays only that step.

## Website

`site/` is the website users visit: a home page plus a copy of every tutorial. It is built by a script, so it never needs a server.

- `catalog.json`: one entry per tutorial (`file`, `title`, `description`, `category`, `added`, optional `hidden`, and `zh-Hans` / `zh-Hant` objects holding that language's `title`, `description` and `category`). Anything missing shows in English, and the build lists entries with no Chinese title. Edit it by hand to change what the home page shows. Set `"hidden": true` to leave a tutorial off the site (no card, no copy in `site/`) while keeping its entry; delete the flag to show it again.
- `site-src/index.html`: the home page template (search, category chips, cards and a player that opens each tutorial in a frame at `#/watch/<slug>`). The slug is the file name without `-tutorial.html`. Its CSS and JS live in `site-src/assets/home.css` and `site-src/assets/home.js`; only the `catalog` JSON block stays inline, because the build fills it. (Tutorials keep their CSS/JS inline.)
- `build-site.py`: run `python build-site.py` after creating, editing or deleting a tutorial. It adds new tutorials from `tutorials/` to `catalog.json` (category `General`, empty description) and drops missing ones. It then rebuilds `site/`, copying every other file and folder in `site-src/` (such as `assets/`) as is.
- After it adds a tutorial, fill in that entry's `description`, `category`, `zh-Hans` and `zh-Hant` in `catalog.json`, then run the build again.
- The home page has the same language switch, in the header and in the player bar. It saves the choice in `localStorage` (`lang`) and opens tutorials as `<file>?lang=<code>`.
- `site/` is generated: never edit it by hand. Upload the whole folder to the static host.
- Preview the site with `cd /d/user-docs && python -m http.server 8765 --directory site`. Keep the server out of `site/` itself, so Windows doesn't lock the folder during a build.

## Previewing and verifying

Opening a file directly works for a human. For automated checks with Playwright, serve it over HTTP, because `file://` is blocked:

```
cd /d/user-docs && python -m http.server 8765    # then http://localhost:8765/tutorials/<tutorial>.html?v=N
```

- Bump `?v=N` after each edit. The browser caches the page, and stale results have been mistaken for real bugs.
- A full loop can take close to a minute. Long single `browser_evaluate` calls can kill the browser, so record step changes into `window.__seq` with a `setInterval` and read them back in short calls.
- To detect clipped mock-UI content, compare the bounding rects of mock UI elements against their container. Check at phone (~390px), laptop and wide (~1600px) widths.
- When stopping the server, kill only the process on port 8765, not every `python.exe`.

## Page architecture

**Mock screen.** `#screen` contains two layers:
- `#scene`: the replaceable mock UI.
- A single persistent SVG `.cursor`: never re-created, so the pointer is never reset between steps.

Transient overlays (such as `.keys` keycaps and `.ripple`) are appended to `#screen` and cleaned up on a fresh render.

**Sizing.** Everything inside the mock screen is sized in `em`. A container's own `cq*` units do not refer to itself, so keep `container-type` on a wrapper, never on `.screen`. Otherwise sizes silently fall back to viewport units and content clips on wide windows.

**Full-window layout** (every tutorial; copy it from an existing one for new tutorials): the page fills the window and never scrolls. The query container is a `.fit` wrapper with `container-type:size`, and `.screen` is `min(100cqw,160cqh)` wide, so it becomes the biggest 16:10 box that fits. `fitCaption()` reserves the tallest caption's height, so the screen keeps one size for every step. The left `.sidebar` holds the steps, the foldable `#notes` cards (`fitSide()` folds them when space runs out) and a `.src` note. If the sidebar still scrolls, `go()` scrolls it to keep the active step in view. At ≤820px wide or ≤520px tall, the page falls back to a stacked, scrolling layout.

Shell class names (`.sidebar`, `.notes`, `.ngrid`, `.ncard`, `.fit`, `.src`, `.uilang`, `.hdr-r`) must not be reused inside a mock UI. Mocks already use `.side`, `.card` and `.tile`.

**Languages.** The `/* ---------- language ---------- */` block at the top of the script picks `LANG` from `?lang=`, then `localStorage`, then the browser language. English stays inline in the page; `TR` holds the Chinese text. On load, elements with `data-i18n="key"` get `TR[LANG][key]`, `TR[LANG].steps[i]` is merged into `steps[i]` right after the `steps` array, and text inside JS uses `L('key', 'English')`. The switch (`#uilang`) reloads the page with the new `?lang=`; it is removed when the tutorial runs inside the home page's player, whose bar has its own switch.
- Mock app screens stay in English, as on an English-language PC or phone. The Chinese instructions quote the English menu names, for example “Settings” in `zh-Hans` and 「Settings」 in `zh-Hant`, with a Chinese gloss in brackets where it helps. Do not invent Chinese UI labels.
- `zh-Hans` uses mainland terms (设置, 点击, 网络); `zh-Hant` uses Taiwan terms (設定, 點選, 網路).
- Names in the language block (`UI_LANGS`, `LANG`, `TR`, `tr`, `L`, `.uilang`, `.hdr-r`) must not be reused in a tutorial's own code.

**UI builders** are template-string functions that return the mock UI's HTML. Animation targets are found through `data-k="…"` attributes or ids.

**Steps** live in a `steps` array. Each entry has:
- `t`: the title.
- `h`: the instruction text.
- `tip`: the hint.
- `html()`: the step's starting screen.
- `setup()` (optional): extra DOM to add after `html()`, such as a dialog that should already be open.
- `async run(my)`: the animation.

**Continuity invariant (the important one).** In `go(i)`, if the previous step finished and `i === cur + 1`, the scene is **not** re-rendered and `run()` continues on the live DOM. So the DOM a step leaves behind must equal what the next step's `html()` + `setup()` would build. When changing a step's ending, update the following step's `html()`/`setup()` to match.

**Cancellation.** Every `go()` increments a global `token`. `run(my)` must check `if (my !== token) return;` after each `await`, and helpers such as `keys()` and `type()` take `my` for the same reason. `finished` is set only when a run completes uninterrupted.

**Animation helpers:**
- `move(sel)`: the cursor glides, with duration scaled by distance.
- `click(sel, highlight)`: move, yellow `.hl` pulse, press and ripple.
- `keys([...], my)`: animated keycaps.
- `type(el, text, my)`.

**Playback modes.** `playing` is toggled by the ▶ Play and ■ Stop buttons. The page loads in Play mode.
- **Play**: starts at step 1, auto-advances and loops from the last step back to step 1. It lingers longer on the final Done screen.
- **Stop**: lets the current motion finish without advancing. Clicking a step plays only that step.
- **Clicking a step while playing**: jumps there and keeps looping.
