// Everything a pet can show. The name on the left is the alias: the code uses it, and a picture with that name is all a model needs for it.
// `instead` is shown while a model has no picture of its own, with `mark` above his head. `words` are file names that `npm run new` understands.
export const STATES = {
  idle: { title: 'Nothing to do', when: 'No session is working', words: 'stand standing default normal base front neutral static' },
  walk: { title: 'Walking', when: 'Strolls when you leave him alone', instead: 'idle', words: 'walking walks run running move moving' },
  read: { title: 'Reading', when: 'Now and then, when nothing happens', instead: 'idle', words: 'reading book newspaper' },
  doze: { title: 'Falling asleep', when: 'You are away, then come back', instead: 'sleep', words: 'yawn yawning drowsy tired sleepy' },
  peek: { title: 'Peeking', when: 'Hides, then looks out', instead: 'idle', words: 'peeking hide hiding' },
  think: { title: 'Thinking', when: 'You sent a prompt', instead: 'idle', mark: '...', words: 'thinking wonder pondering' },
  work: { title: 'Working', when: 'Claude edits files or runs commands', instead: 'idle', words: 'working typing laptop computer code coding focus' },
  'long-work': { title: 'Working for a long time', when: 'One task takes over 10 minutes', instead: 'work', words: 'toilet waiting exhausted sweating' },
  'many-sessions': { title: 'Building', when: '3 or more sessions are working', instead: 'work', words: 'build building busy hammer construction' },
  question: { title: 'Has a question', when: 'Claude needs your answer', instead: 'idle', mark: '?', words: 'ask asking wave waving hello hi raise attention' },
  stalk: { title: 'Stalking', when: 'He saw a question and sneaks up on you', instead: 'walk', words: 'stalking sneak sneaking hunt hunting hunter crouch creep prowl' },
  pounce: { title: 'Pouncing', when: 'He jumps to you with the question', instead: 'held', words: 'pouncing leap leaping attack catch' },
  'one-helper': { title: 'One helper', when: '1 subagent is running', instead: 'work', words: 'helper music dance dancing headphones' },
  'many-helpers': { title: 'Many helpers', when: '2 or more subagents are running', instead: 'one-helper', words: 'helpers juggle juggling team' },
  search: { title: 'Searching', when: 'Claude searches files or the web', instead: 'work', words: 'searching dig digging look looking sniff sniffing magnifier' },
  'clean-up': { title: 'Cleaning up', when: 'Claude compacts the conversation', instead: 'work', words: 'clean cleaning sweep sweeping broom tidy' },
  carry: { title: 'Carrying', when: 'Claude makes a new worktree', instead: 'walk', words: 'carrying box delivery parcel' },
  done: { title: 'Finished', when: 'Claude finished', instead: 'idle', words: 'finished cheer cheering happy celebrate celebration party win success jump joy' },
  error: { title: 'Hit an error', when: 'Claude stopped with an error', instead: 'idle', mark: '!', words: 'debug angry mad fail failed bug hurt hit upset' },
  hungry: { title: 'Low on cookies', when: 'Your plan limit is almost used up', instead: 'idle', words: 'hunger sad crying cry low' },
  sleep: { title: 'Out of cookies', when: 'Your plan limit is used up', instead: 'idle', mark: 'z', words: 'sleeping asleep nap napping lying bed' },
  dizzy: { title: 'Dizzy', when: 'You shake him', instead: 'error', words: 'confused stunned spin dead' },
  // Not on the menu: they only happen while you play with him.
  eat: { title: 'Eating', when: 'You give him a cookie', instead: 'idle', words: 'eating cookie food snack' },
  held: { title: 'Picked up', when: 'You drag him', instead: 'idle', words: 'hold holding drag dragged hang hanging grab lifted fall falling' },
  'edge-left': { title: 'Holds the left edge', when: 'Drag him to the left of the screen' },
  'edge-right': { title: 'Holds the right edge', when: 'Drag him to the right of the screen' },
  'edge-top': { title: 'Holds the top edge', when: 'Drag him to the top of the screen' },
  'edge-bottom': { title: 'Holds the bottom edge', when: 'Drag him to the bottom of the screen' },
};
/** What people see together in the menu and on the board. */
export const GROUPS = {
  'Free time': ['idle', 'walk', 'read', 'doze', 'peek'], 'At work': ['think', 'work', 'long-work', 'many-sessions', 'question', 'stalk', 'pounce', 'one-helper', 'many-helpers', 'search', 'clean-up', 'carry'],
  'How it went': ['done', 'error', 'hungry', 'sleep'], 'Play with him': ['dizzy'],
};
export const EDGES = ['left', 'right', 'top', 'bottom'];
/** An act is another way to show a state. Its name is the state, a dot and a word: `work.piano` is an act of `work`. */
export const stateOf = (name) => name.split('.')[0];
/** These states follow a fixed course, so they have no acts. */
export const canAct = (state) => state in STATES && !['doze', 'peek'].includes(state) && !state.startsWith('edge-');
