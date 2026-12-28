import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELS } from '../models.mjs';
import { edges, inside, states } from '../nudaeng.mjs';
import { PARTS, wear } from '../parts.mjs';

for (const [model, parts] of Object.entries(MODELS)) {
  test(`${model} can do everything`, () => { for (const name of [...Object.keys(states), ...Object.keys(edges), 'held']) for (let t = 0; t < 4.8; t += 0.1) assert.ok(!/NaN|undefined/.test(inside(name, t % (states[name]?.seconds ?? 4.8), { parts })), `${name} at ${t}`); });
}
test('every variant can be drawn', () => { for (const [alias, variants] of Object.entries(PARTS)) for (const variant of Object.keys(variants)) for (const name of Object.keys(states)) assert.ok(!/NaN|undefined|\[object/.test(inside(name, 1, { parts: { [alias]: variant } })), `${alias}: ${variant} in ${name}`); });
test('a wrong name says what is possible', () => { assert.throws(() => wear({ ...MODELS.nudaeng, bat: 'yelow' }), /Choose one of: yellow, wood/); assert.throws(() => wear({ ...MODELS.nudaeng, bta: 'wood' }), /no part "bta"/); });
