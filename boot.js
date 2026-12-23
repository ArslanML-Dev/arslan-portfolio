/* Runs before first paint. "?awake" opens the plain, formal version of this page.
   Night is the default flight; the choice between night and day is remembered. */
(function boot() {
  let day = false;
  try { day = localStorage.getItem('flight') === 'day'; } catch { /* storage blocked: stay with the night */ }
  document.documentElement.className = `${/[?&]awake\b/.test(location.search) ? 'awake' : 'dreaming'} ${day ? 'day' : 'night'}`;
}());
