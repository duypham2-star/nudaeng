# Nudaeng

A small dog that lives on the Mac desktop. He shows what the running Claude Code sessions do, holds on to the edges of the screen, and reacts when you play with him.

![All his states](out/nudaeng/board.png)

This is an unofficial fan project. The character Nudaeng (누댕이) belongs to namjag, who has no part in this repository. Please do not reuse or sell the drawings of him.

## Start him

```sh
app/build.sh --run
```

This builds `app/Nudaeng.app` and starts it. It needs macOS 14 or later, the Xcode command line tools and Node. Right-click him, or click his face in the menu bar, for his size, the edges, every state, and **Quit**. He does not start by himself when you log in.

## How he knows what Claude does

He only reads files on this Mac:

| What | Where |
| --- | --- |
| Prompts, tools, questions, ends and errors | `~/Library/Application Support/Blobkin/events/<day>.jsonl` |
| Subagents, interruptions and compaction | `~/.claude/projects/` |

The Claude helper of [Blobkin](https://github.com/hailq/blobkin) writes the first file. Switch it on once in Blobkin's settings. Blobkin itself does not have to run. Without the helper he still lives on the desktop, but he does not follow Claude.

Two limits: "Low on cookies" never starts by itself, because nothing records how much of the plan is left. "Sweeping" shows only after a conversation was compacted.

## Draw everything again

```sh
node build-nudaeng.mjs          # all GIFs, the board and the page, about 30 seconds
node build-nudaeng.mjs --page   # only the page and the script for the app
```

The first command also needs `rsvg-convert` (Homebrew package `librsvg`) and `ffmpeg`. The results go to `out/nudaeng/`. Open `play.html` there to play with him in a browser.

## Files

| File | What it does |
| --- | --- |
| `nudaeng.mjs` | Draws him: body, props, 20 states, 4 edges |
| `nudaeng-play.mjs` | Behavior: walking, dragging, petting, edges, reactions |
| `build-nudaeng.mjs` | Writes the GIFs, the board, the page and `app/pet.js` |
| `app/main.swift` | The window, the pointer, the menu, sizes |
| `app/Claude.swift` | Turns Claude's events into a state and a line to say |
| `app/Bubble.swift` | The speech bubble |
| `app/Picture.swift` | Draws the SVG from `nudaeng.mjs` |
| `app/shim.js` | The browser functions that the behavior file needs inside the app |
| `dog.mjs`, `build.mjs` | Three earlier dogs of our own design |
