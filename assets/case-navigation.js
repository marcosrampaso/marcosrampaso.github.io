(() => {
  const query = new URLSearchParams(location.search);
  const project = query.get('fromProject');
  const topic = query.get('fromTopic');
  if (!/^[a-z0-9-]+$/.test(project ?? '')) return;

  for (const link of document.querySelectorAll('a.back-link, .site-header a[href="../index.html#project-results"], a[href="../index.html#work"]')) {
    const url = new URL(link.href);
    if (topic && /^[a-z-]+$/.test(topic)) url.searchParams.set('topic', topic);
    if (link.classList.contains('back-link')) {
      url.hash = project;
      if (project === 'project-results') link.textContent = '← Back to results';
      if (project === 'services') link.textContent = '← Back to skills';
    }
    link.href = url.href;
  }
})();

(() => {
  const nav = document.querySelector('.case-index');
  if (!nav) return;

  const details = nav.querySelector('details');
  const summary = details.querySelector('summary');
  const header = document.querySelector('.site-header');
  const compact = matchMedia('(max-width: 1050px)');
  const root = document.documentElement;
  const links = [...nav.querySelectorAll('a[href^="#"]')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  })).filter(item => item.section);
  let current;
  let frame;

  function markSection() {
    frame = undefined;
    const offset = parseFloat(getComputedStyle(root).scrollPaddingTop) + 24;
    const active = links.reduce((nearest, item) => {
      if (!item.section.getClientRects().length) return nearest;
      const y = item.section.getBoundingClientRect().top;
      return y <= offset && (!nearest || y > nearest.y) ? { link: item.link, y } : nearest;
    }, null)?.link;
    if (active === current) return;
    current?.removeAttribute('aria-current');
    active?.setAttribute('aria-current', 'location');
    current = active;
  }

  function scheduleHighlight() {
    if (frame === undefined) frame = requestAnimationFrame(markSection);
  }

  function sizeIndex() {
    root.style.setProperty('--case-index-top', `${header.offsetHeight}px`);
    root.style.setProperty('--case-menu-height', `${summary.offsetHeight + 2}px`);
    scheduleHighlight();
  }

  function syncLayout() {
    details.open = !compact.matches;
    sizeIndex();
  }

  nav.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (compact.matches) details.open = false;
  });

  compact.addEventListener('change', syncLayout);
  const observer = new ResizeObserver(sizeIndex);
  observer.observe(header);
  observer.observe(summary);
  window.addEventListener('scroll', scheduleHighlight, { passive: true });
  window.addEventListener('hashchange', scheduleHighlight);
  syncLayout();
})();
