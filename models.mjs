// Which variant he wears for every part. The left side is the alias that the code uses, the right side is a variant in parts.mjs.
// To replace a part: change the value here, then run app/build.sh --run. A name that does not exist stops the build and lists the ones that do.
const nudaeng = {
  // Colors
  fur: 'cream',
  ink: 'black', //            every outline, the eyes and the nose

  // Body
  head: 'square', //          outline of the head, and where hats, glasses and eyes go
  ears: 'floppy',
  eyes: 'sleepy',
  closedEyes: 'calm',
  dizzyEyes: 'spirals',
  muzzle: 'grey', //          nose and mouth
  yawn: 'wide', //            the open mouth
  tongue: 'pink',
  body: 'pear', //            the trunk, how it bends, and where you can touch him
  arms: 'long',
  legs: 'short',
  paws: 'round', //           paws that hold a thing or an edge
  seated: 'thinker', //       the whole sitting dog, with its own head

  // Things he wears
  hat: 'party', //            finished
  hardHat: 'yellow', //       building
  headphones: 'pink', //      one helper
  glasses: 'round', //        reading

  // Things he uses
  laptop: 'silver', //        working
  mug: 'coffee', //           working
  cookie: 'chocolate', //     low on cookies, many helpers
  bat: 'yellow', //           hit an error
  fly: 'house', //            hit an error
  hammer: 'steel', //         building
  crate: 'wood', //           building
  nail: 'steel', //           building
  broom: 'straw', //          cleaning up
  soil: 'brown', //           searching: the hole, the heap and what flies
  bone: 'white', //           searching, and on the laptop, the box and the newspaper
  newspaper: 'dogNews', //    reading
  parcel: 'cardboard', //     carrying
  door: 'wood', //            peeking
  toilet: 'white', //         working for a long time

  // Things around him
  confetti: 'paper', //       finished
  star: 'gold', //            dizzy
  bulb: 'warm', //            thinking
  question: 'plain', //       thinking
  notes: 'black', //          one helper
  snore: 'blue', //           out of cookies: the bubble at his nose
  sleepMark: 'z', //          out of cookies, falling asleep
  dust: 'grey', //            cleaning up
  thought: 'cloud', //        working for a long time
  sweat: 'drop', //           working for a long time
};

/** Every model is one full set. A new one can start from another and name only what differs. */
export const MODELS = {
  nudaeng,
  cocoa: { ...nudaeng, fur: 'cocoa', ears: 'pointed', eyes: 'round', bat: 'wood' },
};
/** The model that the app, the page and the GIFs show. */
export const CURRENT = 'nudaeng';
