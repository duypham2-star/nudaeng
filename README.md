# Nudaeng

A small dog that lives on your desktop, on macOS and Windows. He shows what your running Claude Code sessions do, holds on to the edges of the screen, and reacts when you play with him.

![All his states](out/nudaeng/board.png)

This is an unofficial fan project. The character Nudaeng (누댕이) belongs to namjag, who has no part in this repository. Please do not reuse or sell the drawings of him.

## Get Nudaeng

Download the newest version from [Releases](../../releases/latest):

| System | File | First start |
| --- | --- | --- |
| macOS 12 or later | `.dmg` | The app is not signed by Apple. Try to open it once, then go to System Settings > Privacy & Security and click **Open Anyway** |
| Windows 10 or 11 | `-setup.exe` | The app is not signed by Microsoft. Click **More info**, then **Run anyway** |

Right-click him, or click his face in the menu bar or the taskbar corner, for his size, the edges, every state, and **Quit**. He does not start by himself when you log in.

## How he knows what Claude does

He only reads the files that Claude Code itself keeps in its folder, `~/.claude` or `CLAUDE_CONFIG_DIR`. There is nothing to set up, and nothing leaves your computer.

| What | Where |
| --- | --- |
| Which sessions work, wait for you, or are idle | `sessions/<process>.json` |
| The last tool, helpers, errors, interruptions and compaction | `projects/<project>/<session>.jsonl` |

He needs a recent Claude Code that writes a `status` for every session. These files are not an official interface, so a later version of Claude Code can change them. On Windows he does not see sessions that run inside WSL.

Two limits: "Low on cookies" never starts by itself, because nothing records how much of the plan is left. "Cleaning up" shows only after a conversation was compacted.

## Make your own pet

You need pictures, not code. One picture is enough, and up to 26 states can have their own.

1. Fork or download this project, and run `npm install`. You need [Node](https://nodejs.org) 22, and [Rust](https://rustup.rs) for the desktop app. macOS also needs the Xcode command line tools, and Windows the Visual Studio C++ build tools.
2. Put your pictures in a folder.
3. Ask your coding agent, for example Claude Code, in the project folder:

   > Make a new pet called Miso from the pictures in ~/Downloads/miso and start it.

   Or do the same yourself:

   ```sh
   npm run new -- Miso ~/Downloads/miso
   npm start
   ```

The app takes his name and his face as its icon. [models/README.md](models/README.md) has the list of states and every setting. `models/oat` is an example made of seven pictures.

![Oat, made of seven pictures](models/oat.jpg)

**To share him:** `npm run build` makes the installer for the system you are on. Or let GitHub build both: turn on Actions in your fork, push your model, then push a tag such as `v1.0.0`. The downloads appear on the Releases page of your fork. Only the chosen model is in the app.

## Commands

| Command | What it does |
| --- | --- |
| `npm run new -- <Name> <folder>` | Makes a model from pictures and chooses it |
| `npm start` | Puts the chosen model on your desktop. He stays when you close the terminal |
| `npm run page` | Makes a page to play with him in a browser, and the board. No Rust needed |
| `npm run build` | Makes the app and the installer |
| `npm run dev` | Runs him while you work on the code. He stops with the command |
| `npm test` | Tests the behavior, every model, and what he makes of Claude's sessions |
| `npm run pictures` | Draws every state as a GIF. Needs `rsvg-convert` (Homebrew package `librsvg`) and `ffmpeg` |

Add `-- --model=oat` to use another model for once. To change it for good, change the name in `pet.json`.

## Files

| File | What it does |
| --- | --- |
| `pet.json` | Which model the app shows |
| `models/` | The models, one folder each |
| `states.mjs` | The states with their names, and what stands in for a missing picture |
| `pictures.mjs` | Makes a moving pet from pictures |
| `play.mjs` | Behavior: walking, dragging, petting, edges, reactions. The same for every model |
| `claude.mjs` | Turns Claude's sessions into a state and a line to say |
| `draw.mjs` | Tools for time, bending paths and outlines, for models drawn by code |
| `app/host.mjs`, `app/index.html` | The page inside the app: pointer, speech bubble, menu |
| `app/src/main.rs` | The window, the pointer and the menu of the system |
| `app/src/claude.rs` | Reads Claude's sessions |
| `tools/` | The commands |
| `test/` | The tests, with one that plays with him on a real Windows desktop |

Only `app/src/` knows on which system he runs. Everything else is the same code on macOS and Windows.
