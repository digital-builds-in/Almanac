/* ---------- history and birthplaces ----------
   Loaded only when asked: Wikipedia gives each name its Wikidata id, then one query per
   group returns birth year, birthplace and country. The result is kept for 30 days. */
const SPARQL = 'https://query.wikidata.org/sparql?format=json&query=';
const ERAS = [['Before 500', -Infinity, 500], ['500 to 1499', 500, 1500], ['1500 to 1799', 1500, 1800], ['1800s', 1800, 1900], ['1900 to 1949', 1900, 1950], ['1950 onwards', 1950, Infinity]];

(function () {
  const KEY = 'almanac-facts-v1', box = document.getElementById('exploreBody'), status = document.getElementById('historyStatus');
  const start = document.getElementById('historyBtn'), tabs = document.getElementById('historyTabs');
  let facts = null, view = 'era', choice = null, shown = 0, busy = false;

  try {
    const saved = JSON.parse(readStore(KEY) || 'null');
    if (saved && Date.now() - saved.at < 30 * 864e5 && saved.count === PEOPLE.length) facts = saved.data;
  } catch (e) { facts = null; }

  async function gather() {
    const titles = PEOPLE.map(p => WIKI_OVERRIDE[p[0]] || p[0]), byId = new Map(), out = {};
    let failed = 0;
    for (let i = 0; i < titles.length; i += 50) {
      status.textContent = 'Step 1 of 2: matching names, ' + Math.min(i + 50, titles.length) + ' of ' + titles.length;
      try {
        const batch = titles.slice(i, i + 50);
        const q = (await jf(WPQ + 'prop=pageprops&ppprop=wikibase_item&titles=' + encodeURIComponent(batch.join('|')))).query || {};
        const hop = new Map((q.normalized || []).concat(q.redirects || []).map(x => [x.from, x.to]));
        const id = new Map((q.pages || []).map(p => [p.title, p.pageprops && p.pageprops.wikibase_item]));
        batch.forEach((title, k) => {
          let t = title;
          for (let n = 0; n < 3 && hop.has(t); n++) t = hop.get(t);
          if (/^Q\d+$/.test(id.get(t) || '')) byId.set(id.get(t), PEOPLE[i + k][0]);
        });
      } catch (e) { failed++; }
    }
    const all = [...byId.keys()];
    for (let i = 0; i < all.length; i += 150) {
      status.textContent = 'Step 2 of 2: reading dates and places, ' + Math.min(i + 150, all.length) + ' of ' + all.length;
      const query = 'SELECT ?p ?born ?place ?country WHERE { VALUES ?p { ' + all.slice(i, i + 150).map(x => 'wd:' + x).join(' ') + ' } '
        + 'OPTIONAL { ?p wdt:P569 ?born } OPTIONAL { ?p wdt:P19 ?b . ?b rdfs:label ?place FILTER(LANG(?place) = "en") '
        + 'OPTIONAL { ?b wdt:P17 ?c . ?c rdfs:label ?country FILTER(LANG(?country) = "en") } } }';
      try {
        (await jf(SPARQL + encodeURIComponent(query))).results.bindings.forEach(r => {
          const name = byId.get(r.p.value.split('/').pop());
          if (!name || out[name]) return;
          const m = r.born && /^(-?\d+)-/.exec(r.born.value);
          out[name] = [m ? +m[1] : null, r.place ? r.place.value : '', r.country ? r.country.value : ''];
        });
      } catch (e) { failed++; }
    }
    return { out, failed };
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

  async function load() {
    if (busy) return;
    busy = true;
    start.disabled = true;
    status.textContent = 'Starting…';
    const { out, failed } = await gather();
    busy = false;
    start.disabled = false;
    if (!Object.keys(out).length) {
      status.textContent = 'The history data could not be loaded. Check your connection and try again.';
      return;
    }
    facts = out;
    status.textContent = failed ? 'Some groups failed to load, so this view is incomplete.' : '';
    if (failed) start.textContent = 'Load the missing names';
    else { start.classList.add('hidden'); writeStore(KEY, JSON.stringify({ at: Date.now(), count: PEOPLE.length, data: facts })); }
    tabs.classList.remove('hidden');
    render();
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
  if (facts) { start.classList.add('hidden'); tabs.classList.remove('hidden'); render(); }
})();
