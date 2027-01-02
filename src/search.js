/* ---------- name matching that forgives accents, punctuation, other names and small typos ---------- */
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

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
