import { drawOrder, drawProfile, elementBounds } from './lib/draw.js';
import { GOOGLE_FONTS, googleFontsCssUrl, googleFontsIn, nearestWeight, SYSTEM_FONTS } from './lib/fonts.js';
import { canvasSize, DEFAULT_LAYOUT, defaultLayoutFor, isIdentity, LIMITS, PLACEHOLDERS, validateLayout } from './lib/layout.js';
import { buildStella, MAX_BYTES, parseStella } from './stella.js';

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------

const STORE_KEY = 'stella-perfil-v1';
const clone = (o) => JSON.parse(JSON.stringify(o));

const state = {
  layout: clone(DEFAULT_LAYOUT),
  selected: -1,
  /** Fundo enviado: bytes (vão no .stella) e a imagem carregada (para a prévia). */
  bgBytes: null,
  bgImage: null,
  defaultBg: null,
  avatar: null,
  coin: null,
  history: [],
  future: [],
};

const sample = () => ({
  name: $('#ex-nome').value || 'Stella Octangula',
  username: $('#ex-user').value || 'stella',
  xp: '12.345',
  xp_rank: '#3',
  worth: '1,52M',
  worth_rank: '#7',
  invested: '480K',
  xpNumber: 12345,
  more: {
    nick: $('#ex-nome').value || 'Stella Octangula',
    display: $('#ex-nome').value || 'Stella Octangula',
    user_id: '123456789012345678',
    roles: '7',
    top_role: 'Moderação',
    joined: '14/03/2023',
    joined_days: '1.375',
    created: '02/08/2019',
    account_days: '2.690',
    boost_since: '01/12/2025',
    xp_today: '240',
    rewards_hour: '3',
    wallet: '82,5K',
    bank: '1,2M',
    balance: '1,28M',
    currency: 'Stellas',
    ranked: '412',
    likes: '128',
    dislikes: '9',
    score: '+119',
    server: 'DDTC',
    members: '13.482',
    online: '1.906',
    server_roles: '64',
    channels: '87',
    emojis: '150',
    boosts: '21',
    boost_level: '3',
    server_created: '20/05/2020',
    date: new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(Date.now()),
  },
});

/** Botões dos marcadores, por grupo: rótulo curto e o que cada um mostra. */
const PLACEHOLDER_GROUPS = [
  ['Identidade', { name: 'nome', username: '@', nick: 'apelido', display: 'nome global', user_id: 'ID' }],
  ['No servidor', { roles: 'nº de cargos', top_role: 'cargo mais alto', joined: 'entrou em', joined_days: 'dias no servidor', created: 'conta criada em', account_days: 'dias de conta', boost_since: 'impulsiona desde' }],
  ['XP', { xp: 'XP', xp_rank: 'posição XP', level: 'nível', xp_pct: '% até o próximo 1000', xp_next: 'próximo 1000', xp_left: 'quanto falta', xp_today: 'XP hoje', rewards_hour: 'recompensas na hora' }],
  ['Economia', { worth: 'patrimônio', worth_rank: 'posição patrimônio', invested: 'em ações', wallet: 'carteira', bank: 'banco', balance: 'carteira + banco', currency: 'nome da moeda', coin: 'moeda (emoji)', ranked: 'pessoas no ranking' }],
  ['Perfil', { likes: '👍', dislikes: '👎', score: 'saldo de votos' }],
  ['Servidor', { server: 'nome', members: 'membros', online: 'online', server_roles: 'nº de cargos', channels: 'canais', emojis: 'emojis', boosts: 'impulsos', boost_level: 'nível de impulso', server_created: 'criado em', date: 'data de hoje' }],
];

const $ = (s) => document.querySelector(s);
const canvas = $('#tela');
const ctx = canvas.getContext('2d');

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function bytesToImage(bytes) {
  const url = URL.createObjectURL(new Blob([bytes]));
  return loadImg(url).finally(() => setTimeout(() => URL.revokeObjectURL(url), 0));
}

// ---------------------------------------------------------------------------
// Histórico (desfazer/refazer) e salvamento automático
// ---------------------------------------------------------------------------

let lastSnapshot = JSON.stringify(state.layout);

function commit() {
  const now = JSON.stringify(state.layout);
  if (now === lastSnapshot) return;
  state.history.push(lastSnapshot);
  if (state.history.length > 100) state.history.shift();
  state.future = [];
  lastSnapshot = now;
  save();
  updateUndo();
  liveCheck();
}

function undo() {
  if (!state.history.length) return;
  state.future.push(lastSnapshot);
  lastSnapshot = state.history.pop();
  state.layout = JSON.parse(lastSnapshot);
  state.selected = Math.min(state.selected, state.layout.elements.length - 1);
  save();
  refreshAll();
}

function redo() {
  if (!state.future.length) return;
  state.history.push(lastSnapshot);
  lastSnapshot = state.future.pop();
  state.layout = JSON.parse(lastSnapshot);
  save();
  refreshAll();
}

function updateUndo() {
  $('#desfazer').disabled = !state.history.length;
  $('#refazer').disabled = !state.future.length;
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ layout: state.layout }));
  } catch {
    /* sem espaço: tudo bem */
  }
  saveBackground();
}

// O fundo vai no IndexedDB (pode passar do limite do localStorage).
function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('stella-perfil', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
let savedBg = undefined;
async function saveBackground() {
  if (savedBg === state.bgBytes) return;
  savedBg = state.bgBytes;
  try {
    const db = await idb();
    db.transaction('kv', 'readwrite').objectStore('kv').put(state.bgBytes, 'bg');
  } catch {
    /* sem IndexedDB: tudo bem */
  }
}
async function loadBackground() {
  try {
    const db = await idb();
    return await new Promise((resolve) => {
      const req = db.transaction('kv').objectStore('kv').get('bg');
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Desenho
// ---------------------------------------------------------------------------

let frame = 0;
function render() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(draw);
}

function assets() {
  return {
    background: state.layout.background.type === 'image' && state.bgImage ? state.bgImage : state.defaultBg,
    avatar: state.avatar,
    coin: state.coin,
    coinText: 'Stellas ',
  };
}

// ---------------------------------------------------------------------------
// Fontes do Google Fonts: carregadas quando o layout usa
// ---------------------------------------------------------------------------

const linkedFonts = new Set();
function ensureFonts() {
  const used = googleFontsIn(state.layout.elements.filter((e) => e.type === 'text').map((e) => e.font));
  const fresh = used.filter((f) => !linkedFonts.has(f));
  if (!fresh.length) return;
  for (const f of fresh) {
    linkedFonts.add(f);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = googleFontsCssUrl([f]);
    link.onload = () =>
      Promise.all(GOOGLE_FONTS[f].weights.map((w) => document.fonts.load(`${w} 40px "${f}"`, 'Aãç@#1')))
        .catch(() => {})
        .then(render);
    document.head.append(link);
  }
}

/** Prévia dos nomes no seletor, cada um na própria fonte (só as letras do nome). */
let previewLoaded = false;
async function loadFontPreviews() {
  if (previewLoaded) return;
  previewLoaded = true;
  const names = Object.keys(GOOGLE_FONTS);
  const params = names.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@${nearestWeight(f, 400)}`).join('&');
  const text = [...new Set(names.join(''))].join('');
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?${params}&text=${encodeURIComponent(text)}`).then((r) => r.text());
    // Nome próprio, para não brigar com a fonte completa usada na prévia do cartão.
    const style = document.createElement('style');
    style.textContent = css.replace(/font-family:\s*'([^']+)'/g, "font-family: '$1 (prévia)'");
    document.head.append(style);
  } catch {
    // Sem internet: o seletor fica com a fonte normal.
  }
}

function fontSelect(value, onChange) {
  loadFontPreviews();
  const s = document.createElement('select');
  const groups = new Map([['Do Windows (pode mudar fora dele)', SYSTEM_FONTS]]);
  for (const [name, f] of Object.entries(GOOGLE_FONTS)) {
    const key = `Google Fonts · ${f.cat}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(name);
  }
  for (const [label, fonts] of groups) {
    const g = document.createElement('optgroup');
    g.label = label;
    for (const f of fonts) {
      const o = document.createElement('option');
      o.value = o.textContent = f;
      o.style.fontFamily = GOOGLE_FONTS[f] ? `"${f} (prévia)", "${f}"` : `"${f}"`;
      g.append(o);
    }
    s.append(g);
  }
  s.value = value;
  s.style.fontFamily = GOOGLE_FONTS[value] ? `"${value} (prévia)", "${value}"` : `"${value}"`;
  s.addEventListener('change', () => {
    onChange(s.value);
    s.style.fontFamily = GOOGLE_FONTS[s.value] ? `"${s.value} (prévia)", "${s.value}"` : `"${s.value}"`;
    render();
    commit();
  });
  return s;
}

function draw() {
  ensureFonts();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const { w: FW, h: FH } = applyFrame();
  ctx.clearRect(0, 0, FW, FH);
  drawProfile(ctx, state.layout, sample(), assets());
  const el = state.layout.elements[state.selected];
  if (!el) return;
  const b = elementBounds(ctx, el, sample(), assets());
  ctx.save();
  ctx.strokeStyle = '#d9b3c9';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
  ctx.setLineDash([]);
  ctx.fillStyle = '#e6e4ec';
  const h = handleRect(b);
  ctx.fillRect(h.x, h.y, h.w, h.h);
  // Guias de alinhamento enquanto arrasta.
  if (guides.x.length || guides.y.length) {
    ctx.strokeStyle = '#ff5fb4';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.beginPath();
    for (const x of guides.x) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, FH);
    }
    for (const y of guides.y) {
      ctx.moveTo(0, y);
      ctx.lineTo(FW, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Alinhamento: ao arrastar, as bordas e o centro encaixam nos dos outros elementos
// e no do cartão, com linhas-guia. Liga e desliga pelo botão direito (Alt desliga
// enquanto estiver apertado).
// ---------------------------------------------------------------------------

const SNAP_KEY = 'stella-gerador-alinhar';
let snapOn = localStorage.getItem(SNAP_KEY) === '1';
let guides = { x: [], y: [] };

/** Pontos de encaixe: bordas e centro de cada outro elemento e do cartão. */
function snapTargets(skip) {
  const f = cardSize();
  const xs = [0, f.w / 2, f.w];
  const ys = [0, f.h / 2, f.h];
  state.layout.elements.forEach((el, i) => {
    if (i === skip) return;
    const b = elementBounds(ctx, el, sample(), assets());
    xs.push(b.x, b.x + b.w / 2, b.x + b.w);
    ys.push(b.y, b.y + b.h / 2, b.y + b.h);
  });
  return { xs, ys };
}

/** Acha o menor ajuste (até `tol`) que encaixa um dos pontos `own` num dos `targets`. */
function nearestSnap(own, targets, tol) {
  let best = null;
  for (const o of own) {
    for (const t of targets) {
      const d = t - o;
      if (Math.abs(d) <= tol && (best === null || Math.abs(d) < Math.abs(best.d))) best = { d, at: t };
    }
  }
  if (!best) return { d: 0, lines: [] };
  // Todas as linhas que batem depois do ajuste (pode ser mais de uma).
  const lines = [...new Set(targets.filter((t) => own.some((o) => Math.abs(o + best.d - t) < 0.5)))];
  return { d: best.d, lines };
}

function closeMenu() {
  document.querySelector('.menu-contexto')?.remove();
}

canvas.addEventListener('contextmenu', (ev) => {
  ev.preventDefault();
  closeMenu();
  const p = toCanvas(ev);
  const els = state.layout.elements;
  let hit = -1;
  const order = drawOrder(els);
  for (let k = order.length - 1; k >= 0; k--) {
    if (inside(p, elementBounds(ctx, order[k], sample(), assets()), 6)) {
      hit = els.indexOf(order[k]);
      break;
    }
  }
  select(hit);

  const menu = document.createElement('div');
  menu.className = 'menu-contexto';
  menu.setAttribute('role', 'menu');
  const item = (label, fn, opts = {}) => {
    const b = document.createElement('button');
    b.setAttribute('role', opts.check === undefined ? 'menuitem' : 'menuitemcheckbox');
    if (opts.check !== undefined) b.setAttribute('aria-checked', String(opts.check));
    b.innerHTML = `<span class="marca">${opts.check ? '✓' : ''}</span>${label}${opts.hint ? `<small>${opts.hint}</small>` : ''}`;
    if (opts.danger) b.className = 'perigo';
    b.addEventListener('click', () => {
      closeMenu();
      fn();
    });
    menu.append(b);
  };
  item('Ativar alinhamento', () => {
    snapOn = !snapOn;
    localStorage.setItem(SNAP_KEY, snapOn ? '1' : '0');
  }, { check: snapOn, hint: 'Alt desliga' });
  const el = els[hit];
  if (el) {
    menu.append(document.createElement('hr'));
    const center = (axis) => {
      const f = cardSize();
      const b = elementBounds(ctx, el, sample(), assets());
      if (axis === 'x') el.x += Math.round(f.w / 2 - (b.x + b.w / 2));
      else el.y += Math.round(f.h / 2 - (b.y + b.h / 2));
      render();
      commit();
      renderProps();
    };
    item('Centralizar na horizontal', () => center('x'));
    item('Centralizar na vertical', () => center('y'));
    item('Duplicar', () => duplicateElement(hit));
    item('Apagar', () => removeElement(hit), { danger: true });
  }
  document.body.append(menu);
  const r = menu.getBoundingClientRect();
  menu.style.left = `${Math.min(ev.clientX, innerWidth - r.width - 8)}px`;
  menu.style.top = `${Math.min(ev.clientY, innerHeight - r.height - 8)}px`;
});
document.addEventListener('pointerdown', (ev) => {
  if (!ev.target.closest?.('.menu-contexto')) closeMenu();
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') closeMenu();
});
window.addEventListener('blur', closeMenu);

const HANDLE = 26;
function handleRect(b) {
  return { x: b.x + b.w + 4 - HANDLE / 2, y: b.y + b.h + 4 - HANDLE / 2, w: HANDLE, h: HANDLE };
}

// ---------------------------------------------------------------------------
// Tela: selecionar, arrastar, redimensionar
// ---------------------------------------------------------------------------

function toCanvas(ev) {
  const r = canvas.getBoundingClientRect();
  const f = cardSize();
  return { x: ((ev.clientX - r.left) / r.width) * f.w, y: ((ev.clientY - r.top) / r.height) * f.h };
}
const inside = (p, b, pad = 0) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;

let drag = null;

canvas.addEventListener('pointerdown', (ev) => {
  const p = toCanvas(ev);
  const els = state.layout.elements;
  const sel = els[state.selected];
  if (sel) {
    const b = elementBounds(ctx, sel, sample(), assets());
    if (inside(p, handleRect(b), 8)) {
      drag = { mode: 'resize', start: p, orig: clone(sel), bounds: b };
      canvas.setPointerCapture(ev.pointerId);
      return;
    }
  }
  // De cima para baixo, na mesma ordem em que o cartão é desenhado.
  let hit = -1;
  const order = drawOrder(els);
  for (let k = order.length - 1; k >= 0; k--) {
    if (inside(p, elementBounds(ctx, order[k], sample(), assets()), 6)) {
      hit = els.indexOf(order[k]);
      break;
    }
  }
  if (ev.button !== 0) return;
  select(hit);
  if (hit >= 0) {
    drag = { mode: 'move', start: p, orig: clone(els[hit]), bounds: elementBounds(ctx, els[hit], sample(), assets()), targets: snapOn ? snapTargets(hit) : null };
    canvas.setPointerCapture(ev.pointerId);
  }
});

canvas.addEventListener('pointermove', (ev) => {
  const p = toCanvas(ev);
  if (!drag) {
    const sel = state.layout.elements[state.selected];
    const over = sel && inside(p, handleRect(elementBounds(ctx, sel, sample(), assets())), 8);
    canvas.style.cursor = over ? 'nwse-resize' : 'default';
    return;
  }
  const el = state.layout.elements[state.selected];
  const dx = Math.round(p.x - drag.start.x);
  const dy = Math.round(p.y - drag.start.y);
  if (drag.mode === 'move') {
    let mx = dx;
    let my = dy;
    guides = { x: [], y: [] };
    if (drag.targets && !ev.altKey) {
      // Tolerância de ~8 px na tela, convertida para o quadro do cartão.
      const tol = (8 * cardSize().w) / canvas.getBoundingClientRect().width;
      const b = drag.bounds;
      const sx = nearestSnap([b.x + dx, b.x + dx + b.w / 2, b.x + dx + b.w], drag.targets.xs, tol);
      const sy = nearestSnap([b.y + dy, b.y + dy + b.h / 2, b.y + dy + b.h], drag.targets.ys, tol);
      mx += sx.d;
      my += sy.d;
      guides = { x: sx.lines, y: sy.lines };
    }
    el.x = Math.round(drag.orig.x + mx);
    el.y = Math.round(drag.orig.y + my);
  } else if (el.type === 'rect' || (el.type === 'progress' && el.style === 'bar')) {
    el.w = Math.max(4, drag.orig.w + dx);
    el.h = Math.max(2, drag.orig.h + dy);
  } else if (el.type === 'progress') {
    el.w = el.h = Math.max(8, Math.min(1080, drag.orig.w + Math.max(dx, dy)));
  } else if (el.type === 'avatar') {
    el.size = Math.max(8, Math.min(1080, drag.orig.size + Math.max(dx, dy)));
  } else {
    // Texto: aumenta a fonte (e a dos trechos) na proporção da altura.
    const k = Math.max(0.1, (drag.bounds.h + dy) / drag.bounds.h);
    el.size = Math.max(4, Math.min(400, Math.round(drag.orig.size * k)));
    el.runs.forEach((r, i) => {
      const o = drag.orig.runs[i];
      if (o.size) r.size = Math.max(4, Math.min(400, Math.round(o.size * k)));
    });
  }
  render();
  syncPositionFields();
});

canvas.addEventListener('pointerup', () => {
  if (!drag) return;
  drag = null;
  if (guides.x.length || guides.y.length) {
    guides = { x: [], y: [] };
    render();
  }
  commit();
  renderProps();
});

document.addEventListener('keydown', (ev) => {
  const typing = /input|textarea|select/i.test(document.activeElement?.tagName ?? '');
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && !typing) {
    ev.preventDefault();
    ev.shiftKey ? redo() : undo();
    return;
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y' && !typing) {
    ev.preventDefault();
    redo();
    return;
  }
  const el = state.layout.elements[state.selected];
  if (!el || typing) return;
  const step = ev.shiftKey ? 10 : 1;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[ev.key]) {
    ev.preventDefault();
    el.x += moves[ev.key][0];
    el.y += moves[ev.key][1];
    render();
    syncPositionFields();
    commitSoon();
  } else if (ev.key === 'Delete') {
    removeElement(state.selected);
  } else if (ev.key === 'Escape') {
    select(-1);
  }
});

let commitTimer = 0;
function commitSoon() {
  clearTimeout(commitTimer);
  commitTimer = setTimeout(commit, 400);
}

// ---------------------------------------------------------------------------
// Lista de elementos
// ---------------------------------------------------------------------------

const ICONS = { text: 'T', rect: '▭', avatar: '◉', progress: '▬' };

function elementName(el) {
  if (el.type === 'rect') return 'Retângulo';
  if (el.type === 'avatar') return 'Avatar';
  if (el.type === 'progress') return el.style === 'ring' ? 'Roda de XP' : 'Barra de XP';
  const names = { name: 'Nome', username: 'Usuário', xp: 'XP', xp_rank: '#XP', worth: 'Patrimônio', worth_rank: '#Patrimônio', invested: 'Em ações', coin: '🪙', xp_pct: '%', xp_next: 'Próx.', xp_left: 'Falta' };
  for (const [, g] of PLACEHOLDER_GROUPS) for (const [k, v] of Object.entries(g)) names[k] ??= v[0].toUpperCase() + v.slice(1);
  const t = el.runs
    .map((r) => r.text)
    .join('')
    .replace(/\{([a-z_]+)\}/g, (m, k) => names[k] ?? m)
    .trim();
  return t || 'Texto vazio';
}

function renderList() {
  const ol = $('#elementos');
  ol.replaceChildren();
  // A lista mostra de cima para baixo: o último desenhado (por cima) primeiro.
  for (let i = state.layout.elements.length - 1; i >= 0; i--) {
    const el = state.layout.elements[i];
    const li = document.createElement('li');
    li.className = i === state.selected ? 'ativo' : '';
    li.innerHTML = `<span class="tipo"></span><span class="nome"></span>`;
    li.querySelector('.tipo').textContent = ICONS[el.type];
    li.querySelector('.nome').textContent = elementName(el);
    li.title = elementName(el);
    const mk = (label, title, fn, disabled = false) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.title = title;
      b.setAttribute('aria-label', title);
      b.disabled = disabled;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        fn();
      });
      li.append(b);
    };
    mk('↑', 'Trazer para frente', () => moveElement(i, 1), i === state.layout.elements.length - 1);
    mk('↓', 'Mandar para trás', () => moveElement(i, -1), i === 0);
    mk('⧉', 'Duplicar', () => duplicateElement(i));
    mk('✕', 'Apagar', () => removeElement(i));
    li.addEventListener('click', () => select(i));
    ol.append(li);
  }
}

function select(i) {
  state.selected = i;
  renderList();
  renderProps();
  render();
}

function moveElement(i, dir) {
  const els = state.layout.elements;
  const j = i + dir;
  if (j < 0 || j >= els.length) return;
  [els[i], els[j]] = [els[j], els[i]];
  state.selected = j;
  commit();
  refreshAll();
}

function duplicateElement(i) {
  const els = state.layout.elements;
  if (els.length >= LIMITS.elements) return alert(`No máximo ${LIMITS.elements} elementos.`);
  const copy = clone(els[i]);
  copy.x += 20;
  copy.y += 20;
  els.splice(i + 1, 0, copy);
  state.selected = i + 1;
  commit();
  refreshAll();
}

function removeElement(i) {
  state.layout.elements.splice(i, 1);
  state.selected = -1;
  commit();
  refreshAll();
}

const NEW = {
  text: () => ({ type: 'text', x: 760, y: 540, runs: [{ text: '{name}' }], size: 64, weight: 700, color: '#ffffff', font: 'Segoe UI', align: 'left' }),
  rect: () => ({ type: 'rect', x: 660, y: 340, w: 600, h: 400, radius: 32, fill: '#000000', opacity: 0.5 }),
  avatar: () => ({ type: 'avatar', x: 860, y: 440, size: 200, shape: 'circle', stroke: { color: '#ffffff', width: 6 } }),
  progress: () => ({ type: 'progress', style: 'bar', x: 660, y: 520, w: 600, h: 24, track: '#00000055', fill: '#57f287' }),
};

document.querySelectorAll('[data-add]').forEach((b) =>
  b.addEventListener('click', () => {
    if (state.layout.elements.length >= LIMITS.elements) return alert(`No máximo ${LIMITS.elements} elementos.`);
    state.layout.elements.push(NEW[b.dataset.add]());
    state.selected = state.layout.elements.length - 1;
    commit();
    refreshAll();
  }),
);

// ---------------------------------------------------------------------------
// Campos de propriedade
// ---------------------------------------------------------------------------

function field(label, input) {
  const l = document.createElement('label');
  l.className = 'campo';
  const s = document.createElement('span');
  s.textContent = label;
  l.append(s, input);
  return l;
}

function numberInput(value, onInput, { min, max, step = 1 } = {}) {
  const i = document.createElement('input');
  i.type = 'number';
  i.value = String(Math.round(value * 100) / 100);
  if (min !== undefined) i.min = String(min);
  if (max !== undefined) i.max = String(max);
  i.step = String(step);
  i.addEventListener('input', () => {
    const v = Number(i.value);
    if (Number.isFinite(v)) {
      onInput(v);
      render();
    }
  });
  i.addEventListener('change', commit);
  return i;
}

function rangeInput(value, onInput, min = 0, max = 1, step = 0.01) {
  const i = document.createElement('input');
  i.type = 'range';
  Object.assign(i, { min, max, step, value });
  i.addEventListener('input', () => {
    onInput(Number(i.value));
    render();
  });
  i.addEventListener('change', commit);
  return i;
}

function selectInput(options, value, onChange) {
  const s = document.createElement('select');
  for (const [v, label] of options) {
    const o = document.createElement('option');
    o.value = String(v);
    o.textContent = label;
    s.append(o);
  }
  s.value = String(value);
  s.addEventListener('change', () => {
    onChange(s.value);
    render();
    commit();
  });
  return s;
}

function checkbox(checked, onChange) {
  const c = document.createElement('input');
  c.type = 'checkbox';
  c.checked = checked;
  c.addEventListener('change', () => {
    onChange(c.checked);
    render();
    commit();
    renderProps();
  });
  return c;
}

/** Cor com transparência: "#rrggbb" + alfa → "#rrggbbaa". */
function splitColor(c) {
  let hex = c.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map((x) => x + x).join('');
  const rgb = `#${hex.slice(0, 6)}`;
  const a = hex.length === 8 ? parseInt(hex.slice(6), 16) / 255 : 1;
  return { rgb, a };
}
function joinColor(rgb, a) {
  if (a >= 0.999) return rgb;
  return rgb + Math.round(a * 255).toString(16).padStart(2, '0');
}

function colorInput(value, onInput) {
  const wrap = document.createElement('div');
  wrap.className = 'cor';
  let { rgb, a } = splitColor(value);
  const pick = document.createElement('input');
  pick.type = 'color';
  pick.value = rgb;
  const alpha = document.createElement('input');
  alpha.type = 'range';
  Object.assign(alpha, { min: 0, max: 1, step: 0.01, value: a });
  alpha.title = 'Transparência';
  const out = document.createElement('output');
  out.textContent = `${Math.round(a * 100)}%`;
  const update = () => {
    rgb = pick.value;
    a = Number(alpha.value);
    out.textContent = `${Math.round(a * 100)}%`;
    onInput(joinColor(rgb, a));
    render();
  };
  pick.addEventListener('input', update);
  alpha.addEventListener('input', update);
  pick.addEventListener('change', commit);
  alpha.addEventListener('change', commit);
  wrap.append(pick, alpha, out);
  return wrap;
}

function group(title, ...children) {
  const g = document.createElement('div');
  g.className = 'grupo';
  const h = document.createElement('h3');
  h.textContent = title;
  g.append(h, ...children);
  return g;
}

function row(...children) {
  const r = document.createElement('div');
  r.className = 'linha';
  r.append(...children);
  return r;
}

/**
 * Direção do degradê: 8 setas em volta de um disco que mostra o degradê e gira
 * arrastando (de 15 em 15°; com Shift, livre). 0° vai da esquerda para a direita
 * e 90° de cima para baixo.
 */
const DIRECTIONS = [[225, '↖'], [270, '↑'], [315, '↗'], [180, '←'], null, [0, '→'], [135, '↙'], [90, '↓'], [45, '↘']];
const normAngle = (a) => ((Math.round(a) % 360) + 360) % 360;

function directionPicker(fill, redraw) {
  const wrap = document.createElement('div');
  wrap.className = 'direcao-linha';
  const grid = document.createElement('div');
  grid.className = 'direcao';
  const disc = document.createElement('div');
  disc.className = 'disco';
  disc.title = 'Arraste para girar (Shift: sem travar de 15 em 15°)';
  const buttons = [];
  const num = numberInput(normAngle(fill.angle), (v) => {
    fill.angle = normAngle(v);
    paint();
  }, { min: 0, max: 359 });
  num.title = 'Ângulo em graus';

  function paint() {
    const a = normAngle(fill.angle);
    // CSS conta 0° para cima; aqui 0° é para a direita.
    const stops = fill.stops.map(([o, c]) => `${c} ${Math.round(o * 100)}%`).join(', ');
    disc.style.background = `linear-gradient(${a + 90}deg, ${stops})`;
    disc.style.setProperty('--ang', `${a}deg`);
    for (const [b, d] of buttons) b.classList.toggle('ativo', d === a);
    if (document.activeElement !== num) num.value = String(a);
  }
  function set(a, save) {
    fill.angle = normAngle(a);
    paint();
    render();
    if (save) commit();
  }

  for (const d of DIRECTIONS) {
    if (!d) {
      grid.append(disc);
      continue;
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = d[1];
    b.title = `${d[0]}°`;
    b.setAttribute('aria-label', `Degradê para ${{ 0: 'a direita', 45: 'baixo e direita', 90: 'baixo', 135: 'baixo e esquerda', 180: 'a esquerda', 225: 'cima e esquerda', 270: 'cima', 315: 'cima e direita' }[d[0]]}`);
    b.addEventListener('click', () => set(d[0], true));
    buttons.push([b, d[0]]);
    grid.append(b);
  }

  let dragging = false;
  const angleAt = (e) => {
    const r = disc.getBoundingClientRect();
    const a = (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    return e.shiftKey ? a : Math.round(a / 15) * 15;
  };
  disc.addEventListener('pointerdown', (e) => {
    dragging = true;
    disc.setPointerCapture(e.pointerId);
    set(angleAt(e), false);
  });
  disc.addEventListener('pointermove', (e) => dragging && set(angleAt(e), false));
  disc.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    commit();
  });

  const actions = document.createElement('div');
  actions.className = 'direcao-acoes';
  const flip = document.createElement('button');
  flip.type = 'button';
  flip.textContent = '⇄ Inverter';
  flip.title = 'Troca a ordem das cores';
  flip.addEventListener('click', () => {
    fill.stops = fill.stops.map(([o, c]) => [1 - o, c]).reverse();
    render();
    commit();
    redraw();
  });
  actions.append(num, flip);
  wrap.append(grid, actions);
  paint();
  return wrap;
}

/** Cor sólida ou degradê. */
function fillEditor(get, set) {
  const box = document.createElement('div');
  const draw = () => {
    box.replaceChildren();
    const fill = get();
    const isGrad = typeof fill !== 'string';
    box.append(
      field(
        'Tipo',
        selectInput([['cor', 'Cor'], ['grad', 'Degradê']], isGrad ? 'grad' : 'cor', (v) => {
          if (v === 'grad' && !isGrad) set({ type: 'linear', angle: 90, stops: [[0, fill], [1, '#000000']] });
          if (v === 'cor' && isGrad) set(fill.stops[0][1]);
          draw();
        }),
      ),
    );
    if (!isGrad) {
      box.append(field('Cor', colorInput(fill, (c) => set(c))));
      return;
    }
    box.append(field('Direção', directionPicker(fill, draw)));
    fill.stops.forEach((s, i) => {
      const del = document.createElement('button');
      del.textContent = '✕';
      del.title = 'Tirar esta cor';
      del.disabled = fill.stops.length <= 2;
      del.style.flex = 'none';
      del.addEventListener('click', () => {
        fill.stops.splice(i, 1);
        render();
        commit();
        draw();
      });
      box.append(
        field(
          `Cor ${i + 1}`,
          row(
            colorInput(s[1], (c) => (s[1] = c)),
            numberInput(Math.round(s[0] * 100), (v) => (s[0] = Math.max(0, Math.min(1, v / 100))), { min: 0, max: 100 }),
            del,
          ),
        ),
      );
    });
    if (fill.stops.length < LIMITS.gradientStops) {
      const add = document.createElement('button');
      add.textContent = '+ Cor';
      add.addEventListener('click', () => {
        fill.stops.push([1, '#ffffff']);
        render();
        commit();
        draw();
      });
      box.append(add);
    }
  };
  draw();
  return box;
}

function optionalGroup(title, value, create, build, clear) {
  const g = group(title);
  const on = checkbox(value !== undefined, (c) => (c ? create() : clear()));
  g.append(field('Usar', on));
  if (value !== undefined) g.append(...build(value));
  return g;
}

function commonGroups(el) {
  return [
    group('Aparência', field('Opacidade', rangeInput(el.opacity ?? 1, (v) => (el.opacity = v)))),
    optionalGroup(
      'Sombra',
      el.shadow,
      () => (el.shadow = { color: '#00000099', blur: 20, x: 0, y: 8 }),
      (s) => [
        field('Cor', colorInput(s.color, (c) => (s.color = c))),
        field('Desfoque', numberInput(s.blur, (v) => (s.blur = v), { min: 0, max: LIMITS.blur })),
        field('Deslocar', row(numberInput(s.x, (v) => (s.x = v), { min: -200, max: 200 }), numberInput(s.y, (v) => (s.y = v), { min: -200, max: 200 }))),
      ],
      () => delete el.shadow,
    ),
  ];
}

function strokeGroup(el, title = 'Borda') {
  return optionalGroup(
    title,
    el.stroke,
    () => (el.stroke = { color: '#ffffff', width: 4 }),
    (s) => [field('Cor', colorInput(s.color, (c) => (s.color = c))), field('Espessura', numberInput(s.width, (v) => (s.width = v), { min: 0, max: LIMITS.stroke }))],
    () => delete el.stroke,
  );
}

let posFields = null;
function positionGroup(el) {
  const x = numberInput(el.x, (v) => (el.x = v));
  const y = numberInput(el.y, (v) => (el.y = v));
  posFields = { x, y };
  return group('Posição', field(el.type === 'text' ? 'X / linha' : 'X / Y', row(x, y)));
}
function syncPositionFields() {
  const el = state.layout.elements[state.selected];
  if (!el || !posFields) return;
  posFields.x.value = String(el.x);
  posFields.y.value = String(el.y);
}

function runEditor(el) {
  const box = document.createElement('div');
  let focused = null;
  const chips = document.createElement('div');
  chips.className = 'chip-grupos';
  const ex = sample();
  const exampleOf = (p) => (p === 'coin' ? '🪙' : ex.more[p] ?? ex[p] ?? '');
  for (const [title, group] of PLACEHOLDER_GROUPS) {
    const details = document.createElement('details');
    details.className = 'chip-grupo';
    details.open = title === 'Identidade' || title === 'XP';
    const summary = document.createElement('summary');
    summary.textContent = title;
    details.append(summary);
    const row = document.createElement('div');
    row.className = 'chips';
    for (const [p, label] of Object.entries(group)) {
      if (!PLACEHOLDERS.includes(p)) continue;
      const b = document.createElement('button');
      b.textContent = label;
      const sampleText = exampleOf(p);
      b.title = `Insere {${p}}${sampleText ? ` (ex.: ${sampleText})` : ''}`;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => {
        const t = focused ?? box.querySelector('textarea');
        if (!t) return;
        const i = t.selectionStart ?? t.value.length;
        t.value = `${t.value.slice(0, i)}{${p}}${t.value.slice(t.selectionEnd ?? i)}`;
        t.dispatchEvent(new Event('input'));
        t.focus();
      });
      row.append(b);
    }
    details.append(row);
    chips.append(details);
  }
  box.append(chips);

  el.runs.forEach((run, i) => {
    const t = document.createElement('div');
    t.className = 'trecho';
    const area = document.createElement('textarea');
    area.value = run.text;
    area.maxLength = LIMITS.textLength;
    area.addEventListener('focus', () => (focused = area));
    area.addEventListener('input', () => {
      run.text = area.value;
      render();
      renderList();
    });
    area.addEventListener('change', commit);
    t.append(area);

    const own = run.size !== undefined || run.weight !== undefined || run.color !== undefined;
    t.append(
      field(
        'Estilo próprio',
        checkbox(own, (c) => {
          if (c) Object.assign(run, { size: el.size, weight: el.weight, color: clone(el.color) });
          else for (const k of ['size', 'weight', 'color', 'opacity']) delete run[k];
        }),
      ),
    );
    if (own) {
      t.append(
        field('Tamanho', numberInput(run.size ?? el.size, (v) => (run.size = v), { min: 4, max: 400 })),
        field('Peso', weightSelect(run.weight ?? el.weight, (v) => (run.weight = v))),
        fillEditor(() => run.color ?? el.color, (f) => (run.color = f)),
      );
    }
    if (el.runs.length > 1) {
      const del = document.createElement('button');
      del.textContent = 'Tirar trecho';
      del.className = 'perigo';
      del.addEventListener('click', () => {
        el.runs.splice(i, 1);
        render();
        commit();
        renderProps();
      });
      t.append(del);
    }
    box.append(t);
  });
  if (el.runs.length < LIMITS.runs) {
    const add = document.createElement('button');
    add.textContent = '+ Trecho com outro estilo';
    add.addEventListener('click', () => {
      el.runs.push({ text: ' ', size: Math.round(el.size * 0.75), color: clone(el.color) });
      render();
      commit();
      renderProps();
    });
    box.append(add);
  }
  return box;
}

function weightSelect(value, onChange) {
  return selectInput(
    [[300, 'Fina'], [400, 'Normal'], [500, 'Média'], [600, 'Seminegrito'], [700, 'Negrito'], [800, 'Extranegrito'], [900, 'Pesada']],
    value,
    (v) => onChange(Number(v)),
  );
}

function renderProps() {
  const box = $('#propriedades');
  box.replaceChildren();
  posFields = null;
  const el = state.layout.elements[state.selected];
  if (!el) {
    $('#prop-titulo').textContent = 'Propriedades';
    box.innerHTML = '<p class="vazio">Selecione um elemento na tela ou na lista.</p>';
    return;
  }
  $('#prop-titulo').textContent = { text: 'Texto', rect: 'Retângulo', avatar: 'Avatar', progress: 'Progresso do XP' }[el.type];
  if (isIdentity(el)) {
    const p = document.createElement('p');
    p.className = 'aviso';
    p.textContent = 'Avatar e textos com nome ou @ ficam sempre por cima dos outros elementos, para ninguém se passar por outra pessoa.';
    box.append(p);
  }

  if (el.type === 'progress') {
    const isRing = el.style === 'ring';
    box.append(
      group(
        'Estilo',
        field('Formato', selectInput([['bar', 'Barra'], ['ring', 'Roda']], el.style, (v) => {
          el.style = v;
          if (v === 'ring') {
            el.w = el.h = Math.max(80, Math.min(el.w, 300));
            delete el.radius;
          } else {
            el.w = Math.max(el.w, 300);
            el.h = 24;
            delete el.thickness;
            delete el.startAngle;
          }
          renderProps();
          renderList();
        })),
        field('Recomeça a cada', numberInput(el.step ?? 1000, (v) => (el.step = Math.max(10, Math.round(v))), { min: 10, step: 100 })),
      ),
      positionGroup(el),
      isRing
        ? group(
            'Tamanho',
            field('Tamanho', numberInput(el.w, (v) => (el.w = el.h = v), { min: 8, max: 1080 })),
            field('Espessura', numberInput(el.thickness ?? Math.round(el.w * 0.12), (v) => (el.thickness = v), { min: 1, max: 540 })),
            field('Começa em', numberInput(el.startAngle ?? -90, (v) => (el.startAngle = v), { min: -360, max: 360 })),
          )
        : group(
            'Tamanho',
            field('Larg. / alt.', row(numberInput(el.w, (v) => (el.w = v), { min: 4 }), numberInput(el.h, (v) => (el.h = v), { min: 2 }))),
            field('Cantos', numberInput(el.radius ?? Math.round(el.h / 2), (v) => (el.radius = v), { min: 0 })),
          ),
      group('Parte cheia', fillEditor(() => el.fill, (f) => (el.fill = f))),
      group('Parte vazia', fillEditor(() => el.track, (f) => (el.track = f))),
      strokeGroup(el),
      ...commonGroups(el),
    );
    const tip = document.createElement('p');
    tip.className = 'aviso';
    tip.textContent = 'Para mostrar o número junto, crie um texto com {xp_pct}, {xp_left} ou {xp_next}.';
    box.append(tip);
  } else if (el.type === 'rect') {
    const r = Array.isArray(el.radius) ? el.radius : [el.radius ?? 0, el.radius ?? 0, el.radius ?? 0, el.radius ?? 0];
    const setR = (i) => (v) => {
      const arr = Array.isArray(el.radius) ? el.radius : [...r];
      arr[i] = v;
      el.radius = arr.every((x) => x === arr[0]) ? arr[0] : arr;
    };
    box.append(
      positionGroup(el),
      group('Tamanho', field('Larg. / alt.', row(numberInput(el.w, (v) => (el.w = v), { min: 0 }), numberInput(el.h, (v) => (el.h = v), { min: 0 })))),
      group(
        'Cantos',
        field('Sup. esq./dir.', row(numberInput(r[0], setR(0), { min: 0 }), numberInput(r[1], setR(1), { min: 0 }))),
        field('Inf. esq./dir.', row(numberInput(r[3], setR(3), { min: 0 }), numberInput(r[2], setR(2), { min: 0 }))),
      ),
      group('Preenchimento', fillEditor(() => el.fill, (f) => (el.fill = f))),
      strokeGroup(el),
      ...commonGroups(el),
    );
  } else if (el.type === 'avatar') {
    box.append(
      positionGroup(el),
      group(
        'Forma',
        field('Tamanho', numberInput(el.size, (v) => (el.size = v), { min: 8, max: 1080 })),
        field('Formato', selectInput([['circle', 'Círculo'], ['rounded', 'Arredondado'], ['square', 'Quadrado']], el.shape, (v) => {
          el.shape = v;
          renderProps();
        })),
        ...(el.shape === 'rounded' ? [field('Raio', numberInput(el.radius ?? Math.round(el.size * 0.2), (v) => (el.radius = v), { min: 0, max: 540 }))] : []),
      ),
      strokeGroup(el),
      ...commonGroups(el),
    );
  } else {
    box.append(
      group('Conteúdo', runEditor(el)),
      positionGroup(el),
      group(
        'Fonte',
        field('Fonte', fontSelect(el.font, (v) => (el.font = v))),
        field('Tamanho', numberInput(el.size, (v) => (el.size = v), { min: 4, max: 400 })),
        field('Peso', weightSelect(el.weight, (v) => (el.weight = v))),
        field('Alinhar', selectInput([['left', 'À esquerda'], ['center', 'No centro'], ['right', 'À direita']], el.align, (v) => (el.align = v))),
        field('Entre letras', numberInput(el.letterSpacing ?? 0, (v) => (el.letterSpacing = v || undefined), { min: -20, max: 60 })),
        field('Maiúsculas', checkbox(el.uppercase === true, (c) => (c ? (el.uppercase = true) : delete el.uppercase))),
      ),
      group('Cor do texto', fillEditor(() => el.color, (f) => (el.color = f))),
      optionalGroup(
        'Largura máxima',
        el.maxWidth,
        () => (el.maxWidth = 600),
        () => [field('Largura', numberInput(el.maxWidth, (v) => (el.maxWidth = v), { min: 10 }))],
        () => delete el.maxWidth,
      ),
      ...commonGroups(el),
    );
  }
}

// ---------------------------------------------------------------------------
// Fundo
// ---------------------------------------------------------------------------

function renderBackground() {
  const bg = state.layout.background;
  document.querySelectorAll('#fundo-tipo button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === bg.type)));
  const box = $('#fundo-opcoes');
  box.replaceChildren();
  if (bg.type === 'image') {
    const pick = document.createElement('button');
    pick.textContent = state.bgBytes ? 'Trocar imagem' : 'Escolher imagem';
    pick.style.marginTop = '8px';
    pick.addEventListener('click', () => $('#fundo-arquivo').click());
    box.append(pick);
    if (!state.bgBytes) {
      const p = document.createElement('p');
      p.className = 'aviso';
      p.textContent = 'Sem imagem, o bot usa o fundo que você já tem (ou o padrão).';
      box.append(p);
    }
  } else if (bg.type === 'color') {
    const holder = document.createElement('div');
    holder.style.marginTop = '8px';
    holder.append(fillEditor(() => bg.fill, (f) => (bg.fill = f)));
    box.append(holder);
  }
}

$('#fundo-tipo').addEventListener('click', (ev) => {
  const v = ev.target.closest('button')?.dataset.v;
  if (!v) return;
  state.layout.background = v === 'color' ? { type: 'color', fill: { type: 'linear', angle: 35, stops: [[0, '#1b0b3a'], [1, '#d53369']] } } : { type: v };
  commit();
  renderBackground();
  render();
  if (v === 'image' && !state.bgBytes) $('#fundo-arquivo').click();
});

// ---------------------------------------------------------------------------
// Formato: paisagem (1920×1080) ou retrato (1080×1920)
// ---------------------------------------------------------------------------

function cardSize() {
  return canvasSize(state.layout);
}

/** Deixa o canvas no tamanho do formato atual e marca o botão certo. */
function applyFrame() {
  const f = cardSize();
  if (canvas.width !== f.w || canvas.height !== f.h) {
    canvas.width = f.w;
    canvas.height = f.h;
  }
  const portrait = state.layout.orientation === 'portrait';
  canvas.classList.toggle('retrato', portrait);
  document.querySelectorAll('#orientacao button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === (portrait ? 'portrait' : 'landscape'))));
  return f;
}

$('#orientacao').addEventListener('click', (ev) => {
  const v = ev.target.closest('button')?.dataset.v;
  const current = state.layout.orientation === 'portrait' ? 'portrait' : 'landscape';
  if (!v || v === current) return;
  const nome = v === 'portrait' ? 'retrato' : 'paisagem';
  if (!confirm(`Trocar para ${nome}? Os elementos voltam ao cartão padrão em ${nome} (o fundo continua). Dá para desfazer com Ctrl+Z.`)) return;
  const background = state.layout.background;
  state.layout = { ...clone(defaultLayoutFor(v)), background };
  state.selected = -1;
  commit();
  refreshAll();
});

/** Recorta na proporção do cartão (16:9 ou 9:16, centro), reduz e codifica (WebP se der). */
async function prepareBackground(file) {
  const img = await bytesToImage(new Uint8Array(await file.arrayBuffer()));
  const { w: FW, h: FH } = cardSize();
  const k = Math.min(1, Math.max(FW / img.width, FH / img.height));
  const w = Math.min(FW, Math.round(img.width * k));
  const h = Math.min(FH, Math.round(img.height * k));
  const tw = Math.min(w, Math.round((h * FW) / FH));
  const th = Math.min(h, Math.round((tw * FH) / FW));
  const c = document.createElement('canvas');
  c.width = tw;
  c.height = th;
  const s = Math.max(tw / img.width, th / img.height);
  c.getContext('2d').drawImage(img, (tw - img.width * s) / 2, (th - img.height * s) / 2, img.width * s, img.height * s);
  let blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.92));
  if (!blob || blob.type !== 'image/webp') blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { bytes, image: await bytesToImage(bytes) };
}

$('#fundo-arquivo').addEventListener('change', async (ev) => {
  const file = ev.target.files?.[0];
  ev.target.value = '';
  if (!file) return;
  try {
    const bg = await prepareBackground(file);
    state.bgBytes = bg.bytes;
    state.bgImage = bg.image;
    state.layout.background = { type: 'image' };
    commit();
    save();
    renderBackground();
    render();
  } catch {
    alert('Não consegui abrir essa imagem.');
  }
});

// ---------------------------------------------------------------------------
// Importar e exportar
// ---------------------------------------------------------------------------

function showErrors(errors) {
  const ul = $('#erros');
  ul.replaceChildren(...errors.map((e) => Object.assign(document.createElement('li'), { textContent: e })));
  ul.hidden = errors.length === 0;
}

$('#importar').addEventListener('click', () => $('#arquivo').click());
$('#arquivo').addEventListener('change', async (ev) => {
  const file = ev.target.files?.[0];
  ev.target.value = '';
  if (!file) return;
  const parsed = parseStella(new Uint8Array(await file.arrayBuffer()));
  if (parsed.error) return showErrors([parsed.error]);
  if (parsed.layout) {
    const v = validateLayout(parsed.layout);
    if (!v.ok) return showErrors(v.errors);
    state.layout = v.layout;
  }
  if (parsed.background) {
    try {
      const bg = await prepareBackground(new Blob([parsed.background]));
      state.bgBytes = bg.bytes;
      state.bgImage = bg.image;
      if (!parsed.layout) state.layout.background = { type: 'image' };
    } catch {
      return showErrors(['Não consegui abrir a imagem de fundo do arquivo.']);
    }
  }
  showErrors([]);
  state.selected = -1;
  commit();
  refreshAll();
});

$('#exportar').addEventListener('click', async () => {
  const v = validateLayout(clone(state.layout));
  if (!v.ok) return showErrors(v.errors);
  showErrors([]);
  // Prévia limpa (sem a seleção), no mesmo tamanho que o bot manda.
  const c = document.createElement('canvas');
  const f = canvasSize(v.layout);
  const k = 1280 / Math.max(f.w, f.h);
  c.width = Math.round(f.w * k);
  c.height = Math.round(f.h * k);
  const pctx = c.getContext('2d');
  pctx.scale(k, k);
  drawProfile(pctx, v.layout, sample(), assets());
  const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.9));
  const preview = blob && blob.type === 'image/webp' ? new Uint8Array(await blob.arrayBuffer()) : null;
  const bg = v.layout.background.type === 'image' ? state.bgBytes : null;
  const file = buildStella(preview, c.width, c.height, v.layout, bg);
  if (file.length > MAX_BYTES) return showErrors(['O arquivo passou de 8 MB. Use uma imagem de fundo menor.']);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([file], { type: 'application/octet-stream' }));
  a.download = 'perfil.stella';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

$('#padrao').addEventListener('click', () => {
  if (!confirm('Voltar ao cartão padrão? Dá para desfazer depois.')) return;
  state.layout = clone(defaultLayoutFor(state.layout.orientation));
  state.selected = -1;
  commit();
  refreshAll();
});

$('#desfazer').addEventListener('click', undo);
$('#refazer').addEventListener('click', redo);

// ---------------------------------------------------------------------------
// Prévia com dados de exemplo
// ---------------------------------------------------------------------------

$('#ex-nome').addEventListener('input', render);
$('#ex-user').addEventListener('input', render);
$('#ex-avatar').addEventListener('click', () => $('#ex-avatar-arquivo').click());
$('#ex-avatar-arquivo').addEventListener('change', async (ev) => {
  const file = ev.target.files?.[0];
  ev.target.value = '';
  if (!file) return;
  state.avatar = await bytesToImage(new Uint8Array(await file.arrayBuffer())).catch(() => state.avatar);
  render();
});

// ---------------------------------------------------------------------------
// Início
// ---------------------------------------------------------------------------

/** Confere o layout como o bot vai conferir e mostra o que ele recusaria. */
function liveCheck() {
  const v = validateLayout(clone(state.layout));
  showErrors(v.ok ? [] : v.errors.map((e) => `O bot vai recusar: ${e}`));
}

function refreshAll() {
  liveCheck();
  renderBackground();
  renderList();
  renderProps();
  updateUndo();
  render();
}

async function start() {
  const [defaultBg, avatar, coin] = await Promise.all([
    loadImg('assets/padrao.webp').catch(() => null),
    loadImg('assets/avatar.png').catch(() => null),
    loadImg('assets/moeda.png').catch(() => null),
  ]);
  Object.assign(state, { defaultBg, avatar, coin });

  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
    const v = saved && validateLayout(saved.layout);
    if (v?.ok) state.layout = v.layout;
  } catch {
    /* nada salvo */
  }
  const bgBytes = await loadBackground();
  if (bgBytes) {
    state.bgBytes = bgBytes;
    savedBg = bgBytes;
    state.bgImage = await bytesToImage(bgBytes).catch(() => null);
  }
  lastSnapshot = JSON.stringify(state.layout);
  // As fontes do sistema podem chegar depois: redesenha quando estiverem prontas.
  document.fonts?.ready.then(render);
  refreshAll();
}

start();
