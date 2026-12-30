import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { MODELS, load, measure, model, names } from '../tools/load.mjs';
import { clear, create, guess, sort } from '../tools/new.mjs';
import { PARTS, wear } from '../models/nudaeng/parts.mjs';
import { PARTS_WORN } from '../models/nudaeng/model.mjs';
import { EDGES, GROUPS, STATES, canAct, stateOf } from '../states.mjs';
import { board, everything } from '../tools/board.mjs';

/** The data of an embedded picture can contain any letters by chance, also NaN. */
const bare = (drawing) => drawing.replace(/href="data:[^"]*"/g, '');
const broken = /NaN|undefined|Infinity|\[object/, text = ({ move, picture }) => move + bare(picture);
const drawn = (it, t = 0) => board('board', everything(it)).draw(t);
/** Runs with a folder that is removed afterwards. */
const inFolder = (work) => async () => { const folder = mkdtempSync(join(tmpdir(), 'desk-pet-')); try { await work(folder); } finally { rmSync(folder, { recursive: true }); } };
/** A picture with a block of one color on a background. Without a background it is clear. */
const draw = (file, { width = 60, height = 80, box = [10, 20, 40, 50], color = '#c04020', background = { r: 0, g: 0, b: 0, alpha: 0 } } = {}) => sharp({ create: { width, height, channels: 4, background } }).composite([{ left: box[0], top: box[1], input: { create: { width: box[2], height: box[3], channels: 4, background: color } } }]).png().toFile(file);

// Every folder in models/ is tested, so a new model is tested too.
for (const name of names()) {
  test(`${name} can show everything`, async () => {
    const it = await model(name), hands = [{}, { edge: true, wall: false, out: 0.4 }, { edge: true, tilt: 4, lean: 6, stretch: 0.05, belly: 0.1, follow: 0.7, look: [6, -4], blink: 0.4, ears: 9, chew: 0.5 }, { woozy: 0.6 }];
    assert.ok(it.title && it.speed > 0 && it.eating > 0 && it.body.tall > 0 && it.shadow.standing.length === 2);
    const all = Object.entries(it.acts ?? {}).flatMap(([state, list]) => Object.keys(list).map((name) => { assert.equal(stateOf(name), state); assert.ok(name === state || canAct(state), name); return name; })), looks = Object.values(it.looks ?? {}).flatMap((list) => Object.keys(list));
    for (const lines of [it.acts ?? {}, it.looks ?? {}].flatMap(Object.values).flatMap(Object.values)) for (const line of lines) assert.ok(line.length < 50, `"${line}" is long for his bubble`);
    for (const name of new Set([...Object.keys(STATES), ...all])) assert.ok(Math.abs(4.8 / it.seconds(name) - Math.round(4.8 / it.seconds(name))) < 1e-9, `the loop of ${name} does not fit on the board`);
    for (const wear of looks) for (const side of EDGES) for (let t = 0; t < 4.8; t += 0.4) assert.ok(!broken.test(text(it.draw(`edge-${side}`, t, { edge: true, wall: false, out: 0.5, wear }))), `${wear} at the ${side} edge`);
    for (const state of new Set([...Object.keys(STATES), ...all])) for (const hand of [...hands, { flip: true }]) for (let t = 0; t < it.seconds(state); t += 0.2) { const drawn = it.draw(state, t, hand); assert.ok(drawn.picture && !broken.test(text(drawn)), `${state} at ${t}`); }
    for (const side of EDGES) assert.ok([it.edges[side].line, ...it.edges[side].mouth(0.5)].every(Number.isFinite), side);
  });
}
test('every state is on the menu, or happens while you play', () => assert.deepEqual(Object.keys(STATES).filter((state) => !Object.values(GROUPS).flat().includes(state)), ['eat', 'held', ...EDGES.map((side) => `edge-${side}`)]));

test('every part of Nudaeng can be drawn', async () => { const it = await model('nudaeng'); for (const [alias, variants] of Object.entries(PARTS)) for (const variant of Object.keys(variants)) for (const state of [...Object.values(GROUPS).flat(), ...Object.values(it.acts).flatMap((list) => Object.keys(list))]) assert.ok(!broken.test(text(it.draw(state, 1, { parts: { [alias]: variant } }))), `${alias}: ${variant} in ${state}`); });
test('letters inside an embedded picture are not an error', () => assert.ok(!broken.test(text({ move: '', picture: '<image href="data:image/png;base64,xxNaNxx"/>' }))));
test('two models do not mix', async () => { const [a, b] = [await model('nudaeng'), await model('cocoa')], first = text(a.draw('idle', 1)); assert.notEqual(text(b.draw('idle', 1)), first); assert.equal(text(a.draw('idle', 1)), first); });
test('a wrong part says what is possible', () => { assert.throws(() => wear({ ...PARTS_WORN, bat: 'yelow' }), /Choose one of: yellow, wood/); assert.throws(() => wear({ ...PARTS_WORN, bta: 'wood' }), /no part "bta"/); });
test('a wrong model says what is possible', () => assert.rejects(load('kitty'), /The models are: .*nudaeng/));

test('file names say which state they show', () => {
  const names = { 'cat_sleeping.png': 'sleep', 'Happy Cat.gif': 'done', 'PNG/Walk/Walk (3).png': 'walk', 'edge-left.png': 'edge-left', 'long-work.svg': 'long-work', 'catIdle.png': 'idle', 'IMG_2041.png': undefined };
  for (const [file, state] of Object.entries(names)) assert.equal(guess(file), state, file);
});
test('numbered pictures become one animation, in the right order', () => {
  const { chosen, left } = sort(['idle.png', 'Run (1).png', 'Run (10).png', 'Run (2).png', 'IMG_1.png', 'IMG_2.png']);
  assert.deepEqual(chosen.walk.files, ['Run (1).png', 'Run (2).png', 'Run (10).png']); assert.deepEqual(left, ['IMG_1.png', 'IMG_2.png']);
});
test('more pictures for one state become acts, and he shows one of them at random', () => {
  const { chosen, left } = sort(['idle.png', 'cat sleeping.png', 'cat sleeping with teddy.png', 'sleep on sofa 1.png', 'sleep on sofa 2.png', 'edge-left.png', 'edge-left old.png']);
  assert.deepEqual(Object.keys(chosen).sort(), ['edge-left', 'idle', 'sleep', 'sleep.cat-sleeping', 'sleep.cat-sleeping-with-teddy']); assert.deepEqual(chosen.sleep.files, ['sleep on sofa 1.png', 'sleep on sofa 2.png']); assert.deepEqual(left, ['edge-left old.png']);
  const own = sort(['a.png', 'b.png', 'laptop logo.png'], { idle: { files: ['a.png'] }, work: { files: ['b.png'] } }); assert.deepEqual(Object.keys(own.chosen), ['idle', 'work']); assert.deepEqual(own.left, ['laptop logo.png'], 'what you left out stays out');
});
test('a file name with a dot is an act, with its own line', async () => {
  const name = `test-act-${process.pid}`, folder = join(MODELS, name), say = (about) => writeFileSync(join(folder, 'model.json'), JSON.stringify(about)); mkdirSync(folder);
  try {
    for (const file of ['idle', 'work', 'work.piano', 'done.dance']) await draw(join(folder, `${file}.png`), { box: file === 'work.piano' ? [5, 20, 50, 50] : undefined });
    say({ says: { 'work.piano': ['La la la.'] } }); const it = await model(name);
    assert.deepEqual(it.acts, { idle: { idle: [] }, work: { work: [], 'work.piano': ['La la la.'] }, done: { 'done.dance': [] } }); assert.notEqual(it.draw('work', 0).picture, it.draw('work.piano', 0).picture); assert.equal(it.above['done.dance'], it.above.done); assert.ok(drawn(it).includes('La la la.'));
    say({ says: { work: ['Type type.'], 'done.dance': ['Cats & dogs <3'], search: ['Where is it?'] } }); const second = await model(name);
    assert.deepEqual([second.acts.work, second.acts.search], [{ work: ['Type type.'], 'work.piano': ['Type type.'] }, { search: ['Where is it?'] }]); assert.ok(drawn(second).includes('Cats &amp; dogs &lt;3'));
    say({ says: { 'work.pinao': ['La.'] } }); await assert.rejects(load(name), /"work.pinao" is not that.*The acts are: .*work.piano/); say({ from: 'nudaeng', says: { 'work.pinao': ['La.'] } }); await assert.rejects(load(name), /The acts are: .*work.piano/); say({ from: 'nudaeng', parts: { bat: 'yelow' } }); await assert.rejects(load(name), /Choose one of/);
    say({ says: { 'wrok.piano': ['La.'] } }); await assert.rejects(load(name), /"wrok.piano" is not that/); say({ pictures: { 'peek.hat': 'idle.png' } }); await assert.rejects(load(name), /no state "peek.hat"/);
  } finally { rmSync(folder, { recursive: true }); }
});
test('one picture is enough, whatever its name', () => assert.deepEqual(sort(['my cat sleeping.png']), { chosen: { idle: { files: ['my cat sleeping.png'] } }, left: [] }));

test('the clear border does not count', inFolder(async (folder) => { await draw(join(folder, 'a.png')); assert.deepEqual(await measure(join(folder, 'a.png')), { width: 60, height: 80, box: [10, 20, 50, 70] }); }));
test('a plain background is taken away, but not the same color inside him', inFolder(async (folder) => {
  const file = join(folder, 'a.png'), inner = join(folder, 'b.png'); await draw(file, { background: '#ffffff' }); await sharp(file).composite([{ left: 25, top: 40, input: { create: { width: 8, height: 8, channels: 4, background: '#ffffff' } } }]).toFile(inner);
  const { data, width, cleared } = await clear(inner), alpha = (x, y) => data[(y * width + x) * 4 + 3]; assert.ok(cleared); assert.deepEqual([alpha(0, 0), alpha(28, 44), alpha(20, 30)], [0, 255, 255]);
}));
test('a pile of pictures becomes a model', inFolder(async (folder) => {
  const pile = join(folder, 'pile'), models = join(folder, 'models'); mkdirSync(join(pile, 'Walk'), { recursive: true });
  await draw(join(pile, 'cat standing.png')); await draw(join(pile, 'IMG_7.png'), { background: '#ffffff' }); for (const i of [1, 2, 3]) await draw(join(pile, 'Walk', `walk${i}.png`), { box: [5 * i, 20, 40, 50] });
  const { chosen, left } = await create('Miso', pile, ['sleep=IMG_7.png'], { models, choose: false }), about = JSON.parse(readFileSync(join(models, 'miso/model.json'), 'utf8'));
  assert.deepEqual(Object.keys(chosen).sort(), ['idle', 'sleep', 'walk']); assert.deepEqual(left, []); assert.deepEqual(about, { title: 'Miso', pixelated: true, pictures: { walk: { file: 'walk.png', frames: 3, fps: 10 } } });
  assert.deepEqual((await measure(join(models, 'miso/walk.png'), 3)).box, [5, 20, 55, 70]);
  await assert.rejects(create('Miso', pile, [], { models, choose: false }), /exists already/); await assert.rejects(create('Tofu', pile, ['walk=nothing.png'], { models, choose: false }), /There is no picture "nothing.png"/);
}));
test('without a picture for idle it asks for one', inFolder(async (folder) => { for (const name of ['IMG_1.png', 'IMG_2.png']) await draw(join(folder, name)); await assert.rejects(create('Miso', folder, [], { models: join(folder, 'models'), choose: false }), /idle=IMG_1.png/); }));
test('mistakes in model.json say what is possible', async () => {
  const folder = join(MODELS, `test-${process.pid}`), say = (about) => writeFileSync(join(folder, 'model.json'), JSON.stringify(about)); mkdirSync(folder);
  try {
    say({}); await assert.rejects(load(`test-${process.pid}`), /needs a picture for "idle"/); await draw(join(folder, 'idle.png'));
    say({ colour: 1 }); await assert.rejects(load(`test-${process.pid}`), /no setting "colour"/); say({ pictures: { focus: 'idle.png' } }); await assert.rejects(load(`test-${process.pid}`), /no state "focus"/); say({ pictures: { walk: 'w.png' } }); await assert.rejects(load(`test-${process.pid}`), /There is no w.png/);
    say({ pictures: { walk: { file: 'idle.png', frames: 7 } } }); await assert.rejects(load(`test-${process.pid}`), /does not divide into 7 frames/); say({ title: 'Fine' }); assert.equal((await load(`test-${process.pid}`)).title, 'Fine');
  } finally { rmSync(folder, { recursive: true }); }
});
