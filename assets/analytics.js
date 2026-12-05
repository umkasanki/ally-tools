/* Visit counts and conversions, by Umami Cloud: no cookies, no personal data.
   Loads Umami's tracker only on allytools.app itself, so local previews are not
   counted, and reports three kinds of click as events, each with the page it
   happened on:
     Download      a .dmg link (the GitHub release page)   app
     GitHub        a link to an app's repository           app, where (menu, page, footer)
     Discussions   a link to an app's discussions          app
     Copy command  a Copy button on a block of commands    kind
   One listener on the document, so links added later (the mobile menu) count too. */
(() => {
  const WEBSITE_ID = '5fca1945-b0f4-4519-bb55-c4d4577c8651';
  if (!WEBSITE_ID || location.hostname !== 'allytools.app') return;

  const tracker = document.createElement('script');
  tracker.defer = true;
  tracker.src = 'https://cloud.umami.is/script.js';
  tracker.dataset.websiteId = WEBSITE_ID;
  tracker.dataset.domains = 'allytools.app';
  document.head.appendChild(tracker);

  const page = location.pathname.replace(/^\/|\.html$/g, '') || 'home';
  const track = (name, data) => window.umami?.track(name, { page, ...data });

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link) {
      const match = link.href.match(/^https:\/\/github\.com\/umkasanki\/ally-(clicker|keyboard)(\/[^?#]*)?/);
      if (!match) return;
      const app = match[1], rest = match[2] || '';
      if (rest.startsWith('/releases')) track('Download', { app });
      else if (rest.startsWith('/discussions')) track('Discussions', { app });
      else {
        const where = link.closest('header, .mnav') ? 'menu' : link.closest('footer') ? 'footer' : 'page';
        track('GitHub', { app, where });
      }
      return;
    }
    const copy = event.target.closest('.code .copy');
    if (copy) {
      const text = copy.parentElement.textContent;
      const kind = /brew install --cask/.test(text) ? 'homebrew-install'
        : /install\.sh/.test(text) ? 'homebrew-setup'
        : /xattr/.test(text) ? 'quarantine-fix' : 'other';
      track('Copy command', { kind });
    }
  }, true);
})();
