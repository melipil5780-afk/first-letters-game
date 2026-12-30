/* Pop — a bubble machine.
 *
 * This is a toy first and a lesson second, and the order matters. Bubbles keep
 * coming whether or not anybody is asked anything; every clear one pops when it
 * is touched, and every lettered one says its own letter in her voice. That
 * naming is the teaching — a three-year-old learns letter names by
 * hearing them attached to something he just did, hundreds of times, not by
 * being tested six times and shown a score.
 *
 * Every so often she asks for one. Another letter wobbles, says its own name and stays
 * where it is, and she asks again. (They all popped until 23 December 2026, so a boy who
 * tapped everything got just as much for it as one who listened.) The right one blows up
 * as big as the screen has room for, with the letter alive inside, and it is his to pop.
 * That lets the letter out, and she tells him about it. When six are in the row they all
 * come up again, and he lets every one of them go. Nobody waits for him for long: what he
 * leaves alone goes on by itself. No turn to lose, and nothing on the screen ever tells
 * him he was wrong.
 *
 * Borrowed on purpose:
 *   Sago Mini      every tap does something, including on empty water
 *   Toca Boca      no score, no timer, no fail state, no end
 *   Montessori     the material labels itself; it never corrects
 *   Endless Alph.  the letter speaks because he touched it
 */

import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import { makeAsk } from "./ask.js";
import { makeFish } from "./fish.js";
import { makeDeep } from "./deep.js";
import { funny, play } from "./silly.js";
import { listening, wordFor, friend, jiggle, picture, suitFor } from "./art.js";

/* Soap-bubble colours: sunshine, coral, mint, lavender, sky, peach, blossom. */
const HUES = [48, 8, 152, 272, 199, 27, 330];

const MAX_BUBBLES = 13;
const SPAWN_MS    = 620;      /* a new bubble about twice a second */
const FEW         = 7;        /* fewer letters than this in the water, and more come up */
const PLAIN_SHARE = 0.15;     /* clear on purpose. More turn out clear once there are enough letters up */
const ROW         = 6;        /* caught letters before the whole screen celebrates */
const ASK_AFTER   = 400;      /* quiet between finding one and the next question */

export function makePop(app){
  const field = app.$("#field");
  const row   = app.$("#jar");
  const asked = listening(app.$("#popAsk"));

  let items = [], target = null, last = null, caught = 0;
  let bySound = false, group = [];     /* asked by its sound? and the letters he chooses between */
  let fish = null, deep = null;        /* deep: the same bubbles drawn in 3D, unless that is switched off */
  let raf = 0, prev = 0, sinceSpawn = 0, lull = 1;
  const q = makeAsk(app, V.mayStop);              /* what counts as an answer: ask.js */
  let askT = 0, live = false, unanswered = 0, life = 0;
  let telling = false;                 /* he has just found one, and she is telling him about it */
  let giant = null, room = null;       /* the big one with the letter in it, and the place the others leave free for it */
  let out = null, still = false, taught = false;      /* out: they are all up, at the end of a round (allOut). taught: she has said "Pop!" */
  const parked = () => app.state.still || app.reduced;

  /* ---------- the catch row: a keepsake, not a score ---------- */

  function drawRow(){
    row.innerHTML = "";
    for(let i = 0; i < ROW; i++){
      const d = document.createElement("div");
      d.className = "slot";
      row.appendChild(d);
    }
  }
  function addToRow(ch){
    const s = row.children[Math.min(caught, ROW - 1)];
    caught++;
    if(s){ s.textContent = ch; s.className = "slot full"; }
  }
  /* ---------- the field ---------- */

  const edge = (W, r) => Math.min(r + 6, W * 0.18);

  /* A spot that is not already taken. Overlapping bubbles look like a mess and,
     worse, two letters sitting on top of each other cannot be read or aimed at. */
  /* `dx` is how far this bubble's own sway already has it off its centre line.
     Like separate(), this has to compare the places things are DRAWN: a gap
     measured between centre lines is not a gap you can see. */
  function freeX(W, r, y, dx){
    const lo = edge(W, r), hi = Math.max(lo + 1, W - edge(W, r));
    let best = lo + Math.random() * (hi - lo), bestGap = -1;
    for(let i = 0; i < 12; i++){
      const x = lo + Math.random() * (hi - lo);
      let gap = Infinity;
      for(const o of items){
        if(Math.abs(o.y - y) > r + o.r + 10) continue;        /* nowhere near */
        gap = Math.min(gap, Math.abs((o.bx + o.dx) - (x + dx)) - (r + o.r + 8));
      }
      if(gap >= 0) return x;
      if(gap > bestGap){ bestGap = gap; best = x; }
    }
    return best;
  }

  /* ---------- feel ----------
   *
   * Numbers from the game-feel technique rather than invented: squash to
   * (1.25, 0.80) and spring back through an overshoot; shake driven by a
   * "trauma" value that decays, with the offset taken from summed sines
   * rather than fresh randomness each frame (random reads as static, not as
   * impact); and the deformation applied to what is DRAWN, never to the thing
   * being aimed at — his finger must keep hitting the same circle.
   *
   * Everything here is skipped under prefers-reduced-motion.
   */
  const SQUASH_X = 0.25, SQUASH_Y = 0.20;
  const SPRING_K = 260, SPRING_C = 18;      /* underdamped: it overshoots once */
  const TRAUMA_DECAY = 1.2;                 /* per second */
  const SHAKE_X = 7, SHAKE_Y = 5;           /* px at full trauma — small: he is three */

  let trauma = 0, shakeT = 0, shX = 0, shY = 0;

  function jolt(amount){
    if(app.reduced) return;
    trauma = Math.min(1, trauma + amount);
  }

  function shakeStep(dt){
    if(trauma <= 0){ shX = shY = 0; return; }
    trauma = Math.max(0, trauma - TRAUMA_DECAY * dt);
    const k = trauma * trauma;              /* squared, so small knocks stay small */
    shakeT += dt * 30;
    shX = SHAKE_X * Math.sin(shakeT * 1.7) * k;
    shY = SHAKE_Y * Math.sin(shakeT * 2.3) * k;
  }

  /* A bubble going off shoves the ones beside it. This is where the spring
     earns its keep: a popped bubble is gone within a frame, so its own squash
     is barely seen, but the neighbours rocking and settling is what makes the
     water read as a place where things affect each other rather than as six
     separate buttons. */
  function jostle(b, big){
    if(app.reduced) return;
    const range = b.r * (big ? 3.4 : 2.4);
    for(const o of items){
      if(o === b) continue;
      const d = Math.hypot(o.bx + o.dx - b.bx - b.dx, o.y - b.y);
      if(d > range) continue;
      const k = (1 - d / range) * (big ? 0.6 : 0.45);
      if(k > Math.abs(o.sq)) o.sq = k;
    }
  }

  /* A press squashes it at once — before anything else happens, so the screen
     has already answered him by the time the sound starts. */
  function press(b){ if(!app.reduced) b.sq = 1; }

  function springStep(b, dt){
    if(app.reduced){ b.sq = 0; b.sqv = 0; return; }
    const a = -SPRING_K * b.sq - SPRING_C * b.sqv;
    b.sqv += a * dt;
    b.sq  += b.sqv * dt;
    if(Math.abs(b.sq) < 0.001 && Math.abs(b.sqv) < 0.01){ b.sq = 0; b.sqv = 0; }
  }

  function place(b){
    const x = b.bx + b.dx;
    /* A living thing is never perfectly still: a few per cent of wobble, which
       reads as surface tension rather than as animation. */
    /* 1.5%, not 3%. Measured: at 3% the idle breathing was the same size as a
       bubble being shoved by its neighbour going off, so the reaction did not
       read as a reaction. The resting state has to be quieter than the thing
       it is supposed to make visible. */
    const w  = app.reduced ? 0 : Math.sin(b.ph * 1.6 + b.wob) * 0.015;
    b.x  = x;
    b.sx = 1 + SQUASH_X * b.sq + w;
    b.sy = 1 - SQUASH_Y * b.sq - w;
    b.el.style.transform =
      `translate3d(${x - b.r + shX}px, ${b.y - b.r + shY}px, 0) scale(${b.sx.toFixed(4)}, ${b.sy.toFixed(4)})`;
  }

  /* ---------- the same thing in 3D (deep.js) ---------- */

  /* the one he has just found, wherever it has got to: see meet() */
  function friends(){
    const all = field.querySelectorAll(".found"); if(!all.length) return [];
    const o = field.getBoundingClientRect(), at = e => { const r = e.getBoundingClientRect(), x = r.left - o.left - field.clientLeft, y = r.top - o.top - field.clientTop; return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2 }; };
    return [...all].map(e => { const p = e.querySelector(".pic"), v = p && p.querySelector("svg"); return { svg: e.querySelector(".friend"), r: at(e.querySelector(".friend")), bub: giant && giant.el.parentNode === e ? { ...at(giant.el), hue: giant.hue, wob: giant.wob } : null, pic: p && { ...at(p), text: p.textContent, svg: v && v.innerHTML } }; });
  }
  function paint(dt){
    if(!deep) return;
    let ok = false;
    try { ok = deep.draw(field, items, fish && fish.pose(), dt, [shX, shY], friends(), app.reduced); } catch(e){ console.warn("3D stopped:", e); }
    if(!ok) flat();
  }
  /* The phone took it away, or can't keep up. The flat bubbles were there all along. */
  function flat(){
    deep.canvas.remove(); deep = null;
    field.classList.remove("deep");
  }
  async function dive(){
    const me = life, d = await makeDeep();
    if(!d || me !== life || app.state.flat) return;
    deep = d; deep.wear(field.dataset); deep.clear(); deep.ready(app.state.set);
    field.prepend(deep.canvas);
    paint(0);
    if(deep) field.classList.add("deep");
  }

  function fit(b, r){
    b.r = r; b.el.style.width = b.el.style.height = (r * 2) + "px"; b.el.style.fontSize = (r * 0.95) + "px";
  }
  function make(ch, atRest, home = null){
    const W = field.clientWidth, H = field.clientHeight;
    if(W < 10 || H < 10) return null;
    /* Size.
     *
     * This used to be clamped at a flat 74px. On his phone that never bit, but
     * on anything wide every bubble ran into the cap and they all came out the
     * same size, which is a big part of why the screen looked machine-made.
     * The range is a share of the SHORT side now, so the spread survives on any
     * screen, with a floor that keeps even the smallest an easy thing for a
     * three-year-old to hit (never under about 64px across).
     */
    const base = Math.min(W, H);
    const r = home ? home.r : Math.max(32, base * (0.085 + Math.random() * 0.075));
    const el = document.createElement("button"), hue = HUES[Math.floor(Math.random() * HUES.length)];
    el.type = "button";
    el.className = ch ? "bub" : "bub plain";
    /* A hue each. Six pale blue circles on pale blue water read as one thing
       repeated; six colours read as six things worth touching. */
    el.style.setProperty("--h", hue);
    if(ch){
      el.textContent = ch;
      el.setAttribute("aria-label", "Letter " + ch);
    } else {
      el.setAttribute("aria-label", "Bubble");
    }
    fit({ el }, r);

    const span = H + r * 2;
    const y0 = home ? (parked() ? home.y : H + r * 1.1) : atRest ? r + Math.random() * Math.max(1, H - r * 2) : H + r * 1.1;
    const ph0 = Math.random() * 6.283;
    const sway0 = home ? 5 : 11 + Math.random() * 16;
    const dx0 = Math.sin(ph0) * sway0;
    const b = {
      el, ch, r, hue, home,
      bx: home ? (parked() ? home.x : home.from) : freeX(W, r, y0, dx0),
      y:  y0,
      /* Speed.
       *
       * These were all pinned to exactly one speed, because varied speeds used
       * to mean a fast bubble catching a slow one and two letters ending up on
       * top of each other. That reason is gone: they push each other apart
       * every frame now, so they can differ again, and a field where everything
       * moves at precisely the same rate is the single most mechanical-looking
       * thing on the screen. About nine seconds to cross, give or take a fifth.
       *
       * The opening ones used to be pinned at vy 0 as well, so every bubble
       * that rose afterwards sailed straight through them. atRest now only
       * decides where a bubble STARTS, never whether it moves.
       */
      vy: (span / 11) * (0.82 + Math.random() * 0.36),
      ph: ph0,
      sp: 0.4 + Math.random() * 0.4,
      /* and they weave, rather than marching straight up in a column */
      sway: sway0,
      /* Where the sway currently has it, kept rather than recomputed, because
         everything that cares about where a bubble IS has to agree about it. */
      dx: 0,
      sq: 0, sqv: 0,                      /* squash, and how fast it is springing */
      wob: Math.random() * 6.283          /* so they do not all breathe in time */
    };
    b.dx = dx0;
    el.addEventListener("pointerdown", e => {
      e.preventDefault();
      press(b);        /* squash first: the screen answers before anything else runs */
      place(b);
      onTap(b);
    });
    field.appendChild(el);
    place(b);
    items.push(b);
    if(!raf && !app.state.still && !app.reduced) raf = requestAnimationFrame(tick);
    return b;
  }

  /* The next question, chosen as soon as the last one is answered, so that by the
     time she asks it the water has the right letters in it. How many there are to
     choose between, which ones, and whether she asks by name or by sound all come
     from how well he knows this letter and how he is doing (learn.js). */
  function choose(){
    const s = app.state;
    ({ ch: target, sound: bySound, group } = L.question(s, last));
  }

  /* She is about to ask. Letters that are not part of the question float on as
     clear bubbles. Where nothing moves, new ones take their place. */
  function clearOthers(){
    for(const b of items.filter(b => b.ch && !group.includes(b.ch))){
      if(parked()){
        b.el.remove(); items = items.filter(x => x !== b);
        make(nextLetter(), true);
        continue;
      }
      b.ch = null;
      b.el.classList.add("fading");
      b.el.setAttribute("aria-label", "Bubble");
      setTimeout(() => { if(b.ch) return; b.el.textContent = ""; b.el.classList.replace("fading", "plain"); }, 300);
    }
    if(parked()) settle();
  }

  /* And every letter he is to choose between is there to be touched. If she asks for one and it
     is the only letter in sight, whatever he touches is right, and that would count as knowing it.
     One that is missing appears on an empty bubble. */
  const near = b => parked() || inReach(b) && b.y < field.clientHeight + b.r * .2;      /* in full view by the time she says it */
  function deal(){
    for(const c of [target, ...group.filter(x => x !== target)]){
      if(items.some(b => (b.ch || b.soon) === c && near(b))) continue;
      const free = items.filter(b => !b.ch && !b.soon && near(b)), b = free.find(b => b.el.classList.contains("plain")) || free[0];
      if(b) write(b, c); else make(c, parked());
    }
    if(parked()) settle();
  }
  function write(b, c){
    const me = life; b.soon = c;
    setTimeout(() => {
      b.soon = null; if(me !== life || b.dead || !items.includes(b) || b.ch) return;
      b.ch = c; b.el.textContent = c; b.el.className = "bub fading"; b.el.setAttribute("aria-label", "Letter " + c);
      void b.el.offsetWidth; b.el.classList.remove("fading"); if(parked()) paint(0);
    }, b.el.classList.contains("plain") || parked() ? 0 : 320);        /* its old letter is still going */
  }

  /* Can he still get to it? One about to float off the top does not count.
     (Parked ones never leave.) */
  const inReach = b => parked() || b.y > field.clientHeight * .3;
  const targetUp = () => items.some(b => (b.ch || b.soon) === target && inReach(b));

  /* Which letter goes on the next bubble. */
  function nextLetter(){
    if(live && !targetUp()) return target;
    if(live){ const none = group.find(c => !items.some(b => (b.ch || b.soon) === c && inReach(b))); if(none) return none; }
    if(Math.random() < PLAIN_SHARE) return null;

    /* Spread the letters out. The screen kept showing three B's at once, which
       looks like a fault rather than a choice and wastes two of the few bubbles
       he can see. A flat cap of two did not hold up: with a full field and a
       four-letter set there are more lettered bubbles than the cap allows, so
       it was always exhausted and the choice fell back to pure chance, clumps
       and all. The cap is a share of what is actually up instead. */
    const all = c => items.filter(b => b.ch === c), most = group.length < 3 ? 3 : 2;
    const pool = group.filter(c => all(c).length < 3 && all(c).filter(inReach).length < most);
    if(!pool.length) return null;          /* enough letters up: a clear one */
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /* Keep them off each other.
   *
   * Placing a bubble in a free spot at birth is not enough: they each sway,
   * at their own speed, so two that were comfortably apart slide together a
   * few seconds later and one letter ends up half under another. He cannot
   * read that, and worse, he cannot aim at it — he taps what looks like a D
   * and pops the bubble on top of it. So they push apart every frame, gently
   * enough that it reads as bubbles crowding rather than as anything twitching.
   */
  const KEEP_APART = 6;

  /* Separation has to use the position a bubble is DRAWN at, which is bx plus
   * however far the sway has carried it — up to 27px, and in a different
   * direction for each of them. Doing it on bx alone, as this did, keeps apart
   * a set of positions nobody can see: measured over 25 seconds of real play,
   * letters were sitting on top of each other in 18 samples out of 50, by as
   * much as 26px, and bubbles were being drawn off the side of the water 27
   * times. Both were invisible to me until the game was run at a real frame
   * rate, because the pictures I had been checking were of a game that had
   * barely moved. Push on the drawn position; store the result back in bx.
   */
  function separate(){
    /* Twice a frame. Once was enough on a phone (measured: no letter ever
       overlapped another across 25 seconds) but not on a wide screen, where the
       bubbles are twice the size and a crowd near the edge, with the side wall
       holding one of them still, could keep a 20px overlap going for a few
       frames. A second pass costs about 85 more distance checks and settles it.
       Each pass still moves things only a sixth of the way, so it reads as
       bubbles crowding rather than as anything snapping. */
    for(let pass = 0; pass < 2; pass++)
    for(let i = 0; i < items.length; i++){
      const a = items[i];
      for(let j = i + 1; j < items.length; j++){
        const b = items[j];
        if(out && !a.home !== !b.home) continue;
        const dx = (b.bx + b.dx) - (a.bx + a.dx), dy = b.y - a.y;
        const want = a.r + b.r + KEEP_APART;
        let d = Math.hypot(dx, dy);
        if(d >= want) continue;
        if(d < 0.01){ d = 0.01; }
        const push = (want - d) * 0.5 * 0.35;     /* a third of the way, each */
        const ux = dx / d, uy = dy / d;
        a.bx -= ux * push; a.y -= uy * push;
        b.bx += ux * push; b.y += uy * push;
      }
    }
    /* everybody makes way for the big one: nothing else is to be read while she talks about it */
    if(room) for(const b of items){
      const dx = b.bx + b.dx - room.x, dy = b.y - room.y, d = Math.max(.01, Math.hypot(dx, dy)), want = room.r + b.r + 2;
      if(d < want){ b.bx += dx / d * (want - d) * .22; b.y += dy / d * (want - d) * .22; }
    }
    /* and nobody gets shoved off the side — again, where it is drawn */
    const W = field.clientWidth;
    for(const b of items){
      const lo = edge(W, b.r), hi = Math.max(lo, W - edge(W, b.r));
      const x = b.bx + b.dx;
      if(x < lo) b.bx += lo - x;
      if(x > hi) b.bx += hi - x;
    }
  }

  /* Bring the screen to a tidy rest.
   *
   * Separation normally happens a frame at a time while things move. But the
   * screen can STOP moving — held still, or reduced motion, which cancels the
   * frame loop outright — and whatever overlap existed at that moment then
   * stays on screen for good. Someone who turns motion off was being left with
   * letters sitting on top of each other permanently. So when motion stops,
   * run the separation to convergence once and park everything properly.
   */
  function settle(){
    for(let i = 0; i < 12; i++) separate();
    trauma = 0; shX = shY = 0;
    for(const b of items){ b.sq = 0; b.sqv = 0; place(b); }
    if(fish) fish.stepStill();
    paint(0);
  }

  function spawn(){
    if(items.length >= MAX_BUBBLES) return;
    make(nextLetter(), false);
  }

  function fill(){                       /* a field that is already busy on arrival */
    for(let i = 0; i < 7; i++) make(nextLetter(), true);
  }

  function tick(ts){
    /* Held still, nothing moves and nothing new arrives, so stop asking for
       frames: a screen with no motion on it should cost no battery. make()
       starts the loop again if we ever come out of it. */
    if(app.state.still || app.reduced){
      /* Snap every effect back to rest before stopping. A bubble frozen
         mid-squash reads as a rendering fault, not as feedback. */
      settle();
      raf = 0; return;
    }
    if(!prev) prev = ts;
    const dt = Math.min(0.05, (ts - prev) / 1000); prev = ts;

    {
      lull += ((room ? .45 : 1) - lull) * Math.min(1, dt * 4);        /* the water nearly stands still round the big one, or they would all pile up under it */
      /* a big one leaves the water rather empty, and two letters to choose from are a guess: they come up quicker till there are enough */
      sinceSpawn += dt * 1000 * (items.filter(b => b.ch).length < FEW ? 2.2 : 1);
      if(sinceSpawn >= SPAWN_MS && !out){ sinceSpawn = 0; spawn(); }
      const H0 = field.clientHeight;
      if(room) room.r += (room.to - room.r) * Math.min(1, dt * 7);
      for(const b of items){
        if(b.home){ const k = Math.min(1, dt * 4.5); b.y += (b.home.y - b.y) * k; b.bx += (b.home.x - b.bx) * k; }
        else b.y -= out ? H0 * dt * 1.5 : b.vy * dt * lull;                      /* the empty ones make way */
        b.ph += dt * b.sp;
        b.dx  = Math.sin(b.ph) * b.sway;
        if(b.y < -b.r * 1.6){ b.el.remove(); b.dead = true; }
      }
      items = items.filter(b => !b.dead);
    }
    shakeStep(dt);
    if(fish) fish.step(dt);
    separate();
    for(const b of items) springStep(b, dt);
    for(const b of items) place(b);
    if(giant){ giant.ph += dt; springStep(giant, dt); swell(); }
    paint(dt);
    raf = requestAnimationFrame(tick);
  }

  function stop(){ if(raf) cancelAnimationFrame(raf); raf = 0; prev = 0; }

  /* ---------- popping ---------- */

  function droplets(b, n){
    if(app.reduced) return;
    for(let i = 0; i < n; i++){
      const d  = document.createElement("div");
      const sz = 4 + Math.random() * 7;
      d.className = "drop";
      d.style.cssText = `width:${sz}px;height:${sz}px;left:${b.bx + b.dx - sz/2}px;top:${b.y - sz/2}px`;
      field.appendChild(d);
      const a = Math.random() * 6.283, dist = b.r * (0.7 + Math.random() * 1.1);
      requestAnimationFrame(() => {
        d.style.transform = `translate(${Math.cos(a) * dist}px, ${Math.sin(a) * dist}px)`;
        d.style.opacity = "0";
      });
      setTimeout(() => d.remove(), 600);
    }
  }

  function burst(b, big){
    b.el.classList.add("gone");
    b.el.style.pointerEvents = "none";
    S.pop(b.r / 70);
    /* Tiers, so an ordinary pop never feels like the big moment.
     *
     * No shake at all for an ordinary pop. Measured: because the shake is
     * trauma SQUARED, the small-tier value worked out at a third of a pixel —
     * invisible, so it was costing frames to do nothing. An ordinary tap is
     * already answered by the squash, the drops, the sound and her voice; the
     * screen only moves for the letter he was actually looking for.
     */
    if(fish) fish.pleased();
    jolt(big ? 0.75 : 0);
    if(!deep) droplets(b, big ? 12 : 4);
    else if(!parked()) deep.burst(b, big);
    jostle(b, big);
    setTimeout(() => b.el.remove(), 240);
    if(b === giant){ giant = null; if(parked()) paint(0); return; }
    items = items.filter(x => x !== b);
    if(parked()) paint(0);
    refill();
  }
  /* where nothing rises, a new one takes its place */
  function refill(){
    const me = life;
    if(parked() && !out) setTimeout(() => { if(me === life && !out && items.length < 9){ make(nextLetter(), true); settle(); } }, 260);
  }

  /* ---------- the big one ----------
   *
   * He found it! Its bubble doesn't pop: it blows up, as big as there is room for, and brings
   * the letter to him alive. She says its name and its sound: "B, b". And then it is his turn:
   * the biggest pop there is lets the letter out, and there is its picture: "ball!" One who
   * knows what is coming can say it first. Then it drops into the row.
   *
   * Until 29 December 2026 it popped at once and he looked on for four or five seconds while
   * she told him, six times a round, and nothing he touched meant anything.
   *
   * It is never a lock. If he only looks at it, it wobbles, the first time she says "Pop!", and
   * then it goes by itself. */
  const NOTICE = 1100, ALONE = 2700;         /* after its name and its sound: it wobbles, it opens by itself */
  const MIDDLE = 75 / 130;                   /* of a letter with its eyes and its feet on: art.js */
  const TWICE = 320;                         /* a double tap is one tap, or he would never see it */
  function meet(ch, b){
    const me = life, W = field.clientWidth, H = field.clientHeight, R = Math.min(W * .37, H * .41, 230), w = R * 1.42, h = w * 1.3, up = h * MIDDLE, x = W / 2, y = Math.max(R + 8, Math.min(H * .43, H - R - 8));
    const suit = suitFor(ch), el = document.createElement("div");
    el.className = "found";
    el.style.cssText = `left:calc(50% - ${w / 2}px);top:${y - up}px;width:${w}px;height:${h}px;font-size:${w * .56}px;transform-origin:50% ${up}px`;
    el.innerHTML = `<button type="button" class="giant" aria-label="Pop it" style="--h:${b.hue};left:${w / 2 - R}px;top:${up - R}px;width:${R * 2}px;height:${R * 2}px"></button>` + friend(ch, b.hue, suit);
    field.appendChild(el);
    const f = el.querySelector(".friend"), g = giant = { el: el.querySelector(".giant"), r: R, hue: b.hue, wob: b.wob, ph: 0, sq: 0, sqv: 0 }, born = performance.now();
    room = { x, y, r: parked() ? R : b.r, to: R };
    let freed = null; const free = new Promise(r => { freed = r; });
    const open = () => {
      if(giant !== g) return;
      const r = g.el.getBoundingClientRect(), o = field.getBoundingClientRect();
      g.x = g.bx = r.left - o.left + r.width / 2; g.dx = 0; g.y = r.top - o.top + r.height / 2; g.sx = g.sy = 1;
      if(room) room.to = R * 1.16;                     /* and its picture has to fit in as well */
      burst(g, true); jiggle(f, app.reduced); freed();
    };
    g.el.addEventListener("pointerdown", e => {
      e.preventDefault(); awake();
      if(performance.now() - born < TWICE) return;
      if(fish) fish.look(x, y);
      open();
    });
    if(!app.reduced) el.animate([
      { transform: `translate(${b.bx + b.dx - x}px,${b.y - y}px) scale(${b.r / R})` },
      { transform: "scale(1.06)", offset: .7 }, { transform: "none" }
    ], { duration: 620, easing: "cubic-bezier(.2,.8,.3,1)" });
    if(parked()) settle();
    let gone = null;
    return {
      name(){ jiggle(f, app.reduced); },
      /* resolves when he has popped it, or it could not wait any longer */
      opened(){
        (async () => {
          let since = performance.now(), nudged = 0;
          while(me === life && giant === g){
            V.keep(200);                      /* what else he touches only wobbles: she isn't finished */
            const t = performance.now();
            if(still || document.hidden) since = t;
            else if(t - since > ALONE) open();
            else if(t - since > NOTICE * (nudged + 1) && nudged < 2){ nudged++; if(!app.reduced) g.sq = -.55; if(!taught){ taught = true; V.say(V.has("react-pop")); } }
            await V.wait(50);
          }
          freed();
        })();
        return free;
      },
      silly: joke => play(f, joke, app.reduced),
      word(){ if(suit) f.classList.add("dressed"); else el.insertAdjacentHTML("beforeend", picture(wordFor(ch))); if(parked()) paint(0); },
      /* into the row. Resolves when it has landed */
      away(){
        return gone || (gone = (async () => {
          const s = row.children[Math.min(caught, ROW - 1)]; if(me === life) room = null; el.style.transformOrigin = "";
          if(!app.reduced && el.isConnected && s){
            const a = el.getBoundingClientRect(), z = s.getBoundingClientRect();
            await el.animate([{ transform: "none" }, { transform: `translate(${z.x + z.width / 2 - a.x - a.width / 2}px,${z.y + z.height / 2 - a.y - a.height / 2}px) scale(${z.width / a.width})` }],
              { duration: 380, easing: "cubic-bezier(.5,0,.8,.5)", fill: "forwards" }).finished.catch(() => {});
          }
          el.remove();
          if(me === life){ addToRow(ch); S.drop(); if(parked()) paint(0); }
        })());
      }
    };
  }
  /* it breathes, and it shakes when it wants to be popped */
  function swell(){
    const w = Math.sin(giant.ph * 2.6 + giant.wob) * .018;
    giant.el.style.transform = `scale(${(1 + .2 * giant.sq + w).toFixed(4)},${(1 - .16 * giant.sq - w).toFixed(4)})`;
  }

  /* ---------- six in the row ----------
   *
   * They all come up again, big, and there is nothing else in the water to read. Every one he
   * pops lets a letter out, and it swims off as she says who it was. They go in turn, so he can
   * pop all six in two seconds and still hear six names. If he only looks, they go by themselves. */
  function spots(){
    const W = field.clientWidth, H = field.clientHeight; let best = null;
    for(const cols of [2, 3, 6]){ const rows = ROW / cols, r = Math.min(W / cols, H * .92 / rows) / 2 * .84; if(!best || r > best.r + 1) best = { cols, rows, r }; }
    const { cols, rows } = best, r = Math.min(best.r, 96), dx = Math.min(W / cols, r * 2.7), dy = Math.min(H * .92 / rows, r * 2.7);
    return Array.from({ length: ROW }, (_, i) => ({ i, r, x: W / 2 + (i % cols - (cols - 1) / 2) * dx, y: H * .47 + (Math.floor(i / cols) - (rows - 1) / 2) * dy + (i % 2 ? r * .12 : -r * .12) }));
  }
  async function allOut(){
    const me = life, here = () => me === life, tells = V.makeLine(), o = field.getBoundingClientRect(), at = spots();
    let left = [], since = performance.now(), alone = false;
    out = { pop(b, his = true){
      if(!left.includes(b)) return;
      left = left.filter(x => x !== b); alone = !his;
      const one = swimmer(b); burst(b, false);
      tells.add(async () => { await V.done(); if(!here()) return; one.name(); await V.say(V.letterClip(b.ch)); one.off(); });
    } };
    field.dataset.now = "out"; group = [];
    if(parked()) for(const b of items) b.el.remove(), items = []; else clearOthers();
    S.sparkle();
    for(const [i, s] of [...row.children].entries()){
      const ch = s.textContent, z = s.getBoundingClientRect();
      s.classList.add("pop-off"); setTimeout(() => { s.textContent = ""; s.className = "slot"; }, 260);
      const b = make(ch, true, { ...at[i], from: z.x + z.width / 2 - o.x }); if(b) left.push(b);
      S.plop(i % 4); if(!app.reduced) await V.wait(80); if(!here()) return;
    }
    if(parked()) settle();
    if(!alone && !tells.busy()) V.next(here, V.has("react-pop"));
    while(here() && (left.length || tells.busy())){
      await V.wait(60);
      if(still || document.hidden || V.talking() || tells.busy()) since = performance.now();
      else if(performance.now() - since > (alone ? 350 : 2200)) out.pop(left[0], false);
    }
    if(!here()) return;
    shower(); S.sparkle();
    await V.wait(app.reduced ? 500 : 1000);
  }
  /* let out: it is itself again, waits to hear its name, and up it goes */
  function swimmer(b){
    const w = b.r * 1.5, h = w * 1.3, el = document.createElement("div"); el.className = "found";
    el.style.cssText = `left:${b.bx + b.dx - w / 2}px;top:${b.y - h / 2}px;width:${w}px;height:${h}px`; el.innerHTML = friend(b.ch, b.hue); field.appendChild(el);
    if(!app.reduced) el.animate([{ transform: "scale(.55)" }, { transform: "scale(1.12)", offset: .6 }, { transform: "none" }], { duration: 300, easing: "ease-out" });
    return { name(){ jiggle(el.firstChild, app.reduced); },
      off(){ const go = () => { el.remove(); if(parked()) paint(0); }; if(app.reduced) return go();
        el.animate([{ transform: "none" }, { transform: "translateY(12%)", offset: .2, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: `translateY(${-(b.y + h)}px)` }], { duration: 760, fill: "forwards" }).finished.catch(() => {}).then(go); } };
  }

  function shower(){
    if(app.reduced) return;
    const W = field.clientWidth, H = field.clientHeight;
    for(let i = 0; i < 26; i++){
      const d  = document.createElement("div");
      const sz = 6 + Math.random() * 12;
      d.className = "drop confetti";
      d.style.cssText = `width:${sz}px;height:${sz}px;left:${Math.random() * W}px;top:${H * 0.92}px;` +
                        `animation-delay:${Math.random() * 260}ms`;
      field.appendChild(d);
      setTimeout(() => d.remove(), 1600);
    }
  }

  /* He is back, after she had given up asking. Any touch at all counts. */
  function awake(){
    if(unanswered >= 3) soon(600);
    unanswered = 0;
  }

  function onTap(b){
    awake();
    /* He looks at whatever was just touched. This is the whole reason he is
       here: being noticed is what a three-year-old is actually playing for. */
    if(fish) fish.look(b.bx + b.dx, b.y);
    if(deep) deep.look(b.x);

    /* A plain bubble is simply a lovely thing to pop — and now she answers it.
       This is the touch that used to get nothing at all, which is most of why
       the game felt dead between questions. */
    if(out && b.home) return out.pop(b);
    if(!b.ch){ burst(b, false); if(!live && !telling) V.reactIfQuiet("pop"); return; }      /* while she is asking it only pops: no word that sounds like an answer */

    const how = live ? q.tap(b.ch) : "idle";
    /* she is in the middle of saying something about a letter: it wobbles, and she finishes */
    /* she had only got to "Where is the...": she says who he touched, and asks again */
    if(how === "told"){ if(parked()) settle(); V.say(V.letterClip(b.ch)); soon(AGAIN); return; }
    if(how === "early" || how === "idle" && !V.label(b.ch)){ if(how === "idle"){ S.drop(); q.hold(b.ch); } if(parked()) settle(); return; }
    /* she has not asked for anything yet: it pops and says what it was */
    if(how === "idle"){ burst(b, false); return; }

    if(how === "wrong"){
      S.bonk();                                       /* it only wobbles: the one she wants is still out there */
      if(parked()) settle();
      V.say(...V.called(b.ch, bySound));              /* it says what it is */
      soon(AGAIN);                                    /* and then she asks again */
      return;
    }

    live = false; telling = true;
    app.state.round++;
    last = target;
    app.save();

    items = items.filter(x => x !== b); b.el.remove(); jostle(b, true); refill();
    S.sparkle(); S.puff(1); if(fish) fish.pleased();
    const me = life, here = () => me === life, it = meet(b.ch, b), joke = funny(q.how), word = app.state.sayWord ? V.wordClip(wordFor(b.ch)) : null;
    const tail = [word && it.word, word, V.cheer(app.state.praise, q.how, q.need())];
    asked.show(null);
    choose();
    clearTimeout(askT);
    /* The next question waits until she has finished. It used to come a second
       and a half after the pop whatever she was saying, so nearly every time she was
       cut off before the word. */
    (async () => {
      /* its name and its sound stay together: that is what teaches him the sound. The pop is for the word */
      await V.say(it.name, ...V.called(b.ch, L.tellSound(app.state)));
      await it.opened(); if(!here()) return;
      await Promise.all([V.say(...tail), V.wait(app.reduced ? 0 : 700)]); if(!here()) return;
      if(joke && !live){ await it.silly(joke); if(!here()) return; }
      if(caught + 1 >= ROW){ await V.wait(250); await it.away(); if(here()) await allOut(); if(here()) app.roundOver("pop"); return; }
      setTimeout(it.away, 250);
      telling = false; soon(ASK_AFTER);
    })();
  }

  function glow(){
    const b = items.find(x => x.ch === target);
    if(!b) return;
    q.helped = true;
    b.el.classList.add("hint");
    setTimeout(() => b.el.classList.remove("hint"), 1300);
  }

  /* ---------- her asking ---------- */

  const AGAIN = 1200;            /* time for the name of the one he touched, and a breath */
  const soon = ms => { clearTimeout(askT); askT = setTimeout(askOne, ms); };

  /* She asks, and asks again if it went unanswered: a couple of seconds after
     he has popped something else, or after a longer while if he has drifted
     off. She never talks over the letter he has just popped, and after three
     goes at an empty room she stops until somebody touches the screen. */
  async function askOne(){
    if(document.hidden) return;
    if(V.talking()){ V.keep(); return soon(350); }
    if(!live){
      live = true; q.start(target, bySound, true, group.length);
      clearOthers(); deal(); field.dataset.of = group.length;
    } else if(unanswered > 1) q.helped = true;      /* she has asked twice and he has had a good while */
    if(!targetUp()){
      /* parked, nothing rises: a bubble made below the edge would stay there */
      if(parked() && items.length > 8){ const x = items.shift(); x.el.remove(); }
      make(target, parked());
      if(parked()) settle();
    }
    const me = life, was = target;
    const still = () => me === life && live && was === target, card = () => { if(still()){ asked.show(q.face(), !q.shown()); if(q.helped) glow(); } };      /* he sees which one as he hears its name */
    const owed = q.held(c => items.some(b => b.ch === c && inReach(b)));
    if(owed){ press(items.find(b => b.ch === owed && inReach(b))); await V.say(V.letterClip(owed)); await V.wait(300); if(!still()) return; if(V.talking() || document.hidden) return soon(350); }
    asked.show(q.face(), !q.heard || !q.shown());          /* the ear, until she says it: then he sees it and hears it together */
    const ok = await V.question(target, bySound, q.asking(still), card);
    if(!still()) return;
    if(!ok) return soon(AGAIN);
    if(q.owes()) return soon(600);      /* he touched one while she was talking: whose name was that? */
    if(++unanswered < 3) soon(8000);
  }

  /* empty water ripples too */
  field.addEventListener("pointerdown", e => {
    if(e.target !== field) return;
    awake();
    const r = field.getBoundingClientRect();
    const w = document.createElement("div");
    w.className = "ripple";
    w.style.left = (e.clientX - r.left) + "px";
    w.style.top  = (e.clientY - r.top) + "px";
    field.appendChild(w);
    S.tick(3);
    /* Not every time: water he is idly patting should not become a conversation.
       Often enough that the screen is never silent for long. */
    if(!live && !telling && Math.random() < 0.3) V.reactIfQuiet("water");
    setTimeout(() => w.remove(), 620);
  });

  app.$("#popAgain").addEventListener("click", () => {
    if(telling) return;                /* it used to cut "B, b, ball" off at the B, and to ask for a seventh when the row was full */
    V.hush(); unanswered = 0;
    askOne();
  });

  /* turned round: parked bubbles have nobody else to bring them back on screen */
  window.addEventListener("resize", () => {
    if(app.current !== "pop") return;
    if(out){ const at = spots(); for(const b of items) if(b.home){ Object.assign(b.home, at[b.home.i]); fit(b, b.home.r); } }
    if(room) room.x = field.clientWidth / 2;
    if(!parked()) return;
    const H = field.clientHeight;
    for(const b of items) b.y = Math.min(b.y, Math.max(b.r, H - b.r));
    settle();
  });

  return {
    enter(){
      stop(); life++; unanswered = 0; telling = false; q.stop(); sinceSpawn = 0;
      deep = null; field.classList.remove("deep"); field.dataset.now = "";
      caught = 0; last = null; live = false; giant = room = out = null; still = taught = false; lull = 1;
      items = []; field.innerHTML = "";
      fish = makeFish(field, () => items);
      if(app.state.still || app.reduced) fish.stepStill();
      drawRow();
      asked.show(null);
      choose();
      app.show("pop"); app.wear("pop", field);
      fill();
      /* after layout: fill() ran before the browser sized the field */
      requestAnimationFrame(() => { if(app.state.still || app.reduced) settle(); });
      if(!raf) raf = requestAnimationFrame(tick);
      if(!app.state.flat) dive();
      soon(1600);            /* let him play first */
    },
    /* paused: nothing rises, nothing is asked, nothing is lost */
    /* paused: stop() kills the frame loop, so tick's own resting path never
       gets a chance to run. Settle here instead. */
    freeze(){ still = true; stop(); clearTimeout(askT); settle(); },
    thaw(){ still = false; if(!raf && !app.state.still && !app.reduced) raf = requestAnimationFrame(tick);
            unanswered = 0; if(!telling) soon(ASK_AFTER); },
    leave(){
      stop(); life++; clearTimeout(askT);
      live = false; items = []; giant = room = out = null; field.innerHTML = ""; fish = null; deep = null; field.classList.remove("deep");
    },
    replay(){ this.enter(); }
  };
}
