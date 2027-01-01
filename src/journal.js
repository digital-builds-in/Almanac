/* ---------- storage, favourites and the journal ---------- */
function readStore(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
/* A null value removes the key. Returns false when the browser refuses (private mode, quota). */
function writeStore(key, value) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); return true; } catch (e) { return false; }
}
function readList(key) {
  try { const v = JSON.parse(readStore(key) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch (e) { return []; }
}
const favourites = new Set(readList('almanac-favs'));
const isFavourite = name => favourites.has(name);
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
