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
<p class="role">${esc(c.role)}</p>${c.text ? `<p>${esc(c.text)}</p>` : ''}${c.links ? `<p class="more">${c.links.map(l => `<a href="${url(l.url)}" aria-label="${esc(c.name)}: ${esc(l.label)}">${esc(l.label)}</a>`).join('')}</p>` : ''}</li>`).join('\n');

const photo = (f, cls) => f ? `<div class="photo ${cls}"><img src="${esc(f.src)}" alt="${esc(f.alt)}" loading="lazy"></div>` : '';

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(p.site.title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(p.headline)}. ${esc(p.intro)}">
<link rel="canonical" href="${url(p.site.url)}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#2b1758">
<meta property="og:type" content="website">
<meta property="og:url" content="${url(p.site.url)}">
<meta property="og:title" content="${esc(p.site.title)}">
<meta property="og:description" content="${esc(p.intro)}">
<meta property="og:image" content="${url(new URL(p.banner.small, p.site.url).href)}">
<meta property="og:image:alt" content="${esc(p.banner.alt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;700;800&display=swap">
<style>
${read('styles.css')}</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<nav class="line" aria-label="Main"><div class="rails"><svg class="tram" viewBox="-47 -40 94 41" aria-hidden="true"><use href="#carriage"/></svg><ol>${p.stops.map(s => `<li><a href="#${esc(s.id)}">${esc(s.label)}</a></li>`).join('')}</ol></div></nav>
<header>
<div class="wrap">
<div class="hero">
<div><h1>${esc(p.name)}</h1><p class="lead">${esc(p.headline)}</p><p>${esc(p.intro)}</p><div class="links">${p.links.map(link).join('')}</div></div>
</div>
</div>
<div class="scene"><div class="view"><img src="${esc(p.banner.src)}" srcset="${esc(p.banner.small)} 1200w, ${esc(p.banner.src)} 2356w" sizes="100vw" width="2356" height="1170" alt="${esc(p.banner.alt)}" fetchpriority="high">
<svg class="birds" viewBox="0 0 200 60" aria-hidden="true"><path d="M20 30q9-10 16 0 8-10 16 0M80 14q8-8 13 0 7-8 13 0M120 40q7-8 12 0 6-8 12 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>${read('train.svg')}<a class="sign" href="#${esc(p.stops[0].id)}" tabindex="-1" aria-hidden="true"><b>${esc(p.stops[0].label)}</b><span>${esc(p.stops[0].teaser)}</span></a></div>
<div class="tools"><button id="motion" type="button"><i aria-hidden="true">❚❚</i><b>Pause motion</b></button><button id="sound" type="button"><i aria-hidden="true">♫</i><b>Mute sounds</b></button></div></div></header>
<main id="main" data-stops="${esc(JSON.stringify(p.stops))}">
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
<section data-stop="experience"><div class="wrap"><div class="facts">
<div><h3>Skills</h3>${list(p.skills)}</div>
<div><h3>Certifications</h3>${list(p.certifications)}</div>
<div><h3>Education</h3><ul>${p.education.map(e => `<li>${esc(e.degree)}<br>${esc(e.school)}<br><span class="soft">${esc(e.years)}</span></li>`).join('')}</ul></div>
<div><h3>Languages</h3>${list(p.languages)}</div>
</div></div></section>
<div class="onward"><a class="next" href="#teams"><svg viewBox="-47 -40 94 41" aria-hidden="true"><use href="#carriage"/></svg><span></span></a><button id="all" type="button"></button></div>
</main>
<footer id="contact"><div class="wrap"><h2>Let's talk</h2><p style="margin-top:12px">Based in ${esc(p.location)}.</p><div class="links">${p.links.map(link).join('')}</div><p class="prefs"><button type="button" data-for="motion"></button><button type="button" data-for="sound"></button></p><p class="credit">Banner made from ${link(p.banner.credits[0])} and ${link(p.banner.credits[1])}. The combined image is licensed under ${link(p.banner.credits[2])}.</p></div></footer>
<div class="pet"><p id="bubble" role="status" hidden></p>
<button id="mascot" type="button" aria-label="Talk to ${esc(p.mascot.name)}, the mascot" data-lines="${esc(JSON.stringify(p.mascot.lines))}" data-spots="${esc(JSON.stringify(p.mascot.spots))}" data-sections="${esc(JSON.stringify(p.mascot.sections))}">${read('mascot.svg')}</button></div>
<script>
${read('site.js')}</script>
</body>
</html>
`;

mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
cpSync(new URL('images/', import.meta.url), new URL('dist/images/', import.meta.url), { recursive: true });
for (const f of ['sw.js', 'favicon.svg']) cpSync(new URL(f, import.meta.url), new URL(`dist/${f}`, import.meta.url));
writeFileSync(new URL('dist/index.html', import.meta.url), html);
console.log('Built dist/index.html');
