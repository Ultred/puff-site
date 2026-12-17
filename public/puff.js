'use strict';

// The site works with normal links before these enhancements load.
const root = document.documentElement;
const find = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width:820px), (max-aspect-ratio:1/1)');
const motion = find('#motion');
const mast = find('#mast');
const menu = find('#menu-button');
const links = [...document.querySelectorAll('.main-links a')];
const sections = links.map(link => find(link.hash));
const hero = find('.hero');
const camera = find('.camera');
const dialog = find('#cinema');
const video = find('#cinema video');
const sound = find('.sound');
let paused = reduced.matches;
let ticking = false;

function refreshView() {
  ticking = false;
  const head = mast.offsetHeight;
  const heroBox = hero.getBoundingClientRect();
  const atBottom = scrollY + innerHeight >= root.scrollHeight - 2;
  const here = atBottom ? sections.length - 1 :
    sections.reduce((last, section, i) => section.getBoundingClientRect().top <= head + 3 ? i : last, -1);
  const light = sections[here]?.dataset.surface === 'light';

  mast.classList.toggle('solid', scrollY > 28 && !light);
  mast.classList.toggle('light', light);
  links.forEach((link, i) => {
    if (i === here) {
      if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
    } else link.removeAttribute('aria-current');
  });
  hero.classList.toggle('away', heroBox.bottom < 0);
  if (paused || heroBox.bottom <= 0) camera.style.removeProperty('transform');
  else {
    const depth = Math.max(0, -heroBox.top / heroBox.height);
    camera.style.transform = depth ? 'scale(' + (1 + depth * .14) + ')' : '';
  }
}

function scheduleView() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(refreshView);
}

function setMotion(stop) {
  paused = stop;
  root.classList.toggle('still', paused);
  motion.textContent = paused ? 'Resume motion' : 'Pause motion';
  scheduleView();
}

function setMenu(open) {
  mast.classList.toggle('menu-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.querySelector('span').textContent = open ? 'Close' : 'Menu';
  for (const item of [find('main'), find('footer'), find('.skip')]) item.inert = open;
}

menu.addEventListener('click', () => {
  const open = !mast.classList.contains('menu-open');
  setMenu(open);
  if (open) links[0].focus({ preventScroll: true });
});
mast.addEventListener('keydown', event => {
  if (!mast.classList.contains('menu-open')) return;
  if (event.key === 'Escape') {
    setMenu(false);
    menu.focus();
  } else if (event.key === 'Tab') {
    const first = find('.mast .brand');
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      menu.focus();
    } else if (!event.shiftKey && document.activeElement === menu) {
      event.preventDefault();
      first.focus();
    }
  }
});
for (const link of links) link.addEventListener('click', () => {
  if (mast.classList.contains('menu-open')) setMenu(false);
});
compact.addEventListener('change', () => setMenu(false));
window.addEventListener('hashchange', () => setMenu(false));
window.addEventListener('scroll', scheduleView, { passive: true });
window.addEventListener('resize', scheduleView);
window.addEventListener('pageshow', scheduleView);
reduced.addEventListener('change', () => setMotion(reduced.matches));
motion.addEventListener('click', () => setMotion(!paused));
setMotion(paused);

if ('IntersectionObserver' in window) {
  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('entered');
      entrances.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-enter]').forEach(item => entrances.observe(item));
}

// No audio request until the visitor opts in. Video has its own native controls.
let audible = false;
let music;
const cues = new Map();

function syncMusic() {
  if (!audible || document.hidden || dialog.open) {
    music?.pause();
    for (const audio of cues.values()) audio.pause();
    return;
  }
  music.play().catch(error => {
    if (error.name !== 'AbortError') setSound(false);
  });
}
function setSound(on) {
  if (on && !music) {
    music = new Audio('/media/home.mp3');
    music.loop = true;
    music.volume = .46;
    for (const name of ['gulp', 'jet_release', 'pearl_chime']) {
      const audio = new Audio('/media/' + name + '.mp3');
      audio.volume = .68;
      cues.set(name, audio);
    }
  }
  audible = on;
  sound.setAttribute('aria-pressed', String(on));
  sound.title = on ? 'Turn sound off' : 'Turn sound on';
  syncMusic();
}
function cue(name) {
  if (!audible || document.hidden || dialog.open) return;
  const audio = cues.get(name);
  audio.currentTime = 0;
  audio.play().catch(() => {});
}
sound.addEventListener('click', () => setSound(!audible));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) video.pause();
  syncMusic();
});

if (typeof dialog.showModal === 'function') {
  for (const link of document.querySelectorAll('[data-watch]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.showModal();
      syncMusic();
      video.play().catch(() => { /* The native play button stays available. */ });
    });
  }
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause();
    if (video.readyState) video.currentTime = 0;
    syncMusic();
  });
  const failed = () => { find('.movie-fallback').hidden = false; };
  video.addEventListener('error', failed);
  video.querySelector('source').addEventListener('error', failed);
}

function setupStory() {
  const gallery = find('.panels');
  const slides = [...gallery.children];
  const previous = find('.previous');
  const next = find('.next');
  const counter = find('.counter');
  const status = find('.story-status');
  let first = 0;
  let visible = 1;
  let step = 0;

  function update() {
    const end = first + visible;
    const current = visible === 1 ? String(end) : (first + 1) + '–' + end;
    counter.textContent = current + ' / ' + slides.length;
    previous.disabled = first === 0;
    next.disabled = end === slides.length;
    status.textContent = 'Showing ' + (visible === 1 ? 'panel ' : 'panels ') + current +
      ' of ' + slides.length + '. ' + slides.slice(first, end)
        .map(slide => slide.querySelector('figcaption').textContent).join(' ');
  }
  function measure() {
    step = slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left;
    visible = Math.max(1, Math.round(gallery.clientWidth / step));
    first = Math.min(slides.length - visible, Math.round(gallery.scrollLeft / step));
    update();
  }
  function show(index) {
    const target = Math.max(0, Math.min(slides.length - visible, index));
    gallery.scrollTo({ left: target * step, behavior: paused ? 'instant' : 'smooth' });
  }

  previous.addEventListener('click', () => show(first - 1));
  next.addEventListener('click', () => show(first + 1));
  gallery.addEventListener('keydown', event => {
    const moves = { ArrowLeft: first - 1, ArrowRight: first + 1, Home: 0, End: slides.length };
    if (!(event.key in moves)) return;
    event.preventDefault();
    show(moves[event.key]);
  });
  gallery.addEventListener('scroll', () => {
    const nearest = Math.max(0, Math.min(slides.length - visible, Math.round(gallery.scrollLeft / step)));
    if (nearest !== first) {
      first = nearest;
      update();
    }
  }, { passive: true });
  window.addEventListener('resize', measure);
  find('.story-tools').hidden = false;
  measure();
}

// The same ten drawings used for the in-game puff-up sequence.
function setupPractice() {
  const lane = find('.lane');
  const puffer = find('.puffer');
  const fish = find('#demo-fish');
  const pearl = find('.goal');
  const wake = find('.wake');
  const button = find('#pump');
  const meter = find('.meter');
  const label = find('.pump-label');
  const hint = find('#demo-help');
  const result = find('#demo-result');
  const idle = fish.src;
  const sprites = new Map();
  let source = null;
  let started = 0;
  let frame;
  let finish;
  let pickup;
  let quickTap = false;

  function preload() {
    if (sprites.size) return;
    for (const name of [...Array.from({ length: 10 }, (_, i) => 'inflate-' + i), 'jet']) {
      const image = new Image();
      image.src = '/art/' + name + '.webp';
      sprites.set(name, image);
    }
  }
  function pose(name) {
    const image = sprites.get(name);
    if (image?.naturalWidth && fish.src !== image.src) fish.src = image.src;
  }
  function reset() {
    cancelAnimationFrame(frame);
    clearTimeout(finish);
    clearTimeout(pickup);
    source = null;
    quickTap = false;
    for (const element of [puffer, pearl, wake]) {
      element.getAnimations().forEach(animation => animation.cancel());
    }
    puffer.style.removeProperty('transform');
    pearl.style.removeProperty('opacity');
    meter.style.removeProperty('transform');
    if (fish.src !== idle) fish.src = idle;
    label.textContent = 'Hold to puff up';
  }
  function launch(power) {
    cancelAnimationFrame(frame);
    source = null;
    const collected = power >= .72;
    const speed = collected ? 1 : .28 + .58 * power;
    const travel = (pearl.offsetLeft - puffer.offsetLeft - puffer.offsetWidth * .21) * speed;
    const message = collected ? 'You caught a pearl!' : 'Hold longer to catch the pearl.';
    pose('jet');
    cue('jet_release');
    label.textContent = collected ? 'Boost!' : 'Little boost!';
    meter.style.transform = 'scaleX(0)';
    puffer.style.removeProperty('transform');

    if (!paused) {
      const origin = 'translate(-50%, -50%)';
      const far = 'translate(calc(-50% + ' + travel + 'px), -50%)';
      puffer.animate([
        { transform: origin + ' scale(.84, 1.12)', easing:'cubic-bezier(.22,.7,.2,1)' },
        { transform: far + ' scale(1.1, .96)', offset:.29 },
        { transform: far, offset:.45, easing:'cubic-bezier(.22,1,.36,1)' },
        { transform: origin }
      ], { duration: 930 });
      wake.animate([
        { opacity:.7, transform:'translate(-50%,-50%)' },
        { opacity:1, transform:'translate(20%,-60%) scale(1.4)', offset:.3 },
        { opacity:0, transform:'translate(27%,-75%) scale(1.45)', offset:.6 },
        { opacity:.7, transform:'translate(-50%,-50%)' }
      ], { duration: 860 });
    }
    pickup = setTimeout(() => {
      if (collected) {
        cue('pearl_chime');
        if (paused) pearl.style.opacity = '0';
        else pearl.animate([
          { opacity:1, scale:1 },
          { opacity:0, scale:1.65, offset:.2 },
          { opacity:0, scale:.38, offset:.74 },
          { opacity:1, scale:1 }
        ], { duration:720 });
      }
      hint.textContent = message;
      result.textContent = message;
    }, paused ? 0 : 168);
    finish = setTimeout(reset, 950);
  }
  function charge(now) {
    const power = Math.min(1, Math.max(0, (now - started) / (quickTap ? 420 : 880)));
    if (!paused || power === 1) pose('inflate-' + Math.round(power * 9));
    if (!paused) puffer.style.transform = 'translate(-50%,-50%) scale(' + (1 + power * .16) + ')';
    meter.style.transform = 'scaleX(' + (paused ? Math.floor(power) : power) + ')';
    if (power < 1) frame = requestAnimationFrame(charge);
    else if (quickTap) launch(1);
    else label.textContent = 'Release to boost!';
  }
  function start(input) {
    if (source !== null && !quickTap) return;
    reset();
    preload();
    source = input;
    started = performance.now();
    result.textContent = '';
    hint.textContent = 'Aim for the pearl.';
    label.textContent = 'Puffing up…';
    cue('gulp');
    frame = requestAnimationFrame(charge);
  }
  function release(input) {
    if (input !== source || quickTap) return;
    const held = performance.now() - started;
    // A single quick tap or switch activation demonstrates a complete boost.
    if (held < 180) quickTap = true;
    else launch(Math.min(1, held / 880));
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        preload();
        observer.disconnect();
      }
    }, { rootMargin:'340px' });
    observer.observe(lane);
  } else preload();

  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    start(event.pointerId);
  });
  button.addEventListener('pointerup', event => release(event.pointerId));
  button.addEventListener('lostpointercapture', event => {
    if (event.pointerId === source && !quickTap) reset();
  });
  button.addEventListener('contextmenu', event => event.preventDefault());
  button.addEventListener('keydown', event => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat) start(event.key);
  });
  button.addEventListener('keyup', event => release(event.key));
  button.addEventListener('click', event => {
    if (event.detail === 0 && source === null) {
      start('tap');
      release('tap');
    }
  });
  button.addEventListener('blur', () => { if (source !== null) reset(); });
  window.addEventListener('blur', reset);
  hint.hidden = false;
  button.hidden = false;
}

root.classList.add('js');
find('.tools').hidden = false;
motion.hidden = false;
setupStory();
setupPractice();
refreshView();
