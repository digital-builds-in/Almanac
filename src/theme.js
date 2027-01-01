/* Set the theme before the first paint so the page never flashes. */
(function () {
  let t = null;
  try { t = localStorage.getItem('almanac-theme'); } catch (e) {}
  if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
})();
