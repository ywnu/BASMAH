(() => {
  const preference = matchMedia('(prefers-color-scheme: dark)');
  const key = 'basmah-theme';
  let chosen;
  try { chosen = localStorage.getItem(key); } catch {}
  function apply() {
    const theme = ['dark', 'light'].includes(chosen) ? chosen : preference.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll('[data-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.choice === theme));
    });
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#191814' : '#f5f2e9';
  }
  apply();
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => {
      chosen = button.dataset.choice;
      try { localStorage.setItem(key, chosen); } catch {}
      apply();
    }));
  });
  preference.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      chosen = event.newValue;
      apply();
    }
  });
})();
