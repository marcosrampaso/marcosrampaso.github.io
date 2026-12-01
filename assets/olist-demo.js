(() => {
  const outreachCapacity = document.querySelector('#outreach-capacity');
  const outreachResult = document.querySelector('#outreach-result');
  outreachCapacity.addEventListener('change', () => {
    outreachResult.textContent = outreachCapacity.selectedOptions[0].dataset.result;
  });

  if (typeof olistData === 'undefined') return;
  const capacity = document.querySelector('#delivery-capacity');
  const prevention = document.querySelector('#delivery-prevention');
  const result = document.querySelector('#delivery-impact-result');
  const count = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1,
  });
  const rateLabel = new Intl.NumberFormat('en-US', { style: 'percent' });
  const difference = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
  const models = [
    { name: 'Historical route rule', label: 'Historical route rule', id: 'route' },
    { name: 'Original approval model', label: 'Original approval model', id: 'original' },
    { name: 'Carrier checkpoint model', label: 'Carrier checkpoint', id: 'checkpoint' },
  ];
  const [route, original, checkpoint] = models;
  let selectedModel = checkpoint;
  const scenarios = olistData.scenarios;
  const limits = [...capacity.options].map((option) => Number(option.value));
  const maxRate = Math.max(...[...prevention.options].map((option) => Number(option.value)));
  const maxDelays = Math.ceil(Math.max(...scenarios.map((row) => row.late_deliveries_flagged)) * maxRate / 15) * 15;
  const maxReviews = Math.ceil(Math.max(...scenarios.map((row) => row.reviewed)) / 300) * 300;
  const dashboard = document.querySelector('#impact-dashboard');
  const bars = dashboard.querySelector('#impact-policy-bars');
  const plot = dashboard.querySelector('#impact-workload');
  const canvas = plot.querySelector('canvas');
  const context = canvas.getContext('2d');
  const metrics = new Map([...dashboard.querySelectorAll('[data-impact-value]')].map((node) => [node.dataset.impactValue, node]));
  let displayedPoints = [];

  function scenario(model, limit, rate) {
    const row = scenarios.find((entry) => entry.policy === model.name && entry.capacity === limit);
    return { reviews: row.reviewed, avoided: row.late_deliveries_flagged * rate };
  }

  function ticks(id, maximum, order) {
    const axis = dashboard.querySelector(`#${id}`);
    for (const fraction of order) {
      const label = document.createElement('span');
      label.textContent = count.format(maximum * fraction / 3);
      axis.append(label);
    }
  }

  function addButton(parent, className, callback) {
    const button = document.createElement('button');
    button.className = className;
    button.type = 'button';
    button.addEventListener('click', callback);
    parent.append(button);
    return button;
  }

  const modelButtons = models.map((model) => {
    const button = addButton(bars, 'impact-bar', () => {
      selectedModel = model;
      updateResult();
    });
    button.dataset.policy = model.id;
    const header = document.createElement('span');
    header.className = 'impact-bar-heading';
    const label = document.createElement('span');
    label.textContent = model.label;
    const value = document.createElement('strong');
    header.append(label, value);
    const track = document.createElement('span');
    track.className = 'impact-bar-track';
    const fill = document.createElement('span');
    track.append(fill);
    button.append(header, track);
    return { model, button, value, fill };
  });

  const pointButtons = limits.map((limit, index) => {
    const button = addButton(plot, 'impact-dot', () => {
      capacity.selectedIndex = index;
      updateResult();
    });
    button.dataset.limit = String(limit);
    const label = document.createElement('span');
    label.textContent = rateLabel.format(limit);
    button.append(label);
    return { limit, button };
  });

  function drawWorkload() {
    if (!context || !displayedPoints.length) return;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.scale(ratio, ratio);
    context.strokeStyle = getComputedStyle(plot).getPropertyValue('--policy-color').trim();
    context.lineWidth = 2;
    context.beginPath();
    displayedPoints.forEach(({ x, y }, index) => {
      if (index === 0) context.moveTo(x * width, (1 - y) * height);
      else context.lineTo(x * width, (1 - y) * height);
    });
    context.stroke();
  }

  function updateResult() {
    const limit = Number(capacity.value);
    const rate = Number(prevention.value);
    const chosen = scenario(selectedModel, limit, rate);
    const baseline = selectedModel === route ? checkpoint : route;
    const improvement = chosen.avoided - scenario(baseline, limit, rate).avoided;
    const ceiling = percent.format(chosen.avoided / chosen.reviews);
    const activeScenario = `${rateLabel.format(limit)} review limit · ${rateLabel.format(rate)} assumed prevention`;

    for (const [key, label] of Object.entries({
      prevented: count.format(chosen.avoided),
      'selected-policy': selectedModel.label,
      'comparison-label': `Difference vs. ${baseline === route ? 'route rule' : 'checkpoint'}`,
      difference: difference.format(improvement),
      reviews: count.format(chosen.reviews),
      'limit-label': `${rateLabel.format(limit)} daily review limit`,
      'plot-policy': selectedModel.label,
      'comparison-scenario': activeScenario,
      'workload-scenario': activeScenario,
      'workload-detail': `${rateLabel.format(limit)} limit · ${count.format(chosen.reviews)} reviews · ${count.format(chosen.avoided)} estimated delays prevented`,
      'break-even': `Break-even review cost for ${selectedModel.label.toLowerCase()}: ${ceiling} of the value of preventing one delay, before model costs.`,
    })) metrics.get(key).textContent = label;

    for (const { model, button, value, fill } of modelButtons) {
      const { avoided } = scenario(model, limit, rate);
      button.setAttribute('aria-pressed', String(model === selectedModel));
      value.textContent = count.format(avoided);
      fill.style.width = `${avoided / maxDelays * 100}%`;
    }

    dashboard.dataset.policy = selectedModel.id;
    displayedPoints = pointButtons.map(({ limit: pointLimit, button }) => {
      const { avoided, reviews } = scenario(selectedModel, pointLimit, rate);
      const x = reviews / maxReviews;
      const y = avoided / maxDelays;
      button.style.setProperty('--point-x', `${x * 100}%`);
      button.style.setProperty('--point-y', `${y * 100}%`);
      button.setAttribute('aria-pressed', String(pointLimit === limit));
      const label = `${rateLabel.format(pointLimit)} review limit, ${count.format(reviews)} reviews, ${count.format(avoided)} estimated delays prevented`;
      button.setAttribute('aria-label', label);
      button.title = label;
      return { x, y };
    });
    drawWorkload();

    const checkpointScenario = scenario(checkpoint, limit, rate);
    const originalScenario = scenario(original, limit, rate);
    const routeScenario = scenario(route, limit, rate);
    result.textContent = `In ${count.format(chosen.reviews)} reviews, the checkpoint is estimated to prevent ${count.format(checkpointScenario.avoided)} late deliveries, versus ${count.format(originalScenario.avoided)} with the original model and ${count.format(routeScenario.avoided)} with the route rule. ${selectedModel.label} selected, ${difference.format(improvement)} versus ${baseline.label}. Break-even review cost: ${ceiling} of the value of preventing one delay, before model costs.`;
  }

  ticks('impact-policy-scale', maxDelays, [0, 1, 2, 3]);
  ticks('impact-y-axis', maxDelays, [3, 2, 1, 0]);
  ticks('impact-x-axis', maxReviews, [0, 1, 2, 3]);
  capacity.addEventListener('change', updateResult);
  prevention.addEventListener('change', updateResult);
  dashboard.hidden = false;
  document.querySelector('#impact-status').classList.add('impact-live');
  updateResult();
  new ResizeObserver(drawWorkload).observe(plot);
  const themeObserver = new MutationObserver(drawWorkload);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
