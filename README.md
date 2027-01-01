# Shree Shakti Masale website

A plain website. Upload these to any host: `index.html`, `script.js`, `_headers`, `robots.txt`, `sitemap.xml`, `assets`, `fonts`, `3d`, and the five masala folders (`haldi-powder`, `degi-mirchi-powder`, `dhaniya-powder`, `garam-masala`, `chaat-masala`).
The other files (`src`, `package.json`, `README.md`) are for editing only. The print artwork (`originals`) is kept off GitHub.

It has to run from a web address or a local server. Opened by double-click, it shows pictures instead of live 3D.

## Change things
- Order and call number (72919 26565): `PHONE` at the top of `script.js`, plus the `tel:` and `wa.me` links in `index.html`.
- Round WhatsApp button (also 72919 26565, same as orders and calls): the `id="wab"` link near the end of `index.html`.
- Products: the names are in `script.js` (used in the WhatsApp message) and in `index.html` (what people read).
- Colours: the `[data-w=...]` lines near the top of `index.html`, one per product.
- Garam Masala and Chaat Masala packs are planned designs. When the final packs are ready, replace `3d/garam.webp`, `3d/garam-back.webp`, `3d/chat.webp`, `3d/chat-back.webp` and the matching pictures in `assets`, then remove the "New. Pack design in progress." lines in `index.html` and the `blend` wording in `script.js`.
- Pack pictures in `assets`: `-s` shows without 3D, `-f` shows in the product boxes on phones and tablets, `-t` is the small one.
- Google search (SEO): `src/seo.py` makes the five masala pages, `sitemap.xml`, `robots.txt`, the questions and the business details in `index.html`. Edit it, then run `python src/seo.py`. Do not edit the masala pages by hand.
- Google Search Console: keep `googlece1c15e943bf1506.html` and the `google-site-verification` line in `index.html`, or Google stops showing the reports.
- Web address: the live site is https://shreeshaktimasale.in/ (`BASE` at the top of `src/seo.py`). www leads to it through a Cloudflare redirect rule.

## After any change
Raise the number in `script.js?v=4` (in `index.html`) and `scene.js?v=4` (in `script.js`). Otherwise returning visitors may keep the old copy.

## Change the 3D
Edit `src/scene.js`, then run `npm install` once and `npm run build`.

The garam and chaat masala spices are made by `python src/spices.py` (needs numpy and scipy). On phones and tablets the 3D layer stops at the end of the story, so the product boxes scroll without any drawing.
