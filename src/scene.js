// Live 3D for Shree Shakti Masale. Build: see README.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Points, BufferGeometry, BufferAttribute,
  MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, TextureLoader, SRGBColorSpace, NeutralToneMapping, Color,
  DirectionalLight, PMREMGenerator, BoxGeometry, PlaneGeometry, CanvasTexture, Object3D, Vector3, RepeatWrapping,
  BackSide, DoubleSide, Fog, HemisphereLight, Matrix4, Quaternion, Euler,
} from 'three';

const PR = [
  { id: 'turmeric', powder: ['#f2a100', '#c86a00'], grain: ['#ffc21f', '#d97a00'], kinds: ['turmericA', 'turmericB'], n: 13, size: .86, rough: .78 },
  { id: 'chilli', powder: ['#d3200f', '#8e0d08'], grain: ['#ff5a2a', '#c21a0c'], kinds: ['chilliA', 'chilliB'], n: 22, size: .84, rough: .3 },
  { id: 'coriander', powder: ['#a8793a', '#6d4a1c'], grain: ['#d9a860', '#8f6429'], kinds: ['seed', 'seed'], n: 110, size: .23, rough: .7 },
  { id: 'garam', powder: ['#7d4320', '#45210f'], grain: ['#b0662f', '#5a2a12'], kinds: ['anise', 'cinnamon', 'cardamom', 'clove'], n: 26, size: .82, rough: .5 }, // these two shapes files come from src/spices.py
  { id: 'chat', powder: ['#b98d78', '#85604f'], grain: ['#dcb6a0', '#9c7461'], kinds: ['mint', 'mango', 'salt', 'cumin'], n: 30, size: .92, rough: .52 },
];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const hal = (i, b) => { let f = 1, r = 0; for (; i; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const $ = s => document.querySelector(s);
const url = f => new URL(f, import.meta.url).href;

async function models(name) {
  const z = await (await fetch(url(name + '.bin'))).arrayBuffer(), m = new Uint8Array(z, 0, 2);
  const b = m[0] === 31 && m[1] === 139 ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z; // some hosts unzip it for us
  const hl = new Uint32Array(b, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), B = new Uint8Array(b, 4 + hl), out = {};
  const un = (o, n, k, two, T) => {
    const a = new T(n * k);
    for (let c = 0; c < k; c++) { let v = 0; for (let i = 0; i < n; i++) { v += two ? B[o + i] | B[o + n + i] << 8 : B[o + i]; a[i * k + c] = v; } o += two ? 2 * n : n; }
    return a;
  };
  for (const k in head) {
    const h = head[k], g = new BufferGeometry(), p = un(h.p, h.n, 3, 1, Int16Array), f = new Float32Array(p.length);
    for (let i = 0; i < f.length; i++) f[i] = p[i] / 32767 * h.s;
    g.setAttribute('position', new BufferAttribute(f, 3));
    g.setAttribute('normal', new BufferAttribute(un(h.m, h.n, 3, 0, Int8Array), 3, true));
    if (h.k !== undefined) { const c = un(h.k, h.n, 3, 0, Uint8Array), l = new Uint8Array(c.length); for (let i = 0; i < c.length; i++) l[i] = Math.round((c[i] / 255) ** 2 * 255); g.setAttribute('color', new BufferAttribute(l, 3, true)); }
    if (h.u !== undefined) { const u = un(h.u, h.n, 2, 1, Uint16Array), w = new Float32Array(u.length); for (let i = 0; i < w.length; i++) w[i] = u[i] / 65535 * h.us; g.setAttribute('uv', new BufferAttribute(w, 2)); }
    g.setIndex(new BufferAttribute(un(h.i, h.c, 1, 1, Uint16Array), 1));
    out[k] = g;
  }
  return out;
}

export async function start(state) {
  const lite = innerWidth < 760 || matchMedia('(pointer:coarse)').matches, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mk = n => performance.mark('3d-' + n); mk('start');
  const canvas = $('#gl');
  // phones and tablets: the browser itself pins the 3D layer to the story and scrolls it away, and the product cards use pictures of the same packs.
  // Nothing there follows the finger through code, so nothing can trail behind.
  const pin = lite && document.createElement('div');
  if (lite) { pin.id = 'pin'; canvas.before(pin); pin.append(canvas); document.documentElement.classList.add('lite'); }
  const R = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio, lite ? 1.6 : 1.75);
  R.toneMapping = NeutralToneMapping; R.toneMappingExposure = 1.02;
  const S = new Scene(), FOV = 26, cam = new PerspectiveCamera(FOV, 1, .5, 80), CZ = 5 / Math.tan(FOV * Math.PI / 360);
  cam.position.z = CZ; S.fog = new Fog('#1f0508', CZ - .5, CZ + 11); // far spices sink into the background colour

  // studio light: three soft boxes baked into a small environment map
  { const e = new Scene(), box = new BoxGeometry(), add = (c, i, p, s) => { const m = new Mesh(box, new MeshBasicMaterial({ color: new Color(c).multiplyScalar(i) })); m.position.set(...p); m.scale.set(...s); e.add(m); };
    const room = new Mesh(box, new MeshBasicMaterial({ color: new Color('#fff4e2').multiplyScalar(.2), side: BackSide })); room.scale.setScalar(20); e.add(room);
    add('#ffffff', 7, [0, 8, 1], [9, .2, 6]); add('#fff6e8', 6, [-8, 1.5, 4], [.2, 7, 3.4]); add('#ffe2b0', 3.4, [8, 0, 3], [.2, 6, 2]); add('#3a1d10', 1, [0, -9, 0], [16, .2, 16]);
    const g = new PMREMGenerator(R); S.environment = g.fromScene(e, .035).texture; g.dispose(); }
  S.add(new HemisphereLight('#fff6ea', '#7a4a34', 1.25));
  const sun = new DirectionalLight('#fff3dc', 1.7); sun.position.set(-4, 9, 9); S.add(sun);

  mk('studio');
  const TL = new TextureLoader(), tex = (f, srgb) => TL.loadAsync(url(f)).then(t => { if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; });
  const act = state.i;
  // only what the opening screen shows; the bowl, back label and other spices follow once the pack is live
  const [G, S0, crimp, f0] = await Promise.all([models('pouch'), models(PR[act].id), tex('crimp.png'), tex(PR[act].id + '.webp', 1)]);
  mk('files'); const none = new BufferGeometry();

  // ---- packs
  const reveal = PR.map(() => ({ value: 1 }));
  const packMat = (i, back) => {
    const m = new MeshStandardMaterial({ roughness: .46, metalness: 0, normalMap: crimp, side: DoubleSide, envMapIntensity: .82, fog: false });
    m.normalScale.set(.9, .9);
    m.onBeforeCompile = s => {
      s.uniforms.uR = reveal[i]; s.uniforms.uE = { value: new Color(PR[i].grain[0]) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vQ;uniform float uR;uniform vec3 uE;
float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float zz=.0045*(abs(fract(vQ.x*44.)-.5)*2.);if(vQ.y<zz||vQ.y>1.-zz)discard;
float dq=vQ.y*.72+(n2(vQ*vec2(9.,11.))*.6+n2(vQ*48.)*.4)*.28;if(dq>uR*1.02)discard;`)
        .replace('#include <opaque_fragment>', `float ed=uR<.999?smoothstep(.075,0.,uR*1.02-dq):0.;outgoingLight=mix(outgoingLight,uE*(.75+.5*h2(floor(vQ*300.))),ed);
#include <opaque_fragment>`);
    };
    return m;
  };
  const packs = PR.map((p, i) => {
    const g = new Group(), f = new Mesh(G.pouchF, packMat(i)), b = new Mesh(G.pouchB, packMat(i, 1)); g.add(f, b); g.visible = false; S.add(g);
    return { g, f, b, spin: 0, vs: 0, hop: 0, y: 0, ready: false };
  });
  const dress = (i, f, b) => { const k = packs[i]; k.f.material.map = f; k.b.material.map = b; k.f.material.needsUpdate = k.b.material.needsUpdate = true; k.ready = true; };
  dress(act, f0, f0); packs[act].p = Promise.resolve(); // the real back label comes in below

  // ---- whole spices
  const kindGeo = {}, M = new Matrix4(), Q = new Quaternion(), E = new Euler(), V = new Vector3(), SC = new Vector3(), O = new Object3D();
  const spice = PR.map((p, i) => {
    const N = Math.round(p.n * (lite ? .6 : 1)), mat = new MeshStandardMaterial({ vertexColors: true, roughness: p.rough, envMapIntensity: 1.05 }); if (i === 2) mat.color.set('#ecd3a4');
    const ms = p.kinds.map((k, j) => { const m = new InstancedMesh(none, mat, Math.ceil(N / p.kinds.length)); m.frustumCulled = false; m.count = 0; S.add(m); return m; });
    return { p, N, ms, w: 0, items: [], ready: false };
  });
  const fill = (i, g) => { spice[i].ms.forEach((m, j) => { m.geometry = g[PR[i].kinds[j]]; }); spice[i].ready = true; };
  fill(act, S0);

  // ---- brass mortar and pestle
  const metal = new MeshStandardMaterial({ color: '#cf9650', metalness: 1, roughness: .27, normalMap: crimp, side: DoubleSide, envMapIntensity: 1.25 }); let bowl = false; metal.normalScale.set(.55, .55);
  const plain = new MeshStandardMaterial({ color: '#d6a05a', metalness: 1, roughness: .2, envMapIntensity: 1.3 });
  const mortar = new Group(), pestle = new Mesh(none, plain), pot = new Mesh(none, metal); mortar.add(pot); S.add(mortar, pestle);
  const loadBowl = async () => { const [g, t] = await Promise.all([models('bowl'), tex('brass.webp')]); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(3, 2.1); metal.normalMap = t; pot.geometry = g.mortar; pestle.geometry = g.pestle; R.initTexture(t); bowl = true; dirty = true; };
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(20,4,0,.62)'); g.addColorStop(.55, 'rgba(20,4,0,.28)'); g.addColorStop(1, 'rgba(20,4,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const sh = new Mesh(new PlaneGeometry(3.3, 3.3), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, dithering: true })); sh.rotation.x = -Math.PI / 2; sh.position.y = .004; mortar.add(sh); }
  // powder heap inside the bowl
  const heapG = new BufferGeometry(); {
    const r = lite ? 44 : 72, n = lite ? 120 : 190, p = [], c = [], ix = [], rnd = Math.random;
    for (let a = 0; a <= r; a++) for (let b = 0; b < n; b++) {
      const u = a / r, t = b / n * 6.2832, lump = Math.sin(t * 2 + 1) * .03 * u + Math.sin(t * 5 + u * 3) * .012 * u, q = a ? .62 + .5 * rnd() + (rnd() < .06 ? .35 : 0) : 1;
      p.push(Math.cos(t) * u * .84, .56 * (1.02 - Math.sqrt(u * u + .035)) + lump + (a ? (rnd() - .5) * .017 : 0), Math.sin(t) * u * .84); c.push(q, q, q);
    }
    for (let a = 0; a < r; a++) for (let b = 0; b < n; b++) { const d = (b + 1) % n, A = a * n + b, B = a * n + d; ix.push(A, B, A + n, B, B + n, A + n); }
    heapG.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); heapG.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); heapG.setIndex(ix); heapG.computeVertexNormals();
  }
  const heap = new Mesh(heapG, new MeshStandardMaterial({ roughness: 1, vertexColors: true, side: DoubleSide, envMapIntensity: .3 })); mortar.add(heap);

  // ---- ground powder: every grain is moved on the graphics card
  const NP = lite ? 7000 : 24000, sd = new Float32Array(NP * 4), tg = new Float32Array(NP * 3), pp = G.pouchF.attributes.position;
  for (let i = 0; i < NP; i++) { for (let k = 0; k < 4; k++) sd[i * 4 + k] = Math.random(); const j = Math.floor(Math.random() * pp.count); tg.set([pp.getX(j) + (Math.random() - .5) * .02, pp.getY(j) + (Math.random() - .5) * .02, pp.getZ(j) * (Math.random() < .8 ? 1 : -1)], i * 3); }
  const pg = new BufferGeometry(); pg.setAttribute('position', new BufferAttribute(tg, 3)); pg.setAttribute('sd', new BufferAttribute(sd, 4));
  const U = { uB: { value: 0 }, uRise: { value: 0 }, uFade: { value: 1 }, uT: { value: 0 }, uMouth: { value: new Vector3() }, uS: { value: 1 }, uP: { value: new Matrix4() }, uC: { value: new Vector3() }, uA: { value: new Color() }, uD: { value: new Color() }, uPx: { value: 1 } };
  const dust = new Points(pg, new ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 sd;uniform float uB,uRise,uFade,uT,uS,uPx;uniform vec3 uMouth,uC;uniform mat4 uP;varying float vA,vT;varying float vL;
void main(){vec3 p=uMouth;float a=0.;float big=step(.955,sd.w);
 float k=floor(sd.x*4.),ph=uB-(k+.36)-sd.y*.05;
 if(ph>0.&&ph<1.15&&uRise<=0.){float an=sd.z*6.2832,v=pow(fract(sd.w*37.),1.7),sp=(.12+.62*sd.y)*(.45+v);vec3 d=vec3(cos(an)*sp,.25+2.1*v*(1.15-.5*sd.y),sin(an)*sp);float e=1.-exp(-ph*2.6);p+=d*e*uS*1.05;p.y-=ph*ph*uS*1.15*(1.-big*.8);a=1.-smoothstep(.3,1.05,ph+.25*sd.y);}
 if(uRise>0.){float r=clamp(uRise*1.8-sd.y*.8,0.,1.);float arm=floor(sd.z*3.),an=(arm+(fract(sd.z*3.)-.5)*(.22+.5*sd.x*sd.x))*2.0944+r*8.5;float rad=uS*(.16+.86*smoothstep(0.,.75,r)*(1.-.35*r))*mix(.72,1.12,sd.x);
  vec3 v=vec3(uMouth.x+cos(an)*rad,mix(uMouth.y-.35*uS,uC.y+1.9+(fract(sd.w*53.)-.5)*.7,pow(r,.8)),sin(an)*rad);v.x=mix(v.x,uC.x+cos(an)*rad,r);
  vec3 t=(uP*vec4(position,1.)).xyz;p=mix(v,t,smoothstep(.55,.98,r));a=smoothstep(.02,.1,r)*uFade*(1.-big*smoothstep(.25,.6,r));}
 vA=a*mix(1.,.05,big);vT=fract(sd.w*91.);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=a<.004?vec4(9.,9.,9.,1.):projectionMatrix*m;vL=big;
 gl_PointSize=uPx*mix(.011+.022*pow(fract(sd.y*17.),3.),.6,big)*uS/-m.z;}`,
    fragmentShader: `uniform vec3 uA,uD;varying float vA,vT,vL;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float sh=mix(.72+.5*max(0.,-q.y*.7-q.x*.45),1.1,vL);
 gl_FragColor=vec4(mix(uD,uA,vT)*sh,vA*mix(smoothstep(1.,.55,r),(1.-r)*(1.-r),vL));
#include <colorspace_fragment>
}` })); dust.frustumCulled = false; S.add(dust);

  // ---- layout: 3D objects follow HTML boxes, so every screen size works
  let W = 1, H = 1, u = 1, ct = 0; // ct: how far the 3D layer has scrolled away with the page
  const els = { hero: $('#a-hero'), pack: $('#a-pack'), mortar: $('#a-mortar'), story: $('#story'), say: $('.say'), film: $('#film'), cols: [...document.querySelectorAll('.film .pose')], cards: [...document.querySelectorAll('.film article')], order: $('#after') };
  const at = e => { const r = e.getBoundingClientRect(); return { x: (r.left + r.width / 2 - W / 2) * u, y: (H / 2 - r.top + ct - r.height / 2) * u, h: r.height * u, w: r.width * u, top: r.top, bottom: r.bottom, left: r.left, right: r.right, H: r.height }; };
  function scatter() {
    const keep = [...document.querySelectorAll('.say,.act,.cho,.hero nav>*')].map(e => e.getBoundingClientRect()), a = els.hero.getBoundingClientRect(), sy = scrollY, asp = W / H;
    spice.forEach((sp, pi) => {
      sp.items = []; let t = 1;
      for (let i = 0; i < sp.N; i++) {
        let x, y, z, sx, syy, n = 0;
        do { x = hal(t, 2) * 2 - 1; y = hal(t, 3) * 2 - 1; z = mix(-5, 4.6, hal(t, 5)); t++; n++; sx = (x + 1) / 2 * W; syy = (1 - y) / 2 * H;
          var m = (z + 9) / 14 * H * (pi === 2 ? .05 : .105), inText = keep.some(s => sx > s.left - m && sx < s.right + m && syy > s.top + sy - m && syy < s.bottom + sy + m), inPack = sx > a.left + a.width * .1 && sx < a.right - a.width * .1 && syy > a.top + sy && syy < a.bottom + sy;
        } while (n < 140 && (inText || (inPack && z > -1.5) || syy < 24));
        const k = (CZ - z) / CZ, r = q => { const v = Math.sin((i + 1) * 127.1 + q * 311.7 + pi * 74.7) * 43758.5453; return v - Math.floor(v); }, g = sp.p.size * (pi === 2 ? .7 + r(1) * .8 : .85 + r(1) * .45) * (asp < .8 ? .68 : 1);
        sp.items.push({ x: x * 5 * asp * k, y: y * 5 * k, z, g, rx: r(2) * 6.28, ry: r(3) * 6.28, rz: r(4) * 6.28, wx: (r(5) - .5) * .7, wy: (r(6) - .5) * .8, ph: r(7) * 6.28, q: hal(i + 1, 2), an: i * 2.4, k: hal(i + 1, 3), p: 1 + z * .07 });
      }
    });
  }
  const pinTo = () => { pin.style.height = els.story.offsetTop + els.story.offsetHeight + H - $('.stick').offsetHeight + 'px'; };
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; u = 10 / H; if (pin) pinTo(); cam.aspect = W / H; cam.updateProjectionMatrix(); R.setPixelRatio(dpr); R.setSize(W, H, false); U.uPx.value = H * dpr / (2 * Math.tan(FOV * Math.PI / 360)); scatter(); dirty = true;
  }

  // ---- interaction
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }; let drag = null, dirty = true;
  if (!lite) addEventListener('pointermove', e => { ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / H * 2 - 1; }, { passive: true });
  els.hero.addEventListener('pointerdown', e => { drag = { x: e.clientX }; els.hero.setPointerCapture(e.pointerId); });
  els.hero.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; drag.x = e.clientX; const k = packs[cur]; k.spin += d * .011; k.vs = d * .011 * 60; k.held = 1; });
  for (const n of ['pointerup', 'pointercancel']) els.hero.addEventListener(n, () => { drag = null; packs[cur].held = 0; });

  let cur = act, sw = 1, from = act;
  const loadPack = i => packs[i].p || (packs[i].p = Promise.all([tex(PR[i].id + '.webp', 1), tex(PR[i].id + '-back.webp', 1), models(PR[i].id)]).then(([f, b, g]) => { fill(i, g); dress(i, f, b); R.initTexture(f); dirty = true; }));
  state.on('pick', async i => { await loadPack(i); if (i === cur || i !== state.i) return; from = cur; cur = i; sw = 0; packs[i].spin = 0; });
  state.on('add', i => { packs[i].hop = 1; if (pin && !still) els.cols[i].animate([{ transform: 'none' }, { transform: 'translateY(-16px) rotate(-2.5deg)', offset: .4 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); });

  const FC = new Color(); let lost = false, P = 0, ps = 0, last = performance.now(), acc = 0, cnt = 0, slow = 0, probe = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    if (document.hidden || lost) return;
    if (pin) ct = canvas.getBoundingClientRect().top;
    const F = at(els.film), off = pin ? ct < -H : F.bottom < -40; if (off && !dirty) { if (canvas.style.visibility !== 'hidden') canvas.style.visibility = 'hidden'; return; } if (canvas.style.visibility) canvas.style.visibility = '';
    // lower the resolution only if drawing itself is slow (a 30 fps cap such as Low Power Mode is not a reason)
    acc += dt; if (++cnt === 50) { probe = acc / cnt > .021 && dpr > 1; acc = cnt = 0; }
    dirty = false; S.fog.color.lerp(FC.set(getComputedStyle(document.body).getPropertyValue('--hi')), .08);
    const a = at(els.hero), st = els.story.getBoundingClientRect(), pk = at(els.pack), mo = at(els.mortar);
    P = cl(-st.top / (st.height - H)); ps = still ? P : ps + (P - ps) * (1 - Math.exp(-dt * 11));
    const gone = cl(1 - st.top / H), ease = 1 - Math.exp(-dt * 6);
    ptr.sx += (ptr.x - ptr.sx) * ease; ptr.sy += (ptr.y - ptr.sy) * ease;
    cam.position.set(ptr.sx * .55, -ptr.sy * .35, CZ); cam.lookAt(ptr.sx * .12, -ptr.sy * .08, 0);
    sw = still ? 1 : Math.min(1, sw + dt / .95);

    // packs
    const swE = sw < .5 ? 4 * sw ** 3 : 1 - (-2 * sw + 2) ** 3 / 2, landF = pin ? 0 : ss(.95, .28, F.top / H), born = ss(.74, .9, ps);
    packs.forEach((k, i) => {
      const main = i === cur, wasMain = i === from && sw < 1; let on = false, x = 0, y = 0, h = 0, ry = 0, rx = 0, rz = 0;
      k.vs *= Math.exp(-dt * 3); if (!k.held) { k.spin += k.vs * dt; const n = Math.round(k.spin / 6.2832) * 6.2832; k.spin += (n - k.spin) * (1 - Math.exp(-dt * 1.6)); }
      k.hop = Math.max(0, k.hop - dt * 1.7);
      if (ps < .5) { // hero
        const vis = main ? sw >= .5 || from === cur : wasMain && sw < .5;
        if (vis && k.ready && a.bottom > -200) { on = true; x = a.x; y = a.y + (still ? 0 : Math.sin(t * 1.1) * .07); h = a.h; ry = -.32 + ptr.sx * .3 + k.spin + (sw < 1 ? swE * 6.2832 : 0); rx = .05 + ptr.sy * .12; rz = .045 + (still ? 0 : Math.sin(t * .8) * .012); reveal[i].value = 1; }
      } else {
        const c = at(els.cols[i]), land = i < 3 || pin ? landF : ss(.95, .28, els.cards[i].getBoundingClientRect().top / H), cyc = still ? 0 : Math.sin(t * 1.1 + i * 1.3) * .045;
        if (main) { on = born > .001; x = mix(pk.x, c.x, land); y = mix(pk.y, c.y, land) + cyc; h = mix(pk.h, c.h, land); ry = mix(-.35 + (1 - born) * 1.5, 0, Math.max(land, 0)) + (1 - land) * ptr.sx * .25 + Math.sin(land * Math.PI) * .9; reveal[i].value = born; }
        else { on = !pin && k.ready && c.top < H + 300; x = c.x; y = c.y - (1 - land) * 3 + cyc; h = c.h; ry = (1 - land) * 1.6 * (i % 3 - 1 || .6); reveal[i].value = 1; }
        const hov = cl(1 - Math.abs(ptr.sx * W / 2 * u - x) / (c.w * .55)) * land; ry += hov * (ptr.sx * W / 2 * u - x) / c.w * 1.1; rx = .03 + hov * .06;
        y += Math.sin(k.hop * Math.PI) * .5; ry += (1 - Math.cos(k.hop * Math.PI)) * 0 + (k.hop > 0 ? (1 - k.hop) ** 2 * 6.2832 : 0);
        if (land > .02 && !k.ready) loadPack(i);
      }
      k.g.visible = on; if (!on) return;
      k.g.position.set(x, y, main && ps < .5 ? .4 : 0); k.g.scale.setScalar(h / 1.225); k.g.rotation.set(rx, ry, rz);
    });

    // mortar and pestle
    const g = ps * 1, msc = mo.h / 1.45, sink = ss(.66, .82, g), show = bowl && gone > .02 && g < .84;
    const hit = cl((g - .30) / .28) * 4, inHit = g > .30 && g < .58, ph = hit % 1, lift = still ? .5 : !inHit ? 1 : ph < .36 ? 1 - (ph / .36) ** 2 : Math.sin((ph - .36) / .64 * Math.PI / 2);
    const thud = inHit && ph >= .36 && ph < .6 ? Math.exp(-(ph - .36) * 26) * .06 : 0;
    mortar.visible = show; mortar.position.set(mo.x, mo.y - mo.h / 2 - sink * 9 - thud * msc, 0); mortar.scale.setScalar(msc); mortar.rotation.set(.2, .4 + g * .5, 0);
    const inn = ss(.2, .3, g) * (1 - ss(.58, .66, g)), out = 1 - inn, tall = W < H; pestle.visible = show && inn > .001; // tall screens: the pestle leaves to the right, because the text sits above the bowl
    pestle.position.set(mo.x + msc * (.10 + .16 * Math.sin(Math.floor(hit) * 2.1)) + (tall ? out * (W * u / 2 - mo.x + msc * .7) : 0), mortar.position.y + msc * (.62 + lift * .95 + out * (tall ? .8 : 6)), msc * .15); pestle.scale.setScalar(msc); pestle.rotation.set(.16, g * 3, -.13 + .06 * Math.sin(Math.floor(hit) * 1.7) - (tall ? out * .25 : 0));
    const hp = ss(.02, .8, cl(hit / 4)) * (1 - ss(.6, .76, g)); heap.visible = hp > .01; heap.position.y = .84 + hp * .4; heap.scale.set(1, .25 + hp * .75, 1); heap.material.color.set(PR[cur].powder[0]).multiplyScalar(cur === 1 ? .42 : .6);

    // whole spices
    const gather = ss(.42, 1, gone + ps * 2.2);
    spice.forEach((sp, pi) => {
      const goal = pi === cur && sp.ready ? 1 : 0; sp.w = still ? goal : mix(sp.w, goal, 1 - Math.exp(-dt * (goal ? 4.2 : 7))); const live = sp.w > .012 && g < .62; const c = sp.ms.map(() => 0);
      if (live) sp.items.forEach((o, i) => {
        const e = cl(gather * 1.5 - o.q * .5), ee = e * e * (3 - 2 * e), fall = cl((g - .10 - o.k * .11) / .085), ff = fall * fall, crush = ss(o.q * .74, o.q * .74 + .22, hit / 4 * 1.02), tt = still ? 0 : t;
        let x = o.x * (1 + (1 - sp.w) * .7), y = o.y + scrollY * u * o.p + Math.sin(tt * .7 + o.ph) * .16, z = o.z;
        const R1 = msc * (.35 + o.k * .8), ay = mortar.position.y + msc * (2.15 + o.q * 1.5), an = o.an + tt * .25 * (1 - fall);
        x = mix(x, mo.x + Math.cos(an) * R1, ee); y = mix(y, ay, ee); z = mix(z, Math.sin(an) * R1, ee);
        const rr = msc * .52 * Math.sqrt(o.k); x = mix(x, mo.x + Math.cos(o.an) * rr, ff); y = mix(y, mortar.position.y + msc * (.78 + o.q * (pi === 2 ? .3 : .55) - crush * .2), ff); z = mix(z, Math.sin(o.an) * rr, ff);
        const s = o.g * mix(1, msc * (pi === 2 ? .4 : .60), ee) * sp.w * (1 - crush), j = i % sp.ms.length;
        if (s < .004) return; const spd = 1 - fall;
        E.set(o.rx + tt * o.wx * spd + ptr.sy * .3, o.ry + tt * o.wy * spd + ptr.sx * .4 + fall * 2, o.rz + thud * 6 * Math.sin(i)); Q.setFromEuler(E); M.compose(V.set(x, y, z), Q, SC.setScalar(s)); sp.ms[j].setMatrixAt(c[j]++, M);
      });
      sp.ms.forEach((m, j) => { m.count = c[j]; m.visible = c[j] > 0; m.instanceMatrix.needsUpdate = true; });
    });

    // powder
    const rise = cl((g - .59) / .32); U.uB.value = still ? 0 : hit; U.uRise.value = still ? 0 : rise; U.uFade.value = 1 - ss(.85, .92, g); dust.visible = (g > .3 && g < .975) && !still;
    U.uMouth.value.set(mo.x, mo.y - mo.h / 2 + msc * 1.12, 0); U.uS.value = msc; U.uT.value = t; U.uC.value.set(pk.x, pk.y, 0); U.uA.value.set(PR[cur].grain[0]); U.uD.value.set(PR[cur].grain[1]);
    O.position.set(pk.x, pk.y, 0); O.rotation.set(0, -.35 + (1 - born) * 1.5, 0); O.scale.setScalar(pk.h / 1.225); O.updateMatrix(); U.uP.value.copy(O.matrix);
    const c0 = performance.now(); R.render(S, cam);
    if (probe) { probe = false; const g = R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); slow = performance.now() - c0 > 13 ? slow + 1 : 0; if (slow > 1) { dpr = Math.max(1, dpr * .8); slow = 0; size(); } }
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; document.documentElement.classList.remove('gl'); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; dirty = true; document.documentElement.classList.add('gl'); });
  addEventListener('resize', size); size(); if (pin && window.ResizeObserver) new ResizeObserver(pinTo).observe($('.hero'));
  mk('built');
  await R.compileAsync(S, cam); mk('compiled');
  requestAnimationFrame(n => { last = n; frame(n); mk('frame1'); requestAnimationFrame(() => { mk('ready'); document.documentElement.classList.add('gl'); }); });
  window.__scene = { R, get dpr() { return dpr; }, get ps() { return ps; } };
  if (pin) els.cols.forEach((c, i) => { const m = c.querySelector('img'), n = new Image(); n.src = `assets/pack-${PR[i].id}-f.webp`; n.decode().then(() => { m.src = n.src; }, () => {}); });
  await loadBowl(); mk('bowl');
  const back = await tex(PR[act].id + '-back.webp', 1); packs[act].b.material.map = back; R.initTexture(back); dirty = true;
  for (let i = 0; i < PR.length; i++) await loadPack(i);
  mk('all');
}
