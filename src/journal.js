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
  document.getElementById('exportBtn').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ favourites: [...favourites], reflections: notes() }, null, 2)], { type: 'application/json' }));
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
