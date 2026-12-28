// Builds dist/index.html from profile.json. Run: node build.mjs
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const p = JSON.parse(read('profile.json'));

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const url = u => {
  if (!/^https:\/\//.test(u)) throw new Error(`Links must start with https:// (found "${u}")`);
  return esc(u);
};
const link = l => `<a href="${url(l.url)}">${esc(l.label)}</a>`;
const list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const month = ym => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) throw new Error(`Dates must look like 2025-08 (found "${ym}")`);
  return new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
};

const jobs = p.experience.map(j => `<li>
<div><p class="when">${month(j.start)} to ${j.end ? month(j.end) : 'present'}</p>${j.place ? `<p class="soft">${esc(j.place)}</p>` : ''}</div>
<div><h3>${esc(j.role)}, ${esc(j.company)}</h3>${j.points.length ? list(j.points) : ''}</div></li>`).join('\n');

const community = p.community.map(c => `<li><h3>${c.url ? link({ label: c.name, url: c.url }) : esc(c.name)}</h3>
<p class="role">${esc(c.role)}</p>${c.text ? `<p>${esc(c.text)}</p>` : ''}</li>`).join('\n');

const photo = (f, cls) => f ? `<div class="photo ${cls}"><img src="${esc(f.src)}" alt="${esc(f.alt)}" loading="lazy"></div>` : '';

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(p.name)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(p.headline)}. ${esc(p.intro)}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;700;800&display=swap">
<style>
${read('styles.css')}</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>
<header>
<div class="wrap">
<nav aria-label="Main"><a href="#about">About</a><a href="#teams">For teams</a><a href="#community">Community</a><a href="#talks">Talks</a><a href="#experience">Experience</a><a href="#contact">Contact</a><button id="motion" type="button">Pause motion</button></nav>
<div class="hero">
<div><h1>${esc(p.name)}</h1><p class="lead">${esc(p.headline)}</p></div>
<div><p>${esc(p.intro)}</p><div class="links">${p.links.map(link).join('')}</div></div>
</div>
</div>
${read('scene.svg')}</header>
<main id="main">
<section id="about"><div class="wrap about">${photo(p.photo, 'portrait')}<div><h2>About me</h2>${p.about.map(t => `<p>${esc(t)}</p>`).join('')}</div></div></section>
<section id="teams"><div class="wrap"><h2>${esc(p.services.title)}</h2><div class="offers">
${p.services.items.map(s => `<div>${photo(s.photo, 'wide')}<h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></div>`).join('\n')}
</div><div class="links">${link({ label: p.services.linkLabel, url: p.services.url })}</div></div></section>
<section id="community" class="community"><div class="wrap"><h2>Communities and conferences</h2><ul>
${community}
</ul></div></section>
<section id="talks"><div class="wrap talks"><div>${photo(p.talks.photo, 'stage')}</div><div><h2>${esc(p.talks.title)}</h2><ul>
${p.talks.items.map(t => `<li>${t.url ? link({ label: t.name, url: t.url }) : `<strong>${esc(t.name)}</strong>`}${t.event ? `<span class="soft">${esc(t.event)}</span>` : ''}</li>`).join('\n')}
</ul></div></div></section>
<section id="experience"><div class="wrap"><h2>Experience</h2><ol class="jobs">
${jobs}
</ol></div></section>
<section><div class="wrap"><div class="facts">
<div><h3>Skills</h3>${list(p.skills)}</div>
<div><h3>Certifications</h3>${list(p.certifications)}</div>
<div><h3>Education</h3><ul>${p.education.map(e => `<li>${esc(e.degree)}<br>${esc(e.school)}<br><span class="soft">${esc(e.years)}</span></li>`).join('')}</ul></div>
<div><h3>Languages</h3>${list(p.languages)}</div>
</div></div></section>
</main>
<footer id="contact"><div class="wrap"><h2>Let's talk</h2><p style="margin-top:12px">Based in ${esc(p.location)}.</p><div class="links">${p.links.map(link).join('')}</div></div></footer>
<script>
{
  const root = document.documentElement, btn = document.getElementById('motion');
  const set = still => { root.classList.toggle('still', still); btn.textContent = still ? 'Play motion' : 'Pause motion'; };
  try { set(localStorage.getItem('still') === '1'); } catch {}
  btn.addEventListener('click', () => {
    const still = !root.classList.contains('still');
    set(still);
    try { localStorage.setItem('still', still ? '1' : '0'); } catch {}
  });
}
</script>
</body>
</html>
`;

mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
cpSync(new URL('images/', import.meta.url), new URL('dist/images/', import.meta.url), { recursive: true });
writeFileSync(new URL('dist/index.html', import.meta.url), html);
console.log('Built dist/index.html');
