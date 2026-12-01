(() => {
  const query = new URLSearchParams(location.search);
  const project = query.get('fromProject');
  const topic = query.get('fromTopic');
  if (!/^[a-z0-9-]+$/.test(project ?? '')) return;

  for (const link of document.querySelectorAll('a.back-link, a[href="../index.html#work"]')) {
    const url = new URL(link.href);
    if (topic && /^[a-z-]+$/.test(topic)) url.searchParams.set('topic', topic);
    if (link.classList.contains('back-link')) url.hash = project;
    link.href = url.href;
  }
})();
