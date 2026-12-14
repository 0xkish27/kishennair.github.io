/* The site is a film: a fixed full-screen layer of real Kuala Lumpur footage behind everything.
   Each section of the page names the shot it wants (data-film) and the layer crossfades to it as you scroll.
   The game uses the same layer: while a journey is open, that journey's footage plays, dimmed, behind it.
   It also runs the gate at the start: the crimson wax seal over a candle flame, held until it breaks. */
import { reduce } from './lib/util.js';
import { sfx } from './ui/fx.js';
import { haptic, requestMotion } from './ui/motion.js';
import { startAmbience, swell } from './ui/ambience.js';
import { onBurst } from './three/fog.js';

// clip name → where to keep in frame when the screen is narrower than the footage (portrait phones)
const CLIPS = { gate: '62% 50%', hero: '58% 50%', lantern: '30% 50%', echo: '55% 50%', starfall: '44% 50%', feast: '50% 50%', city: '40% 50%' };
const BASE = import.meta.env.BASE_URL + 'media/';

let layer, vids = {}, current = null, appMode = false, scrollScene = 'hero', scrollDim = 0;

function make(name){
  const v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.preload = name === 'gate' || name === 'hero' ? 'auto' : 'metadata';
  v.poster = BASE + name + '.jpg'; v.src = BASE + name + (v.canPlayType('video/mp4; codecs="avc1.640028"') ? '.mp4' : '.webm');
  v.style.objectPosition = CLIPS[name];
  v.className = 'film-clip'; v.dataset.clip = name;
  layer.querySelector('.film-clips').appendChild(v); vids[name] = v; return v;
}

/* show a clip: crossfade, restart its slow drift, pause the rest once hidden */
export function show(name, dim = 0){
  if (!layer || !CLIPS[name]) return;
  layer.style.setProperty('--dim', dim);
  if (current === name) return;
  const v = vids[name] || make(name);
  v.classList.remove('drift'); void v.offsetWidth; v.classList.add('drift');
  const p = v.play(); if (p && p.catch) p.catch(() => {});
  v.classList.add('on');
  const prev = current; current = name;
  if (prev && vids[prev]){ vids[prev].classList.remove('on'); const pv = vids[prev]; setTimeout(() => { if (current !== prev) pv.pause(); }, 1400); }
}

/* while a journey is open its footage plays behind the game, dimmed */
export function filmForJourney(id){ appMode = true; show(id, .72); }
export function filmForPage(){ appMode = false; show(scrollScene, scrollDim); }

function watchScenes(){
  const scenes = [...document.querySelectorAll('[data-film]')];
  const pick = () => {
    if (appMode || document.documentElement.classList.contains('gated')) return;
    const mid = innerHeight * .5; let best = scenes[0];
    for (const s of scenes){ const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid){ best = s; break; } }
    scrollScene = best.dataset.film; scrollDim = +(best.dataset.dim || 0);
    show(scrollScene, scrollDim);
  };
  addEventListener('scroll', pick, { passive: true }); addEventListener('resize', pick); pick();
  return pick;
}

/* the gate: hold the seal; it cracks, trembles, then splits and the film begins */
function gate(onOpen){
  const g = document.getElementById('gate'), seal = document.getElementById('gateSeal');
  let entered = false; try { entered = sessionStorage.getItem('arc-entered') === '1'; } catch (e) {}
  if (!g || entered){ g?.remove(); onOpen(); return; }
  document.documentElement.classList.add('gated'); scrollTo(0, 0); show('gate', .1);
  let p = 0, holding = false, raf = 0, last = 0, done = false, tick = 0;
  const open = () => {
    if (done) return; done = true; holding = false;
    seal.classList.add('broken'); seal.style.setProperty('--p', 1); g.classList.add('opening');
    sfx('crack'); haptic('crack'); requestMotion(); startAmbience('landing'); setTimeout(() => swell(2), 400);
    layer.classList.add('flash'); setTimeout(() => layer.classList.remove('flash'), 900);
    try { sessionStorage.setItem('arc-entered', '1'); } catch (e) {}
    setTimeout(() => { document.documentElement.classList.remove('gated'); g.classList.add('gone'); onOpen(); setTimeout(() => g.remove(), 1400); }, reduce ? 0 : 1100);
  };
  const step = t => {
    const dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t;
    p = holding ? Math.min(1, p + dt / .9) : Math.max(0, p - dt * 2);
    seal.style.setProperty('--p', p.toFixed(3)); g.style.setProperty('--hold', p.toFixed(3));
    seal.classList.toggle('holding', holding && p > 0);
    if (holding && t - tick > Math.max(70, 170 - p * 110)){ tick = t; haptic('tick'); }
    if (p >= 1) return open();
    if (holding || p > 0) raf = requestAnimationFrame(step); else { raf = 0; last = 0; }
  };
  const down = e => { if (done) return; e.preventDefault(); holding = true; if (!raf){ last = 0; raf = requestAnimationFrame(step); } };
  const up = () => { holding = false; };
  seal.addEventListener('pointerdown', down);
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  seal.addEventListener('contextmenu', e => e.preventDefault());
  seal.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); open(); } });
  document.getElementById('gateEnter')?.addEventListener('click', open);
}

export function initFilm(){
  layer = document.createElement('div'); layer.id = 'film'; layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<div class="film-clips"></div><div class="film-shade"></div><div class="film-grain"></div>';
  document.body.prepend(layer);
  // a solve or a broken seal makes the picture breathe
  onBurst(s => { layer.classList.remove('pulse'); void layer.offsetWidth; layer.classList.add('pulse'); });
  // keep playback alive on phones that pause muted video when the tab is hidden
  document.addEventListener('visibilitychange', () => { if (!document.hidden && current) vids[current]?.play().catch(() => {}); });
  let pick = null;
  gate(() => { pick = pick || watchScenes(); pick(); });
}
