(() => {
  const current = document.documentElement.lang;
  const page = (location.pathname.split('/').pop() || 'index.html').replace('-en.html','.html');
  const localized = lang => lang === 'en' ? page.replace('.html','-en.html') : page;
  let saved;
  try { saved = localStorage.getItem('basmah-lang'); } catch {}
  if (saved && ['ar','en'].includes(saved) && saved !== current) location.replace(localized(saved) + location.search + location.hash);
  document.addEventListener('DOMContentLoaded', () => {
    const link = document.querySelector('[data-locale]');
    link.addEventListener('click', () => {
      try { localStorage.setItem('basmah-lang',link.dataset.locale); } catch {}
      link.href = localized(link.dataset.locale) + location.search + location.hash;
    });
  });
})();
