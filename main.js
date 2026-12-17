/* ClayWave — interactions */
(function () {
  // ---------- Hero slides ----------
  const slides = Array.from(document.querySelectorAll('.hero-img'));
  let current = 0;
  function show(i) {
    slides[current].classList.remove('is-active');
    current = (i + slides.length) % slides.length;
    slides[current].classList.add('is-active');
  }
  document.querySelector('[data-hero="prev"]').addEventListener('click', () => show(current - 1));
  document.querySelector('[data-hero="next"]').addEventListener('click', () => show(current + 1));

  // ---------- Carousel ----------
  const track = document.getElementById('carousel');
  const prev = document.querySelector('[data-carousel="prev"]');
  const next = document.querySelector('[data-carousel="next"]');
  function step() {
    const card = track.querySelector('.card');
    return card ? card.getBoundingClientRect().width + 40 : 400;
  }
  function updateArrows() {
    const grid = track.classList.contains('is-grid');
    prev.disabled = grid || track.scrollLeft <= 2;
    next.disabled = grid || track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  }
  prev.addEventListener('click', () => track.scrollBy({ left: -step() }));
  next.addEventListener('click', () => track.scrollBy({ left: step() }));
  track.addEventListener('scroll', updateArrows, { passive: true });
  window.addEventListener('resize', updateArrows);
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step() }); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step() }); }
  });
  const viewAll = document.getElementById('view-all');
  viewAll.addEventListener('click', (e) => {
    e.preventDefault();
    const grid = track.classList.toggle('is-grid');
    viewAll.textContent = grid ? 'Show less' : 'View all';
    track.scrollLeft = 0;
    updateArrows();
  });
  updateArrows();

  // ---------- Accessibility: larger text ----------
  const a11y = document.getElementById('a11y-btn');
  a11y.addEventListener('click', () => {
    const on = document.body.classList.toggle('large-text');
    a11y.setAttribute('aria-pressed', String(on));
  });

  // ---------- Model viewer: dimensions + AR ----------
  const mv = document.getElementById('model');
  // on narrow screens pull the camera back so the dimension labels fit
  if (window.matchMedia('(max-width: 720px)').matches) {
    mv.setAttribute('camera-orbit', '-30deg 70deg 150%');
  }
  const lines = mv.querySelectorAll('.dim-line');
  const fmt = (m) => m.toFixed(2) + ' m';

  function drawLine(line, a, b, label) {
    if (!a || !b) return;
    line.setAttribute('x1', a.canvasPosition.x);
    line.setAttribute('y1', a.canvasPosition.y);
    line.setAttribute('x2', b.canvasPosition.x);
    line.setAttribute('y2', b.canvasPosition.y);
    // hide a line whose label is facing away from the camera
    line.classList.toggle('hide', !!(label && !label.facingCamera));
  }
  const q = (n) => mv.queryHotspot('hotspot-' + n);
  function renderLines() {
    drawLine(lines[0], q('dot+X-Y+Z'), q('dot+X-Y-Z'), q('dim+X-Y'));
    drawLine(lines[1], q('dot+X-Y-Z'), q('dot+X+Y-Z'), q('dim+X-Z'));
    drawLine(lines[2], q('dot+X+Y-Z'), q('dot-X+Y-Z'), q('dim+Y-Z'));
    drawLine(lines[3], q('dot-X+Y-Z'), q('dot-X-Y-Z'), q('dim-X-Z'));
    drawLine(lines[4], q('dot-X-Y-Z'), q('dot-X-Y+Z'), q('dim-X-Y'));
  }

  mv.addEventListener('load', () => {
    const c = mv.getBoundingBoxCenter();
    const s = mv.getDimensions();          // metres: x = width, y = height, z = depth
    const x2 = s.x / 2, y2 = s.y / 2, z2 = s.z / 2;
    const set = (name, x, y, z) => mv.updateHotspot({ name: 'hotspot-' + name, position: `${x} ${y} ${z}` });

    set('dot+X-Y+Z', c.x + x2, c.y - y2, c.z + z2);
    set('dot+X-Y-Z', c.x + x2, c.y - y2, c.z - z2);
    set('dot+X+Y-Z', c.x + x2, c.y + y2, c.z - z2);
    set('dot-X+Y-Z', c.x - x2, c.y + y2, c.z - z2);
    set('dot-X-Y-Z', c.x - x2, c.y - y2, c.z - z2);
    set('dot-X-Y+Z', c.x - x2, c.y - y2, c.z + z2);

    set('dim+X-Y', c.x + x2 * 1.15, c.y - y2 * 1.1, c.z);
    set('dim+X-Z', c.x + x2 * 1.15, c.y, c.z - z2 * 1.15);
    set('dim+Y-Z', c.x, c.y + y2 * 1.25, c.z - z2 * 1.15);
    set('dim-X-Z', c.x - x2 * 1.15, c.y, c.z - z2 * 1.15);
    set('dim-X-Y', c.x - x2 * 1.15, c.y - y2 * 1.1, c.z);

    const label = (name, text) => { mv.querySelector(`[slot="hotspot-${name}"]`).textContent = text; };
    label('dim+X-Y', 'D ' + fmt(s.z));
    label('dim+X-Z', 'H ' + fmt(s.y));
    label('dim+Y-Z', 'W ' + fmt(s.x));
    label('dim-X-Z', 'H ' + fmt(s.y));
    label('dim-X-Y', 'D ' + fmt(s.z));

    document.getElementById('dims-readout').textContent =
      `Height ${fmt(s.y)} · Width ${fmt(s.x)} · Depth ${fmt(s.z)}`;
    document.querySelectorAll('[data-dim]').forEach((el) => {
      el.textContent = fmt(s[el.dataset.dim]);
    });

    renderLines();
    document.getElementById('dim-lines').classList.remove('hide');
    document.getElementById('ar-note').hidden = mv.canActivateAR;
  });
  mv.addEventListener('camera-change', renderLines);

  document.getElementById('show-dims').addEventListener('change', (e) => {
    mv.classList.toggle('no-dims', !e.target.checked);
    if (e.target.checked) renderLines();
  });

  // progress bar
  const fill = mv.querySelector('.progress-fill');
  mv.addEventListener('progress', (e) => {
    fill.style.width = (e.detail.totalProgress * 100) + '%';
    if (e.detail.totalProgress === 1) fill.parentElement.classList.add('done');
  });
})();
