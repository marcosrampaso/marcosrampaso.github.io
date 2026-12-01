document.querySelectorAll('[data-carousel]').forEach((carousel) => {
  const slides = [...carousel.querySelectorAll('[data-slide]')];
  if (slides.length < 2) return;

  carousel.setAttribute('role', 'group');
  carousel.setAttribute('aria-roledescription', 'carousel');

  const controls = document.createElement('div');
  controls.className = 'carousel-controls';

  const previous = document.createElement('button');
  previous.type = 'button';
  previous.textContent = 'Prev';
  previous.setAttribute('aria-label', 'Previous slide');

  const position = document.createElement('span');
  position.className = 'carousel-position';
  position.setAttribute('aria-hidden', 'true');

  const title = document.createElement('span');
  const count = document.createElement('small');
  position.append(title, count);

  const announcement = document.createElement('span');
  announcement.className = 'carousel-announcement';
  announcement.setAttribute('role', 'status');

  const next = document.createElement('button');
  next.type = 'button';
  next.textContent = 'Next';
  next.setAttribute('aria-label', 'Next slide');

  controls.append(previous, position, announcement, next);
  carousel.append(controls);

  let current = 0;
  function showSlide(index) {
    slides[current].hidden = true;
    current = (index + slides.length) % slides.length;
    slides[current].hidden = false;
    const slideTitle = slides[current].dataset.slide;
    title.textContent = slideTitle;
    title.title = slideTitle;
    count.textContent = `${current + 1} / ${slides.length}`;
    announcement.textContent = `Slide ${current + 1} of ${slides.length}. ${slideTitle}.`;
  }

  previous.addEventListener('click', () => showSlide(current - 1));
  next.addEventListener('click', () => showSlide(current + 1));
  carousel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showSlide(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  showSlide(0);
});
