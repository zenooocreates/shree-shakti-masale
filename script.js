// Change the phone number or the products here.
const PHONE = '917291926565';
const items = [
  { id: 'turmeric', name: 'Haldi', hi: 'हल्दी', en: 'Turmeric powder', raw: 'turmeric', use: 'For dal, sabzi, marinades and haldi doodh.' },
  { id: 'chilli', name: 'Degi Mirchi', hi: 'देगी मिर्ची', en: 'Chilli powder', raw: 'chilli', use: 'For red colour with mild heat in curries, paneer and tandoori.' },
  { id: 'coriander', name: 'Dhaniya', hi: 'धनिया', en: 'Coriander powder', raw: 'coriander', use: 'For gravies, sabzi, kofta and paratha stuffing.' },
  { id: 'garam', name: 'Garam Masala', hi: 'गरम मसाला', en: 'Blended spices', blend: true, use: 'For chole, rajma and biryani.' },
  { id: 'chat', name: 'Chaat Masala', hi: 'चाट मसाला', en: 'Blended spices', blend: true, use: 'For chaat, fruit, salad and raita.' },
];
const qty = Object.fromEntries(items.map(i => [i.id, 0]));
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const subs = {}, state = { i: 1, on: (k, f) => { (subs[k] = subs[k] || []).push(f); } }, emit = (k, v) => (subs[k] || []).forEach(f => f(v));
const cap = s => s[0].toUpperCase() + s.slice(1);


// ---- choosing a masala repaints the whole page
function pick(i, el) {
  if (i === state.i) return;
  state.i = i; const p = items[i], bg = $('bg'), w = document.createElement('i'), r = el.getBoundingClientRect();
  document.querySelectorAll('[data-pick]').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  w.dataset.w = p.id; bg.append(w);
  const c = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
  const done = () => { document.body.dataset.w = p.id; };
  if (!w.animate) { bg.dataset.w = p.id; w.remove(); } else w.animate({ clipPath: [`circle(0 at ${c})`, `circle(150vmax at ${c})`] }, { duration: calm ? 1 : 800, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => { bg.dataset.w = p.id; w.remove(); };
  setTimeout(done, calm ? 0 : 230);
  $('ghost').textContent = p.hi; $('ghost').className = `ghost ${p.blend ? 'sm xs' : p.hi.length > 7 ? 'sm' : ''}`;
  $('s1').textContent = p.blend ? 'A blend of spices' : `Only ${p.raw} goes in`;
  $('s1p').textContent = p.blend ? 'The full list will be on the final pack.' : `${cap(p.raw)} is the only thing on this pack's ingredients line.`;
  $('s2p').textContent = p.blend ? 'Ground fine and mixed together.' : 'No artificial colours. No artificial preservatives.';
  $('s3p').textContent = p.blend ? 'This pack design is still being finished.' : 'Best before 12 months from the date of manufacture.';
  $('poster').src = `assets/pack-${p.id}-s.webp`; $('poster').alt = `Shree Shakti ${(p.blend ? p.name : p.en).toLowerCase()} pack`;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(w).getPropertyValue('--bg');
  emit('pick', i);
}

// ---- story captions follow the scroll
const steps = [...document.querySelectorAll('.step')], story = $('story');
let tick = 0;
function onScroll() {
  tick = 0; const r = story.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))), near = r.top < innerHeight * .35;
  const k = !near ? -1 : p < .3 ? 0 : p < .6 ? 1 : 2;
  steps.forEach((s, i) => s.classList.toggle('on', i === k)); $('prog').style.transform = `scaleX(${p})`;
}
addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(onScroll); }, { passive: true }); onScroll();

// ---- order
let orderSeen = false, topSeen = true;
function update() {
  const chosen = items.filter(i => qty[i.id]), total = chosen.reduce((n, i) => n + qty[i.id], 0), name = $('name').value.trim(), area = $('area').value.trim();
  const text = [
    'Namaste Shree Shakti Masale,',
    chosen.length ? 'I would like to order:\n' + chosen.map(i => `• ${i.name} (${i.en}): ${qty[i.id]} ${qty[i.id] > 1 ? 'packs' : 'pack'}`).join('\n') : 'I would like to know about your masale.',
    [name && `Name: ${name}`, area && `Area: ${area}`].filter(Boolean).join('\n'),
    'Please share the price, pack sizes and delivery details.',
  ].filter(Boolean).join('\n\n');
  $('msg').textContent = text; $('send').href = `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
  document.querySelectorAll('[data-q]').forEach(o => { o.textContent = qty[o.dataset.q]; });
  document.querySelectorAll('[data-d="-1"]').forEach(b => { b.disabled = !qty[b.dataset.id]; });
  $('bar').textContent = ''; $('bar').append(`${total} ${total === 1 ? 'pack' : 'packs'}`, Object.assign(document.createElement('span'), { textContent: 'Review order' }));
  $('bar').hidden = !total || orderSeen || topSeen;
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-pick]'); if (c) return pick(+c.dataset.pick, c);
  const b = e.target.closest('[data-d]'); if (!b) return;
  qty[b.dataset.id] = Math.min(99, Math.max(0, qty[b.dataset.id] + Number(b.dataset.d)));
  if (b.dataset.d > 0) emit('add', items.findIndex(i => i.id === b.dataset.id));
  update();
});
$('form').addEventListener('input', update);
$('form').addEventListener('submit', e => { e.preventDefault(); $('send').focus(); });
if (window.IntersectionObserver) new IntersectionObserver(([e]) => { orderSeen = e.isIntersecting || e.boundingClientRect.top < 0; update(); }, { threshold: .15 }).observe($('order'));
if (window.IntersectionObserver) new IntersectionObserver(([e]) => { topSeen = e.isIntersecting; update(); }, { threshold: .4 }).observe($('top')); else topSeen = false;
update();

// ---- the page is complete without 3D; 3D loads only after everything else has painted
const can = 'DecompressionStream' in window && !(navigator.connection || {}).saveData && (navigator.deviceMemory || 4) > 1 && document.createElement('canvas').getContext('webgl2');
const flat = () => document.documentElement.classList.add('no3d');
if (can) { const go = () => { const id = items[state.i].id; [['pouch.bin', 'fetch'], [id + '.bin', 'fetch'], [id + '.webp', 'image'], ['crimp.png', 'image']].forEach(([f, as]) => document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as, crossOrigin: 'anonymous', href: '3d/' + f }))); return import('./3d/scene.js?v=4').then(m => m.start(state)).catch(e => { console.warn('3D is off:', e); flat(); }); }; /* a page that took over 6 s to load is on a very slow line: keep the pictures */ const next = () => performance.now() < 6000 ? setTimeout(go, 30) : flat(); document.readyState === 'complete' ? next() : addEventListener('load', next); } else flat();
