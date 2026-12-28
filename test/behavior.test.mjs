import assert from 'node:assert/strict';
import { test } from 'node:test';

// The few browser parts that the behavior file uses, at the size of a normal screen.
const W = 1728, H = 1050, SCALE = 0.238, heard = {}, hears = (where) => (type, f) => { (heard[where + type] ??= []).push(f); };
const node = () => ({ style: {}, dataset: {}, children: [], textContent: '', addEventListener() {}, setAttribute() {}, append(child) { this.children.push(child); } });
const layers = Array.from({ length: 3 }, () => ({ innerHTML: '', setAttribute(name, value) { this[name] = value; } }));
const stage = Object.assign(node(), { children: layers, addEventListener: hears('stage '), getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H, bottom: H }) });
let nextFrame, ms = 0;
Object.assign(globalThis, {
  addEventListener: hears('window '), ResizeObserver: class { observe() {} }, requestAnimationFrame: (f) => { nextFrame = f; },
  document: { querySelector: (q) => (q === '#stage' ? stage : node()), createElement: node, addEventListener() {} },
});
Object.defineProperty(globalThis, 'performance', { value: { now: () => 0 } });
// Now and then he walks or reads by his own choice. Here he does so only when a test puts the choice in `chance`.
const chance = [];
Math.random = () => chance.shift() ?? 0.99;
const { start } = await import('../play.mjs'), { model } = await import('../tools/load.mjs');
/** The behavior must be the same for a model drawn by code and for one made from pictures: node --test runs this file for the first, behavior-pictures.test.mjs for the second. */
const it = await model(globalThis.MODEL ?? 'nudaeng'), pet = start(it, { desk: true, room: H / SCALE, floorRoom: 4, away: 180, reach: 26 / SCALE, slack: 5 / SCALE });

const send = (type, [x, y]) => { for (const f of heard[(type === 'pointerdown' ? 'stage ' : 'window ') + type]) f({ clientX: x, clientY: y, pointerType: 'mouse', preventDefault() {} }); };
const run = (seconds) => { for (let i = 0; i < seconds * 30; i++) { nextFrame(ms += 1000 / 30); assert.ok(!/NaN|undefined/.test(layers.map((layer) => layer.innerHTML + (layer.transform ?? '')).join('').replace(/href="data:[^"]*"/g, '')), `a broken picture in "${pet.now()}"`); } };
/** Where his feet are on the screen. */
const feet = () => { const [, x, y] = layers[1].transform.match(/^translate\((\S+) ([^)]+)\)/).map(Number); return [(x + it.body.neck[0]) * SCALE, (y + it.body.feet) * SCALE]; };
function drag(to) {
  pet.play('idle'); run(2); const [x, y] = feet(), from = [x, y - 60];
  send('pointermove', from); run(0.1); send('pointerdown', from);
  for (let i = 1; i <= 15; i++) { send('pointermove', from.map((f, j) => f + (to[j] - f) * i / 15)); run(0.034); }
  assert.equal(pet.now(), 'held'); run(0.4); send('pointerup', to); run(2.5);
}

for (const [edge, to] of Object.entries({ left: [4, 500], right: [W - 4, 400], top: [800, 6], bottom: [700, H - 4] })) {
  test(`holds the ${edge} edge, and keeps it while Claude works`, () => { drag(to); assert.equal(pet.now(), `edge ${edge}`); for (const state of ['work', 'question', 'idle']) { pet.work(state); run(1); assert.equal(pet.now(), `edge ${edge}`); } });
}
test('drops to the floor', () => { drag([900, 400]); assert.equal(pet.now(), 'idle'); const [x, y] = feet(); assert.ok(Math.abs(x - 900) < 60 && y > H - 6, `he is at ${x}, ${y}`); });
test('shows every state that Claude can ask for', () => { for (const name of pet.groups.flatMap((g) => g.names)) { pet.work(name); run(5); assert.equal(pet.now(), name); } pet.work('idle'); });
test('eats a cookie and goes back', () => { run(1); pet.feed(); run(0.5); assert.equal(pet.now(), 'eat'); run(4); assert.equal(pet.now(), 'idle'); });
test('comes when called', () => { pet.call(300); run(12); assert.ok(Math.abs(feet()[0] - 300) < 40); });
test('a click makes him talk, and an answer that is needed stays', () => { pet.must('shop needs your answer'); run(6); assert.equal(pet.says(), 'shop needs your answer'); const [x, y] = feet(); send('pointermove', [x, y - 40]); send('pointerdown', [x, y - 40]); send('pointerup', [x, y - 40]); run(0.2); assert.notEqual(pet.says(), 'shop needs your answer'); run(4); assert.equal(pet.says(), 'shop needs your answer'); pet.must(''); });
test('walks and reads by himself when nothing happens', () => {
  pet.play('idle'); run(1); const [before] = feet(); chance.push(0, 0, 0.9); run(4); assert.ok(feet()[0] - before > 60, 'he walks'); run(8); assert.equal(pet.now(), 'idle');
  chance.push(0, 0.9); run(1); assert.equal(pet.now(), 'read'); run(12); assert.equal(pet.now(), 'idle');
});
test('falls asleep when you are away, and wakes up', () => { pet.play('idle'); send('pointermove', [10, 10]); run(260); assert.equal(pet.now(), 'sleep'); send('pointermove', [500, 500]); run(2); assert.notEqual(pet.now(), 'sleep'); });
