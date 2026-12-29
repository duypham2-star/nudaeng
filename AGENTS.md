# Make a pet from pictures

When someone asks for a new pet, model or character and gives pictures, follow these steps. Do not write or change any code. Everything a pet needs is in `models/<name>/`.

1. **Set up once.** Run `npm install` if `node_modules/` is missing. `npm start` also needs Rust. If `cargo` is missing, ask before you install it, or stop after step 4: the browser page works without it.
2. **Look at every picture.** Open each file and decide which state from the table in [models/README.md](models/README.md) it fits best. One picture must be `idle`: he stands and does nothing. Leave out pictures that show something else, such as another character, text or a logo.
3. **Import them** with the states you decided. Do not rename or edit the originals:

   ```sh
   npm run new -- <Name> <folder> idle=<file> work=<file> sleep=<file>
   ```

   - Names that already speak for themselves, such as `walking.png`, are matched without `state=file`.
   - Frames of one movement: `walk=w1.png,w2.png,w3.png`. A strip with 6 frames side by side: `walk=strip.png@6`.
   - More pictures of one state, not frames of one movement: give each a word, `work=<file> work.piano=<file>`. He shows one of them at random. His lines for it go in `says` in `model.json`, see "Acts" in [models/README.md](models/README.md).
   - Take a state only when a picture really shows it. A state without a picture uses the nearest one and still moves.
   - No name was given? Take one from the pictures or the folder.
4. **Check him.** Open the board that the command names, `out/<name>/board.png`. He must stand upright on the same line in every cell, at about the same size, without a background. Correct what is wrong in `models/<name>/model.json`, for example `"walks": "left"` when his walking pictures look to the left, or a `size` for one picture. To take other pictures, delete `models/<name>` and import again. After a change, `npm run page` draws the board again.
5. **Start him** with `npm start`. The first time it compiles for some minutes. It ends with `<Name> is running`, and he stays on the desktop after your session. To give him to others: `npm run build`.
6. **Report** which picture shows which state, which states have no picture, and what the command noted.

Only use pictures that the person may use. If they show a known character, say so before you publish them.

## Work on the code

- `npm test` runs every test, also for every folder in `models/`.
- The behavior in `play.mjs` must work for every model. It may only use what `make` returns, see "Drawn by code" in [models/README.md](models/README.md).
