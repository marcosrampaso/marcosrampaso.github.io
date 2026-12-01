(() => {
  if (typeof olistData === 'undefined') return;

  const formatters = {
    count: new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }),
    percent: new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 }),
    percent2: new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 }),
  };
  const palettes = { light: ['#12676c', '#3659b2', '#945520'], dark: ['#71d1c7', '#aab9ff', '#f3bc7d'] };
  const charts = [];
  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) charts.find((chart) => chart.canvas === entry.target)?.draw();
  });

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function axisMaximum(values) {
    const target = (Math.max(...values) || 1) / 4;
    const magnitude = 10 ** Math.floor(Math.log10(target));
    const step = [1, 2, 2.5, 5, 10].find((multiple) => multiple * magnitude >= target);
    return step * magnitude * 4;
  }

  function createChart(figure, data) {
    const panel = element('div', 'olist-chart');
    const canvas = element('canvas', 'olist-plot');
    const context = canvas.getContext('2d');
    if (!context) return;

    const heading = element('h4', 'olist-chart-heading', data.title);
    const legend = element('div', 'olist-chart-legend');
    const pointLabel = element('label', 'olist-chart-point-label', data.kind === 'line' ? 'Choose a date' : 'Choose a category');
    const point = element('select', 'case-select olist-chart-point');
    const summary = element('output', 'olist-chart-summary');
    const id = `olist-point-${figure.dataset.olistChart}`;
    point.id = id;
    pointLabel.htmlFor = id;
    summary.id = `${id}-details`;
    summary.setAttribute('for', id);
    summary.setAttribute('aria-live', 'polite');
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', `${data.title}. Use the left and right arrow keys to explore.`);

    const active = data.series.map((series, index) => index < (data.initialSeries ?? data.series.length));
    const format = (value) => formatters[data.unit].format(value);
    const count = data.labels.length;
    const stacked = data.kind === 'stacked';
    const line = data.kind === 'line';
    const maxima = stacked
      ? data.labels.map((label, index) => data.series.reduce((sum, series) => sum + series.values[index], 0))
      : data.series.flatMap((series) => series.values);
    if (data.interval) maxima.push(...data.interval.high);
    const maximum = axisMaximum(maxima);
    let selected = line ? count - 1 : 0;
    let plot = { left: 0, width: 0 };

    data.labels.forEach((label, index) => point.add(new Option(label, index)));
    point.addEventListener('change', () => select(Number(point.value)));

    const buttons = data.series.map((series, index) => {
      const button = element('button', 'olist-chart-series', series.label);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(active[index]));
      button.addEventListener('click', () => {
        if (active[index] && active.filter(Boolean).length === 1) return;
        active[index] = !active[index];
        button.setAttribute('aria-pressed', String(active[index]));
        showDetails();
        draw();
      });
      return button;
    });
    if (buttons.length > 1) legend.append(...buttons);

    function showDetails() {
      const values = data.series.flatMap((series, index) => active[index]
        ? [`${series.label}: ${format(series.values[selected])}`] : []);
      const name = element('strong', '', data.labels[selected]);
      const detail = [values.join(' · '), data.details?.[selected]].filter(Boolean).join('. ');
      summary.replaceChildren(name, document.createTextNode(` ${detail}`));
    }

    function select(index) {
      const next = Math.max(0, Math.min(index, count - 1));
      if (next === selected) return;
      selected = next;
      point.value = String(selected);
      showDetails();
      draw();
    }

    function draw() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const scale = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale);
      if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);

      const root = document.documentElement;
      const style = getComputedStyle(root);
      const palette = palettes[root.dataset.theme] ?? palettes.light;
      const muted = style.getPropertyValue('--muted').trim();
      const grid = style.getPropertyValue('--line').trim();
      const accent = style.getPropertyValue('--accent').trim();
      buttons.forEach((button, index) => button.style.setProperty('--series-color', palette[index % palette.length]));

      const left = 52;
      const right = width - 13;
      const top = 12;
      const bottom = height - 26;
      const size = right - left;
      const lane = size / count;
      const x = (index) => left + (line ? index * size / Math.max(1, count - 1) : (index + 0.5) * lane);
      const y = (value) => bottom - (value / maximum) * (bottom - top);
      plot = { left, width: size };

      context.font = '11px system-ui';
      context.textAlign = 'right';
      context.textBaseline = 'middle';
      for (let step = 0; step <= 4; step++) {
        const value = maximum * step / 4;
        const level = y(value);
        context.strokeStyle = grid;
        context.beginPath();
        context.moveTo(left, level);
        context.lineTo(right, level);
        context.stroke();
        context.fillStyle = muted;
        context.fillText(format(value), left - 7, level);
      }

      if (!line) {
        context.fillStyle = style.getPropertyValue('--accent-soft').trim();
        context.fillRect(x(selected) - lane / 2 + 2, top, lane - 4, bottom - top);
      } else if (data.interval && active[0]) {
        context.fillStyle = palette[0];
        context.globalAlpha = .17;
        context.beginPath();
        data.interval.high.forEach((value, index) => context.lineTo(x(index), y(value)));
        for (let index = count - 1; index >= 0; index--) context.lineTo(x(index), y(data.interval.low[index]));
        context.closePath();
        context.fill();
        context.globalAlpha = 1;
      }

      const visible = data.series.map((series, index) => ({ series, index })).filter(({ index }) => active[index]);
      const running = Array(count).fill(0);
      const groupWidth = Math.min(lane * .72, 96);
      visible.forEach(({ series, index }, position) => {
        const color = palette[index % palette.length];
        context.fillStyle = color;
        context.strokeStyle = color;
        if (line) {
          context.beginPath();
          series.values.forEach((value, tick) => context.lineTo(x(tick), y(value)));
          context.lineWidth = 2;
          context.stroke();
          context.lineWidth = 1;
          context.beginPath();
          context.arc(x(selected), y(series.values[selected]), 4, 0, 2 * Math.PI);
          context.fill();
        } else {
          const barWidth = stacked ? groupWidth : groupWidth / visible.length;
          series.values.forEach((value, tick) => {
            const topOfBar = y(running[tick] + value);
            const offset = stacked ? 0 : position * barWidth;
            context.fillRect(x(tick) - groupWidth / 2 + offset, topOfBar, barWidth - (stacked ? 0 : 2), y(running[tick]) - topOfBar);
            if (stacked) running[tick] += value;
          });
        }
      });

      if (line) {
        context.strokeStyle = accent;
        context.globalAlpha = .5;
        context.beginPath();
        context.moveTo(x(selected), top);
        context.lineTo(x(selected), bottom);
        context.stroke();
        context.globalAlpha = 1;
      }

      const ticks = line ? Array.from({ length: 4 }, (_, index) => Math.round(index * (count - 1) / 3))
        : data.labels.map((label, index) => index);
      context.fillStyle = muted;
      ticks.forEach((index) => {
        context.textAlign = line && index === 0 ? 'left' : line && index === count - 1 ? 'right' : 'center';
        context.fillText((data.shortLabels ?? data.labels)[index], x(index), height - 12, line ? 58 : lane - 4);
      });
    }

    function selectFromPointer(event) {
      const position = event.clientX - canvas.getBoundingClientRect().left - plot.left;
      if (position < 0 || position > plot.width) return;
      select(line ? Math.round(position / plot.width * (count - 1)) : Math.floor(position / plot.width * count));
    }
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse') selectFromPointer(event);
    });
    canvas.addEventListener('pointerup', selectFromPointer);
    canvas.addEventListener('keydown', (event) => {
      const next = { ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: count - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
    });

    point.value = String(selected);
    showDetails();
    const controls = element('div', 'olist-chart-controls');
    controls.append(pointLabel, point);
    panel.append(heading, legend, canvas, controls, summary);
    const fallback = figure.firstElementChild;
    const source = figure.querySelector('img')?.src;
    fallback.replaceWith(panel);
    if (source) {
      const link = element('a', 'olist-chart-image', 'Open chart image');
      link.href = source;
      figure.querySelector('figcaption').append(link);
    }
    charts.push({ canvas, draw });
    resizeObserver.observe(canvas);
    draw();
  }

  for (const figure of document.querySelectorAll('[data-olist-chart]')) {
    const data = olistData.charts[figure.dataset.olistChart];
    if (data) createChart(figure, data);
  }
  const themeObserver = new MutationObserver(() => charts.forEach(({ draw }) => draw()));
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
