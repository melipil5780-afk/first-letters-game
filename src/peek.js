/* Who's hiding? Two of every letter, and a door in front of each.
 *
 * They stand in their doorways, "Hello!", and then, "Shhh...", the doors shut. He opens one, and
 * she says who it is. He opens another. The same letter: they have found each other, they dance,
 * their picture comes, and their doors stay open. Not the same: he sees them both for a moment,
 * the doors close by themselves, and he can try again. Nobody has to explain it.
 *
 * Until 28 December 2026 it was six doors with a letter behind each. Opening a door is a lovely
 * thing to do, but nothing made him look at who was there. To find the other one he has to look
 * at its shape, keep it in his mind and tell it from the rest, and every door he opens says its
 * name. In a study of 144 children, those of three and four who played games like this one
 * learned more letter names than those who played quizzes (docs/teaching-model.md, 6h).
 *
 * It is still the calm one. She asks him nothing, there is no sound for a wrong one and nothing is
 * counted against him, and it never moves a letter up or down: seeing that two shapes are the
 * same is not knowing what they are called. The rules are in pairs.js, the doors in doors.js.
 */

import * as V from "./voice.js";
import * as L from "./learn.js";
import * as P from "./pairs.js";
import * as S from "./sfx.js";
import { friend, jiggle, picture, suitFor, wordFor, HUES } from "./art.js";
import { real } from "./stage.js";
import { hallway, paint } from "./doors.js";
import { funny, play } from "./silly.js";

const SEE = [2700, 250];       /* how long they stand there for him to see, and a little longer for every pair */
const LOOK = 900;              /* two that are not the same: how long he still sees them, once she has said the second */
const THINK = 5000;            /* one is open: he may think this long before the other one knocks */
const AT_ONCE = 1000;          /* or it knocks straight away: the first time he plays, and when he can't find any */
const LOST = 3;                /* that is, after so many times not the same */
const BORED = 3600;            /* nothing is open: somebody knocks */

export function makePeek(app){
  const wrap = app.$("#peek"), tells = V.makeLine(), any = l => l[Math.floor(Math.random() * l.length)];
  let life = 0, phase = "", hall = null, cards = [], first = null, two = null;
  let walls = [], at = 0, turns = 0, astray = 0, helped = 0, before = [], hue = 0, extra = false;
  let knockT = 0, knocks = 0, showing = 0, back = null;

  const now = p => { phase = p; wrap.dataset.now = p; };            /* "hello", "play" or "done": on the page too, for the tests */

  /* ---------- a wall of doors ---------- */
  function build(n){
    const who = P.hiders(app.state, n, before); before = who.map(p => L.big(p[0]));
    /* They are all one colour, so that the shape is the only thing to go by. It is another colour on every wall */
    hue = any(HUES.filter(h => h !== hue));
    const next = document.createElement("div"); next.className = "hall"; next.dataset.n = who.length;
    cards = L.shuffle(who.flat()).map((ch, i) => {
      const el = document.createElement("button"), suit = app.state.sayWord ? suitFor(ch) : null, [face, edge] = paint(wrap.dataset.doors | 0, i);
      el.type = "button"; el.className = "door"; el.dataset.hue = i; el.style.setProperty("--face", face); el.style.setProperty("--edge", edge); el.setAttribute("aria-label", "A door");
      el.innerHTML = `<span class="back">${friend(ch, hue, suit)}${app.state.sayWord && !suit ? picture(wordFor(ch)) : ""}</span><span class="leaf"><span class="pane"></span><span class="knob"></span></span>`;
      const k = { ch, el, f: el.querySelector(".friend"), open: false, found: false, met: false, shown: false };
      el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); tap(k); });
      next.appendChild(el); return k;
    });
    if(hall) hall.remove();
    wrap.appendChild(hall = next); first = two = null; turns = astray = helped = 0;
  }
  function swing(k, open){
    k.open = open; k.shown = false; k.el.classList.toggle("open", open); k.el.setAttribute("aria-label", open ? "Letter " + k.ch : "A door");
    if(open) k.el.classList.remove("knock");                 /* a door shakes, a letter never does */
    else { k.el.classList.remove("told", "glad"); k.f.classList.remove("dressed"); }
  }
  /* one after another, as if they were a row of dominoes */
  const inTurn = (f, ms, me = life) => { cards.forEach((k, i) => setTimeout(() => { if(me === life) f(k, i); }, i * ms)); return V.wait(cards.length * ms); };
  const seen = () => document.hidden ? new Promise(r => { back = r; }) : null;      /* he is out of the app: it waits for him */

  /* "Hello!" ... "Shhh..." */
  async function hello(){
    const me = life, mine = ++showing, here = () => me === life && mine === showing; now("hello");
    await V.wait(app.reduced ? 100 : 420); if(!here()) return;
    await inTurn((k, i) => { if(!here()) return; swing(k, true); k.shown = true; if(i % 2 < 1) S.clunk(); setTimeout(() => jiggle(k.f, app.reduced), 240); }, 110); if(!here()) return;
    V.next(here, V.has(at ? "react-again" : "react-hello"));      /* after a name he has just asked for, never over it */
    await V.wait(SEE[0] + SEE[1] * cards.length / 2); if(!here()) return;
    await V.done(); if(!here()) return;
    now("play"); V.say(V.has("react-shh"));                    /* from now on he may open them again */
    await inTurn((k, i) => { if(!here() || !k.shown) return; swing(k, false); if(i % 2 < 1) S.clunk(); }, 80);
    if(here()) knock();
  }

  /* ---------- his finger ---------- */
  function tap(k){
    knocks = 0; if(extra){ extra = false; V.hush(); }              /* "There you are!" gives way to him. Once: what he touches now is not to be cut off by the next tap */
    if(k.open){ jiggle(k.f, app.reduced); if(!V.label(k.ch)) S.tick(3); return; }      /* somebody he can see: a hop, and who it is */
    if(phase !== "play") return rattle(k);
    if(two) shut();                                               /* he is quicker than the doors: they close now */
    const a = first; swing(k, true); k.at = performance.now(); S.clunk(); setTimeout(() => { if(k.open) jiggle(k.f, app.reduced); }, 260);
    if(!k.met){ k.met = true; L.touched(app.state.hist, k.ch); L.played(app.state); app.save(); }      /* he has seen this letter once more */
    if(!a){ first = k; name(k); return knock(); }
    first = null; turns++; clearTimeout(knockT);
    if(P.same(a.ch, k.ch)) found(a, k); else apart(a, k);
  }
  /* Who it is. He opens them faster than she can say it, so they take turns, and a door that has shut again by then is let go */
  function name(k){
    const me = life;
    return tells.add(async () => { await V.done(); if(me !== life || !k.open) return; if(performance.now() - k.at > 500) jiggle(k.f, app.reduced); await V.say(V.letterClip(k.ch)); }, k);
  }

  /* Not the same. No sound, no word: they go back in, and he knows two of the places now. */
  function apart(a, b){
    const me = life; two = [a, b]; astray++;
    Promise.all([name(b), V.wait(1000)]).then(() => V.wait(LOOK)).then(() => { if(me === life && two && two[0] === a && two[1] === b) shut(); });
  }
  function shut(){ const t = two; two = null; S.clunk(); for(const k of t) swing(k, false); knock(); }

  /* The same! They see each other at once, and then she tells him all about the letter. */
  function found(a, b){
    const me = life, pair = [a, b], showed = !!a.shownHim /* somebody knocked for him */, word = app.state.sayWord && V.wordClip(wordFor(a.ch)); astray = 0;
    a.found = b.found = true; const last = cards.every(k => k.found), here = () => me === life && b.el.isConnected;
    setTimeout(() => { if(here()){ S.sparkle(); for(const k of pair) k.el.classList.add("glad"); } }, 280);
    const said = tells.add(async () => {
      await V.done(); if(!here()) return;
      const whole = await V.found(a.ch, L.tellSound(app.state), null, word || null, () => pair.forEach(k => jiggle(k.f, app.reduced)),
        () => pair.forEach(k => { k.el.classList.add("told"); k.f.classList.add("dressed"); setTimeout(() => k.f.classList.remove("dressed"), 2200); }));
      if(!whole || !here() || last || tells.waiting()) return;
      /* and now and then something more, unless he is already at the next door */
      const more = V.cheer(app.state.praise, showed ? "helped" : "waited", 1) || (Math.random() < .5 ? V.has("react-there") : null);
      if(more){ extra = true; await V.say(more); extra = false; }
      const joke = here() && !tells.waiting() && funny(showed ? "helped" : ""); if(!joke) return;
      await V.wait(300); if(!here() || tells.waiting()) return;
      for(const k of pair) k.f.classList.remove("dressed");
      await Promise.all(pair.map((k, i) => play(k.f, joke, app.reduced, i > 0)));      /* both of them, the same, at the same time */
    }, b);
    if(last){ now("done"); said.then(() => over(me)); } else knock();
  }

  /* ---------- who is knocking ----------
   * Nothing open: anybody, "open me". One open: the one that belongs to it, but not before he has
   * had time to think. Straight away the first time he ever plays: that is how he finds out what the game is. */
  function knock(){
    clearTimeout(knockT); if(phase !== "play" || knocks > 9) return;      /* nobody there: they stop until a door is touched */
    const one = first, soon = one && (!app.state.pairs || astray >= LOST);
    knockT = setTimeout(() => {
      if(phase !== "play") return;
      const closed = cards.filter(k => !k.open), k = one ? closed.find(x => P.same(x.ch, one.ch)) : any(closed);
      if(k && !document.hidden && !(one && V.talking())){ knocks++; rattle(k); if(one && !one.shownHim){ one.shownHim = true; helped++; } }
      knock();
    }, one ? soon ? AT_ONCE : THINK : BORED);
  }
  function rattle(k){ if(k.el.classList.contains("knock")) return; k.el.classList.add("knock"); S.bonk(); setTimeout(() => k.el.classList.remove("knock"), 700); }
  /* he knocks on the wall, and somebody knocks back */
  wrap.addEventListener("pointerdown", e => { e.preventDefault(); const k = any(cards.filter(k => !k.open)); if(k && !e.target.closest(".door")){ knocks = 0; rattle(k); } });

  /* ---------- everybody is found ---------- */
  function confetti(){
    if(app.reduced) return; const r = wrap.getBoundingClientRect();
    for(let i = 0; i < 24; i++){
      const p = document.createElement("div"), sz = 7 + Math.random() * 11; p.className = "drop confetti";
      p.style.cssText = `position:fixed;width:${sz}px;height:${sz}px;left:${r.left + Math.random() * r.width}px;top:${r.bottom - 10}px;animation-delay:${Math.random() * 240}ms;z-index:40`;
      document.body.appendChild(p); setTimeout(() => p.remove(), 1700);
    }
  }
  const slide = (from, to, ms, easing) => app.reduced || !hall.animate ? null : hall.animate([{ transform: `translateX(${from}%)` }, { transform: `translateX(${to}%)` }], { duration: ms, easing, fill: "both" }).finished.catch(() => {});
  async function over(me){
    const here = () => me === life, n = cards.length / 2, end = at >= walls.length - 1;
    clearTimeout(knockT); await seen(); if(!here()) return;
    app.state.pairs = P.next(app.state.pairs, n, turns, helped); app.save();
    S.sparkle(); confetti(); inTurn(k => { k.el.classList.remove("glad"); void k.el.offsetWidth; k.el.classList.add("glad"); }, 70);
    const line = end ? V.cheer(app.state.praise, turns >= n * 2 ? "hard" : "", 1) : null;
    await Promise.all([V.wait(1900), line && V.next(here, line)]); await V.done(); if(!here()) return;      /* and the name of whoever he touched last */
    if(end) return app.roundOver("peek");

    /* on along the wall, to the next doors */
    await inTurn((k, i) => { swing(k, false); if(i % 2 < 1) S.clunk(); }, 70); await V.wait(260); await seen(); if(!here()) return;
    at++; S.whoosh();
    await slide(0, -100, 420, "cubic-bezier(.5,0,.9,.6)"); if(!here()) return;
    build(walls[at]); await slide(100, 0, 560, "cubic-bezier(.1,.5,.3,1)"); if(!here()) return;
    await seen(); if(here()) hello();
  }

  /* the same doors, solid: see doors.js */
  const solid = hallway(wrap);
  let down = () => {};
  const stop = () => { life++; showing++; tells.clear(); clearTimeout(knockT); extra = false; back = null; now(""); };

  return {
    enter(){
      stop(); knocks = at = 0; before = []; app.wear("peek", wrap);
      walls = P.walls(app.state.pairs); build(walls[0]);
      app.show("peek"); down(); down = real(app, "peek", wrap, solid); hello();
    },
    freeze(){ V.hush(); clearTimeout(knockT); },
    thaw(){ const go = back; back = null; if(go) go(); if(phase === "hello" && !go) hello(); else knock(); },      /* he may have missed who was there */
    leave(){ down(); stop(); V.hush(); }
  };
}
