/* The window at the top of every game screen: real footage of the journey's place, softly framed.
   Resonance warms and brightens it; a solve makes it bloom, a mistake makes it shudder.
   Same interface as the old 3D relic (set, mount, unmount, pulse, point, resonance), so the game is unchanged. */
import { reduce } from '../lib/util.js';
import { chime } from '../ui/ambience.js';
import { haptic } from '../ui/motion.js';

const BASE = import.meta.env.BASE_URL + 'media/';
const FOCUS = { lantern: '30% 50%', echo: '55% 50%', starfall: '44% 45%', feast: '50% 45%' };

function createRelic(){
  const v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  v.className = 'relic-video';
  let host = null, kind = '', tx = 0, ty = 0;
  v.addEventListener('click', () => { chime(); haptic('tap'); flash('ok'); });
  function flash(type){
    if (!host) return;
    host.classList.remove('pulse-ok', 'pulse-bad'); void host.offsetWidth; host.classList.add(type === 'ok' ? 'pulse-ok' : 'pulse-bad');
  }
  return {
    set(k){ if (k === kind) return; kind = k; v.src = BASE + k + (v.canPlayType('video/mp4; codecs="avc1.640028"') ? '.mp4' : '.webm'); v.poster = BASE + k + '.jpg'; v.style.objectPosition = FOCUS[k] || '50% 50%'; },
    mount(container){
      if (host !== container){ host = container; host.appendChild(v); }
      const p = v.play(); if (p && p.catch) p.catch(() => {});
    },
    unmount(){ v.pause(); if (v.parentNode) v.parentNode.removeChild(v); host = null; },
    pulse(type){ flash(type); },
    point(x, y){ if (reduce) return; tx = x; ty = y; v.style.transform = `scale(1.08) translate(${(-tx * 10).toFixed(1)}px, ${(-ty * 8).toFixed(1)}px)`; },
    resonance(n){ document.documentElement.style.setProperty('--res', n); }
  };
}

export const Relic = createRelic();
