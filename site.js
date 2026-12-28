{
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const load = k => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
  const save = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch {} };
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  // Buttons for motion and sound. Each choice is remembered in the visitor's browser.
  let still = load('still'), muted = load('muted');
  const label = (id, icon, words) => { $(id).children[0].textContent = icon; $(id).children[1].textContent = words; document.querySelector(`[data-for=${id}]`).textContent = words; };
  const show = () => {
    root.classList.toggle('still', still);
    label('motion', still ? '►' : '❚❚', still ? 'Play motion' : 'Pause motion');
    label('sound', muted ? '✕' : '♫', muted ? 'Turn sounds on' : 'Mute sounds');
  };
  show();

  // Sounds are made in the browser, so there are no audio files to load.
  let audio;
  const note = (freq, at = 0, length = .12, type = 'triangle', volume = .12, slide = 1) => {
    if (muted) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume();
      const t = audio.currentTime + at, osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
      gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + .01);
      gain.gain.exponentialRampToValueAtTime(.0001, t + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + length + .02);
    } catch {}
  };
  const scale = [392, 440, 523, 587, 659, 784];
  const click = () => { note(523, 0, .09); note(784, .07, .13); };
  const pluck = i => note(scale[i % scale.length], 0, .3, 'sine', .16);
  const toot = () => [[0, .35], [.45, .8]].forEach(([at, len]) => { note(147, at, len, 'sawtooth', .06); note(185, at, len, 'sawtooth', .05); });
  const chatter = text => {
    const n = Math.min(9, Math.ceil(text.length / 7));
    for (let i = 0; i < n; i++) note(210 + Math.random() * 130, i * .1, .09, 'sawtooth', .05, 1.25);
  };

  // The mascot.
  const pet = $('mascot'), bubble = $('bubble'), lines = JSON.parse(pet.dataset.lines), sections = JSON.parse(pet.dataset.sections);
  let next = 0, hideTimer, talkTimer;
  const hop = () => { pet.classList.remove('hop'); void pet.offsetWidth; pet.classList.add('hop'); };
  const hush = () => { bubble.hidden = true; pet.classList.remove('talk'); };
  const say = (text, seconds = 8) => {
    clearTimeout(hideTimer);
    clearTimeout(talkTimer);
    bubble.hidden = false;
    bubble.textContent = text;
    pet.classList.add('talk');
    chatter(text);
    talkTimer = setTimeout(() => pet.classList.remove('talk'), 1100);
    hideTimer = setTimeout(hush, seconds * 1000);
    hop();
  };

  // The train line. Six stops lie between the Gateway of India and Berlin, and each stop opens a section of the page.
  const moving = () => !still && !calm.matches;
  const main = $('main'), stops = JSON.parse(main.dataset.stops), nav = document.querySelector('.line');
  const sectionsAt = stops.map(s => [...main.querySelectorAll(`#${s.id},[data-stop="${s.id}"]`)]);
  const spots = JSON.parse(pet.dataset.spots), art = document.querySelector('.play'), sign = document.querySelector('.sign');
  const rail = $('rail'), lamp = art.querySelector('.lamp'), cars = [...art.querySelectorAll('.car')], end = rail.getTotalLength();
  const size = matchMedia('(max-width:720px)').matches ? 1.7 : 1.3, gap = 94 * size, length = gap * (cars.length - 1);
  const at = s => rail.getPointAtLength(Math.max(0, Math.min(end, s)));
  // How far along the rail the front carriage is when the train waits at each stop.
  const halts = stops.map((_, i) => {
    const x = 1050 + i * 650 / (stops.length - 1);
    let s = 0;
    while (s < end && at(s).x < x) s += 4;
    return s + length / 2;
  });
  let halt = 0, head = halts[0], way = 1, trip = null, rest = 4, last = 0, seen = true;
  const place = () => {
    cars.forEach((car, i) => {
      const s = head - i * gap, p = at(s), a = at(s - 30), b = at(s + 30);
      car.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 57.3).toFixed(1)}) scale(${size})`);
    });
    const front = at(way > 0 ? head + 46 * size : head - length - 46 * size), middle = at(head - length / 2);
    lamp.setAttribute('cx', front.x);
    lamp.setAttribute('cy', front.y - 14 * size);
    sign.style.left = `${middle.x / 23.56}%`;
    sign.style.top = `${(middle.y - 37 * size) / 11.7}%`;
  };
  const board = () => {
    sign.href = `#${stops[halt].id}`;
    sign.children[0].textContent = stops[halt].label;
    sign.children[1].textContent = stops[halt].teaser;
    sign.classList.remove('away');
  };
  // Rides to a stop, then calls done. Without motion, the train is simply there.
  const ride = (to, seconds, done) => {
    way = to === halt ? way : Math.sign(to - halt);
    halt = to;
    if (!moving() || !seen) { trip = null; head = halts[to]; place(); board(); done?.(); return; }
    if (Math.abs(head - halts[to]) > 2) sign.classList.add('away');
    trip = { from: head, to: halts[to], time: 0, seconds, done };
  };
  const run = now => {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (trip && (!moving() || !seen)) { const { to, done } = trip; trip = null; head = to; place(); board(); done?.(); }
    if (trip) {
      trip.time = Math.min(1, trip.time + dt / trip.seconds);
      const t = trip.time;
      head = trip.from + (trip.to - trip.from) * t * t * (3 - 2 * t);
      place();
      if (t === 1) { const { done } = trip; trip = null; rest = 3.2; board(); done?.(); }
    } else if (seen && moving() && !document.hidden && !sign.matches(':hover') && (rest -= dt) <= 0) {
      if (halt + way < 0 || halt + way >= stops.length) way = -way;
      ride(halt + way, 2.2);
    }
    requestAnimationFrame(run);
  };
  place();
  requestAnimationFrame(run);
  new IntersectionObserver(list => { seen = list.at(-1).isIntersecting; }).observe(art);

  // On smaller screens the mascot steps aside while a section is behind her, so she never covers text.
  const behind = new Set();
  const band = new IntersectionObserver(list => {
    for (const e of list) e.isIntersecting && e.intersectionRect.height > 0 ? behind.add(e.target) : behind.delete(e.target);
    root.classList.toggle('reading', behind.size > 0);
  }, { rootMargin: '-86% 0px 0px 0px', threshold: [0, .01, .1] });
  main.querySelectorAll('section').forEach(s => band.observe(s));

  let open = 0, all = load('all');
  const mark = i => {
    nav.style.setProperty('--i', i);
    nav.querySelectorAll('a').forEach((a, n) => n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const a = nav.querySelectorAll('a')[i];
    nav.scrollTo({ left: a.parentNode.offsetLeft + a.offsetWidth / 2 - nav.clientWidth / 2 });
  };
  const reveal = i => {
    open = i;
    root.classList.toggle('all', all);
    root.classList.toggle('at-contact', stops[i].id === 'contact');
    // "until-found" keeps closed sections findable with the browser's own search.
    sectionsAt.forEach((list, n) => list.forEach(s => all || n === i ? s.removeAttribute('hidden') : s.setAttribute('hidden', 'until-found')));
    const after = stops[(i + 1) % stops.length], button = document.querySelector('.next');
    button.href = `#${all ? stops[0].id : after.id}`;
    button.children[1].textContent = all ? 'Back to the first stop' : `Next stop: ${after.label}`;
    $('all').textContent = all ? 'Show one section at a time' : 'Show all sections';
    mark(i);
  };
  const arrive = (i, push) => {
    reveal(i);
    if (push && location.hash !== `#${stops[i].id}`) history.pushState(null, '', `#${stops[i].id}`);
    const target = $(stops[i].id);
    scrollTo({ top: target.getBoundingClientRect().top + scrollY - nav.offsetHeight + 1 });
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    if (!all) for (const s of sectionsAt[i]) { s.classList.remove('arrive'); void s.offsetWidth; s.classList.add('arrive'); }
  };
  const visit = i => {
    [659, 523].forEach((f, n) => note(f, n * .22, .5, 'sine', .12));
    mark(i);
    const line = sections[stops[i].id];
    ride(i, .5 + .12 * Math.abs(i - halt), () => { arrive(i, true); if (line && matchMedia('(min-width:1301px)').matches) say(line, 4); else hush(); });
  };
  const fromHash = () => stops.findIndex(s => `#${s.id}` === location.hash);
  history.scrollRestoration = 'manual';
  root.classList.add('js');
  reveal(Math.max(0, fromHash()));
  if (fromHash() > -1) { ride(open, 0); arrive(open); }
  addEventListener('popstate', () => { const i = fromHash(); if (i > -1) arrive(i); else { reveal(0); scrollTo({ top: 0 }); } });
  main.addEventListener('beforematch', e => { const i = sectionsAt.findIndex(l => l.some(s => s.contains(e.target))); if (i > -1) reveal(i); });
  addEventListener('scroll', () => {
    if (!all) return;
    let i = 0;
    stops.forEach((s, n) => { if ($(s.id).getBoundingClientRect().top < innerHeight * .4) i = n; });
    if (scrollY + innerHeight > root.scrollHeight - 4) i = stops.length - 1;
    if (i !== open) { open = i; mark(i); }
  }, { passive: true });

  const ripple = e => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(art.getScreenCTM().inverse());
    for (let i = 0; i < 3; i++) {
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      for (const [k, v] of Object.entries({ cx: p.x, cy: p.y, rx: 110, ry: 24, fill: 'none', stroke: '#ffe2b0', 'stroke-width': 4 })) ring.setAttribute(k, v);
      ring.style.cssText = 'transform-box:fill-box;transform-origin:center;pointer-events:none';
      art.append(ring);
      ring.animate([{ transform: 'scale(.05)', opacity: .9 }, { transform: 'scale(1)', opacity: 0 }], { duration: 1500, delay: i * 260, easing: 'ease-out', fill: 'both' }).onfinish = () => ring.remove();
    }
  };
  const play = e => {
    const spot = e.target.closest('[data-spot]')?.dataset.spot;
    if (spot === 'train') { toot(); hop(); if (!trip) rest = 0; }
    else if (spot === 'water') { note(620, 0, .16, 'sine', .14, .4); note(900, .13, .12, 'sine', .08, .5); if (moving()) ripple(e); hop(); }
    else if (spots[spot]) {
      say(spots[spot]);
      if (spot === 'tower') {
        [0, .18, .36].forEach(t => note(1175, t, .1, 'sine', .08));
        if (moving()) art.querySelector('.beacon').animate({ opacity: [0, 1, .2, 1, 0] }, 1800);
      }
      if (spot === 'gateway') [523, 659, 784].forEach((f, i) => note(f, i * .16, .7, 'sine', .1));
    } else {
      [0, .1, .24].forEach(t => note(1900, t, .08, 'sine', .06, 1.4));
      if (moving()) document.querySelectorAll('.birds').forEach(b => b.animate({ translate: ['0 0', '12vw -9vw', '0 0'] }, { duration: 3200, easing: 'ease-in-out' }));
      hop();
    }
  };

  document.addEventListener('click', e => {
    const button = e.target.closest('a,button');
    if (button?.id === 'motion') { still = !still; save('still', still); show(); click(); return; }
    if (button?.id === 'sound') { muted = !muted; save('muted', muted); show(); click(); hop(); return; }
    if (button?.dataset.for) { $(button.dataset.for).click(); return; }
    if (button === pet) return say(lines[next++ % lines.length]);
    if (button?.id === 'all') { all = !all; save('all', all); click(); arrive(stops[open].id === 'contact' && !all ? 0 : open, true); return; }
    const stop = button ? stops.findIndex(s => button.getAttribute('href') === `#${s.id}`) : -1;
    if (stop > -1 && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); visit(stop); return; }
    if (button) { click(); hop(); return; }
    if (e.target.closest('.scene')) { play(e); return; }
    const card = e.target.closest('.community li,.photo,.jobs>li,.offers>div');
    if (card) { pluck([...card.parentNode.children].indexOf(card)); hop(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hush(); });

  const pupils = pet.querySelector('.pupils');
  document.addEventListener('pointermove', e => {
    if (still || calm.matches) return;
    const r = pet.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 3;
    const d = Math.max(60, Math.hypot(x, y));
    pupils.setAttribute('transform', `translate(${(x / d * 4).toFixed(1)} ${(y / d * 4).toFixed(1)})`);
  }, { passive: true });
}
