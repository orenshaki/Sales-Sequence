(function () {
  'use strict';

  const root = document.documentElement;
  const storageKey = 'sequence-studio-theme';

  function readStored() {
    try { return localStorage.getItem(storageKey); } catch (error) { return null; }
  }

  function apply(theme) {
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#08100f' : '#101d1c';
    const button = document.getElementById('theme-toggle');
    if (button) button.setAttribute('aria-pressed', String(theme === 'dark'));
  }

  const stored = readStored();
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  apply(stored === 'dark' || stored === 'light' ? stored : (prefersDark ? 'dark' : 'light'));

  document.addEventListener('DOMContentLoaded', function () {
    const button = document.getElementById('theme-toggle');
    if (!button) return;
    apply(root.dataset.theme);
    button.addEventListener('click', function () {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      apply(next);
      try { localStorage.setItem(storageKey, next); } catch (error) { /* Storage may be blocked; the theme still applies for this visit. */ }
    });
  });
})();
