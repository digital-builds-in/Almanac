const WIKI_OVERRIDE = {};
PEOPLE.forEach(p => { if (p[2]) WIKI_OVERRIDE[p[0]] = p[2]; });

const TAB_COLORS = ['#24365f', '#4a3b1f', '#1e4a4c', '#43294a', '#2b3f66', '#3f4426', '#55262b', '#323f58'];
const CATEGORIES = ['All'].concat([...new Set(PEOPLE.map(p => p[1]))]);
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
    const job = fetch('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=400&pilimit=50&titles=' + encodeURIComponent(titles.join('|')))
      .then(r => { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(j => {
        const q = j.query || {}, hop = new Map();
        (q.normalized || []).concat(q.redirects || []).forEach(x => hop.set(x.from, x.to));
        const src = new Map((q.pages || []).map(p => [p.title, p.thumbnail && p.thumbnail.source]));
        return title => { let t = title; for (let k = 0; k < 3 && hop.has(t); k++) t = hop.get(t); return src.get(t) || null; };
      });
    batch.forEach((n, k) => THUMBS.set(n, job.then(get => get(titles[k])).catch(() => { THUMBS.delete(n); return null; })));
  }
  return Promise.all(names.map(n => THUMBS.get(n)));
}
function paint(cards) {
  const names = cards.map(c => c.dataset.name);
  thumbs(names).then(urls => cards.forEach((c, i) => {
    if (!urls[i]) return;
    const img = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.onload = () => c.querySelector('.tab').classList.add('has-photo');
    img.src = urls[i];
    c.querySelector('.tab').appendChild(img);
  }));
}

/* ---------- cards ---------- */
function cardHTML(name, category) {
  return '<button type="button" class="card" data-name="' + esc(name) + '" data-cat="' + esc(category) + '">'
    + '<span class="tab" style="background:' + colorFor(name) + '" aria-hidden="true">' + esc(initials(name)) + '</span>'
    + '<span class="card-name">' + esc(name) + '</span>'
    + '<span class="card-cat">' + esc(category) + '</span></button>';
}
function showMore() {
  const next = current.slice(shown, shown + PAGE);
  const start = grid.children.length;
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
  const list = activeCategory === 'All' ? PEOPLE : PEOPLE.filter(p => p[1] === activeCategory);
  resultInfo.textContent = list.length + ' curated profiles' + (activeCategory === 'All' ? '' : ' in ' + activeCategory) + '.';
  emptyState.classList.add('hidden');
  setList(list);
}
/* A new view must cancel any search still waiting or in flight. */
function cancelSearch() { clearTimeout(searchTimer); searchToken++; }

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
  searchInput.value = '';
  renderCurated();
});

searchInput.addEventListener('input', () => {
  cancelSearch();
  const q = searchInput.value.trim();
  setCategory('All');
  if (!q) { renderCurated(); return; }
  searchTimer = setTimeout(() => runSearch(q), 250);
});

async function runSearch(query) {
  const myToken = ++searchToken;
  const qLower = query.toLowerCase();
  const local = PEOPLE.filter(p => p[0].toLowerCase().includes(qLower)).map(p => [p[0], p[1]]);
  resultInfo.textContent = 'Searching for "' + query + '"…';
  emptyState.classList.add('hidden');
  setList(local);
  try {
    const url = 'https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=' + encodeURIComponent(query) + '&gsrlimit=14&prop=pageterms&format=json&origin=*';
    const res = await fetch(url);
    if (!res.ok) throw new Error('http');
    const data = await res.json();
    if (myToken !== searchToken) return;
    const pages = data.query && data.query.pages ? Object.values(data.query.pages).sort((a, b) => a.index - b.index).filter(pg => !/disambiguation|^(List|Lists) of /i.test(pg.title)) : [];
    const known = new Set(local.map(p => (WIKI_OVERRIDE[p[0]] || p[0]).toLowerCase()));
    const extra = pages.filter(pg => !known.has(pg.title.toLowerCase()))
      .map(pg => [pg.title, (pg.terms && pg.terms.description && pg.terms.description[0]) || 'Wikipedia result']);
    const combined = local.concat(extra);
    if (!combined.length) {
      setList([]);
      emptyState.textContent = 'No one matching "' + query + '" in the curated set or on Wikipedia. Try a fuller name or a different spelling.';
      emptyState.classList.remove('hidden');
      resultInfo.textContent = '';
      return;
    }
    resultInfo.textContent = combined.length + ' result' + (combined.length === 1 ? '' : 's') + ' for "' + query + '".';
    setList(combined);
  } catch (e) {
    if (myToken !== searchToken) return;
    resultInfo.textContent = local.length ? local.length + ' curated match' + (local.length === 1 ? '' : 'es') + ' for "' + query + '". Live search is offline, so more names can’t be loaded.' : 'Live search is offline and "' + query + '" isn’t in the curated set. Check your connection and try again.';
  }
}

/* ---------- profile dialog ---------- */
/*PROFILE*/

modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

function wireCards(root) {
  const card = e => e.target.closest && e.target.closest('.card');
  root.addEventListener('click', e => { const c = card(e); if (c) openModal(c.dataset.name, c.dataset.cat); });
  const warm = e => { const c = card(e); if (c && !c.__w) { c.__w = 1; const n = c.dataset.name; fast(n, WIKI_OVERRIDE[n] || n); } };
  root.addEventListener('pointerover', warm);
  root.addEventListener('touchstart', warm, { passive: true });
  root.addEventListener('focusin', warm);
}

/* ---------- arc of portraits ---------- */
const FACES = ['Marie Curie', 'Leonardo da Vinci', 'Albert Einstein', 'Frida Kahlo', 'Nelson Mandela', 'Ada Lovelace', 'Rabindranath Tagore', 'Charles Darwin', 'Mahatma Gandhi', 'William Shakespeare', 'Srinivasa Ramanujan', 'Wolfgang Amadeus Mozart', 'Florence Nightingale', 'Isaac Newton', 'Cleopatra', 'Nikola Tesla', 'Pelé', 'B.R. Ambedkar', 'Socrates', 'Rosalind Franklin', 'Vincent van Gogh']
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
(function () {
  const cv = document.getElementById('orrery'), label = document.getElementById('orreryLabel');
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const idle = label.innerHTML, fields = CATEGORIES.slice(1);
  const rings = fields.map(f => PEOPLE.filter(p => p[1] === f));
  let size = 0, points = [], hot = null;
  function draw() {
    const box = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
    if (!box) return;
    size = box;
    cv.width = cv.height = Math.round(box * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, box, box);
    const c = box / 2, inner = box * 0.2, step = (box / 2 - 6 - inner) / (rings.length - 1);
    points = [];
    rings.forEach((people, r) => {
      const radius = inner + r * step, lit = hot && hot.ring === r;
      ctx.beginPath();
      ctx.arc(c, c, radius, 0, Math.PI * 2);
      ctx.strokeStyle = lit ? 'rgba(227,190,115,.75)' : 'rgba(201,164,92,.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      people.forEach((p, i) => {
        const a = (i / people.length) * Math.PI * 2 + r * 0.7;
        const x = c + Math.cos(a) * radius, y = c + Math.sin(a) * radius;
        points.push({ x, y, p, ring: r });
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.1, box / 420), 0, Math.PI * 2);
        ctx.fillStyle = lit ? '#f2d999' : '#d9cfb8';
        ctx.fill();
      });
    });
    if (hot) {
      ctx.beginPath();
      ctx.arc(hot.x, hot.y, 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#f2d999';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  function nearest(e) {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = null, d = 14 * 14;
    points.forEach(q => { const k = (q.x - x) ** 2 + (q.y - y) ** 2; if (k < d) { d = k; best = q; } });
    return best;
  }
  function point(q) {
    hot = q;
    label.innerHTML = q ? '<strong>' + esc(q.p[0]) + '</strong><br>' + esc(q.p[1]) : idle;
    cv.style.cursor = q ? 'pointer' : 'default';
    draw();
  }
  let touch = false;
  cv.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; });
  /* Touch fires leave after every tap, which would forget the named point. */
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const q = nearest(e); if ((q && q.p) !== (hot && hot.p)) point(q); });
  cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') point(null); });
  cv.addEventListener('click', e => {
    const q = nearest(e);
    if (!q) return;
    /* Fingers are imprecise: a first tap names the point, a second opens it. */
    if (touch && (!hot || hot.p !== q.p)) { point(q); return; }
    openModal(q.p[0], q.p[1]);
  });
  if (window.ResizeObserver) new ResizeObserver(() => { if (cv.clientWidth !== size) { hot = null; draw(); } }).observe(cv);
  draw();
})();

document.getElementById('findBtn').addEventListener('click', () => {
  document.getElementById('explore').scrollIntoView();
  searchInput.focus({ preventScroll: true });
});
document.getElementById('sideCount').textContent = PEOPLE.length + ' lives · ' + (CATEGORIES.length - 1) + ' fields';
wireCards(grid);
wireCards(arc);
renderArc();
renderCurated();
