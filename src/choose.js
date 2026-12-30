/* Choosing one of two or three. The picnic, the robot and the mail each ask in their own way,
 * and what happens when he touches one is the same in all of them, and the same as with the
 * letters (ask.js): the wrong one says what it is and stays, she asks again and shows him, and
 * only his first answer counts for anything.
 *
 * A game says what there is to choose from, what she says, and what happens when he has it:
 *
 *   next(used)      { key, options: [{ id, html, label, word }], before, ask, enough, intro, open }
 *                   before and ask are what she says; ask is the part he has to hear before he can answer.
 *                   intro(b => ...) is what she tells him first, one after another. open: he may answer already then
 *   seat(i, n, w)   where one stands: { x, y: its feet, w, h }
 *   named(id, job)  what a wrong one says
 *   answer(job, ok, n)   keep the score (words.js)
 *   found(b, job, how)   he has it
 *   more()          is there another one? Otherwise there are `many` of them, three
 *   set, lay, start, finale, clear, scene, tick    the rest of the picture */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import { makeAsk } from "./ask.js";
import { jiggle } from "./art.js";
import { real } from "./stage.js";

export const HOP = 620;

/* putting things on the page and moving them about */
export function hands(app, world){
  const put = (el, p) => { el.at = p; const h = p.h || p.w; el.style.left = p.x - p.w / 2 + "px"; el.style.top = p.y - h + "px"; el.style.width = p.w + "px"; el.style.height = h + "px"; el.style.setProperty("--w", p.w + "px"); return el; };
  return {
    make(tag, cls, html = "", label = ""){ const e = document.createElement(tag); if(tag === "button") e.type = "button"; e.className = cls; e.innerHTML = html; if(label) e.setAttribute("aria-label", label); world.appendChild(e); return e; },
    touch(el, f){ el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); f(e); }); return el; },
    hop(el, to, ms = HOP, high = .3){
      const from = el.at; put(el, to); if(app.reduced || !from) return V.wait(app.reduced ? 60 : 0); el.long = ms; el.fly = performance.now() + ms;      /* garden.js */
      const dx = from.x - to.x, dy = from.y - to.y, k = from.w / to.w, up = Math.max(50, Math.abs(dy) * high);
      el.style.transformOrigin = "50% 100%"; el.animate([0, .2, .4, .6, .8, 1].map(t => ({ transform: `translate(${dx * (1 - t)}px,${dy * (1 - t) - Math.sin(t * Math.PI) * up}px) scale(${k + (1 - k) * t})` })), { duration: ms, easing: "linear" });
      return V.wait(ms);
    },
    bounce: el => jiggle(el && (el.querySelector(".friend,.pic") || el), app.reduced),
    /* it is on, or in, something that jumps, and goes up and down with it: the same jump as in art.js. high: how far up that one it is */
    along(el, on, high){
      if(app.reduced || !el || !el.animate) return; const h = on.offsetHeight;
      el.animate([[0, 1, 0], [.2, .84, 0], [.5, 1.1, -.24], [.78, .88, 0], [1, 1, 0]].map(([offset, s, y]) => ({ offset, translate: `0 ${((y - (s - 1) * (high - .5)) * h).toFixed(1)}px` })), { duration: 520, easing: "ease-out" });
    },
    put      /* it stands with its feet at x, y, and is so wide */
  };
}

export function chooser(app, name, g){
  const world = app.$("#" + name), MANY = g.many || 3;
  let life = 0, phase = "", picks = [], job = null, n = 0, live = false, unanswered = 0, askT = 0, used = [], seen = "", rt = 0, raf = 0, was = 0, down = () => {}, solid = null;
  const q = makeAsk(app, V.mayStop, { fresh: () => true, helped: () => {}, answer: (k, ok, many) => { g.answer(job, ok, many); app.save(); } });
  const here = me => me === life, later = (f, ms) => { const me = life; return setTimeout(() => { if(here(me)) f(); }, ms); };
  const api = {
    world, get job(){ return job; }, get picks(){ return picks; }, get phase(){ return phase; }, get size(){ return api.w; }, w: null, helped: () => q.helped, get heard(){ return live && q.heard; } /* he may answer now */,
    alive(){ const me = life; return () => here(me); }, later,
    ...hands(app, world)
  };
  const { make, put } = api;
  const lay = () => { const W = world.clientWidth, H = world.clientHeight; seen = W + "x" + H; api.w = { W, H, wide: W > H * 1.15 }; g.lay && g.lay(api.w); };

  function clear(){
    clearTimeout(askT); q.stop(); g.clear && g.clear();
    for(const e of [...world.children]) if(!e.classList.contains("real3d")) e.remove();
    picks = []; job = null; live = false;
  }
  function begin(){ clear(); lay(); n = 0; used = []; g.start && g.start(); turn(); }

  /* ---------- what is there, and she tells him ---------- */
  async function turn(){
    const me = life; live = false; q.stop(); unanswered = 0; phase = "intro";
    const mine = job = g.next(used); used.push(job.key);
    picks = job.options.map((o, i) => { const b = make("button", "cand pick " + (o.cls || ""), o.html, o.label); b.pid = o.id; b.word = o.word || ""; b.style.animationDelay = i * 90 + "ms"; put(b, g.seat(i, job.options.length, api.w)); api.touch(b, () => tap(b)); return b; });
    g.set && g.set(job);
    await V.wait(app.reduced ? 100 : 620); if(!here(me) || job !== mine) return;
    if(job.clips){ await V.getReady(...job.clips); if(!here(me) || job !== mine) return; }
    if(job.intro) await job.intro(() => here(me) && job === mine && phase === "intro");
    if(here(me) && job === mine && phase === "intro"){ phase = "find"; soon(150); }
  }

  /* ---------- and asks ---------- */
  const soon = ms => { clearTimeout(askT); askT = later(question, ms); };
  function ready(){ live = true; q.start(job.key, true, true, picks.length); }
  async function question(){
    if(document.hidden || phase !== "find") return;
    if(V.talking()){ V.keep(); return soon(300); }
    const me = life, mine = job, still = () => here(me) && live && job === mine;
    if(live && unanswered > 1) q.helped = true;
    if(!live) ready();
    const owed = q.held(id => picks.some(b => b.pid === id));
    if(owed){ api.bounce(picks.find(b => b.pid === owed)); await V.say(...g.named(owed, job)); await V.wait(300); if(!still()) return; if(V.talking()) return soon(300); }
    if(q.helped && g.help){ if(!await g.help(job, still)) return still() && soon(1200); if(!still()) return; }
    const ok = await V.riddle(job.before || [], job.ask, q.asking(still), () => { if(still()){ g.asked && g.asked(job); if(q.helped) hint(); } }, typeof job.enough === "function" ? job.enough() : job.enough);
    if(!still()) return;
    if(!ok) return soon(1200);
    if(q.owes()) return soon(600);      /* he touched one while she was talking: whose name was that? */
    if(++unanswered < 3) soon(8000);
  }
  function hint(){
    q.helped = true; const b = picks.find(x => x.pid === job.key); if(!b) return;
    b.classList.add("hint"); api.bounce(b); setTimeout(() => b.classList.remove("hint"), 1300);
  }
  function tap(b){
    if(!picks.includes(b) || phase === "yes") return api.bounce(b);
    if(phase === "intro"){
      if(!job.open){ api.bounce(b); return S.drop(); }
      V.hush(); phase = "find"; ready(); q.asking(() => true)(); soon(1200);      /* he has read it before she has asked: that is what it is for */
    }
    if(unanswered >= 3) soon(700);
    unanswered = 0;
    const how = live ? q.tap(b.pid) : "idle";
    if(how === "right") return found(b);
    api.bounce(b);
    if(how === "told"){ V.say(...g.named(b.pid, job)); return soon(1200); }
    if(how !== "wrong"){ if(live) q.hold(b.pid); else V.quietly(g.named(b.pid, job)[0]); return S.drop(); }
    S.bonk(); V.say(...g.named(b.pid, job)); soon(1200);
  }

  /* ---------- he has it ---------- */
  async function found(b){
    const me = life; phase = "yes"; live = false; clearTimeout(askT); V.hush();      /* he knows: she needn't finish asking */
    app.mine.round++; app.save(); S.sparkle();
    for(const x of picks) if(x !== b && !job.stay){ x.classList.add("away"); setTimeout(() => x.remove(), 420); }
    b.classList.remove("pick", "hint"); b.style.animationDelay = "";
    const all = picks; picks = job.stay ? picks : [];
    await g.found(b, job, q.how, all); if(!here(me)) return;
    while(document.hidden && here(me)) await V.wait(400); if(!here(me)) return;
    if(g.more ? g.more() : ++n < MANY) return turn();
    phase = "end"; await g.finale(); if(here(me)) app.roundOver(name);
  }

  world.addEventListener("pointerdown", e => { e.preventDefault(); if(!live && phase !== "yes" && phase !== "intro") V.reactIfQuiet("tickle"); });
  app.$("#" + name + "Again").addEventListener("click", () => {
    if(phase === "find" && picks.length){ V.hush(); unanswered = 0; question(); } else if(phase === "yes" && job && !V.talking()) V.say(...(g.again ? g.again(job) : g.named(job.key, job)));
  });
  window.addEventListener("resize", () => { if(app.current !== name) return; clearTimeout(rt); rt = setTimeout(() => {
    if(app.current !== name || seen === world.clientWidth + "x" + world.clientHeight) return; lay(); if(phase !== "yes") picks.forEach((b, i) => put(b, g.seat(i, picks.length, api.w))); g.move && g.move();
  }, 220); });
  const step = t => { raf = requestAnimationFrame(step); const dt = Math.min(.05, was ? (t - was) / 1000 : 0); was = t; g.tick(dt); };
  const run = on => { cancelAnimationFrame(raf); was = 0; if(on && g.tick) raf = requestAnimationFrame(step); };

  return { api,
    enter(){ life++; app.show(name); app.wear(name, world); begin(); run(true); down(); down = real(app, name, world, solid || (solid = g.scene(api))); },
    freeze(){ V.hush(); clearTimeout(askT); },
    thaw(){ if(phase === "find"){ unanswered = 0; soon(1200); } },
    leave(){ down(); down = () => {}; run(false); life++; phase = ""; clear(); }
  };
}
