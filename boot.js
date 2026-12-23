/* Runs before first paint. Night is the default; the choice between night and day is remembered.
   Old "?awake" links land on this same page. */
(function boot() {
  let day = false;
  try { day = localStorage.getItem('flight') === 'day'; } catch { /* storage blocked: stay with the night */ }
  document.documentElement.className = `js ${day ? 'day' : 'night'}`;
  if (/[?&]awake\b/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
}());
