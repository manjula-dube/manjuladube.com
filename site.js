{
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const load = k => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
  const save = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch {} };
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  // Buttons for motion and sound. Each choice is remembered in the visitor's browser.
  let still = load('still'), muted = load('muted');
  const show = () => {
    root.classList.toggle('still', still);
    $('motion').textContent = still ? 'Play motion' : 'Pause motion';
    $('sound').textContent = muted ? 'Turn sounds on' : 'Mute sounds';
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

  document.addEventListener('click', e => {
    const button = e.target.closest('a,button');
    if (button?.id === 'motion') { still = !still; save('still', still); show(); click(); return; }
    if (button?.id === 'sound') { muted = !muted; save('muted', muted); show(); click(); hop(); return; }
    if (button === pet) return say(lines[next++ % lines.length]);
    if (button) {
      const line = sections[(button.getAttribute('href') || '').slice(1)];
      if (line) say(line); else { click(); hop(); }
      return;
    }
    if (e.target.closest('.scene')) { toot(); hop(); return; }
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
