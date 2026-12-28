# manjuladube.com

Everything the site says about you is in `profile.json`. Edit that file and commit; Netlify rebuilds the site.

- Dates look like `2025-08`. Use `null` as the `end` of a current role.
- List the newest role first. Links must start with `https://`.
- To preview on your computer, run `node build.mjs` and open `dist/index.html`. There is nothing to install.

After a LinkedIn change, update `profile.json` to match. LinkedIn does not offer automatic syncing for personal profiles.

Photos are in `images/`. To swap one, replace the file or change its `src` and `alt` in `profile.json`.

The mascot is Mira. Change what she says under `mascot` in `profile.json`; the click sounds are in `site.js`.

The banner is `images/banner.jpg` with the train and click areas drawn on top in `train.svg`. Each community in `profile.json` has a `links` list.

The menu is a train line. Its stops are listed under `stops` in `profile.json`, and each stop's `id` matches a section in `build.mjs`.

The page title, the main address and the preview shown when someone shares the site come from `site` in `profile.json`. The tab icon is `favicon.svg`.
