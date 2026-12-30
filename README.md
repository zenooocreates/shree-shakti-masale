# Shree Shakti Masale website

A plain website. Upload these to any host: `index.html`, `script.js`, `assets`, `fonts`, `3d`.
The other files (`src`, `package.json`, `README.md`) are for editing only. The print artwork (`originals`) is kept off GitHub.

It has to run from a web address or a local server. Opened by double-click, it shows pictures instead of live 3D.

## Change things
- Order and call number (72919 26565): `PHONE` at the top of `script.js`, plus the `tel:` and `wa.me` links in `index.html`.
- Round WhatsApp button (99997 64625): the `id="wab"` link near the end of `index.html`.
- Products: the names are in `script.js` (used in the WhatsApp message) and in `index.html` (what people read).
- Colours: the three `[data-w=...]` lines near the top of `index.html`.
- Web address: `https://zenooocreates.github.io/shree-shakti-masale/` is written in the `og:` and `canonical` lines and the business details at the top of `index.html`. Change it there if the site gets its own domain.

## After any change
Raise the number in `script.js?v=3` (in `index.html`) and `scene.js?v=3` (in `script.js`). Otherwise returning visitors may keep the old copy.

## Change the 3D
Edit `src/scene.js`, then run `npm install` once and `npm run build`.
