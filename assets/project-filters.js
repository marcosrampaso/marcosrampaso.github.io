const filters = document.querySelector('#project-filters');
const projectGrid = document.querySelector('#project-grid');
const projectCount = document.querySelector('#project-count');
const projectGroups = [...projectGrid.querySelectorAll('.project-group')];
const topicLinks = new Map(
  [...filters.querySelectorAll('[data-topic]')].map((link) => [link.dataset.topic, link])
);
const projects = [...projectGrid.querySelectorAll('.project-summary')].map((card) => {
  const tags = [...card.querySelectorAll('.topic-tag')];
  for (const tag of tags) {
    const topicLink = topicLinks.get(tag.dataset.topic);
    const link = document.createElement('a');
    link.href = topicLink.href;
    link.textContent = tag.textContent;
    link.dataset.topic = tag.dataset.topic;
    tag.replaceChildren(link);
  }
  const link = card.querySelector('.project-link');
  return { card, link, destination: link.href, topics: tags.map((tag) => tag.dataset.topic) };
});
const shortcuts = [...document.querySelectorAll('a[data-project]')].map((link) => ({
  link,
  destination: link.href,
  card: document.getElementById(link.dataset.project),
}));

const previousTopicLinks = {
  '#ai-data-science': 'ai-ml',
  '#distributed-systems': 'backend-platform',
  '#automation-applications': 'automation',
};
const previousTopic = previousTopicLinks[location.hash];
if (previousTopic) {
  const url = new URL(location.href);
  url.searchParams.set('topic', previousTopic);
  url.hash = 'work';
  history.replaceState(null, '', url);
  document.querySelector('#work').scrollIntoView();
}

function setReturnLink(link, destination, card, topic) {
  const url = new URL(destination);
  url.searchParams.set('fromProject', card.hidden ? 'work' : card.id);
  if (topic !== 'all') url.searchParams.set('fromTopic', topic);
  link.href = url.href;
}

function renderTopic() {
  const requested = new URLSearchParams(location.search).get('topic');
  const topic = topicLinks.has(requested) ? requested : 'all';
  let visible = 0;

  for (const [key, link] of topicLinks) {
    if (key === topic) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }

  for (const { card, link, destination, topics } of projects) {
    card.hidden = topic !== 'all' && !topics.includes(topic);
    visible += Number(!card.hidden);

    setReturnLink(link, destination, card, topic);
  }

  for (const { link, destination, card } of shortcuts) setReturnLink(link, destination, card, topic);

  for (const group of projectGroups) {
    group.hidden = !group.querySelector('.project-summary:not([hidden])');
  }

  projectCount.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'}`;
}

document.querySelector('#main').addEventListener('click', (event) => {
  const link = event.target.closest('a[data-topic]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();

  const topic = link.dataset.topic;
  const url = new URL(location.href);
  if (topic === 'all') url.searchParams.delete('topic');
  else url.searchParams.set('topic', topic);
  url.hash = 'work';
  if (url.href !== location.href) history.pushState(null, '', url);
  renderTopic();

  if (!filters.contains(link)) {
    topicLinks.get(topic).focus({ preventScroll: true });
    document.querySelector('#work').scrollIntoView();
  }
});

window.addEventListener('popstate', renderTopic);
renderTopic();
filters.hidden = false;
projectCount.hidden = false;
