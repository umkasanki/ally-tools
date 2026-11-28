/* The menu on narrow screens: the header's links are hidden there, so a button
   slides a panel in from the right with the same links and the GitHub ones.
   On the home page each app also gets a Details button to its own page.
   A link, the close button, a click on the dimmed page or Escape closes it. */
(() => {
  const header = document.querySelector('header.nav'), nav = header && header.querySelector('nav');
  if (!nav) return;
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const gh = '<svg class="gh" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

  const btn = document.createElement('button');
  btn.className = 'menu-btn'; btn.type = 'button';
  btn.setAttribute('aria-label', 'Menu'); btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-controls', 'mnav'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = icon('M4 7h16M4 12h16M4 17h16');
  nav.appendChild(btn);

  const shade = document.createElement('div'); shade.className = 'mnav-shade';
  const panel = document.createElement('div');
  panel.className = 'mnav'; panel.id = 'mnav'; panel.inert = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Menu');
  panel.innerHTML = `<div class="mnav-top"><span>Menu</span>
      <button type="button" class="mnav-close" aria-label="Close menu">${icon('M6 6l12 12M18 6L6 18')}</button></div>
    <div class="mnav-links"></div>
    <div class="mnav-gh"><p>Star on GitHub</p>
      <a href="https://github.com/umkasanki/ally-clicker" target="_blank" rel="noopener">${gh}AllyClicker<span class="sr-only"> (opens in a new tab)</span></a>
      <a href="https://github.com/umkasanki/ally-keyboard" target="_blank" rel="noopener">${gh}AllyKeyboard<span class="sr-only"> (opens in a new tab)</span></a></div>`;
  const list = panel.querySelector('.mnav-links');
  // On the home page an app's item goes to its section there; a Details button
  // beside it opens the app's own page.
  const pages = { '#clicker': 'clicker.html', '#keyboard': 'keyboard.html' };
  nav.querySelectorAll(':scope > a:not(.star)').forEach(a => {
    const item = a.cloneNode(true), page = pages[a.getAttribute('href')];
    if (!page) { list.appendChild(item); return; }
    const row = document.createElement('div'); row.className = 'mnav-row';
    const more = document.createElement('a'); more.className = 'mnav-more'; more.href = page;
    more.setAttribute('aria-label', 'Details: ' + a.textContent.trim()); more.textContent = 'Details →';
    row.append(item, more); list.appendChild(row);
  });
  // In the body, not the header: the header's blur would trap a fixed panel inside it.
  document.body.append(shade, panel);

  const set = open => {
    document.documentElement.classList.toggle('mnav-open', open);
    btn.setAttribute('aria-expanded', String(open)); panel.inert = !open;
    if (open) panel.querySelector('.mnav-close').focus(); else if (panel.contains(document.activeElement)) btn.focus();
  };
  btn.addEventListener('click', () => set(true));
  panel.querySelector('.mnav-close').addEventListener('click', () => set(false));
  shade.addEventListener('click', () => set(false));
  panel.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => {
    if (!document.documentElement.classList.contains('mnav-open')) return;
    if (e.key === 'Escape') { set(false); return; }
    // Tab stays inside the open menu, as in any dialog.
    if (e.key !== 'Tab') return;
    const f = [...panel.querySelectorAll('a[href], button')], first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) set(false); });
})();
