/* Almanac. The names live in people.json; everything else about a person is fetched when asked. */
fetch('people.json?v=3')
  .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
  .then(start)
  .catch(() => { document.getElementById('resultInfo').textContent = 'The list of names could not be loaded. Check your connection and reload the page.'; });

function start(data) {
/* Rows that are malformed or repeated are dropped rather than breaking the page. */
const listedNames = new Set();
const PEOPLE = data.people.filter(p => Array.isArray(p) && typeof p[0] === 'string' && p[0].trim() && typeof p[1] === 'string'
  && !listedNames.has(p[0].toLowerCase()) && listedNames.add(p[0].toLowerCase()));
if (!PEOPLE.length) throw new Error('empty');
const ALIASES = data.aliases || {};
/* Hand-drawn doodles, one per field, plus a few extras. 64 x 64 viewBox, stroke only. */
const DOODLES = {
  'Mathematics': 'M10 54h44L10 12zM18 46V32l15 14zM38 14h18M47 5v18',
  'Engineering': 'M32 8v9M32 47v9M8 32h9M47 32h9M15 15l7 7M42 42l7 7M49 15l-7 7M22 42l-7 7M32 18c19 0 19 28 0 28S13 18 32 18M32 27c7 0 7 10 0 10s-7-10 0-10',
  'Business': 'M10 22c14-2 30-2 44 0 1 10 1 20-1 30-14 2-29 2-42 0-2-10-2-20-1-30M24 22c0-12 16-12 16 0M11 35c14 5 28 5 42 0M29 37h6',
  'Technology': 'M20 20c8-1 16-1 24 0 1 8 1 16 0 24-8 1-16 1-24 0-1-8-1-16 0-24M27 11v9M37 11v9M27 44v9M37 44v9M11 27h9M11 37h9M44 27h9M44 37h9M28 29l8 0 0 7-8 0z',
  'Film & TV': 'M11 27c14-1 28-1 42 0l-1 26c-13 1-27 1-40 0zM11 27l-2-10 40-8 3 10M18 15l7 8M31 13l7 7M28 34l13 7-13 8z',
  'Music': 'M24 47c0 8-14 9-13 1 1-6 10-8 13-3V14c10-3 18-5 27-6v32c0 8-14 9-13 1 1-6 10-7 13-3M24 24c9-3 17-5 27-6',
  'Sports': 'M32 8c32 1 31 48-1 48S-1 10 32 8M32 20l11 8-4 13H25l-4-13zM32 20V9M43 28l11-4M39 41l8 10M25 41l-8 10M21 28l-11-4',
  'Leaders & Politics': 'M14 56V8M14 11c14-8 22 8 38 0-2 9-2 16 0 24-16 8-24-8-38 0M8 56h14',
  'Science': 'M25 9h15M28 10c0 12 1 15-3 22L13 51c-3 6 40 7 37 0L39 32c-4-7-3-10-3-22M20 41c8-3 14 5 25 0M29 48h1M38 46h1',
  'History & Culture': 'M9 22L32 9l23 13zM12 52h40M8 57h48M17 27v21M27 27v21M37 27v21M47 27v21',
  'Literature': 'M32 17c-7-7-17-7-25-4v37c9-3 18-3 25 4 7-7 16-7 25-4V13c-8-3-18-3-25 4zM32 17v37M13 22c5-1 9 0 13 2M13 31c5-1 9 0 13 2M38 24c4-2 8-3 13-2',
  'Art & Design': 'M33 9C2 8 0 52 28 55c11 1 3-11 12-13 7-1 18 3 17-10C56 17 46 10 33 9M20 25h2M31 19h2M44 23h2M18 38h2',
  'Medicine & Health': 'M32 55C14 42 7 33 9 22c3-14 19-12 23-2 4-10 20-12 23 2 2 11-5 20-23 33M12 33h11l4-8 7 17 5-9h13',
  'Exploration & Space': 'M20 32c1-16 23-16 24 0 0 16-24 16-24 0M21 28C2 30 2 42 23 40c18-2 38-13 36-19-2-4-9-2-15 1M48 48l3 7 3-7M8 12v8M4 16h8',
  'Activism & Humanitarians': 'M22 55c-3-9-10-13-12-22-1-6 6-6 9 1V14c0-6 8-6 8 0v15-19c0-6 8-6 8 0v19-16c0-6 8-6 8 0v18-9c0-6 8-6 8 1-1 17-2 25-9 32z',
  'Philosophy & Religion': 'M32 8c-18 0-22 25-8 33v8h16v-8c14-8 10-33-8-33M26 55h12M25 27l7 7 7-7M32 34v15',
  star: 'M32 6c3 17 9 23 26 26-17 3-23 9-26 26-3-17-9-23-26-26 17-3 23-9 26-26',
  arrow: 'M6 14c24-4 42 10 38 38M33 43l11 11 10-13',
  squiggle: 'M4 38c7-18 14-18 18-4s11 14 17 0 13-16 21-2',
  underline: 'M4 40c62-14 148-18 252-8M30 52c60-8 120-10 188-6',
  heart: 'M32 54C15 42 8 33 10 22c3-13 18-12 22-1 4-11 19-12 22 1 2 11-5 20-22 32',
  tick: 'M10 35l14 15c8-16 17-27 31-37',
  search: 'M28 10c24-1 24 38 0 37S4 11 28 10M41 41l15 15',
  moon: 'M42 8C18 10 8 34 22 49c11 11 28 8 35-5-26 8-36-18-15-36',
  sun: 'M32 21c15 0 15 22 0 22S17 21 32 21M32 5v8M32 51v8M5 32h8M51 32h8M13 13l6 6M45 45l6 6M51 13l-6 6M19 45l-6 6'
};
function doodle(name, cls, box) {
  return '<svg class="doodle ' + (cls || '') + '" viewBox="' + (box || '0 0 64 64') + '"' + (box ? ' preserveAspectRatio="none"' : '') + ' aria-hidden="true" focusable="false"><path pathLength="1" d="' + DOODLES[name] + '"/></svg>';
}
const WIKI_OVERRIDE = {};
PEOPLE.forEach(p => { if (p[2]) WIKI_OVERRIDE[p[0]] = p[2]; });

const TAB_COLORS = ['#2C4A3B', '#8A6532', '#1F5C57', '#5B3A5C', '#28405C', '#5C5A2E', '#5C2A2E', '#3E4C63'];
const FIELD_ORDER = ['Science', 'Mathematics', 'Philosophy & Religion', 'Literature', 'Art & Design', 'Music', 'Engineering', 'Technology', 'History & Culture', 'Exploration & Space', 'Activism & Humanitarians', 'Medicine & Health', 'Leaders & Politics', 'Film & TV', 'Sports', 'Business'];
const CATEGORIES = ['All'].concat(FIELD_ORDER.filter(f => PEOPLE.some(p => p[1] === f)));
/* The full view takes one name from each field in turn, so no field or list position ranks above another. */
const MIXED = (() => {
  const lanes = CATEGORIES.slice(1).map(f => PEOPLE.filter(p => p[1] === f)), out = [];
  for (let i = 0; out.length < PEOPLE.length; i++) lanes.forEach(l => { if (l[i]) out.push(l[i]); });
  return out;
})();
const PAGE = 24;

const initials = name => name.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
function colorFor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return TAB_COLORS[Math.abs(h) % TAB_COLORS.length];
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const grid = document.getElementById('grid');
const searchInput = document.getElementById('search');
const catRow = document.getElementById('categories');
const emptyState = document.getElementById('emptyState');
const resultInfo = document.getElementById('resultInfo');
const moreBtn = document.getElementById('moreBtn');
const modalBackdrop = document.getElementById('modalBackdrop');
const modalBody = document.getElementById('modalBody');

let activeCategory = 'All', searchTimer = null, searchToken = 0, current = [], shown = 0;

/* ---------- portraits: one batched request per group of cards ---------- */
const THUMBS = new Map();
async function thumbs(names) {
  const need = names.filter(n => !THUMBS.has(n));
  for (let i = 0; i < need.length; i += 40) {
    const batch = need.slice(i, i + 40), titles = batch.map(n => WIKI_OVERRIDE[n] || n);
    const job = jf('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=330&pilimit=50&titles=' + encodeURIComponent(titles.join('|')))
      .then(j => {
        const q = j.query || {}, hop = new Map();
        (q.normalized || []).concat(q.redirects || []).forEach(x => hop.set(x.from, x.to));
        const src = new Map((q.pages || []).map(p => [p.title, p.thumbnail && p.thumbnail.source]));
        const part = new Set((q.redirects || []).filter(x => x.tofragment).map(x => x.from));
        return (title, name) => {
          let t = title, whole = true;
          for (let k = 0; k < 3 && hop.has(t); k++) { whole = whole && !part.has(t); t = hop.get(t); }
          if (t !== title && whole && src.has(t)) link(t, name);
          return src.get(t) || null;
        };
      });
    batch.forEach((n, k) => THUMBS.set(n, job.then(get => get(titles[k], n)).catch(() => { THUMBS.delete(n); return null; })));
  }
  return Promise.all(names.map(n => THUMBS.get(n)));
}
function fill(cards) {
  thumbs(cards.map(c => c.dataset.name)).then(urls => cards.forEach((c, i) => {
    if (!urls[i] || !c.isConnected) return;
    const img = new Image();
    img.alt = '';
    img.onload = () => c.querySelector('.tab').classList.add('has-photo');
    img.onerror = () => img.remove();
    img.src = urls[i];
    c.querySelector('.tab').appendChild(img);
  }));
}
const near = window.IntersectionObserver && new IntersectionObserver(entries => {
  const due = entries.filter(e => e.isIntersecting).map(e => e.target);
  due.forEach(c => near.unobserve(c));
  if (due.length) fill(due);
}, { rootMargin: '400px' });
function paint(cards) { if (near) cards.forEach(c => near.observe(c)); else fill(cards); }

/* ---------- lives already opened, kept on this device only ---------- */
const seen = new Set();
function showMet() {
  const n = PEOPLE.filter(p => seen.has(p[0])).length;
  document.getElementById('metBar').max = PEOPLE.length;
  document.getElementById('metBar').value = n;
  document.getElementById('metText').textContent = n ? 'You have met ' + n + ' of ' + PEOPLE.length + ' lives.' : PEOPLE.length + ' lives are waiting. Open your first.';
}

/* The card grows into the profile, so the reader keeps their place. */
function openPerson(name, category, from, byKeyboard) {
  const r = from && from.getBoundingClientRect();
  name = canon(name);
  category = KNOWN.get(name) || category;
  openModal(name, category);
  if (!byKeyboard) { modalBody.tabIndex = -1; modalBody.focus({ preventScroll: true }); }
  if (r && !still() && modalBody.animate) {
    const m = modalBody.getBoundingClientRect();
    modalBody.animate([
      { transform: 'translate(' + (r.left + r.width / 2 - m.left - m.width / 2) + 'px,' + (r.top + r.height / 2 - m.top - m.height / 2) + 'px) scale(' + Math.max(r.width / m.width, 0.12) + ')', opacity: 0.4 },
      { transform: 'none', opacity: 1 }
    ], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  markSeen(name);
}
function markSeen(name) {
  if (!KNOWN.has(name)) return;
  seen.add(name);
  writeStore('almanac-seen', JSON.stringify([...seen]));
  document.querySelectorAll('.card').forEach(c => {
    if (c.dataset.name === name && !c.classList.contains('seen')) { c.classList.add('seen'); c.insertAdjacentHTML('beforeend', '<span class="sr"> (read)</span>'); }
  });
  showMet();
}

/* ---------- motion follows the device setting ---------- */
const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
const still = () => reduceQuery.matches;

document.querySelectorAll('[data-doodle]').forEach(el => { el.innerHTML = doodle(el.dataset.doodle, '', el.dataset.box); });

/* ---------- light and dark ---------- */
const themeBtn = document.getElementById('themeBtn');
function showTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeBtn.setAttribute('aria-pressed', dark);
  document.querySelector('meta[name="theme-color"]').content = dark ? '#0f1a16' : '#f5f2eb';
}
themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => {
    document.documentElement.dataset.theme = next;
    showTheme();
    dispatchEvent(new Event('themechange'));
  };
  try { localStorage.setItem('almanac-theme', next); } catch (e) {}
  if (!document.startViewTransition || still()) { apply(); return; }
  const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => document.documentElement.animate(
    { clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)'] },
    { duration: 610, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
  )).catch(() => {});
});
showTheme();

/* ---------- cards ---------- */
function cardHTML(name, category) {
  const field = Object.prototype.hasOwnProperty.call(DOODLES, category) ? doodle(category, 'card-doodle') : '';
  return '<button type="button" class="card' + (seen.has(name) ? ' seen' : '') + '" data-name="' + esc(name) + '" data-cat="' + esc(category) + '">'
    + field + doodle('tick', 'tick')
    + '<span class="tab" style="background:' + colorFor(name) + '" aria-hidden="true">' + esc(initials(name)) + '</span>'
    + '<span class="card-name">' + esc(name) + '</span>'
    + '<span class="card-cat">' + esc(category) + '</span>' + (seen.has(name) ? '<span class="sr"> (read)</span>' : '') + '</button>';
}
function showMore() {
  const next = current.slice(shown, shown + PAGE);
  const start = grid.children.length;
  grid.insertAdjacentHTML('beforeend', next.map(p => cardHTML(p[0], p[1])).join(''));
  shown += next.length;
  paint([...grid.children].slice(start));
  moreBtn.classList.toggle('hidden', shown >= current.length);
}
/* Adds to the end of the list without redrawing the cards already on screen. */
function appendToList(more) {
  current = current.concat(more);
  const next = current.slice(shown, Math.max(shown, PAGE)), start = grid.children.length;
  grid.insertAdjacentHTML('beforeend', next.map(p => cardHTML(p[0], p[1])).join(''));
  shown += next.length;
  paint([...grid.children].slice(start));
  moreBtn.classList.toggle('hidden', shown >= current.length);
}
function setList(list) {
  current = list;
  shown = 0;
  grid.innerHTML = '';
  showMore();
}
moreBtn.addEventListener('click', () => {
  const first = grid.children.length;
  showMore();
  if (grid.children[first]) grid.children[first].focus();
});

function renderCurated() {
  const list = activeCategory === 'All' ? MIXED : PEOPLE.filter(p => p[1] === activeCategory);
  resultInfo.textContent = list.length + ' curated profiles' + (activeCategory === 'All' ? '' : ' in ' + activeCategory) + '.';
  emptyState.classList.add('hidden');
  setList(list);
}
/* A new view must cancel any search still waiting or in flight. */
function cancelSearch() { clearTimeout(searchTimer); searchToken++; resultInfo.classList.remove('loading'); }

catRow.innerHTML = CATEGORIES.map(c => '<button type="button" class="cat-btn" data-cat="' + esc(c) + '" aria-pressed="' + (c === 'All') + '">' + esc(c) + '</button>').join('');
function setCategory(c) {
  activeCategory = c;
  catRow.querySelectorAll('.cat-btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === c));
}
catRow.addEventListener('click', e => {
  const b = e.target.closest('.cat-btn');
  if (!b) return;
  cancelSearch();
  setCategory(b.dataset.cat);
  search(0);
});

/* The chosen field stays as a filter while typing. Wikipedia is only searched across all fields. */
function search(delay) {
  cancelSearch();
  const q = searchInput.value.trim();
  if (!q) { renderCurated(); return; }
  searchTimer = setTimeout(() => runSearch(q), delay);
}
searchInput.addEventListener('input', () => search(250));
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') search(0); });

async function runSearch(query) {
  const myToken = ++searchToken;
  const inField = activeCategory === 'All' ? '' : activeCategory;
  const local = findPeople(query).filter(p => !inField || p[1] === inField);
  const remote = !inField && query.length > 1;
  resultInfo.textContent = 'Searching for "' + query + '"…';
  resultInfo.classList.add('loading');
  emptyState.classList.add('hidden');
  setList(local);
  let extra = [], offline = false, unfiltered = false;
  if (remote) try {
    const data = await jf('https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=' + encodeURIComponent(query) + '&gsrlimit=20&prop=pageterms|pageprops&ppprop=wikibase_item|disambiguation&format=json&origin=*');
    if (myToken !== searchToken) return;
    let pages = data.query ? Object.values(data.query.pages).sort((a, b) => a.index - b.index) : [];
    pages = pages.filter(pg => pg.pageprops && /^Q\d+$/.test(pg.pageprops.wikibase_item) && !('disambiguation' in pg.pageprops));
    /* Keep only results that Wikidata records as human beings. */
    if (pages.length) {
      try {
        const q = 'SELECT ?p WHERE { VALUES ?p { ' + pages.map(pg => 'wd:' + pg.pageprops.wikibase_item).join(' ') + ' } ?p wdt:P31 wd:Q5 }';
        const humans = new Set((await jf(SPARQL + encodeURIComponent(q))).results.bindings.map(r => r.p.value.split('/').pop()));
        pages = pages.filter(pg => humans.has(pg.pageprops.wikibase_item));
      } catch (e) { unfiltered = true; }
    }
    if (myToken !== searchToken) return;
    const have = new Set(local.map(p => p[0]));
    pages.forEach(pg => {
      const name = canon(pg.title);
      if (have.has(name)) return;
      have.add(name);
      extra.push([name, KNOWN.get(name) || (pg.terms && pg.terms.description && pg.terms.description[0]) || 'From Wikipedia']);
    });
  } catch (e) {
    if (myToken !== searchToken) return;
    offline = true;
  }
  resultInfo.classList.remove('loading');
  if (extra.length) appendToList(extra);
  if (!current.length) {
    emptyState.textContent = inField ? 'No match for "' + query + '" in ' + inField + '. Choose All to search every field and Wikipedia.' : offline ? 'Live search is offline and "' + query + '" is not in the collection. Check your connection.' : 'No person found for "' + query + '". Try a fuller name, another spelling, or a field such as Mathematics.';
    emptyState.classList.remove('hidden');
    resultInfo.textContent = '';
    return;
  }
  resultInfo.textContent = current.length + ' result' + (current.length === 1 ? '' : 's') + ' for "' + query + '"' + (inField ? ' in ' + inField + '. Choose All to include Wikipedia.' : '.')
    + (offline ? ' Live search is offline, so only the collection was searched.' : '')
    + (unfiltered ? ' Some Wikipedia results may not be people.' : '');
}

/* ---------- profile dialog ---------- */
/* ---------- name matching that forgives accents, punctuation, other names and small typos ---------- */
const LETTERS = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', æ: 'ae', œ: 'oe', ß: 'ss', þ: 'th', ı: 'i' };
const fold = s => s.toLowerCase().replace(/[øłđðæœßþı]/g, c => LETTERS[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/* Number of single-letter edits between two words, giving up once it passes the limit. */
function edits(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev2 = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prev2[j - 2] + 1);
    }
    if (Math.min(...row) > limit) return limit + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}

const INDEX = PEOPLE.map(p => {
  const names = [p[0], WIKI_OVERRIDE[p[0]] || ''].concat(ALIASES[p[0]] || []).filter(Boolean).map(fold);
  return { p, names, words: names.join(' ').split(' '), field: fold(p[1]) };
});

/* Best first: the name starts with it, contains it, every word is close, or the field matches. */
function findPeople(query) {
  const q = fold(query);
  if (!q) return [];
  const parts = q.split(' '), hits = [];
  INDEX.forEach(x => {
    let score = 0;
    if (x.names.some(n => n.startsWith(q))) score = 4;
    else if (x.names.some(n => n.includes(q))) score = 3;
    else if (parts.every(w => x.words.some(v => v.startsWith(w) || (w.length > 3 && edits(w, v, w.length > 6 ? 2 : 1) <= (w.length > 6 ? 2 : 1))))) score = 2;
    else if (x.field.split(' ').some(v => v.length > 3 && v.startsWith(q))) score = 1;
    if (score) hits.push({ p: x.p, score });
  });
  return hits.sort((a, b) => b.score - a.score).map(h => [h.p[0], h.p[1]]);
}

/* ---------- storage, favourites and the journal ---------- */
function readStore(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
/* A null value removes the key. Returns false when the browser refuses (private mode, quota). */
function writeStore(key, value) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); return true; } catch (e) { return false; }
}
function readList(key) {
  try { const v = JSON.parse(readStore(key) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch (e) { return []; }
}
/* One key per person. A collection name, its article title, its other spellings and any
   redirect title learned from Wikipedia all lead to the same read mark, favourite and note. */
const MEM = {};
const KNOWN = new Map(PEOPLE.map(p => [p[0], p[1]]));
const keyOf = s => fold(s) || s;
const KEYS = new Map();
/* One-word nicknames work in search but are too loose to identify someone by. */
PEOPLE.forEach(p => [WIKI_OVERRIDE[p[0]]].concat((ALIASES[p[0]] || []).filter(a => a.includes(' '))).filter(Boolean).forEach(t => KEYS.set(keyOf(t), p[0])));
PEOPLE.forEach(p => KEYS.set(keyOf(p[0]), p[0]));
let learned = [];
try { learned = Object.entries(JSON.parse(readStore('almanac-titles') || '{}')).filter(x => KNOWN.has(x[1])); } catch (e) { learned = []; }
learned.forEach(([k, name]) => { if (!KEYS.has(k)) KEYS.set(k, name); });
const canon = name => KNOWN.has(name) ? name : KEYS.get(keyOf(name)) || name;
const noteFor = name => { const k = 'almanac-reflection:' + name; return MEM[k] !== undefined ? MEM[k] : readStore(k) || ''; };

const favourites = new Set(readList('almanac-favs'));
readList('almanac-seen').forEach(n => seen.add(n));
const isFavourite = name => favourites.has(name);
/* Moves anything saved under another title to the canonical name. Two notes are joined, never dropped. */
function rekey() {
  [[seen, 'almanac-seen'], [favourites, 'almanac-favs']].forEach(([set, key]) => {
    const old = [...set].filter(n => canon(n) !== n);
    old.forEach(n => { set.delete(n); set.add(canon(n)); });
    if (old.length) writeStore(key, JSON.stringify([...set]));
  });
  Object.keys(notes()).filter(n => canon(n) !== n).forEach(n => {
    const to = canon(n), mine = noteFor(to), other = noteFor(n);
    const joined = !mine ? other : !other || mine === other ? mine : mine + '\n\n' + other;
    MEM['almanac-reflection:' + to] = joined;
    if (writeStore('almanac-reflection:' + to, joined)) writeStore('almanac-reflection:' + n, null);
    MEM['almanac-reflection:' + n] = '';
  });
}
/* Records that an article title belongs to someone in the collection. */
function link(title, name) {
  const k = keyOf(title);
  if (!KNOWN.has(name) || KEYS.has(k)) return;
  KEYS.set(k, name);
  learned.push([k, name]);
  writeStore('almanac-titles', JSON.stringify(Object.fromEntries(learned)));
  rekey();
  renderJournal();
  showMet();
}
function toggleFavourite(name) {
  if (favourites.has(name)) favourites.delete(name); else favourites.add(name);
  writeStore('almanac-favs', JSON.stringify([...favourites]));
  renderJournal();
  return favourites.has(name);
}
function notes() {
  const found = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith('almanac-reflection:') && localStorage.getItem(k)) found[k.slice(19)] = localStorage.getItem(k);
    }
  } catch (e) { /* storage unavailable: only this visit's notes below */ }
  Object.keys(MEM).forEach(k => { if (MEM[k]) found[k.slice(19)] = MEM[k]; else delete found[k.slice(19)]; });
  return found;
}
const categoryOf = name => { const p = PEOPLE.find(x => x[0] === name); return p ? p[1] : 'Saved'; };

function renderJournal() {
  const box = document.getElementById('journalBody'), saved = notes(), names = Object.keys(saved);
  const chips = [...favourites].map(n => personChip(n, n, categoryOf(n))).join('');
  box.innerHTML = '<div><h3>Favourites</h3>' + (chips ? '<div class="work-chips">' + chips + '</div>' : '<p class="muted">Open a profile and press Favourite to keep it here.</p>') + '</div>'
    + '<div><h3>Reflections</h3>' + (names.length ? names.map(n => '<article class="note">' + personChip(n, n, categoryOf(n)) + '<p>' + esc(saved[n]) + '</p></article>').join('') : '<p class="muted">Your saved notes will appear here.</p>') + '</div>';
  const empty = !favourites.size && !names.length;
  document.getElementById('exportBtn').disabled = empty;
  document.getElementById('clearBtn').disabled = empty;
}

(function () {
  const section = document.getElementById('journal'), clear = document.getElementById('clearBtn');
  section.addEventListener('click', e => {
    const chip = e.target.closest('.person-chip');
    if (chip) openPerson(chip.dataset.name, chip.dataset.cat, chip, e.detail === 0);
  });
  /* Another tab may have changed the journal. Its copy is the newer one. */
  addEventListener('storage', e => {
    if (e.key && !/^almanac-(favs|seen|reflection:)/.test(e.key)) return;
    Object.keys(MEM).filter(k => !e.key || k === e.key).forEach(k => delete MEM[k]);
    favourites.clear();
    readList('almanac-favs').forEach(n => favourites.add(n));
    readList('almanac-seen').forEach(n => seen.add(n));
    renderJournal();
    showMet();
  });

  /* Restoring: the file is checked first, shown as counts, and only added to what is there. */
  const file = document.getElementById('importFile'), add = document.getElementById('importAdd'), info = document.getElementById('journalStatus');
  let pending = null;
  const names = v => Array.isArray(v) ? v.filter(n => typeof n === 'string' && n.trim() && n.length <= 150).slice(0, 2000) : [];
  function check(text) {
    const d = JSON.parse(text);
    if (!d || typeof d !== 'object' || Array.isArray(d) || (!d.favourites && !d.reflections)) throw new Error('shape');
    const r = d.reflections && typeof d.reflections === 'object' && !Array.isArray(d.reflections) ? d.reflections : {};
    const reflections = Object.entries(r).filter(([n, v]) => n.trim() && n.length <= 150 && typeof v === 'string' && v.trim() && v.length <= 20000).slice(0, 2000);
    const found = { favourites: names(d.favourites), seen: names(d.seen), reflections };
    if (!found.favourites.length && !found.seen.length && !reflections.length) throw new Error('empty');
    return found;
  }
  document.getElementById('importBtn').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const f = file.files[0];
    file.value = '';
    pending = null;
    add.classList.add('hidden');
    if (!f) return;
    try {
      if (f.size > 2e6) throw new Error('size');
      pending = check(await f.text());
      info.textContent = 'This file holds ' + pending.favourites.length + ' favourites and ' + pending.reflections.length + ' notes. Nothing already saved will be replaced.';
      add.classList.remove('hidden');
    } catch (e) { info.textContent = 'That file is not an Almanac journal, or it is damaged. Nothing was changed.'; }
  });
  add.addEventListener('click', () => {
    if (!pending) return;
    let stored = true;
    pending.favourites.forEach(n => favourites.add(canon(n)));
    pending.seen.forEach(n => markSeen(canon(n)));
    pending.reflections.forEach(([n, v]) => {
      const key = 'almanac-reflection:' + canon(n), mine = noteFor(canon(n)), text = v.trim();
      const joined = !mine ? text : mine.includes(text) ? mine : mine + '\n\n' + text;
      MEM[key] = joined;
      stored = writeStore(key, joined) && stored;
    });
    stored = writeStore('almanac-favs', JSON.stringify([...favourites])) && stored;
    pending = null;
    add.classList.add('hidden');
    info.textContent = stored ? 'Added to your journal.' : 'Added for this visit, but your browser would not store it.';
    renderJournal();
  });

  document.getElementById('exportBtn').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'almanac', version: 1, exported: new Date().toISOString(), favourites: [...favourites], seen: [...seen], reflections: notes() }, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'almanac-journal.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  /* Erasing needs a second press, so a stray tap cannot lose anything. */
  let armed = 0;
  const disarm = () => { clearTimeout(armed); armed = 0; clear.textContent = 'Erase journal'; };
  clear.addEventListener('click', () => {
    if (!armed) { clear.textContent = 'Press again to erase'; armed = setTimeout(disarm, 4000); return; }
    disarm();
    Object.keys(notes()).forEach(n => writeStore('almanac-reflection:' + n, null));
    Object.keys(MEM).forEach(k => delete MEM[k]);
    favourites.clear();
    writeStore('almanac-favs', null);
    renderJournal();
  });
})();
rekey();

/* ---------- profile dialog ----------
   Text comes from Wikipedia and facts from Wikidata. Nothing here is written by Almanac
   except section headings, and everything fetched is escaped before it reaches the page. */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD = 'https://www.wikidata.org/w/api.php?format=json&origin=*&';
const WPQ = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&';
const SKIP = /^(see also|references|notes|notes and references|footnotes|external links|further reading|sources|citations|bibliography|explanatory notes|works cited|gallery)$/i;
/* Panels filled from matching article headings, in reading order. Each heading is used once. */
const TOPICS = [
  ['pEarly', 'Early life and education', /^(early (life|years)|childhood|youth|education|background|biography)/i],
  ['pAchieve', 'Achievements and recognition', /(achievement|awards|honou?rs|accolades|recognition|records)/i],
  ['pContrib', 'Contributions', /(contribution|research|discover|invention|scientific (work|career)|mathematic)/i],
  ['pIdeas', 'Ideas and worldview', /(views|beliefs|philosoph|ideolog|political (position|thought)|religio|thought|ideas|advocacy|activism)/i],
  ['pContext', 'Historical context', /(historical (context|background)|times|era)$/i],
  ['pHard', 'Challenges and controversies', /(controvers|criticism|challenges|allegation|legal issues|arrest|imprisonment|persecution)/i],
  ['pLegacy', 'Legacy and influence', /(legacy|impact|influence|in popular culture|cultural depictions|commemoration)/i]
];
let modalToken = 0, lastFocus = null;
const $ = id => document.getElementById(id);

const smart = s => s.replace(/(^|[\s(\[—–])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s(\[—–])'/g, '$1‘').replace(/'/g, '’');
const para = t => t.replace(/E = mc2\b/g, 'E = mc²').split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
  .map(p => p.startsWith('###') ? '<h4>' + esc(smart(p.slice(3, -3))) + '</h4>' : '<p class="panel-copy">' + esc(smart(p)).replace(/\n/g, '<br>') + '</p>').join('');
const put = (i, h) => { const e = $(i); if (e) { e.querySelector('.pb').innerHTML = h; e.classList.remove('hidden'); } };
const hide = i => { const e = $(i); if (e) e.classList.add('hidden'); };

/* One fetch helper: a time limit on every request, and an error for any bad status. */
function jf(u) {
  const c = new AbortController(), timer = setTimeout(() => c.abort(), 15000);
  return fetch(u, { signal: c.signal })
    .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(j => { if (j && j.error) throw new Error('api'); return j; })
    .finally(() => clearTimeout(timer));
}

function sents(t) {
  const parts = t.replace(/\s+/g, ' ').trim().split(/(?<=[.!?]["”']?)\s+(?=[A-Z“"])/), out = [];
  parts.forEach(s => {
    if (out.length && /(\b[A-Z]|\b(?:Dr|Mr|Mrs|Ms|St|Jr|Sr|Mt|vs|No))\.["”']?$/.test(out[out.length - 1])) out[out.length - 1] += ' ' + s;
    else out.push(s);
  });
  return out;
}
function cut(t, max) {
  const s = sents(t);
  let i = 0, n = 0;
  while (i < s.length && (i === 0 || n + s[i].length <= max)) { n += s[i].length + 1; i++; }
  return s.slice(0, i).join(' ');
}
/* Split a plain-text article into top-level sections, folding sub-headings into their parent. */
function sections(txt) {
  const re = /^(={2,4})\s*(.+?)\s*\1\s*$/gm, all = [{ t: '', l: 1, b: '' }];
  let last = 0, m, cur = all[0];
  while ((m = re.exec(txt))) {
    cur.b = txt.slice(last, m.index).trim();
    cur = { t: m[2], l: m[1].length, b: '' };
    all.push(cur);
    last = re.lastIndex;
  }
  cur.b = txt.slice(last).trim();
  const top = [];
  let parent = null;
  all.forEach(s => {
    if (s.l === 2) { parent = SKIP.test(s.t) ? null : { t: s.t, b: s.b }; if (parent) top.push(parent); }
    else if (s.l > 2 && parent && s.b) parent.b += '\n\n###' + s.t + '###\n\n' + s.b;
  });
  return top.filter(x => x.b.length > 80);
}

/* ---------- Wikidata helpers ---------- */
function year(v) {
  const m = v && /^([+-])(\d+)-/.exec(v.time || '');
  return m ? (m[1] === '-' ? -m[2] : +m[2]) : null;
}
/* Respect the recorded precision, so a century is never shown as an exact day. */
function fmt(v) {
  const m = v && /^([+-])(\d+)-(\d\d)-(\d\d)/.exec(v.time || '');
  if (!m) return '';
  const y = (+m[2]) + (m[1] === '-' ? ' BCE' : ''), p = v.precision;
  if (p >= 11) return (+m[4]) + ' ' + MONTHS[m[3] - 1] + ' ' + y;
  if (p === 10) return MONTHS[m[3] - 1] + ' ' + y;
  if (p === 9) return y;
  const size = p === 8 ? 'decade' : p === 7 ? 'century' : '';
  return size ? 'about ' + y + ' (' + size + ' known)' : 'about ' + y;
}
const statements = (c, p) => {
  const a = (c[p] || []).filter(x => x.rank !== 'deprecated' && x.mainsnak && x.mainsnak.datavalue);
  const best = a.filter(x => x.rank === 'preferred');
  return best.length ? best : a;
};
const values = (c, p) => statements(c, p).map(x => x.mainsnak.datavalue.value);
const ids = (c, p, n) => values(c, p).filter(v => v && v.id).map(v => v.id).slice(0, n);
/* "circa" qualifiers are kept, and conflicting values are all shown. */
const circa = s => ((s.qualifiers && s.qualifiers.P1480) || []).some(q => q.datavalue && q.datavalue.value.id === 'Q5727902');
function dateText(C, p) {
  const all = statements(C, p).map(s => {
    const t = fmt(s.mainsnak.datavalue.value);
    return t && circa(s) && !t.startsWith('about') ? 'about ' + t : t;
  }).filter(Boolean);
  return [...new Set(all)].slice(0, 3).join(' or ');
}
const PERSON_KINDS = ['Q5', 'Q21070568', 'Q20643955'];
const CONNECTIONS = [['P1066', 'Studied under'], ['P184', 'Doctoral adviser'], ['P737', 'Influenced by'], ['P802', 'Taught'], ['P185', 'Doctoral students'], ['P1327', 'Partners and collaborators']];
const DATED = [['P69', 'Studied at', 'P580'], ['P39', 'Took office:', 'P580'], ['P108', 'Worked for', 'P580'], ['P166', 'Received', 'P585']];

async function wikidata(query) {
  const j = await jf(WD + 'action=wbgetentities&props=claims|sitelinks&sitefilter=enwikisource&' + query);
  const key = Object.keys(j.entities || {})[0], e = key && key !== '-1' && j.entities[key];
  if (!e || !e.claims) return null;
  const C = e.claims, want = new Set();
  ['P19', 'P20', 'P27', 'P106', 'P166', 'P800'].forEach(p => ids(C, p, 8).forEach(i => want.add(i)));
  CONNECTIONS.forEach(x => ids(C, x[0], 6).forEach(i => want.add(i)));
  DATED.forEach(x => ids(C, x[0], 8).forEach(i => want.add(i)));
  const L = {}, T = {}, all = [...want];
  for (let i = 0; i < all.length; i += 50) {
    try {
      const l = await jf(WD + 'action=wbgetentities&props=labels|sitelinks&sitefilter=enwiki&languages=en&ids=' + all.slice(i, i + 50).join('|'));
      for (const x in l.entities) {
        const n = l.entities[x];
        L[x] = n.labels && n.labels.en && n.labels.en.value;
        T[x] = n.sitelinks && n.sitelinks.enwiki && n.sitelinks.enwiki.title;
      }
    } catch (err) { /* names for these ids are simply left out */ }
  }
  return { id: key, C, L, T, source: e.sitelinks && e.sitelinks.enwikisource && e.sitelinks.enwikisource.title };
}

/* Small requests start early (on hover or touch). The full article waits until it is needed. */
const CACHE = new Map();
function fast(title) {
  if (CACHE.has(title)) return CACHE.get(title);
  const T = encodeURIComponent(title);
  const wp = jf(WPQ + 'prop=extracts|pageprops|pageimages|description|redirects&rdlimit=max&rdnamespace=0&rdprop=title|fragment&exintro=1&explaintext=1&ppprop=wikibase_item|disambiguation&piprop=thumbnail|name&pithumbsize=500&titles=' + T);
  const entry = { wp, wd: wikidata('sites=enwiki&normalize=1&titles=' + T), full: null };
  /* A failed request is forgotten, so trying again really asks again. */
  wp.catch(() => CACHE.delete(title));
  entry.wd.catch(() => CACHE.delete(title));
  CACHE.set(title, entry);
  if (CACHE.size > 40) CACHE.delete(CACHE.keys().next().value);
  return entry;
}
const fullText = (c, title) => c.full || (c.full = jf(WPQ + 'prop=extracts&explaintext=1&exsectionformat=wiki&titles=' + encodeURIComponent(title))
  .then(j => ((j.query.pages || [])[0] || {}).extract || '')
  .catch(e => { c.full = null; throw e; }));

/* ---------- the dialog ---------- */
/* Saves the open note if it has changed. Set while a profile is open. */
let flushDraft = null;
addEventListener('pagehide', () => { if (flushDraft) flushDraft(); });

function openModal(name, category) {
  if (flushDraft) flushDraft();
  const tok = ++modalToken, title = WIKI_OVERRIDE[name] || name, id = 'reflection-' + tok;
  if (modalBackdrop.classList.contains('hidden')) {
    lastFocus = document.activeElement;
    /* One history entry, so the Back button closes the profile instead of leaving the site. */
    if (!(history.state && history.state.almanac)) history.pushState({ almanac: true }, '');
  }
  modalBackdrop.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  document.querySelector('.site-shell').inert = true;
  const sk = '<p class="panel-copy skeleton">Loading this story…</p>';
  const panel = (i, label, cls, body) => '<section class="profile-panel ' + cls + '" id="' + i + '"><h3 class="panel-label">' + label + '</h3><div class="pb">' + (body || '') + '</div></section>';
  modalBody.setAttribute('aria-labelledby', 'profileTitle');
  modalBody.innerHTML = '<button type="button" class="modal-close" id="modalCloseBtn" aria-label="Close">×</button>'
    + '<div class="profile-head"><div class="profile-monogram" id="profilePortraitFallback" style="background:' + colorFor(name) + '">' + esc(initials(name)) + '</div>'
    + '<div><div class="profile-eyebrow">Almanac profile</div><h2 class="modal-name" id="profileTitle">' + esc(name) + '</h2><p class="modal-desc" id="modalDesc">' + esc(category) + '</p><div class="profile-dates" id="dates"></div>'
    + '<button type="button" class="fav-btn" id="favBtn" aria-pressed="' + isFavourite(canon(name)) + '">' + doodle('heart') + '<span>Favourite</span></button></div></div>'
    + '<p class="editorial-note" id="editorialNote">Text below is excerpted from Wikipedia. Almanac chooses the headings and does not verify the content.</p>'
    + '<div class="profile-grid">' + panel('pOrigin', 'Birth and origin', 'full', sk) + panel('pSum', 'Introduction', 'wide', sk) + panel('pGlance', 'Life at a glance', '', sk)
    + panel('pTime', 'Life timeline', 'full hidden') + TOPICS.map(t => panel(t[0], t[1], 'full hidden')).join('')
    + panel('pWorks', 'Notable works', 'full hidden') + panel('pStory', 'More of the story', 'full hidden') + panel('pLinks', 'Documented connections', 'full hidden')
    + panel('pRelated', 'More from this field', 'full hidden') + panel('pRead', 'Further reading and sources', 'full hidden')
    + '<section class="profile-panel full"><h3 class="panel-label">Your reflection</h3><div class="reflection-box"><label for="' + id + '">What do you think about ' + esc(name) + ' or their ideas?</label><textarea id="' + id + '" maxlength="4000" placeholder="Write a note, a question, or what you agree or disagree with"></textarea><div class="reflection-actions"><small>Saved in this browser only, also when you close.</small><button type="button" id="saveReflection">Save reflection</button></div><div class="reflection-saved" id="reflectionSaved" aria-live="polite"></div></div></section></div>';
  const ta = $(id);
  ta.value = noteFor(canon(name));
  $('modalCloseBtn').addEventListener('click', () => closeModal());
  $('modalCloseBtn').focus();
  $('favBtn').addEventListener('click', e => {
    e.currentTarget.setAttribute('aria-pressed', toggleFavourite(canon(name)));
    if (!writeStore('almanac-probe', '1')) $('reflectionSaved').textContent = 'Your browser would not store this. It is kept until you close the page.';
    else writeStore('almanac-probe', null);
  });
  $('saveReflection').addEventListener('click', () => {
    const v = ta.value.trim(), rk = 'almanac-reflection:' + canon(name);
    MEM[rk] = v;
    const ok = writeStore(rk, v || null);
    $('reflectionSaved').textContent = !v ? 'Note cleared.' : ok ? 'Saved on this device.' : 'Your browser would not store this. It is kept until you close the page.';
    renderJournal();
  });
  flushDraft = () => {
    const v = ta.value.trim(), who = canon(name);
    if (!v || v === noteFor(who).trim()) return;
    MEM['almanac-reflection:' + who] = v;
    writeStore('almanac-reflection:' + who, v);
  };
  showRelated(name, category);
  load(name, title, category, tok).catch(e => {
    if (tok !== modalToken) return;
    if (!document.querySelector('#pSum .skeleton')) {
      document.querySelectorAll('.profile-panel .skeleton').forEach(n => n.closest('.profile-panel').classList.add('hidden'));
      return;
    }
    const ambiguous = e.message === 'ambiguous';
    put('pSum', '<p class="panel-copy">' + (ambiguous ? 'This name matches several people. Search with a fuller name.' : 'This profile could not be loaded. Check your connection and try again.') + '</p>' + (ambiguous ? '' : '<button class="retry-btn" id="retryBtn" type="button">Try again</button>'));
    ['pOrigin', 'pGlance'].forEach(hide);
    if (ambiguous) {
      put('pSum', '<p class="panel-copy">This title matches several people or things.</p><button class="retry-btn" id="findThis" type="button">Search for this name</button>');
      $('findThis').addEventListener('click', () => {
        closeModal();
        setCategory('All');
        searchInput.value = name;
        search(0);
        document.getElementById('explore').scrollIntoView();
      });
    }
    const b = $('retryBtn');
    if (b) b.addEventListener('click', () => openModal(name, category));
  });
}

function showRelated(name, category) {
  const pool = PEOPLE.filter(p => p[1] === category && p[0] !== name);
  if (!pool.length) return;
  const picks = [];
  while (picks.length < Math.min(5, pool.length)) {
    const p = pool[Math.floor(Math.random() * pool.length)];
    if (!picks.includes(p)) picks.push(p);
  }
  put('pRelated', '<p class="panel-note">Picked at random from ' + esc(category) + ' in this collection.</p><div class="work-chips">' + picks.map(p => personChip(p[0], p[0], p[1])).join('') + '</div>');
}
const personChip = (label, title, category) => '<button type="button" class="work-chip person-chip" data-name="' + esc(title) + '" data-cat="' + esc(category) + '">' + esc(label) + '</button>';
modalBody.addEventListener('click', e => {
  const chip = e.target.closest('.person-chip');
  if (!chip) return;
  openPerson(chip.dataset.name, chip.dataset.cat, null, e.detail === 0);
  modalBody.scrollTop = 0;
});

/* A search result or connection can use a different article title from the collection.
   The article's own redirects reveal who it is, and the open dialog then adopts that person's state. */
function identify(name, p) {
  const mine = canon(name);
  if (KNOWN.has(mine)) { link(p.title, mine); return; }
  const who = [p.title].concat((p.redirects || []).filter(x => !x.fragment).map(x => x.title)).map(canon).find(n => KNOWN.has(n));
  if (!who) return;
  const ta = modalBody.querySelector('textarea'), before = noteFor(mine), typed = ta.value;
  link(name, who);
  link(p.title, who);
  markSeen(who);
  const now = noteFor(who);
  ta.value = typed === before ? now : now && !typed.includes(now) ? now + '\n\n' + typed : typed;
  $('favBtn').setAttribute('aria-pressed', isFavourite(who));
}

async function load(name, title, category, tok) {
  const live = () => tok === modalToken, c = fast(title);
  const j = await c.wp;
  if (!live()) return;
  const p = ((j.query || {}).pages || [])[0];
  if (!p || p.missing || !p.extract) throw new Error('missing');
  if (p.pageprops && 'disambiguation' in p.pageprops) throw new Error('ambiguous');
  identify(name, p);
  const lead = p.extract.trim(), full = fullText(c, title).catch(() => '');

  if (p.thumbnail) {
    const img = new Image();
    img.alt = 'Portrait of ' + name;
    img.className = 'profile-portrait';
    img.decoding = 'async';
    img.onload = () => { const f = $('profilePortraitFallback'); if (live() && f) f.replaceWith(img); };
    img.src = p.thumbnail.source;
  }
  if (p.description) $('modalDesc').textContent = p.description;
  put('pSum', para(cut(lead, 900)));

  let d = null, factsFailed = false;
  const qid = p.pageprops && p.pageprops.wikibase_item;
  try { d = await c.wd; } catch (e) { factsFailed = true; }
  if (!d && qid) {
    try { d = await wikidata('ids=' + encodeURIComponent(qid)); factsFailed = false; } catch (e) { factsFailed = true; }
  }
  if (!live()) return;
  let works = [];
  if (d) works = showFacts(d, category);
  else {
    hide('pGlance');
    if (factsFailed) {
      put('pOrigin', '<p class="panel-copy">Dates and places could not be loaded from Wikidata.</p><button class="retry-btn" id="factsRetry" type="button">Try again</button>');
      $('factsRetry').addEventListener('click', () => openModal(name, category));
    } else hide('pOrigin');
  }
  showReading(p, d);

  const S = sections(await full || '');
  if (!live()) return;
  const used = new Set();
  const excerpt = s => {
    const first = cut(s.b.split('\n\n###')[0] || s.b, 700);
    return (first.startsWith('###') ? '' : para(first)) + '<details class="more-text"><summary>Read all of “' + esc(s.t) + '”</summary><div>' + para(s.b) + '</div></details>';
  };
  TOPICS.forEach(([pid, , re]) => {
    const s = S.find(x => !used.has(x) && re.test(x.t));
    if (s) { used.add(s); put(pid, excerpt(s)); }
  });
  if (!works.length) {
    const s = S.find(x => !used.has(x) && /^(selected |notable |major )?(works|publications|discography|filmography|bibliography|inventions)/i.test(x.t));
    if (s) { used.add(s); put('pWorks', excerpt(s)); }
  }
  const rest = S.filter(x => !used.has(x)).slice(0, 12);
  if (rest.length) put('pStory', '<div class="story">' + rest.map(x => '<details><summary>' + esc(x.t) + '</summary><div>' + para(x.b) + '</div></details>').join('') + '</div>');
}

/* Fills every panel that comes from Wikidata. Returns the named works, if any. */
function showFacts(d, category) {
  const { C, L, T } = d, label = a => [...new Set(a.map(i => L[i]).filter(Boolean))];
  const born = dateText(C, 'P569'), died = dateText(C, 'P570');
  const kinds = ids(C, 'P31', 8);
  if (kinds.length && !kinds.some(k => PERSON_KINDS.includes(k))) $('editorialNote').textContent += ' Wikidata does not record this article as a single person, so check that it is the one you meant.';
  if ((born + died).includes(' or ')) $('editorialNote').textContent += ' Wikidata records more than one date here.';
  const birthplace = label(ids(C, 'P19', 1))[0];
  $('dates').innerHTML = (born ? '<span class="date-chip">Born ' + esc(born) + '</span>' : '') + (died ? '<span class="date-chip">Died ' + esc(died) + '</span>' : '');
  const row = (k, v) => v ? '<li><strong>' + k + '</strong>' + esc(v) + '</li>' : '';
  const origin = row('Birthplace', birthplace) + row('Born', born) + row('Citizenship', label(ids(C, 'P27', 2)).join(', '));
  if (origin) put('pOrigin', '<ul class="fact-list origin">' + origin + '</ul>'); else hide('pOrigin');
  const awards = label(ids(C, 'P166', 8)).slice(0, 3), total = values(C, 'P166').length;
  const glance = row('Died', [died, label(ids(C, 'P20', 1))[0]].filter(Boolean).join(', '))
    + row('Known as', label(ids(C, 'P106', 3)).join(', '))
    + row('Honours', total && awards.length ? total + ' recorded, including ' + awards.join(', ') : '')
    + row('Field', CATEGORIES.includes(category) ? category : '');
  if (glance) put('pGlance', '<ul class="fact-list">' + glance + '</ul>'); else hide('pGlance');

  const events = [];
  const event = (v, text) => { const y = year(v); return y !== null && text ? { y, when: fmt(v), text } : null; };
  DATED.forEach(([prop, verb, qualifier]) => statements(C, prop).forEach(s => {
    const q = s.qualifiers && s.qualifiers[qualifier] && s.qualifiers[qualifier][0].datavalue;
    const what = s.mainsnak.datavalue.value.id && L[s.mainsnak.datavalue.value.id];
    const item = q && what && event(q.value, verb + ' ' + what);
    if (item) events.push(item);
  }));
  events.sort((a, b) => a.y - b.y);
  /* A long record is shortened in the middle, never at birth or death. */
  const more = Math.max(0, events.length - 16);
  const ends = [event(values(C, 'P569')[0], 'Born' + (birthplace ? ' in ' + birthplace : '')), event(values(C, 'P570')[0], 'Died')];
  if (ends[0]) ends[0].when = born;
  if (ends[1]) ends[1].when = died;
  const line = [ends[0]].concat(events.slice(0, 16), ends[1]).filter(Boolean).sort((a, b) => a.y - b.y);
  if (line.length > 2) put('pTime', '<p class="panel-note">Only events that Wikidata records with a date.' + (more ? ' ' + more + ' more are in the record.' : '') + '</p><ol class="timeline">' + line.map(x => '<li><time>' + esc(x.when) + '</time><span>' + esc(x.text) + '</span></li>').join('') + '</ol>');

  const links = CONNECTIONS.map(([prop, heading]) => {
    const people = ids(C, prop, 6).filter(i => L[i]);
    if (!people.length) return '';
    return '<li><strong>' + heading + '</strong><div class="work-chips">' + people.map(i => T[i] ? personChip(L[i], T[i], 'Connection') : '<span class="work-chip">' + esc(L[i]) + '</span>').join('') + '</div></li>';
  }).join('');
  if (links) put('pLinks', '<p class="panel-note">As recorded in Wikidata. Missing links do not mean there were none.</p><ul class="link-list">' + links + '</ul>');

  const works = label(ids(C, 'P800', 8));
  if (works.length) put('pWorks', '<div class="work-chips">' + works.map(w => '<span class="work-chip">' + esc(smart(w)) + '</span>').join('') + '</div>');
  return works;
}

function showReading(p, d) {
  const page = (host, t) => 'https://' + host + '/wiki/' + encodeURIComponent(t.replace(/ /g, '_'));
  const a = (url, text) => '<li><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + text + '</a></li>';
  let out = a(page('en.wikipedia.org', p.title), 'Wikipedia article (text under CC BY-SA 4.0)');
  if (d) {
    out += a(page('www.wikidata.org', d.id), 'Wikidata record (facts under CC0)');
    const site = values(d.C, 'P856')[0];
    if (typeof site === 'string' && /^https:\/\//i.test(site)) out += a(site, 'Official website listed in Wikidata');
    if (d.source) out += a(page('en.wikisource.org', d.source), 'Writings on Wikisource');
  }
  if (p.pageimage) out += a(page('en.wikipedia.org', 'File:' + p.pageimage), 'Portrait: author and licence');
  put('pRead', '<ul class="reading">' + out + '</ul>');
}

let skipPop = false;
function closeModal(fromHistory) {
  if (flushDraft) flushDraft();
  flushDraft = null;
  modalToken++;
  modalBackdrop.classList.add('hidden');
  modalBody.innerHTML = '';
  document.body.style.overflow = '';
  document.querySelector('.site-shell').inert = false;
  renderJournal();
  if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  else document.getElementById('top').focus({ preventScroll: true });
  if (!fromHistory && history.state && history.state.almanac) { skipPop = true; history.back(); }
}
if (history.state && history.state.almanac) history.replaceState(null, '');
addEventListener('popstate', () => {
  if (skipPop) { skipPop = false; return; }
  if (!modalBackdrop.classList.contains('hidden')) closeModal(true);
});

/* Keep Tab inside the dialog, including in browsers without the inert attribute. */
modalBackdrop.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const items = [...modalBody.querySelectorAll('button, a[href], textarea, summary')].filter(x => x.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1], at = document.activeElement;
  if (e.shiftKey && (at === first || at === modalBody)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
});

/* ---------- history and birthplaces ----------
   Loaded only when asked: Wikipedia gives each name its Wikidata id, then one query per
   group returns birth year, birthplace and country. The result is kept for 30 days. */
const SPARQL = 'https://query.wikidata.org/sparql?format=json&query=';
const ERAS = [['Before 500', -Infinity, 500], ['500 to 1499', 500, 1500], ['1500 to 1799', 1500, 1800], ['1800s', 1800, 1900], ['1900 to 1949', 1900, 1950], ['1950 onwards', 1950, Infinity]];

(function () {
  const KEY = 'almanac-facts-v3', box = document.getElementById('exploreBody'), status = document.getElementById('historyStatus');
  const start = document.getElementById('historyBtn'), tabs = document.getElementById('historyTabs');
  let facts = null, fetchedAt = 0, view = 'era', choice = null, shown = 0, busy = false;

  try {
    const saved = JSON.parse(readStore(KEY) || 'null');
    const valid = v => Array.isArray(v) && (v[0] === null || Number.isFinite(v[0])) && typeof v[1] === 'string' && typeof v[2] === 'string';
    if (saved && Date.now() - saved.at < 30 * 864e5 && saved.count === PEOPLE.length && Object.values(saved.data).every(valid)) { facts = saved.data; fetchedAt = saved.at; }
  } catch (e) { facts = null; }
  const missing = () => PEOPLE.filter(p => !facts || !facts[p[0]]);

  /* Runs the jobs with only a few in flight, to be quick without crowding Wikimedia. */
  async function pool(jobs, size) {
    let next = 0;
    await Promise.all(Array.from({ length: size }, async () => { while (next < jobs.length) await jobs[next++](); }));
  }
  const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

  /* A person can come back as several rows, each with gaps. Birthplace and country stay paired. */
  function merge(into, row) {
    const m = row.born && /^(-?\d+)-/.exec(row.born.value);
    const place = row.place ? row.place.value : '', country = row.country ? row.country.value : '';
    /* The query service counts a year zero: its 0 is 1 BCE, its -1 is 2 BCE. */
    if (into[0] === null && m) into[0] = +m[1] > 0 ? +m[1] : +m[1] - 1;
    if ((country && !into[2]) || (place && !into[1])) { into[1] = place; into[2] = country; }
  }

  /* Looks up only the people passed in. Anyone answered for is recorded, even with no data. */
  async function gather(need) {
    const byId = new Map(), out = {};
    let done = 0;
    await pool(chunk(need, 50).map(batch => async () => {
      const titles = batch.map(p => WIKI_OVERRIDE[p[0]] || p[0]);
      try {
        const q = (await jf(WPQ + 'prop=pageprops&ppprop=wikibase_item&titles=' + encodeURIComponent(titles.join('|')))).query || {};
        const hop = new Map((q.normalized || []).concat(q.redirects || []).map(x => [x.from, x.to]));
        const id = new Map((q.pages || []).map(p => [p.title, p.pageprops && p.pageprops.wikibase_item]));
        titles.forEach((title, k) => {
          let t = title;
          for (let n = 0; n < 3 && hop.has(t); n++) t = hop.get(t);
          const qid = id.get(t), name = batch[k][0];
          if (!/^Q\d+$/.test(qid || '')) out[name] = [null, '', ''];
          else byId.set(qid, (byId.get(qid) || []).concat(name));
        });
      } catch (e) { /* these names stay missing and can be retried */ }
      done += batch.length;
      status.textContent = 'Step 1 of 2: matching names, ' + done + ' of ' + need.length;
    }), 3);
    const all = [...byId.keys()];
    done = 0;
    await pool(chunk(all, 150).map(batch => async () => {
      const query = 'SELECT ?p ?born ?place ?country WHERE { VALUES ?p { ' + batch.map(x => 'wd:' + x).join(' ') + ' } '
        + 'OPTIONAL { ?p wdt:P569 ?born } OPTIONAL { ?p wdt:P19 ?b . ?b rdfs:label ?place FILTER(LANG(?place) = "en") '
        + 'OPTIONAL { ?b wdt:P17 ?c . ?c rdfs:label ?country FILTER(LANG(?country) = "en") } } }';
      try {
        const rows = (await jf(SPARQL + encodeURIComponent(query))).results.bindings, found = new Map(batch.map(x => [x, [null, '', '']]));
        rows.forEach(r => { const f = found.get(r.p.value.split('/').pop()); if (f) merge(f, r); });
        found.forEach((f, qid) => byId.get(qid).forEach(name => { out[name] = f; }));
      } catch (e) { /* these names stay missing and can be retried */ }
      done += batch.length;
      status.textContent = 'Step 2 of 2: reading dates and places, ' + done + ' of ' + all.length;
    }), 2);
    return out;
  }

  function groups() {
    const list = [], known = PEOPLE.filter(p => facts[p[0]]);
    if (view === 'era') {
      ERAS.forEach(([label, from, to]) => {
        const people = known.filter(p => facts[p[0]][0] !== null && facts[p[0]][0] >= from && facts[p[0]][0] < to)
          .sort((a, b) => facts[a[0]][0] - facts[b[0]][0]);
        if (people.length) list.push({ label, people });
      });
    } else {
      const by = new Map();
      known.forEach(p => {
        const c = facts[p[0]][2];
        if (!c) return;
        if (!by.has(c)) by.set(c, []);
        by.get(c).push(p);
      });
      [...by].sort((a, b) => b[1].length - a[1].length).forEach(([label, people]) => list.push({ label, people: people.sort((a, b) => a[0].localeCompare(b[0])) }));
    }
    /* Gaps are shown as their own group rather than left out. */
    const unknown = known.filter(p => view === 'era' ? facts[p[0]][0] === null : !facts[p[0]][2]);
    if (unknown.length) list.push({ label: view === 'era' ? 'Year not recorded' : 'Country not recorded', people: unknown, gap: true });
    return list;
  }
  const detail = p => {
    const [y, place] = facts[p[0]];
    if (view === 'place') return place || 'No birthplace in Wikidata';
    return y === null ? 'No birth year in Wikidata' : 'Born ' + (y < 0 ? -y + ' BCE' : y);
  };
  function people(group, from) {
    return group.people.slice(from, from + 24).map(p => '<li>' + personChip(p[0], p[0], p[1]) + '<small>' + esc(detail(p)) + '</small></li>').join('');
  }

  function render() {
    const list = groups(), most = Math.max(...list.map(g => g.people.length), 1);
    const group = list.find(g => g.label === choice) || list[0];
    if (!group) { box.innerHTML = '<p class="muted">No dates or places came back. Try loading again.</p>'; return; }
    choice = group.label;
    shown = Math.min(24, group.people.length);
    const placed = list.reduce((n, g) => n + (g.gap ? 0 : g.people.length), 0);
    box.innerHTML = '<p class="panel-note">' + placed + ' of ' + PEOPLE.length + ' names placed, from Wikidata. '
      + (view === 'era' ? 'The period boundaries are Almanac’s own.' : 'Countries are those Wikidata links to the birthplace, often the present-day state rather than the one that existed then.') + '</p>'
      + '<div class="bars" role="group" aria-label="' + (view === 'era' ? 'Periods' : 'Countries') + '">'
      + list.map(g => '<button type="button" class="bar" data-group="' + esc(g.label) + '" aria-pressed="' + (g === group) + '"><span>' + esc(g.label) + '</span><i style="width:' + (g.people.length / most * 100).toFixed(1) + '%"></i><b>' + g.people.length + '</b></button>').join('')
      + '</div><div class="group-people"><h3 tabindex="-1" id="groupTitle">' + esc(group.label) + '</h3><ul class="people-list">' + people(group, 0) + '</ul>'
      + (shown < group.people.length ? '<button type="button" class="secondary-btn" id="groupMore">Show more</button>' : '') + '</div>';
  }

  /* Shows what has arrived, and offers another try for whatever has not. */
  function show() {
    const left = missing().length;
    start.classList.toggle('hidden', !left);
    start.textContent = 'Load the missing names';
    status.textContent = left ? left + ' names have not loaded yet, so this view is incomplete.' : '';
    tabs.classList.remove('hidden');
    render();
  }

  async function load() {
    if (busy) return;
    busy = true;
    start.disabled = true;
    status.textContent = 'Starting…';
    const out = await gather(missing());
    busy = false;
    start.disabled = false;
    if (Object.keys(out).length) {
      facts = Object.assign({}, facts, out);
      fetchedAt = fetchedAt || Date.now();
      writeStore(KEY, JSON.stringify({ at: fetchedAt, count: PEOPLE.length, data: facts }));
    }
    if (facts) show(); else status.textContent = 'The history data could not be loaded. Check your connection and try again.';
  }

  start.addEventListener('click', load);
  tabs.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    view = b.dataset.view;
    choice = null;
    tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    render();
  });
  box.addEventListener('click', e => {
    const bar = e.target.closest('.bar'), chip = e.target.closest('.person-chip');
    if (bar) {
      choice = bar.dataset.group;
      render();
      document.getElementById('groupTitle').focus({ preventScroll: true });
    } else if (chip) openPerson(chip.dataset.name, chip.dataset.cat, chip, e.detail === 0);
    else if (e.target.id === 'groupMore') {
      const group = groups().find(g => g.label === choice);
      box.querySelector('.people-list').insertAdjacentHTML('beforeend', people(group, shown));
      shown += 24;
      if (shown >= group.people.length) e.target.remove();
    }
  });
  if (facts) show();
})();


modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

function wireCards(root) {
  const card = e => e.target.closest && e.target.closest('.card');
  root.addEventListener('click', e => { const c = card(e); if (c) openPerson(c.dataset.name, c.dataset.cat, c, e.detail === 0); });
  /* Fetch early only when a pointer or focus rests on a card, not while scrolling past. */
  let timer = 0;
  const warm = e => {
    if (e.pointerType === 'touch') return;
    const c = card(e);
    clearTimeout(timer);
    if (c && !c.__w) timer = setTimeout(() => { c.__w = 1; const n = c.dataset.name; fast(WIKI_OVERRIDE[n] || n); }, 160);
  };
  root.addEventListener('pointerover', warm);
  root.addEventListener('pointerleave', () => clearTimeout(timer));
  root.addEventListener('focusin', warm);
}

/* ---------- arc of portraits ---------- */
const FACES = ['Marie Curie', 'Leonardo da Vinci', 'Albert Einstein', 'Frida Kahlo', 'Nelson Mandela', 'Ada Lovelace', 'Rabindranath Tagore', 'Charles Darwin', 'Mahatma Gandhi', 'William Shakespeare', 'Srinivasa Ramanujan', 'Wolfgang Amadeus Mozart', 'Florence Nightingale', 'Isaac Newton', 'Cleopatra', 'Nikola Tesla', 'Pelé', 'B. R. Ambedkar', 'Socrates', 'Rosalind Franklin', 'Vincent van Gogh']
  .map(n => PEOPLE.find(p => p[0] === n)).filter(Boolean);
const arc = document.getElementById('arc');
let arcStart = 0;
const arcSize = () => (innerWidth < 640 ? 3 : innerWidth < 1000 ? 5 : 7);
function renderArc() {
  const n = arcSize(), mid = (n - 1) / 2;
  const pages = Math.ceil(FACES.length / n);
  arcStart = ((arcStart % pages) + pages) % pages;
  const from = Math.min(arcStart * n, FACES.length - n);
  arc.innerHTML = FACES.slice(from, from + n).map(p => cardHTML(p[0], p[1])).join('');
  [...arc.children].forEach((c, i) => c.style.setProperty('--d', Math.abs(i - mid) / Math.max(mid, 1)));
  paint([...arc.children]);
  document.getElementById('arcPos').textContent = (arcStart + 1) + ' of ' + pages;
}
document.getElementById('arcPrev').addEventListener('click', () => { arcStart--; renderArc(); });
document.getElementById('arcNext').addEventListener('click', () => { arcStart++; renderArc(); });
let lastSize = arcSize();
addEventListener('resize', () => { if (arcSize() !== lastSize) { lastSize = arcSize(); renderArc(); } });

/* ---------- orrery: every curated person is one point, every field one ring ---------- */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
(function () {
  const cv = document.getElementById('orrery'), label = document.getElementById('orreryLabel');
  const ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) {
    const list = document.getElementById('orreryFallback');
    cv.classList.add('hidden');
    label.classList.add('hidden');
    list.classList.remove('hidden');
    CATEGORIES.slice(1).forEach(f => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'work-chip';
      b.textContent = f;
      b.addEventListener('click', () => {
        catRow.querySelector('[data-cat="' + f + '"]').click();
        document.getElementById('explore').scrollIntoView();
      });
      list.appendChild(b);
    });
    return;
  }
  const openBtn = document.getElementById('orreryOpen');
  const idle = label.innerHTML, fields = CATEGORIES.slice(1);
  const rings = fields.map(f => PEOPLE.filter(p => p[1] === f));
  let size = 0, points = [], hot = null, pinned = false, turn = 0, last = 0, frame = 0, visible = true, born = still() ? -1e6 : performance.now();

  let ink = {};
  function readColors() {
    const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim();
    ink = { dot: v('--green'), lit: v('--ink'), ring: v('--ring'), gold: v('--gold'), mark: v('--lime') };
  }
  function draw(now) {
    if (!size) return;
    const c = size / 2, outer = size / 2 - 8, inner = outer * 0.382, step = (outer - inner) / (rings.length - 1), dot = Math.max(1.3, size / 340);
    ctx.clearRect(0, 0, size, size);
    points = [];
    rings.forEach((people, r) => {
      /* rings open one after another, then turn in alternate directions */
      const grow = Math.min(1, Math.max(0, (now - born - r * 60) / 700)), ease = 1 - Math.pow(1 - grow, 3);
      const radius = (inner + r * step) * (0.4 + 0.6 * ease), lit = hot && hot.ring === r;
      const spin = turn * (r % 2 ? 1 : -1) * (1 - r / 30) + r * GOLDEN_ANGLE;
      ctx.globalAlpha = ease;
      ctx.beginPath();
      ctx.arc(c, c, radius, 0, Math.PI * 2);
      ctx.strokeStyle = lit ? ink.gold : ink.ring;
      ctx.lineWidth = lit ? 3 : 1;
      ctx.stroke();
      ctx.beginPath();
      people.forEach((p, i) => {
        const a = (i / people.length) * Math.PI * 2 + spin;
        const x = c + Math.cos(a) * radius, y = c + Math.sin(a) * radius;
        points.push({ x, y, p, ring: r });
        const d = seen.has(p[0]) ? dot * 1.8 : dot;
        ctx.moveTo(x + d, y);
        ctx.arc(x, y, d, 0, Math.PI * 2);
      });
      ctx.fillStyle = lit ? ink.lit : ink.dot;
      ctx.fill();
      ctx.globalAlpha = 1;
    });
    if (hot) {
      const q = points.find(x => x.p === hot.p);
      ctx.beginPath();
      ctx.arc(q.x, q.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = ink.mark;
      ctx.fill();
      ctx.strokeStyle = ink.dot;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  function tick(now) {
    frame = 0;
    /* 30 frames a second is enough for a slow turn and halves the work on phones. */
    if (last && now - last < 32) { run(); return; }
    if (!hot) turn += Math.min(now - (last || now), 50) * 0.000035;
    last = now;
    draw(now);
    run();
  }
  /* Animate only while it can be seen and motion is on. */
  function run() {
    if (!frame && !still() && visible && modalBackdrop.classList.contains('hidden')) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const box = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
    if (!box) return;
    size = box;
    cv.width = cv.height = Math.round(box * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(still() ? born + 1e5 : performance.now());
  }
  const redraw = () => draw(still() ? born + 1e5 : performance.now());

  function nearest(e) {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = null, d = 16 * 16;
    points.forEach(q => { const k = (q.x - x) ** 2 + (q.y - y) ** 2; if (k < d) { d = k; best = q; } });
    return best;
  }
  /* Hovering previews a name. Choosing a point keeps it, and the name in the centre opens it. */
  function point(q, pin) {
    hot = q;
    pinned = !!(q && pin);
    const text = q ? doodle(q.p[1], 'in') + '<strong>' + esc(q.p[0]) + '</strong><span>' + esc(q.p[1]) + '</span>' : '';
    openBtn.classList.toggle('hidden', !pinned);
    label.classList.toggle('hidden', pinned);
    if (pinned) openBtn.innerHTML = text + '<em>Open story</em>';
    else label.innerHTML = q ? text : idle;
    cv.style.cursor = q ? 'pointer' : 'default';
    redraw();
  }
  cv.addEventListener('pointermove', e => { if (pinned || e.pointerType === 'touch') return; const q = nearest(e); if ((q && q.p) !== (hot && hot.p)) point(q); });
  cv.addEventListener('pointerleave', e => { if (!pinned && e.pointerType !== 'touch') point(null); });
  cv.addEventListener('click', e => point(nearest(e), true));
  openBtn.addEventListener('click', e => {
    if (!hot) return;
    const p = hot.p;
    openPerson(p[0], p[1], openBtn, e.detail === 0);
    point(null);
  });
  document.addEventListener('pointerdown', e => { if (hot && e.target !== cv && !openBtn.contains(e.target)) point(null); });
  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', () => { if (still()) { cancelAnimationFrame(frame); frame = 0; redraw(); } else { last = 0; run(); } });
  new MutationObserver(() => { last = 0; run(); redraw(); }).observe(modalBackdrop, { attributes: true });
  if (window.IntersectionObserver) new IntersectionObserver(es => { visible = es[0].isIntersecting; last = 0; run(); }).observe(cv);
  if (window.ResizeObserver) new ResizeObserver(() => { if (cv.clientWidth !== size) { hot = null; resize(); } }).observe(cv);
  addEventListener('themechange', () => { readColors(); redraw(); });
  readColors();
  resize();
  run();
})();

/* ---------- today's life and surprise ---------- */
(function () {
  const now = new Date(), day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  /* A stride with no factor in common with the list length visits every name once before repeating. */
  const gcd = (x, y) => y ? gcd(y, x % y) : x;
  let stride = 359;
  while (gcd(stride, PEOPLE.length) !== 1) stride++;
  const p = PEOPLE[(day * stride) % PEOPLE.length];
  document.getElementById('todayName').textContent = p[0];
  document.getElementById('todayField').innerHTML = doodle(p[1], '') + esc(p[1]);
  document.getElementById('todayBtn').addEventListener('click', e => openPerson(p[0], p[1], e.currentTarget, e.detail === 0));
  document.getElementById('surpriseBtn').addEventListener('click', e => {
    const fresh = PEOPLE.filter(x => !seen.has(x[0]));
    const pool = fresh.length ? fresh : PEOPLE, q = pool[Math.floor(Math.random() * pool.length)];
    openPerson(q[0], q[1], e.currentTarget, e.detail === 0);
  });
})();

/* ---------- sections draw their doodles as they arrive ---------- */
if (window.IntersectionObserver) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('arrive'); io.unobserve(e.target); } }), { threshold: 0.15 });
  document.querySelectorAll('main > section').forEach(s => io.observe(s));
}

document.getElementById('findBtn').addEventListener('click', () => {
  document.getElementById('explore').scrollIntoView();
  searchInput.focus({ preventScroll: true });
});
document.getElementById('sideCount').textContent = PEOPLE.length + ' lives · ' + (CATEGORIES.length - 1) + ' fields';
showMet();
wireCards(grid);
wireCards(arc);
renderArc();
renderCurated();
renderJournal();
document.getElementById('aboutCounts').textContent = PEOPLE.length + ' names. ' + CATEGORIES.slice(1).map(c => c + ' ' + PEOPLE.filter(p => p[1] === c).length).join(', ') + '.';
}
