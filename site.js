{
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const load = k => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
  const save = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch {} };
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  // Buttons for motion and sound. Each choice is remembered in the visitor's browser.
  let still = load('still'), muted = load('muted');
  const label = (id, icon, words) => { $(id).children[0].textContent = icon; $(id).children[1].textContent = words; };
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
  const say = text => {
    clearTimeout(hideTimer);
    clearTimeout(talkTimer);
    bubble.hidden = false;
    bubble.textContent = text;
    pet.classList.add('talk');
    chatter(text);
    talkTimer = setTimeout(() => pet.classList.remove('talk'), 1100);
    hideTimer = setTimeout(hush, 8000);
    hop();
  };

  // The banner. A train shuttles between the Gateway of India and Berlin, and each part of the photo answers a click.
  const spots = JSON.parse(pet.dataset.spots), art = document.querySelector('.play'), rail = $('rail'), lamp = art.querySelector('.lamp');
  const cars = [...art.querySelectorAll('.car')], end = rail.getTotalLength(), gap = 94;
  const size = matchMedia('(max-width:720px)').matches ? 1.7 : 1.3, length = gap * size * (cars.length - 1);
  const stops = { mumbai: 460, berlin: 1560 + length };
  let head = 1000, way = 1, boost = 1, wait = 0, last = 0, seen = true;
  const place = () => {
    const at = s => rail.getPointAtLength(Math.max(0, Math.min(end, s)));
    cars.forEach((car, i) => {
      const s = head - i * gap * size, p = at(s), a = at(s - 30), b = at(s + 30);
      car.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 57.3).toFixed(1)}) scale(${size})`);
    });
    const front = at(way > 0 ? head + 46 * size : head - length - 46 * size);
    lamp.setAttribute('cx', front.x);
    lamp.setAttribute('cy', front.y - 14 * size);
  };
  const travel = to => {
    way = to === 'berlin' ? 1 : -1;
    boost = 2.6;
    wait = 0;
    // Without motion, the train is simply shown at that end of the line.
    if (still || calm.matches) head = way > 0 ? 1480 : 500 + length;
    place();
  };
  const run = now => {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (seen && !still && !calm.matches) {
      if (wait > 0) wait -= dt;
      else {
        head += way * 95 * boost * dt;
        boost += (1 - boost) * dt * .25;
        if (way > 0 ? head > stops.berlin : head < stops.mumbai) { way = -way; boost = 1; wait = 1.5; }
        place();
      }
    }
    requestAnimationFrame(run);
  };
  place();
  requestAnimationFrame(run);
  new IntersectionObserver(list => { seen = list.at(-1).isIntersecting; }).observe(art);

  const moving = () => !still && !calm.matches;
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
    if (spot === 'train') { toot(); boost = 3; hop(); }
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
    if (button === pet) return say(lines[next++ % lines.length]);
    if (button?.dataset.trip) { travel(button.dataset.trip); say(spots[button.dataset.trip]); toot(); return; }
    if (button) {
      const line = sections[(button.getAttribute('href') || '').slice(1)];
      if (line) say(line); else { click(); hop(); }
      return;
    }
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
