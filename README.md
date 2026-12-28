# Nudaeng

A small dog that lives on your desktop, on macOS and Windows. He shows what your running Claude Code sessions do, holds on to the edges of the screen, and reacts when you play with him.

![All his states](out/nudaeng/board.png)

This is an unofficial fan project. The character Nudaeng (누댕이) belongs to namjag, who has no part in this repository. Please do not reuse or sell the drawings of him.

## Get him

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

## Build him yourself

You need [Node](https://nodejs.org) 22 and [Rust](https://rustup.rs). macOS also needs the Xcode command line tools, and Windows the Visual Studio C++ build tools.

```sh
npm install
npm start       # run him from the source
npm test        # test the drawings, the behavior and what he makes of Claude's sessions
npm run build   # make the app and the installer for the system you are on
```

GitHub builds and tests both systems on every push. A tag such as `v1.0.0` also makes a release.

## Draw everything again

```sh
npm run pictures
```

This makes a GIF of every state, the board, and a page to play with him in a browser, `play.html`. It takes about 30 seconds and needs `rsvg-convert` (Homebrew package `librsvg`) and `ffmpeg`. The results go to `out/nudaeng/`.

## Change a part, or the whole model

Every part of him has an alias, and `models.mjs` picks a variant for each alias:

```js
const nudaeng = {
  fur: 'cream',
  ears: 'floppy',
  bat: 'yellow',
  // 41 more
};
export const MODELS = {
  nudaeng,
  cocoa: { ...nudaeng, fur: 'cocoa', ears: 'pointed', eyes: 'round', bat: 'wood' },
};
export const CURRENT = 'nudaeng';
```

| To | Do this |
| --- | --- |
| Replace a part | Change its value in `models.mjs` |
| Add a variant | In `parts.mjs`, copy a variant of the same part, give it a new name and change the drawing |
| Add a model | Add a line to `MODELS`, with only the parts that differ |
| Swap the model | Change `CURRENT` |

Then run `npm start`. A name that does not exist stops the build, and the message lists the names that do.

The code uses only the alias, as in `part.bat(angle)`. A new variant must take the same values as the one it replaces, and use the same coordinates. The sitting pose (`seated`) has its own head, so other ears or eyes do not show there.

## Files

| File | What it does |
| --- | --- |
| `models.mjs` | Which variant every part has, for each model |
| `parts.mjs` | The drawings: every part with its variants |
| `nudaeng.mjs` | What he does: 20 states and 4 edges |
| `nudaeng-play.mjs` | Behavior: walking, dragging, petting, edges, reactions |
| `claude.mjs` | Turns Claude's sessions into a state and a line to say |
| `draw.mjs` | Tools for time, bending paths and outlines |
| `app/host.mjs`, `app/index.html` | The page inside the app: pointer, speech bubble, menu |
| `app/src/main.rs` | The window, the pointer and the menu of the system |
| `app/src/claude.rs` | Reads Claude's sessions |
| `build-nudaeng.mjs` | Makes the pictures, and collects the page for the app |
| `test/` | The tests, with one that plays with him on a real Windows desktop |
| `dog.mjs`, `build.mjs` | Three earlier dogs of our own design |

Only `app/src/` knows on which system he runs. Everything else is the same code on macOS and Windows.
