# Nudaeng

A small dog that lives on the Mac desktop. He shows what the running Claude Code sessions do, holds on to the edges of the screen, and reacts when you play with him.

![All his states](out/nudaeng/board.png)

This is an unofficial fan project. The character Nudaeng (누댕이) belongs to namjag, who has no part in this repository. Please do not reuse or sell the drawings of him.

## Start him

Download or clone this repository, then run this in its folder:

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

Then run `app/build.sh --run`. A name that does not exist stops the build, and the message lists the names that do.

The code uses only the alias, as in `part.bat(angle)`. A new variant must take the same values as the one it replaces, and use the same coordinates. The sitting pose (`seated`) has its own head, so other ears or eyes do not show there.

## Files

| File | What it does |
| --- | --- |
| `models.mjs` | Which variant every part has, for each model |
| `parts.mjs` | The drawings: every part with its variants |
| `nudaeng.mjs` | What he does: 20 states and 4 edges |
| `draw.mjs` | Tools for time, bending paths and outlines |
| `nudaeng-play.mjs` | Behavior: walking, dragging, petting, edges, reactions |
| `build-nudaeng.mjs` | Writes the GIFs, the board, the page and `app/pet.js` |
| `app/main.swift` | The window, the pointer, the menu, sizes |
| `app/Claude.swift` | Turns Claude's events into a state and a line to say |
| `app/Bubble.swift` | The speech bubble |
| `app/Picture.swift` | Draws the SVG on the screen |
| `app/shim.js` | The browser functions that the behavior file needs inside the app |
| `dog.mjs`, `build.mjs` | Three earlier dogs of our own design |
