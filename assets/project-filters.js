const filters = document.querySelector('#project-filters');
const projectGrid = document.querySelector('#project-grid');
const projectCount = document.querySelector('#project-count');
const workTitle = document.querySelector('#work-title');
const defaultWorkTitle = workTitle.textContent;
const coursework = document.querySelector('#coursework-projects');
const projectGroups = [...projectGrid.querySelectorAll('.project-group')];
const vpnBroker = document.querySelector('#vpn-broker');
const featuredGrid = vpnBroker.parentElement;
const vpnDefaultNext = vpnBroker.nextElementSibling;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let cardAnimations = [];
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
const shortcuts = [...document.querySelectorAll('a[data-project], a[data-return]')].map((link) => ({
  link,
  destination: link.href,
  card: document.getElementById(link.dataset.project),
  section: link.dataset.return,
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

function setReturnLink(link, destination, section, topic) {
  const url = new URL(destination);
  url.searchParams.set('fromProject', section);
  if (topic !== 'all') url.searchParams.set('fromTopic', topic);
  link.href = url.href;
}

function visibleCardPositions() {
  return new Map(projects.flatMap(({ card }) => {
    const rect = card.getBoundingClientRect();
    return rect.width ? [[card, rect]] : [];
  }));
}

function animateCardPositions(previous) {
  let entering = 0;
  for (const [card, current] of visibleCardPositions()) {
    const start = previous.get(card);
    if (!start) {
      cardAnimations.push(card.animate([
        { translate: '0 18px', scale: .985, opacity: 0, filter: 'blur(4px)' },
        { translate: '0 0', scale: 1, opacity: 1, filter: 'blur(0)' },
      ], { duration: 320, delay: Math.min(entering++ * 24, 72), easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' }));
      continue;
    }

    const x = start.left - current.left;
    const y = start.top - current.top;
    if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
    const travel = Math.max(-140, Math.min(140, y));
    cardAnimations.push(card.animate([
      { translate: `${x}px ${travel}px`, opacity: y === travel ? 1 : .5 },
      { translate: '0 0', opacity: 1 },
    ], { duration: 380, easing: 'cubic-bezier(.2,.75,.25,1)' }));
  }
}

function renderTopic({ animate = false } = {}) {
  const previous = animate && !reducedMotion.matches && typeof projectGrid.animate === 'function'
    ? visibleCardPositions()
    : null;
  for (const animation of cardAnimations) animation.cancel();
  cardAnimations = [];

  const requested = new URLSearchParams(location.search).get('topic');
  const topic = topicLinks.has(requested) ? requested : 'all';
  const vpnNext = topic === 'automation' ? featuredGrid.firstElementChild : vpnDefaultNext;
  if (vpnNext !== vpnBroker && vpnNext !== vpnBroker.nextElementSibling) {
    featuredGrid.insertBefore(vpnBroker, vpnNext);
  }
  let visible = 0;

  for (const [key, link] of topicLinks) {
    if (key === topic) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }

  for (const { card, link, destination, topics } of projects) {
    card.hidden = topic !== 'all' && !topics.includes(topic);
    visible += Number(!card.hidden);

    setReturnLink(link, destination, card.hidden ? 'work' : card.id, topic);
  }

  for (const { link, destination, card, section } of shortcuts) {
    setReturnLink(link, destination, section ?? (card.hidden ? 'work' : card.id), topic);
  }

  for (const group of projectGroups) {
    group.hidden = !group.querySelector('.project-summary:not([hidden])');
  }

  if (topic !== 'all' && !coursework.hidden) coursework.open = true;
  revealCourseworkAnchor();

  workTitle.textContent = topic === 'all' ? defaultWorkTitle : topicLinks.get(topic).textContent;
  projectCount.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'}`;
  if (previous) animateCardPositions(previous);
}

document.querySelector('#main').addEventListener('click', (event) => {
  const link = event.target.closest('a[data-topic]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();

  const topic = link.dataset.topic;
  const changed = !topicLinks.get(topic).hasAttribute('aria-current');
  const url = new URL(location.href);
  if (topic === 'all') url.searchParams.delete('topic');
  else url.searchParams.set('topic', topic);
  url.hash = 'work';
  if (url.href !== location.href) history.pushState(null, '', url);
  renderTopic({ animate: changed });

  if (!filters.contains(link)) {
    topicLinks.get(topic).focus({ preventScroll: true });
    document.querySelector('#work').scrollIntoView();
  }
});

function revealCourseworkAnchor() {
  const target = document.getElementById(location.hash.slice(1));
  if (target && target !== coursework && coursework.contains(target)) coursework.open = true;
}

window.addEventListener('hashchange', revealCourseworkAnchor);
window.addEventListener('popstate', renderTopic);
renderTopic();
filters.hidden = false;
projectCount.hidden = false;
