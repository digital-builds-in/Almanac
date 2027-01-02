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
    const job = jf('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=400&pilimit=50&titles=' + encodeURIComponent(titles.join('|')))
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
  const local = findPeople(query);
  resultInfo.textContent = 'Searching for "' + query + '"…';
  resultInfo.classList.add('loading');
  emptyState.classList.add('hidden');
  setList(local);
  let extra = [], offline = false, unfiltered = false;
  try {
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
    emptyState.textContent = offline ? 'Live search is offline and "' + query + '" is not in the collection. Check your connection.' : 'No person found for "' + query + '". Try a fuller name, another spelling, or a field such as Mathematics.';
    emptyState.classList.remove('hidden');
    resultInfo.textContent = '';
    return;
  }
  resultInfo.textContent = current.length + ' result' + (current.length === 1 ? '' : 's') + ' for "' + query + '".'
    + (offline ? ' Live search is offline, so only the collection was searched.' : '')
    + (unfiltered ? ' Some Wikipedia results may not be people.' : '');
}

/* ---------- profile dialog ---------- */
/*PARTS*/

modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

function wireCards(root) {
  const card = e => e.target.closest && e.target.closest('.card');
  root.addEventListener('click', e => { const c = card(e); if (c) openPerson(c.dataset.name, c.dataset.cat, c, e.detail === 0); });
  const warm = e => { const c = card(e); if (c && !c.__w) { c.__w = 1; const n = c.dataset.name; fast(WIKI_OVERRIDE[n] || n); } };
  root.addEventListener('pointerover', warm);
  root.addEventListener('touchstart', warm, { passive: true });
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
