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
  const wp = jf(WPQ + 'prop=extracts|pageprops|pageimages|description|redirects&rdlimit=max&rdnamespace=0&rdprop=title|fragment&exintro=1&explaintext=1&ppprop=wikibase_item|disambiguation&piprop=thumbnail|name&pithumbsize=480&titles=' + T);
  const entry = { wp, wd: wikidata('sites=enwiki&normalize=1&titles=' + T).catch(() => null), full: null };
  wp.catch(() => CACHE.delete(title));
  CACHE.set(title, entry);
  if (CACHE.size > 40) CACHE.delete(CACHE.keys().next().value);
  return entry;
}
const fullText = (c, title) => c.full || (c.full = jf(WPQ + 'prop=extracts&explaintext=1&exsectionformat=wiki&titles=' + encodeURIComponent(title))
  .then(j => ((j.query.pages || [])[0] || {}).extract || '')
  .catch(e => { c.full = null; throw e; }));

/* ---------- the dialog ---------- */
function openModal(name, category) {
  const tok = ++modalToken, title = WIKI_OVERRIDE[name] || name, id = 'reflection-' + tok;
  if (modalBackdrop.classList.contains('hidden')) lastFocus = document.activeElement;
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
    + '<p class="editorial-note">Text below is excerpted from Wikipedia. Almanac chooses the headings and does not verify the content.</p>'
    + '<div class="profile-grid">' + panel('pOrigin', 'Birth and origin', 'full', sk) + panel('pSum', 'Introduction', 'wide', sk) + panel('pGlance', 'Life at a glance', '', sk)
    + panel('pTime', 'Life timeline', 'full hidden') + TOPICS.map(t => panel(t[0], t[1], 'full hidden')).join('')
    + panel('pWorks', 'Notable works', 'full hidden') + panel('pStory', 'More of the story', 'full hidden') + panel('pLinks', 'Documented connections', 'full hidden')
    + panel('pRelated', 'More from this field', 'full hidden') + panel('pRead', 'Further reading and sources', 'full hidden')
    + '<section class="profile-panel full"><h3 class="panel-label">Your reflection</h3><div class="reflection-box"><label for="' + id + '">What do you think about ' + esc(name) + ' or their ideas?</label><textarea id="' + id + '" maxlength="4000" placeholder="Write a note, a question, or what you agree or disagree with"></textarea><div class="reflection-actions"><small>Saved only in this browser on this device.</small><button type="button" id="saveReflection">Save reflection</button></div><div class="reflection-saved" id="reflectionSaved" aria-live="polite"></div></div></section></div>';
  const ta = $(id);
  ta.value = noteFor(canon(name));
  $('modalCloseBtn').addEventListener('click', closeModal);
  $('modalCloseBtn').focus();
  $('favBtn').addEventListener('click', e => e.currentTarget.setAttribute('aria-pressed', toggleFavourite(canon(name))));
  $('saveReflection').addEventListener('click', () => {
    const v = ta.value.trim(), rk = 'almanac-reflection:' + canon(name);
    MEM[rk] = v;
    const ok = writeStore(rk, v || null);
    $('reflectionSaved').textContent = !v ? 'Note cleared.' : ok ? 'Saved on this device.' : 'Your browser would not store this. It is kept until you close the page.';
    renderJournal();
  });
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

  let d = await c.wd;
  const qid = p.pageprops && p.pageprops.wikibase_item;
  if (!d && qid) { try { d = await wikidata('ids=' + encodeURIComponent(qid)); } catch (e) { /* facts stay hidden */ } }
  if (!live()) return;
  const works = d ? showFacts(d, category) : (hide('pOrigin'), hide('pGlance'), []);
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
  const born = fmt(values(C, 'P569')[0]), died = fmt(values(C, 'P570')[0]);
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
  const add = (v, text) => { const y = year(v); if (y !== null && text) events.push({ y, when: fmt(v), text }); };
  add(values(C, 'P569')[0], 'Born' + (birthplace ? ' in ' + birthplace : ''));
  DATED.forEach(([prop, verb, qualifier]) => statements(C, prop).forEach(s => {
    const q = s.qualifiers && s.qualifiers[qualifier] && s.qualifiers[qualifier][0].datavalue;
    const what = s.mainsnak.datavalue.value.id && L[s.mainsnak.datavalue.value.id];
    if (q && what) add(q.value, verb + ' ' + what);
  }));
  add(values(C, 'P570')[0], 'Died');
  events.sort((a, b) => a.y - b.y);
  if (events.length > 2) put('pTime', '<p class="panel-note">Only events that Wikidata records with a date.</p><ol class="timeline">' + events.slice(0, 18).map(e => '<li><time>' + esc(e.when) + '</time><span>' + esc(e.text) + '</span></li>').join('') + '</ol>');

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

function closeModal() {
  modalToken++;
  modalBackdrop.classList.add('hidden');
  modalBody.innerHTML = '';
  document.body.style.overflow = '';
  document.querySelector('.site-shell').inert = false;
  renderJournal();
  if (lastFocus && lastFocus.isConnected) lastFocus.focus();
}

/* Keep Tab inside the dialog, including in browsers without the inert attribute. */
modalBackdrop.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const items = [...modalBody.querySelectorAll('button, a[href], textarea, summary')].filter(x => x.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1], at = document.activeElement;
  if (e.shiftKey && (at === first || at === modalBody)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
});
