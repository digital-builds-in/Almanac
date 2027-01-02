/* ---------- history and birthplaces ----------
   Loaded only when asked: Wikipedia gives each name its Wikidata id, then one query per
   group returns birth year, birthplace and country. The result is kept for 30 days. */
const SPARQL = 'https://query.wikidata.org/sparql?format=json&query=';
const ERAS = [['Before 500', -Infinity, 500], ['500 to 1499', 500, 1500], ['1500 to 1799', 1500, 1800], ['1800s', 1800, 1900], ['1900 to 1949', 1900, 1950], ['1950 onwards', 1950, Infinity]];

(function () {
  const KEY = 'almanac-facts-v2', box = document.getElementById('exploreBody'), status = document.getElementById('historyStatus');
  const start = document.getElementById('historyBtn'), tabs = document.getElementById('historyTabs');
  let facts = null, fetchedAt = 0, view = 'era', choice = null, shown = 0, busy = false;

  try {
    const saved = JSON.parse(readStore(KEY) || 'null');
    if (saved && Date.now() - saved.at < 30 * 864e5 && saved.count === PEOPLE.length) { facts = saved.data; fetchedAt = saved.at; }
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
    if (into[0] === null && m) into[0] = +m[1];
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
    const list = [];
    if (view === 'era') {
      ERAS.forEach(([label, from, to]) => {
        const people = PEOPLE.filter(p => facts[p[0]] && facts[p[0]][0] !== null && facts[p[0]][0] >= from && facts[p[0]][0] < to)
          .sort((a, b) => facts[a[0]][0] - facts[b[0]][0]);
        if (people.length) list.push({ label, people });
      });
    } else {
      const by = new Map();
      PEOPLE.forEach(p => {
        const c = facts[p[0]] && facts[p[0]][2];
        if (!c) return;
        if (!by.has(c)) by.set(c, []);
        by.get(c).push(p);
      });
      [...by].sort((a, b) => b[1].length - a[1].length).forEach(([label, people]) => list.push({ label, people: people.sort((a, b) => a[0].localeCompare(b[0])) }));
    }
    return list;
  }
  const detail = p => {
    const [y, place] = facts[p[0]];
    return view === 'era' ? 'Born ' + (y < 0 ? -y + ' BCE' : y) : place;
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
    const placed = list.reduce((n, g) => n + g.people.length, 0);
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
