/* global window, document */
(function () {
  try {
    var key = 'kanban:theme-preference';
    var preference = window.localStorage.getItem(key);
    if (preference !== 'light' && preference !== 'dark') preference = 'system';

    var dark =
      preference === 'dark' ||
      (preference === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);

    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0f0f0e' : '#f5f5f3');
  } catch {
    // The theme falls back to the light tokens when storage is unavailable.
  }
})();
