/* the landing page: the flight's chapters, card decks, collection, leaderboard and Keys */
import { $, esc, store, reduce } from './lib/util.js';
import { em } from './data/emblems.js';
import { J } from './data/journeys.js';
import { DECKS } from './data/cards.js';
import { S } from './game/state.js';
import { stopCard, legCard, cardHTML, loadColl, scoreOf, standings } from './game/collection.js';
import { openApp } from './game/shell.js';
import { toast, sfx, burstAt, armReveals } from './ui/fx.js';
import { fogBurst, phase, illum } from './three/fog.js';
import { initTonight, omenTonight } from './game/nightly.js';
import { startAmbience, swell } from './ui/ambience.js';
import { haptic, requestMotion } from './ui/motion.js';
import { soundBtn } from './game/shell.js';


export function renderArcana(){
  $('#fan').innerHTML=[stopCard('lantern',0,170,'hoverflip',''),stopCard('starfall',4,170,'hoverflip','rare'),legCard('lantern',190,'hoverflip'),stopCard('feast',1,170,'hoverflip','rare'),stopCard('echo',3,170,'hoverflip','')].join('');
  const o=loadColl();
  const tiers=[['Common',19,o.c.length,'One for every stop on every journey. Earned the moment you finish a stop.'],['Rare',19,o.r.length,'The same card in holographic foil. Play the stop with no hints and no wrong answers.'],['Legendary',4,o.l.length,'One per journey: The Lamplighter, The Wishing Star, The Hungry Spirit and The City\'s Song. Play every stop of a journey clean.'],['Secret',5,o.x.length,'Hidden cards for unusual nights. Nobody is told how to earn them, but here is one hint: the Night Owl starts late.']];
  $('#tiers').innerHTML=tiers.map(([n,t,h,d])=>`<div class="tier"><span class="sc">${n.toLowerCase()}</span><span class="cnt">${t}</span><p>${d}</p></div>`).join('');
  const have=o.c.length+o.r.length+o.l.length+o.x.length;
  $('#mycoll').innerHTML=`<div><span class="lbl">Your collection on this device</span><div style="font-family:var(--f-display);font-size:1.5rem">${have} of 47 cards · ${scoreOf(o).toLocaleString('en-US')} season points</div></div><div class="bar"><i style="width:${Math.max(2,have/47*100)}%"></i></div><button class="btn btn-gold" type="button" data-open="lantern" style="padding:10px 20px">${have?'Keep collecting':'Start collecting'}</button>`;
}
export function renderBoard(){ setTimeout(()=>armReveals(),0);
  const {rows}=standings(); const shown=rows.slice(0,10); const you=rows.find(r=>r.you);
  if(you && !shown.includes(you)) shown.push(you);
  $('#board').innerHTML=`<div class="bh"><span class="sc">season i · standings</span><span class="small">Closes 31 Jan 2027 · sample players</span></div>`+
    shown.map(r=>{const k=rows.indexOf(r)+1; return `<div class="brow ${k<=3?'top g'+k:''} ${r.you?'you':''}"><span class="rk">${k}</span><span class="nm">${esc(r.n)}${r.you?' (you)':''}<small>${r.c} cards${k===1?' · the Obsidian Key':k===2?' · the Silver Key':k===3?' · the Bronze Key':''}</small></span><span style="font-family:var(--f-display);font-size:1.15rem">${r.p.toLocaleString('en-US')}</span></div>`}).join('')+
    (you?'':`<div class="brow"><span class="rk">·</span><span class="nm">You two<small>Finish any journey to enter the season</small></span><button class="txt-btn" type="button" data-open="starfall">Play</button></div>`);
}
const NFC='<svg class="nfc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 7a7 7 0 0 1 0 10M11.5 4.5a11 11 0 0 1 0 15M4.5 9.5a3.5 3.5 0 0 1 0 5"/></svg>';
export function renderKeys(){
  const K=[['obsidian','The Obsidian Key','First place','I of III',['A lifetime pass. Every journey, every season, free for you and your partner.','Opens The Midnight Door: a secret journey released once a season that only Key holders can play, ending at a real sealed box hidden somewhere in KL.','Write the riddle. Your riddle goes into next season\'s journey, signed with your names.','Tap it on any phone to open your couple scrapbook.','Your names carved into the Hall of Keepers on the site, for good.']],
    ['silver','The Silver Key','Second place','II of III',['A full year of journeys, free for you and your partner.','Opens The Midnight Door for one season.','Tap it on any phone to open your couple scrapbook.','Your names in the Hall of Keepers.']],
    ['bronze','The Bronze Key','Third place','III of III',['Six free journeys to use any time.','Play every new journey a week before anyone else.','Tap it on any phone to open your couple scrapbook.','Your names in the Hall of Keepers.']]];
  $('#keys').innerHTML=K.map(([cls,n,place,num,perks])=>`<div class="key"><div class="metal ${cls}" data-tilt><div class="mt"><span>arcanum</span>${NFC}</div><div><div class="mn">${n}</div></div><div class="mb"><span>Season I · ${place}</span><span>${num}</span></div></div><h3>${n}</h3><ul>${perks.map(x=>`<li><span>${x}</span></li>`).join('')}</ul></div>`).join('');
  document.querySelectorAll('[data-tilt]').forEach(el=>{
    el.addEventListener('pointermove',e=>{ if(reduce) return; const r=el.getBoundingClientRect(); const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height; el.style.transform=`perspective(800px) rotateY(${(x-.5)*18}deg) rotateX(${(.5-y)*14}deg)`; el.style.setProperty('--mx',x*100+'%'); el.style.setProperty('--my',y*100+'%'); });
    el.addEventListener('pointerleave',()=>{ el.style.transform=''; });
  });
}
export function renderDecks(){
  if(!$('#deckList')) return;
  $('#deckList').innerHTML = DECKS.map(([k,n,d]) => `
    <div class="deck ${S.deck===k?'chosen':''}">
      <div class="pair">${cardHTML(k,J.lantern.name,J.lantern.stops[0],'1 of 5',190,'hoverflip')}</div>
      <h3>${n}</h3><p>${d}</p>
      <button class="btn btn-ghost pick" type="button" data-deckpick="${k}">${S.deck===k?'Chosen deck':'Use this deck'}</button>
    </div>`).join('');
}

/* the film's scenes: an opening line over KL turning from day to night, then one full-screen scene per journey */
const ORDER=['lantern','echo','starfall','feast'];
function renderScenes(){
  const host=$('#scenes'); if(!host) return;
  host.innerHTML=`
    <section class="scene scene-hero" data-film="hero" data-dim=".3" id="journeys-top">
      <div class="scene-in">
        <p class="sc">kuala lumpur · any hour, any day</p>
        <h1>Some doors <em>only open together.</em></h1>
        <p class="lede">An escape adventure across the city's real landmarks. Riddles, locks and hidden doors, played on your phone. Made for couples, open to everyone.</p>
        <a class="scene-next" href="#journeys"><i></i>Four journeys</a>
      </div>
    </section>
    <div id="journeys">`+ORDER.map((id,i)=>{ const j=J[id]; return `
    <section class="scene scene-journey" data-film="${id}" data-dim="${id==='feast'?.28:.16}" id="j-${id}" style="--c:${j.hc}">
      <div class="scene-in">
        <p class="sc">${esc(j.tag)}</p>
        <h2>${esc(j.name)}</h2>
        <p class="scene-blurb">${esc(j.blurb)}</p>
        <p class="scene-meta">${j.walk} walk · ${j.time} · spend ${esc(j.spend.charAt(0).toLowerCase()+j.spend.slice(1))}</p>
        <div class="scene-act"><button class="btn btn-gold" type="button" data-open="${id}">Begin · RM ${j.ticket}</button><span class="small">${i+1<ORDER.length?'Scroll for the next journey':'Keep scrolling for today\'s riddle and the season'}</span></div>
      </div>
    </section>`; }).join('')+`
    </div>`;
}

/* a small fixed switcher that jumps to any journey, and arrow keys that step between them */
function initSwitcher(){
  const bar=document.createElement('nav'); bar.id='journeyBar'; bar.setAttribute('aria-label','Journeys');
  bar.innerHTML=ORDER.map(id=>`<button type="button" data-go="${id}" style="--c:${J[id].hc}"><i></i>${J[id].name.replace(/^The /,'').split(' ')[0]}</button>`).join('');
  document.body.appendChild(bar);
  const go=id=>{ const el=$('#j-'+id); if(el) el.scrollIntoView({behavior:reduce?'auto':'smooth'}); };
  bar.addEventListener('click',e=>{ const b=e.target.closest('[data-go]'); if(b) go(b.dataset.go); });
  const sync=()=>{ const top=$('#journeys-top'), j=$('#journeys'); if(!j) return;
    const r=j.getBoundingClientRect(), inside=r.top<innerHeight*.6&&r.bottom>innerHeight*.4;
    bar.classList.toggle('on',inside&&!document.documentElement.classList.contains('gated'));
    const mid=innerHeight/2; let now=null; ORDER.forEach(id=>{ const s=$('#j-'+id).getBoundingClientRect(); if(s.top<=mid&&s.bottom>mid) now=id; });
    bar.querySelectorAll('button').forEach(b=>b.classList.toggle('now',b.dataset.go===now)); };
  addEventListener('scroll',sync,{passive:true}); setInterval(sync,600); sync();
  addEventListener('keydown',e=>{ if(document.body.classList.contains('app-open')||!bar.classList.contains('on')||e.target.closest('input,textarea')) return;
    const now=bar.querySelector('.now'); const i=now?ORDER.indexOf(now.dataset.go):-1;
    if((e.key==='ArrowDown'||e.key==='PageDown')&&i<ORDER.length-1){ e.preventDefault(); go(ORDER[i+1]); }
    if((e.key==='ArrowUp'||e.key==='PageUp')&&i>0){ e.preventDefault(); go(ORDER[i-1]); } });
}

export function setDiveHook(){}   // the 3D portal dive is gone; kept so older imports still resolve
const enter=id=>openApp(id);

export function initLanding(){
  renderScenes(); initSwitcher();
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting) e.target.classList.add('in'); }),{threshold:.35});
  document.querySelectorAll('.scene').forEach(s=>io.observe(s));
  $('#navSound').outerHTML = soundBtn();
  const on=$('#omenName'); if(on) on.textContent=omenTonight().name;
  initTonight((gain,streak,miss)=>{
    if(miss){ sfx('bad'); haptic('bad'); toast('Not quite. The riddle waits.'); return; }
    sfx('ok'); haptic('win'); fogBurst(); startAmbience('landing'); swell(2); burstAt($('#tonight .nightly'),70,220);
    toast(`Solved · +${gain} season points · ${streak} ${streak===1?'day':'days'} in a row`); renderArcana(); renderBoard();
  });
  renderDecks(); renderArcana(); renderBoard(); renderKeys();
  document.addEventListener('click', e => {
    const dp = e.target.closest('[data-deckpick]');
    if (dp){ S.deck = dp.dataset.deckpick; store.set('arc-deck',S.deck); renderDecks(); renderArcana(); toast('Deck chosen: '+DECKS.find(d=>d[0]===S.deck)[1]); return; }
    const tc = e.target.closest('.tcard');
    if (tc) tc.classList.toggle('flip');
    const op = e.target.closest('[data-open]');
    if (op && !op.closest('#app')){ requestMotion(); startAmbience('landing'); enter(op.dataset.open); }
  });
  const mp=document.getElementById('moonpct'); if(mp) mp.textContent=illum<.04?'new, the darkest night':illum>.96?'full and bright':`${Math.round(illum*100)}% lit and ${phase<.5?'waxing':'waning'}`;
}
