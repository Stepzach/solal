(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 960px)');
  const short = matchMedia('(max-height: 520px) and (orientation: landscape)');
  const main = $('#main');
  const header = $('.site-header');
  const theme = $('.theme');
  const toggle = $('.menu-toggle');
  const nav = $('#navigation');
  const anchors = [...header.querySelectorAll('a[href^="#"]')];
  const sections = [...main.querySelectorAll('section')];
  const behavior = () => reduced.matches ? 'instant' : 'smooth';

  function renderTheme() {
    const dark = root.dataset.theme === 'dark';
    theme.setAttribute('aria-checked', String(dark));
    theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    $('meta[name="theme-color"]').content = dark ? '#171615' : '#ffffff';
  }
  theme.hidden = false;
  renderTheme();
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('moments-theme', root.dataset.theme); } catch {}
    renderTheme();
  });

  function setMenu(open) {
    toggle.hidden = !mobile.matches;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    root.classList.toggle('menu-open', open);
    nav.inert = mobile.matches && !open;
    main.inert = theme.inert = $('.brand').inert = $('.join').inert = open;
  }
  setMenu(false);
  toggle.addEventListener('click', () => setMenu(!main.inert));
  mobile.addEventListener('change', () => {
    const inMenu = nav.contains(document.activeElement) || toggle === document.activeElement;
    setMenu(false);
    if (inMenu) (mobile.matches ? toggle : nav.querySelector('a')).focus({ preventScroll: true });
  });
  document.addEventListener('keydown', event => {
    if (!main.inert) return;
    if (event.key === 'Escape') {
      setMenu(false);
      toggle.focus({ preventScroll: true });
    }
    if (event.key !== 'Tab') return;
    const controls = [toggle, ...nav.querySelectorAll('a')];
    const index = controls.indexOf(document.activeElement);
    event.preventDefault();
    controls[(index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
  });

  function visit(target) {
    setMenu(false);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: behavior(), block: 'start' });
  }
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      visit(target);
    });
  });

  // The actual scroll position controls the meal. No wheel or touch interception.
  const story = $('#home');
  const steps = [...document.querySelectorAll('.steps button')];
  const captions = [...$('.captions').children];
  const layers = [...$('.plate').children];
  const previous = $('.course-bar .prev');
  const next = $('.course-bar .next');
  const last = steps.length - 1;
  let travel = 0;
  let current = -1;
  let activeSection;
  let queued = false;
  let lastPosition = -1;
  let settling;
  let timer;

  // If a gesture ends halfway through a transition, finish serving the nearest
  // course without moving the page or changing the user's scroll position.
  function settle() {
    if (lastPosition === current) return;
    const start = performance.now();
    const from = lastPosition;
    const target = current;
    function tick(now) {
      const remaining = Math.max(0, 1 - (now - start) / 230);
      serve(target + (from - target) * remaining ** 3);
      if (remaining) settling = requestAnimationFrame(tick);
    }
    settling = requestAnimationFrame(tick);
  }

  function serve(position) {
    if (lastPosition === position) return;
    lastPosition = position;
    // Dwell on each course, then clear the plate before serving the next.
    layers.forEach((layer, i) => {
      const distance = Math.min(1, Math.abs(position - Math.min(i, last)));
      const t = Math.min(1, Math.max(0, (distance - .23) / .31));
      const opacity = 1 - t * t * (3 - 2 * t);
      layer.style.opacity = opacity;
      layer.style.transform = reduced.matches || i === 0 || i >= last ? '' :
        'scale(' + (1 + (1 - opacity) * .055) + ')';
    });
    const selected = Math.round(position);
    if (selected === current) return;
    if (current !== -1) {
      steps[current].removeAttribute('aria-current');
      captions[current].hidden = true;
    }
    current = selected;
    steps[current].setAttribute('aria-current', 'step');
    captions[current].hidden = false;
    previous.disabled = current === 0;
    next.disabled = current === last;
  }

  function selectCourse(index) {
    if (!travel) {
      serve(index);
      return;
    }
    const start = window.scrollY + story.getBoundingClientRect().top - header.offsetHeight;
    window.scrollTo({ top: start + index * travel / last, behavior: behavior() });
  }
  steps.forEach((step, index) => step.addEventListener('click', () => selectCourse(index)));
  previous.addEventListener('click', () => selectCourse(Math.max(0, current - 1)));
  next.addEventListener('click', () => selectCourse(Math.min(last, current + 1)));
  $('.begin').addEventListener('click', () => selectCourse(1));
  $('.course-bar').hidden = false;

  function update() {
    queued = false;
    const top = header.offsetHeight;
    const line = top + (innerHeight - top) * .34;
    const bounds = sections.map(section => section.getBoundingClientRect().top);
    const atBottom = scrollY + innerHeight >= root.scrollHeight - 2;
    const active = atBottom ? sections.at(-1) : sections[bounds.findLastIndex(y => y <= line)] || story;
    if (active !== activeSection) {
      activeSection = active;
      anchors.forEach(link => {
        if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    cancelAnimationFrame(settling);
    clearTimeout(timer);
    if (travel) {
      const position = Math.min(last, Math.max(0, (top - bounds[0]) / travel * last));
      serve(position);
      if (position !== current) timer = setTimeout(settle, 130);
    }
  }
  function schedule() {
    if (!queued) requestAnimationFrame(update);
    queued = true;
  }
  function layout() {
    travel = reduced.matches || short.matches ? 0 : last * Math.round($('.frame').offsetHeight * .72);
    story.style.setProperty('--travel', travel + 'px');
    $('.begin').firstChild.textContent = travel ? 'Scroll to dine ' : 'First course ';
    $('.begin .icon').classList.toggle('down', Boolean(travel));
    lastPosition = -1;
    if (!travel) serve(Math.max(0, current));
    update();
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  reduced.addEventListener('change', layout);
  short.addEventListener('change', layout);
  new ResizeObserver(layout).observe($('.frame'));
  layout();

  const formats = [...document.querySelectorAll('.formats details')];
  const photos = [...$('.format-photos').children];
  formats.forEach((detail, index) => {
    detail.addEventListener('toggle', () => {
      if (!detail.open) return;
      formats.forEach((other, i) => {
        if (other !== detail) other.open = false;
        photos[i].hidden = i !== index;
      });
      schedule();
    });
  });

  const reel = $('.reel');
  const items = [...reel.children];
  const back = $('#gallery .prev');
  const forward = $('#gallery .next');
  $('#gallery .arrows').hidden = false;
  function checkEdges() {
    back.disabled = reel.scrollLeft < 2;
    forward.disabled = reel.scrollLeft + reel.clientWidth >= reel.scrollWidth - 2;
  }
  function move(direction) {
    const stride = items[1].offsetLeft - items[0].offsetLeft;
    reel.scrollBy({ left: direction * stride, behavior: behavior() });
  }
  back.addEventListener('click', () => move(-1));
  forward.addEventListener('click', () => move(1));
  new ResizeObserver(checkEdges).observe(reel);
  reel.addEventListener('scroll', checkEdges, { passive: true });
  checkEdges();

  const viewer = $('.viewer');
  let photoIndex;
  function showPhoto(index) {
    photoIndex = (index + items.length) % items.length;
    const img = items[photoIndex].firstElementChild.cloneNode();
    img.loading = 'eager';
    $('.enlargement').replaceChildren(img);
    $('.viewer p').textContent = img.alt;
  }
  items.forEach((item, index) => item.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
    event.preventDefault();
    showPhoto(index);
    viewer.showModal();
  }));
  $('.close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  $('.viewer .next').addEventListener('click', () => showPhoto(photoIndex + 1));
  $('.viewer .prev').addEventListener('click', () => showPhoto(photoIndex - 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') showPhoto(photoIndex + 1);
    if (event.key === 'ArrowLeft') showPhoto(photoIndex - 1);
  });
  $('#copyright-year').textContent = new Date().getFullYear();
})();
