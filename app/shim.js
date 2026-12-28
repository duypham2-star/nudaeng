// The few browser parts that nudaeng-play.mjs uses, for the desktop app. main.swift sets PET first: { desk, width, height, room, floorRoom, away }.
const heard = {}, hears = (where) => (type, f) => { (heard[where + type] ??= []).push(f); };
const node = () => ({ style: {}, dataset: {}, children: [], textContent: '', addEventListener() {}, setAttribute() {}, append(child) { this.children.push(child); } });
const screenNode = Object.assign(node(), { innerHTML: '', view: 1, addEventListener: hears('stage '), setAttribute(name, value) { if (name === 'viewBox') this.view = Number(value.split(' ')[2]); }, getBoundingClientRect: () => ({ left: 0, top: 0, width: PET.width, height: PET.height, bottom: PET.height + 200 }) });
globalThis.document = { querySelector: (q) => (q === '#stage' ? screenNode : node()), createElement: node, addEventListener() {} };
globalThis.addEventListener = hears('window ');
globalThis.ResizeObserver = class { observe() {} };
globalThis.performance = { now: () => 0 };
let nextFrame;
globalThis.requestAnimationFrame = (f) => { nextFrame = f; };
/** Moves time on and returns the picture. */
globalThis.tick = (ms) => { nextFrame(ms); return screenNode.innerHTML; };
globalThis.unitsAcross = () => screenNode.view;
globalThis.send = (type, x, y) => { for (const f of heard[(type === 'pointerdown' ? 'stage ' : 'window ') + type] ?? []) f({ clientX: x, clientY: y, pointerType: 'mouse', preventDefault() {} }); };
