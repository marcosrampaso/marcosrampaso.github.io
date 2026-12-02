(() => {
  const nav = document.querySelector('.olist-index');
  const contents = nav.querySelector('details');
  const compact = matchMedia('(max-width: 1050px)');
  const root = document.documentElement;
  const summary = contents.querySelector('summary');
  const header = document.querySelector('.site-header');
  const links = [...nav.querySelectorAll('a[href^="#"]')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  }));
  let current;
  let frame;

  function markSection() {
    frame = undefined;
    const offset = header.offsetHeight + (compact.matches ? summary.offsetHeight : 0) + 36;
    const currentSection = links.reduce((nearest, item) => {
      // Legacy sections sometimes appear earlier than their sidebar group.
      if (!item.section.getClientRects().length) return nearest;
      const y = item.section.getBoundingClientRect().top;
      return y <= offset && (!nearest || y > nearest.y) ? {link: item.link, y} : nearest;
    }, null);
    if (current === currentSection?.link) return;
    current?.removeAttribute('aria-current');
    current = currentSection?.link;
    current?.setAttribute('aria-current', 'location');
  }

  function scheduleHighlight() {
    if (frame === undefined) frame = requestAnimationFrame(markSection);
  }

  function sizeIndex() {
    root.style.setProperty('--olist-index-top', `${header.offsetHeight}px`);
    root.style.setProperty('--olist-menu-height', `${summary.offsetHeight + 2}px`);
    scheduleHighlight();
  }

  function syncLayout() {
    contents.open = !compact.matches;
    sizeIndex();
  }

  const catalogSection = document.getElementById('category-catalog');
  function revealCatalogAnchor() {
    if (location.hash === '#category-catalog') catalogSection.open = true;
    scheduleHighlight();
  }

  nav.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (compact.matches) contents.open = false;
    if (link.hash === '#category-catalog') catalogSection.open = true;
  });
  compact.addEventListener('change', syncLayout);
  new ResizeObserver(sizeIndex).observe(header);
  window.addEventListener('scroll', scheduleHighlight, {passive: true});
  window.addEventListener('hashchange', revealCatalogAnchor);
  syncLayout();
  revealCatalogAnchor();

  if (typeof olistCategoryCatalog === 'undefined') return;
  const catalog = olistCategoryCatalog;
  const byId = new Map(catalog.map(category => [category.id, category]));
  const number = new Intl.NumberFormat('en-US');
  const form = document.getElementById('olist-recommendation-form');
  const categorySelect = document.getElementById('olist-first-category');
  const method = document.getElementById('olist-recommendation-method');
  const rankingList = document.getElementById('olist-recommendation-list');
  const rankingStatus = document.getElementById('olist-recommendation-status');
  const browser = document.getElementById('olist-catalog-browser');
  const search = document.getElementById('olist-catalog-search');
  const catalogList = document.getElementById('olist-catalog-list');
  const catalogStatus = document.getElementById('olist-catalog-status');
  const more = document.getElementById('olist-catalog-more');
  const pageSize = 12;
  let limit = pageSize;

  function label(tag, value, className) {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    return node;
  }

  function renderRanking() {
    const first = method.value === 'personalized' ? byId.get(categorySelect.value) : undefined;
    const ranked = first ? [first, ...catalog.filter(category => category !== first)] : catalog;
    rankingStatus.textContent = first
      ? `${first.label} comes first, followed by the four most popular remaining categories.`
      : 'These are the five categories with the most delivered orders in the reference period.';
    rankingList.replaceChildren(...ranked.slice(0, 5).map(category => {
      const item = document.createElement('li');
      const text = category === first ? 'Matches the first purchase' : `${number.format(category.orders)} orders in the reference period`;
      item.append(label('strong', category.label), label('span', text));
      return item;
    }));
  }

  function chooseCategory(id) {
    categorySelect.value = id;
    method.value = 'personalized';
    renderRanking();
    categorySelect.focus({preventScroll: true});
    document.getElementById('recommendation-demo').scrollIntoView({block: 'start', behavior: 'instant'});
  }

  function renderCatalog(focusIndex) {
    const term = search.value.trim().toLowerCase();
    const matches = catalog.filter(category =>
      category.label.toLowerCase().includes(term) || category.id.replaceAll('_', ' ').includes(term));
    const shown = matches.slice(0, limit);
    catalogStatus.textContent = matches.length
      ? `Showing ${shown.length} of ${matches.length} ${matches.length === 1 ? 'category' : 'categories'}.`
      : 'No categories match. Try a shorter search.';
    catalogList.replaceChildren(...shown.map(category => {
      const item = document.createElement('li');
      const use = label('button', category.label);
      use.type = 'button';
      use.setAttribute('aria-label', `Try ${category.label} in the recommender`);
      use.addEventListener('click', () => chooseCategory(category.id));
      const stats = `${number.format(category.products)} historical products · ${number.format(category.orders)} recent orders`;
      item.append(use, label('span', stats));
      return item;
    }));
    more.hidden = shown.length >= matches.length;
    if (focusIndex !== undefined) {
      const next = catalogList.children[focusIndex]?.querySelector('button');
      next?.focus({preventScroll: true});
      next?.scrollIntoView({block: 'nearest', behavior: 'instant'});
    }
  }

  const alphabetical = [...catalog].sort((a, b) => a.label.localeCompare(b.label, 'en'));
  categorySelect.add(new Option('No purchase history', ''));
  for (const category of alphabetical) categorySelect.add(new Option(category.label, category.id));
  categorySelect.value = byId.has('pet_shop') ? 'pet_shop' : '';
  form.addEventListener('change', renderRanking);
  search.addEventListener('input', () => {
    limit = pageSize;
    renderCatalog();
  });
  more.addEventListener('click', () => {
    const focusIndex = limit;
    limit += pageSize;
    renderCatalog(focusIndex);
  });
  renderRanking();
  renderCatalog();
  form.hidden = false;
  rankingList.hidden = false;
  browser.hidden = false;
})();
