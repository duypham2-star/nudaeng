// The page inside the desktop app. It is the same on macOS and Windows. main.rs gives it the pointer, Claude's sessions, the menu and the window.
import { watcher } from '../claude.mjs';
import { start } from '../play.mjs';

export function host(model) {
const { invoke } = window.__TAURI__.core, { listen } = window.__TAURI__.event;
const SIZES = [['Small', 0.176], ['Medium', 0.238], ['Large', 0.319], ['Extra large', 0.396]], LINES = ['Nothing to do. Pet me?', 'Is it cookie time?', 'It is quiet today.', 'Drag me to an edge. I hold on.'];
const saved = (key, other) => localStorage.getItem(key) ?? other, stage = document.querySelector('#stage'), bubble = document.querySelector('#bubble'), words = bubble.querySelector('span');
let size = +saved('size', 1), talks = saved('talk', 'yes') === 'yes', follows = saved('follow', 'yes') === 'yes', down = false, grabbed = false, calm = 0, moving = false, spoke = -1e9, topic = '', at = [-1e4, -1e4], said = '';

/** Full speed while something happens. Fewer pictures while he only breathes and the pointer is far away. */
const PET = { desk: true, floorRoom: 4, away: 180, pace: () => (calm > 40 ? 62 : 29), drawn };
function measure() { const scale = SIZES[size]?.[1] ?? SIZES[1][1]; Object.assign(PET, { room: innerHeight / scale, reach: 26 / scale, slack: 5 / scale }); }
let pet;
measure(); pet = start(model, PET); addEventListener('resize', () => { measure(); settle(); });

// ---- The pointer ----
/** The app reports every move, also when the pointer is over another window. So the page's own moves are not needed. */
const own = new WeakSet();
function tell(type, x, y) { const e = new PointerEvent(type, { clientX: x, clientY: y, pointerType: 'mouse', bubbles: true, cancelable: true }); own.add(e); (type === 'pointerdown' ? stage : window).dispatchEvent(e); }
/** Is this point on him? Clicks beside him go to the window behind. */
const onHim = ([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && stage.contains(e) && e !== stage && (e.localName !== 'image' || solid(e, x, y)); };
/** For a picture: is it solid here? Clear parts do not count. The small copy is made once, and until it is ready the whole picture counts. */
const copies = new Map();
function solid(e, x, y) {
  const href = e.getAttribute('href'), width = +e.getAttribute('width'), height = +e.getAttribute('height');
  if (!copies.has(href)) {
    copies.set(href, null); const small = Math.min(1, 1024 / width), canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(width * small), height: Math.ceil(height * small) }), picture = new Image();
    picture.onload = () => { try { const c = canvas.getContext('2d', { willReadFrequently: true }); c.drawImage(picture, 0, 0, canvas.width, canvas.height); copies.set(href, { small, wide: canvas.width, data: c.getImageData(0, 0, canvas.width, canvas.height).data }); } catch { /* The whole picture keeps counting. */ } };
    picture.src = href;
  }
  const copy = copies.get(href), matrix = e.getScreenCTM(); if (!copy || !matrix) return true;
  const at = new DOMPoint(x, y).matrixTransform(matrix.inverse()), u = Math.floor(at.x * copy.small), v = Math.floor(at.y * copy.small);
  return copy.data[(v * copy.wide + u) * 4 + 3] > 24;
}
/** Is the pointer this close to his mouth? */
const near = (gap) => { const k = innerWidth / stage.viewBox.baseVal.width, [x, y] = pet.mouth(); return Math.hypot(at[0] - x * k, at[1] - y * k) < gap; };
function grab() { const on = down || onHim(at); if (on !== grabbed) { grabbed = on; invoke('grab', { on }); } }
listen('pointer', async ({ payload }) => {
  at = payload; const [x, y] = at, r = stage.getBoundingClientRect();
  if (down && pet.held() && !moving && (x < 0 || y < -60 || x > r.width || y > r.height + 120)) { moving = true; await invoke('fit', { here: true }).finally(() => { moving = false; }); }
  tell('pointermove', x, y); if (near(500)) calm = Math.min(calm, 30); grab();
});
for (const type of ['pointermove', 'pointerdown', 'pointerup']) {
  addEventListener(type, (e) => {
    if (own.has(e)) return;
    e.stopImmediatePropagation(); at = [e.clientX, e.clientY];
    if (type === 'pointerdown' && e.button === 0 && !e.ctrlKey) { down = true; stage.setPointerCapture?.(e.pointerId); tell(type, ...at); }
    if (down && (type === 'pointerup' || (type === 'pointermove' && !(e.buttons & 1)))) { down = false; tell('pointerup', ...at); localStorage.setItem('place', pet.now()); }
  }, true);
}
addEventListener('contextmenu', (e) => { e.preventDefault(); invoke('popup', { items: menu() }); });

// ---- Words ----
/** Called after every picture. */
function drawn() {
  const text = talks ? pet.says() : '', k = innerWidth / stage.viewBox.baseVal.width, [mx, my, way] = pet.mouth(), x = mx * k, y = my * k;
  calm = down || pet.busy() ? 0 : calm + 1;
  if (grabbed || near(800 * k)) grab();
  if (text !== said) { said = text; bubble.className = ''; if (text) { words.textContent = text; void bubble.offsetWidth; bubble.className = 'on'; } }
  if (!text) return;
  const w = bubble.offsetWidth, h = bubble.offsetHeight, wish = way === 'left' ? x - w + 21 : way === 'right' ? x - 21 : x - w / 2, left = Math.max(4, Math.min(innerWidth - w - 4, wish)), top = Math.max(4, Math.min(innerHeight - h - 4, way === 'down' ? y + 10 : y - h - 10));
  bubble.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`; bubble.style.setProperty('--tip', `${Math.round(Math.max(21, Math.min(w - 21, x - left)))}px`); bubble.dataset.way = way === 'down' ? 'down' : 'up';
}

// ---- Claude ----
const read = watcher();
/** News comes at once. Lines about ordinary work come at most every 25 seconds, and once in 90 seconds while nothing changes. */
listen('claude', ({ payload }) => {
  const now = Date.now(), { state, must, news, line } = read(payload, now);
  if (!follows) return;
  pet.work(state); pet.must(must);
  if (news.length) { pet.talk(...news.at(-1)); spoke = now; return; }
  if (now - spoke < (state === topic ? 90000 : 25000)) return;
  if (line) pet.talk(line, 5); else if (now - spoke > 400000) pet.talk(LINES[Math.floor(Math.random() * LINES.length)], 4); else return;
  topic = state; spoke = now;
});

// ---- The menu ----
const EDGES = ['left', 'right', 'top', 'bottom'], place = (value) => localStorage.setItem('place', value);
const menu = () => [
  { id: 'call', title: 'Come here' }, { id: 'feed', title: 'Give him a cookie' },
  { title: 'Hold an edge', items: EDGES.map((edge) => ({ id: `stick ${edge}`, title: edge[0].toUpperCase() + edge.slice(1), on: pet.now() === `edge ${edge}` })) },
  { title: 'Show me', items: pet.groups.map((g) => ({ title: g.title, items: g.names.map((name, i) => ({ id: `play ${name}`, title: g.titles[i] })) })) },
  {}, { id: 'follow', title: 'Follow Claude', on: follows }, { id: 'talk', title: 'Talk', on: talks },
  { title: 'Size', items: SIZES.map(([title], i) => ({ id: `size ${i}`, title, on: i === size })) },
  {}, { id: 'quit', title: `Quit ${model.title}` },
];
const tray = () => invoke('tray', { items: menu() });
listen('menu', ({ payload }) => {
  const [what, value] = payload.split(' ');
  ({
    call: () => { pet.call(innerWidth / 2); place('ground'); }, feed: () => pet.feed(), stick: () => { pet.stick(value); place(`edge ${value}`); }, play: () => pet.play(value),
    follow: () => { follows = !follows; localStorage.setItem('follow', follows ? 'yes' : 'no'); if (!follows) { pet.work('idle'); pet.must(''); } },
    talk: () => { talks = !talks; localStorage.setItem('talk', talks ? 'yes' : 'no'); }, size: () => { size = +value; localStorage.setItem('size', size); measure(); settle(); },
  })[what]?.();
  tray();
});

/** After a new size or a new screen he goes back to the edge he was holding. */
function settle() { if (!pet) return; const was = pet.now(); pet.moved(); if (was.startsWith('edge ')) pet.stick(was.slice(5)); }
const was = saved('place', 'edge right'); if (was.startsWith('edge ')) pet.stick(was.slice(5));
pet.talk(`Hi, I am ${model.title}!`, 4); tray(); invoke('ready');
}
