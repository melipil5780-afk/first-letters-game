import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as Tune from "./music.js";
import * as L from "./learn.js";
import { ready as fontsReady } from "./glyph.js";
import { makePop }    from "./pop.js";
import { makeTrain }  from "./train.js";
import { makeWash }   from "./wash.js";
import { wordFor, friend, jiggle, HUES } from "./art.js";
import { makeDeep }   from "./deep.js";
import { makeStage, real } from "./stage.js";
import { rideFor, meadow, bedtime } from "./land.js";
import * as P         from "./path.js";
import { MISSING }    from "./clips.js";
import { wear }       from "./change.js";
import { opening }    from "./open.js";
import { makePeek }   from "./peek.js";
import * as Pairs from "./pairs.js";
import { makeParty }  from "./party.js";
import { makePlow }   from "./plow.js";
import { makePicnic } from "./picnic.js";
import { makeRobot }  from "./robot.js";
import { makeSlide }  from "./slide.js";
import { makeMail }   from "./mail.js";
import { makeWagons } from "./wagons.js";
import { makeBook } from "./book.js";
import * as W         from "./words.js";
import { makeArrive } from "./arrive.js";

const $ = sel => document.querySelector(sel);
const KEY = "first-letters/v1";

let pack = () => {}, land = null;          /* pack takes the meadow down when he goes into a game */

const app = {
  $,
  current: "start",
  reduced: window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches,
  state: {
    set: [],                  /* the letters he has. Every one of them came by parcel */
    soon: [],                 /* ones a grown-up asked for: they come next */
    off: [],                  /* ones a grown-up took out by hand: they stay out */
    auto: true,               /* new letters come by themselves */
    recent: [],               /* his last twenty answers, right or not */
    parcelDay: "",            /* the last day a parcel came, opened or not */
    clean: true,              /* saved since 22 December 2026: see below */
    since: 0,                 /* days of play since the last one came: see newDay in learn.js */
    did: 0,                   /* letters he has played with today */
    small: true,              /* the little letters come too, each to join its big one */
    sounds: true,             /* ask by sound too, once he knows the name */
    name: "",
    praise: false,     /* "Clever boy!" — praise of him rather than of what he did */
    sayWord: true,
    still: false,
    flat: false,              /* plain drawings instead of 3D */
    sfx: true,
    music: true,              /* the tune on the opening page and in the meadow */
    hist: {},
    round: 0,
    path: P.fresh(),          /* where he is on it, what he likes best, and how tall his tree is: path.js */
    first: {},                /* how a word starts, for each letter: the picnic (words.js) */
    two: W.fresh(),           /* level two: has it opened, and his words */
    reading: true,            /* false: a grown-up holds it back */
    pairs: 0,                 /* who's hiding: how many pairs he finds by now, 2 to 4. 0: he has never played it (pairs.js) */
    choose: 2,                /* places he chooses between: 2, 3 or all six */
    minutes: P.USUAL,         /* of playing in a day, then the letters go to sleep. 0: they never do */
    lastDay: "",              /* so a new day counts once, not once per tap */
    firstOfSession: true,
    started: false
  },
  /* The one who is playing. Only when a grown-up looks at a game that he has not got to yet is it somebody else:
     a made-up boy who knows every letter, so that nothing she tries is written down for him */
  sample: null, get mine(){ return app.sample || app.state; },
  save(){
    try { localStorage.setItem(KEY, JSON.stringify(app.state)); } catch {}
  },
  show(which){
    if(which !== "home") app.last = which;
    app.current = which;
    Tune.want(which === "home");
    for(const el of document.querySelectorAll(".screen")) el.hidden = (el.dataset.screen !== which);
    pack(); land = null;
    if(which === "home") path();
  }
};

/* ---------- the path ----------
 * What stands on it today: path.js has the rules, land.js draws it. */
const host = $("#scHome"), tiles = [...host.querySelectorAll("[data-game]")], pal = $("#pal"), night = $("#night");
let openFrom = 0, settleBy = 0;      /* until when a tap on the path chooses nothing */
let arriving = null,          /* he has just come from a game: { walk, seen: the places that were there before } */
    every = false;            /* all six and no bedtime, whatever the settings say: for the tests */
const openNow = () => [...P.GAMES, ...W.games(app.state, V.recorded, today())];
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-"); };      /* his day, not Greenwich's: toISOString() started tomorrow at suppertime */
const asleep = () => !every && P.over(app.state.path, app.state.minutes);
let arrived = 0;
/* his train, for the simple pictures: with 3D it is a real one (land.js) */
const CART = `<svg class="cart" viewBox="0 0 220 100" aria-hidden="true"><path d="M96 78h30" stroke="#3b352e" stroke-width="6"/><rect x="6" y="52" width="92" height="28" rx="6" fill="#f6b93b"/><rect x="6" y="52" width="92" height="9" rx="4.5" fill="#ffd77f"/><rect x="118" y="76" width="92" height="8" rx="4" fill="#3b352e"/><rect x="150" y="42" width="56" height="35" rx="15" fill="#2f86c9"/><rect x="122" y="22" width="42" height="56" rx="6" fill="#2f86c9"/><rect x="130" y="31" width="25" height="20" rx="5" fill="#dff3fc"/><rect x="116" y="12" width="54" height="12" rx="6" fill="#3b352e"/><path d="M185 42V24" stroke="#3b352e" stroke-width="11"/><path d="M177 22h16" stroke="#f3cd62" stroke-width="7" stroke-linecap="round"/><path d="M174 43v33" stroke="#f3cd62" stroke-width="4"/>${[[28, 12], [76, 12], [134, 13], [166, 13], [195, 11]].map(([x, r]) => `<circle cx="${x}" cy="${97 - r}" r="${r}" fill="#3b352e"/><circle cx="${x}" cy="${97 - r}" r="${r * .55}" fill="#f3cd62"/>`).join("")}</svg>`;
function path(){
  const s = app.state, p = s.path, came = arriving, letters = s.set.length ? s.set : ["A"]; arriving = null;
  if(P.morning(p, today())) app.save();
  const dark = asleep(), all = every || s.choose >= P.GAMES.length, open = openNow(), { places, back } = P.offer(p, all ? P.GAMES.length : s.choose, every ? P.GAMES : open), split = !dark && !all;
  if(all && !dark && places.length > P.GAMES.length) host.dataset.all = places.length; else delete host.dataset.all;
  host.classList.toggle("night", dark); night.hidden = !dark; pal.hidden = !split; Tune.want(!dark);
  if(split) host.dataset.places = places.length; else delete host.dataset.places;
  let seat = 0; for(const t of tiles){ const g = t.dataset.game, n = places.indexOf(g);
    t.hidden = dark || n < 0 && g !== back; t.style.order = split ? n < 0 ? 9 : n : ""; if(host.dataset.all && n >= 0 && !dark) t.dataset.seat = seat++; else delete t.dataset.seat;
    if(split) t.dataset.slot = n < 0 ? "back" : n; else delete t.dataset.slot;
    t.classList.toggle("born", !!(split && came && came.seen && !came.seen.includes(g))); }
  if(dark) return sleep(p, letters, came);
  /* he may still be tapping away at the game he was in: he sees where he is before a tap chooses for him */
  const ride = came && came.walk && split && !app.reduced, past = P.passed(p), took = !ride ? 0 : app.state.flat ? 1.4 : rideFor(past.length);
  /* reading has begun: on the way there he goes over a bridge, once */
  const bridge = !!ride && !!s.two.on && !s.two.crossed; if(bridge){ s.two.crossed = true; app.save(); }
  openFrom = ride ? performance.now() + took * 1000 - 350 : 0; settleBy = openFrom && openFrom + 1600;
  /* the newest letter he has walks with him, and the others are at home in the places */
  const with_ = letters[letters.length - 1]; if(split){ pal.innerHTML = CART + friend(with_, HUES[letters.length % HUES.length]); pal.classList.toggle("ride", !!(came && came.walk) && !app.reduced); }
  const rest = letters.filter(c => c !== with_), at = p.step * 2 % Math.max(1, rest.length), others = all ? letters : rest.length ? [...rest.slice(at), ...rest.slice(0, at)] : letters;
  pack = real(app, "home", host, land = meadow(host, others, app.last, split ? { late: P.late(p, s.minutes), tree: P.tall(p.tree), walk: !!ride, past, view: P.view(p), from: p.step ? P.view(p, 1) : P.view(p), seed: p.step + p.tree, bridge, born: tiles.filter(t => t.classList.contains("born")).map(t => t.dataset.game), ducks: !!(came && came.walk) && Math.random() < .3 } : {}));
  clearTimeout(arrived); host.classList.toggle("riding", !!ride); host.style.setProperty("--ride", took - .2 + "s");
  if(ride){ chugs(took / .24 | 0, 120, 230); arrived = setTimeout(() => host.classList.remove("riding"), took * 1000 + 100); }
}
/* The end of the path. The tree grows, one after another they shut their eyes, and she says
   "All done!": here, and nowhere else. */
const MOST = 7;
function sleep(p, letters, came){
  const was = P.tall(p.tree), grew = P.grow(p), tree = P.tall(p.tree), beds = night.querySelector(".beds"), fresh = !!(came && came.walk) && !app.reduced; if(grew) app.save();
  beds.innerHTML = ""; night.style.setProperty("--tree", grew ? was : tree); requestAnimationFrame(() => night.style.setProperty("--tree", tree));
  letters.slice(-MOST).forEach((c, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "sleeper"; b.setAttribute("aria-label", "Letter " + c); b.innerHTML = friend(c, HUES[(i * 2 + 1) % HUES.length]);
    const f = b.firstChild, shut = on => f.classList.toggle("asleep", on); let nap = setTimeout(() => shut(true), fresh ? 1700 + i * 420 : 0);
    b.addEventListener("pointerdown", e => { e.preventDefault(); clearTimeout(nap); shut(false); b.hopped = performance.now(); if(host.classList.contains("real") === false) jiggle(f, app.reduced); V.label(c); nap = setTimeout(() => shut(true), 2200); });
    beds.appendChild(b);
  });
  pack = real(app, "home", host, bedtime(host, { tree, was: grew ? was : tree, fresh }));
  if(came){ const here = beds.firstChild; V.wait(fresh ? 1500 : 500).then(() => V.next(() => app.current === "home" && beds.firstChild === here, "prompt-alldone")); }
}
/* The same game, a little different each time he comes back to it: change.js. Gives back how many rounds of it he has played */
app.wear = (game, el) => { const n = app.mine.path.times[game] | 0; wear(el, game, n); return n; };
/* A game has come to the end of a round, and she has finished what she was saying. */
app.roundOver = game => {
  if(app.sample) return home();                     /* a grown-up was only looking */
  const s = app.state, all = P.GAMES.length, open = openNow(), seen = P.offer(s.path, s.choose, open);
  P.finished(s.path, game, s.choose, open); app.save();
  const go = () => { arriving = { walk: true, seen: s.choose < all ? [...seen.places, seen.back] : null }; home(); if(!app.reduced) iris(innerWidth / 2, innerHeight / 2); };
  if(app.reduced) return go();
  const here = playing; V.keep(700);                /* a name begun now would be cut off by the path */
  iris(innerWidth / 2, innerHeight / 2, true); setTimeout(() => { if(playing === here && app.current === game) go(); else document.querySelector(".iris")?.remove(); }, 230);
};
pal.addEventListener("pointerdown", e => { e.preventDefault(); const c = pal.textContent.trim(), r = pal.getBoundingClientRect(); land && land.hop && land.hop(); if(!host.classList.contains("real")) jiggle(pal.querySelector(".friend"), app.reduced); if(e.clientX > r.right + 4) S.toot(); else S.hop(); V.label(c); });      /* the engine toots, and he hears whose train it is */

/* His letters from the very beginning. His name and the switches stay as they are. */
function startOver(raw){
  try { localStorage.setItem(KEY + "/before", raw); } catch {}
  Object.assign(app.state, { hist: {}, set: [], soon: [], off: [], recent: [], since: 0, did: 0, round: 0, lastDay: "", parcelDay: "", tiredOn: "", forgive: true, rest: null, run: null, pairs: 0, first: {}, two: W.fresh() });
  L.begin(app.state);
}

try {
  const raw = localStorage.getItem(KEY);
  if(raw){
    const p = JSON.parse(raw) || {};
    const s = app.state;
    const only = l => [...new Set(l)].filter(c => L.LETTERS.includes(c));      /* what makes sense of a damaged save */
    s.hist = L.mend(p.hist);
    if(Array.isArray(p.set)) s.set = only(p.set);
    if(Array.isArray(p.off)) s.off = only(p.off);
    if(Array.isArray(p.soon)) s.soon = only(p.soon);
    s.name = typeof p.name === "string" ? p.name : "";
    if(Array.isArray(p.recent)) s.recent = p.recent;
    s.auto = p.auto !== false;
    if(!p.recent){                       /* saved before the levels: any he has never met come by parcel */
      s.set = s.set.filter(c => L.card(s.hist, c).seen);
      if(p.bring) s.soon = [L.upcoming(s)].filter(Boolean);
    }
    s.since = (p.since == null ? p.days : p.since) | 0;
    s.sounds = p.sounds !== false;
    s.small = p.small !== false;
    s.praise = !!p.praise;
    s.sayWord = p.sayWord !== false;
    s.still = !!p.still;
    s.flat = !!p.flat;
    s.sfx = p.sfx !== false;
    s.music = p.music !== false;
    s.round = p.round | 0;
    s.did = p.did == null ? null : p.did | 0;
    s.lastDay = p.lastDay || "";
    s.parcelDay = p.parcelDay || "";
    s.tiredOn = p.tiredOn || ""; s.forgive = p.forgive !== false; s.rest = p.rest ? { calm: p.rest.calm | 0 } : null;
    s.path = P.load(p.path);
    s.two = W.load(p.two); s.reading = p.reading !== false; s.first = {}; for(const c of W.STARTS){ const v = p.first && +p.first[c]; if(v > 0) s.first[c] = Math.min(W.TOP, v); }
    s.pairs = p.pairs ? Pairs.size(p.pairs) : 0;
    s.choose = P.CHOICES.includes(p.choose) ? p.choose : p.choose === 5 ? P.GAMES.length : 2;      /* 5 was all of them, until there were six */
    s.minutes = P.minutes(p);
    s.started = !!p.started;
    /* Everything before then was a grown-up trying it out, and she asked for it to start
       from the beginning. Once, and the old progress is put aside, not thrown away. */
    if(p.lastDay && !p.clean) startOver(raw);
  }
} catch {}
L.begin(app.state);
app.save();
/* Days he has played, not games: four games in one sitting is still one day. */
function countToday(){
  if(L.newDay(app.state, today())){ sitting = false; app.save(); }
}

/* A new letter is his from now on, in every game. */
app.join = c => {
  L.join(app.state, c);
  app.save();
  warm();
};
/* her clips for his letters, and for the one after, so its parcel is never silent */
const warm = () => V.warm(app.state.set.concat(L.upcoming(app.state) || []), wordFor, [...W.lines(app.state, V.recorded)]);

S.enable(app.state.sfx);
Tune.enable(app.state.music);
/* both ready before he opens a game. A device that can't do it just gets the drawings */
const solid = () => { if(!app.state.flat){ makeDeep(); setTimeout(makeStage, 60); } };
solid();

const games = {
  pop:    makePop(app),
  train:  makeTrain(app),
  wash:   makeWash(app),
  peek:   makePeek(app),
  party:  makeParty(app),
  plow:   makePlow(app),
  picnic: makePicnic(app),
  robot:  makeRobot(app),
  slide:  makeSlide(app),
  mail:   makeMail(app),
  wagons: makeWagons(app),
  book:   makeBook(app)
};
const parcel = games.arrive = makeArrive(app);
let playing = null, sitting = false;

function open(which){
  V.hush();                       /* his tap wins over anything still playing */
  if(playing && games[playing]) games[playing].leave();
  playing = which;
  countToday();                   /* on a home screen it can stay open for days */
  /* He starts with one he knows well: once, when he sits down to play. Rounds are short, and
     an easy one at the start of each would be one question in four that teaches him nothing. */
  if(!sitting) app.state.firstOfSession = true;
  sitting = true;
  const start = () => { playing = which; games[which].enter(); };
  const newcomer = L.arrival(app.state);
  if(!newcomer) return start();
  /* one parcel a day at most, whether he opens it or goes home: he came to play */
  app.state.parcelDay = app.state.lastDay; app.save();
  playing = "arrive";
  parcel.enter(newcomer, () => { parcel.leave(); start(); });
}
/* He wanders off, or a phone call arrives, and the tab goes to the background.
   Stop everything that moves or speaks until he comes back. */
document.addEventListener("visibilitychange", () => {
  const g = playing && games[playing];
  if(document.hidden){ V.hush(); sitting = false; }
  /* it was left lying on the path overnight: good morning */
  if(!document.hidden && app.current === "home" && app.state.path.day !== today()) app.show("home");
  if(!g) return;
  if(document.hidden) g.freeze && g.freeze();
  else g.thaw && g.thaw();
});
/* His minutes. Only while he is in a game, with the screen on, and somebody has touched it lately. */
const NOBODY = 45000; let ticked = performance.now(), touched = ticked, unsaved = 0;
document.addEventListener("pointerdown", () => { touched = performance.now(); }, { capture: true, passive: true });
setInterval(() => {
  const t = performance.now(), ms = Math.min(2000, t - ticked); ticked = t;      /* a tablet that was asleep has not been played on */
  if(!playing || every || app.sample || document.hidden || !panel.hidden || t - touched > NOBODY) return;
  P.spend(app.state.path, ms); if(++unsaved >= 5){ unsaved = 0; app.save(); }
}, 1000);
function home(){
  V.hush();
  if(playing && games[playing]) games[playing].leave();
  playing = null; if(app.sample){ app.sample = null; V.rehearse(false); }
  app.show("home");
}
/* A look at a game he has not got to yet, or that she has still to record. Nothing of it counts for him */
function lookAt(which){
  V.hush(); if(playing && games[playing]) games[playing].leave();
  const s = app.state, all = L.LETTERS, two = { ...W.fresh(), on: "look", ear: W.LETTERS_FROM, words: Object.fromEntries([...W.TWO, ...W.READ].map(w => [w, { slid: 2, box: 2, made: 0, days: 1, on: "", seen: 0 }])) };
  app.sample = { ...s, hist: Object.fromEntries(all.map(c => [c, { box: L.KNOWN, seen: 9, right: 9, wrong: 0, last: 0, days: 3, knew: true }])), set: [...all], off: [], soon: [], recent: [], first: { S: 3, M: 3, B: 3 }, two, path: P.fresh(), round: 0 };
  V.rehearse(true); playing = which; games[which].enter();
}

/* Into a game through a circle that opens from the place he tapped. The game is
   already there and already listening: this only lies on top, and touches go through it. */
function iris(x, y, shut){
  document.querySelector(".iris")?.remove();
  const i = document.createElement("i"); i.className = shut ? "iris shut" : "iris"; i.style.left = x + "px"; i.style.top = y + "px";
  if(!shut) i.addEventListener("animationend", () => i.remove()); document.body.append(i);
}

/* ---------- home ---------- */
let leaping = 0;
function chugs(n, from, gap){ const here = land; for(let i = 0; i < n; i++) setTimeout(() => { if(app.current === "home" && land === here) S.chug(); }, from + i * gap); }
document.addEventListener("pointerdown", () => { const t = performance.now(); if(t < openFrom) openFrom = Math.min(settleBy, Math.max(openFrom, t + 500)); }, { capture: true, passive: true });
for(const btn of document.querySelectorAll("[data-game]")){
  btn.addEventListener("click", () => {
    if(performance.now() < openFrom) return;
    if(leaping) return;                      /* the sheep is on its way: the first place he tapped wins */
    const game = btn.dataset.game, r = btn.getBoundingClientRect(), here = land;
    const go = () => { leaping = 0; if(app.current !== "home" || here !== land) return; open(game); if(!app.reduced) iris(r.left + r.width / 2, r.top + r.height / 2); };
    const wait = land ? land.leap(game) : 0;
    if(!wait) return go();
    V.hush(); Tune.want(false); if(pal.hidden) S.hop(); else { if(game !== "train") S.toot(); chugs(5, 60, 190); setTimeout(S.hop, wait.hit - 340); }
    setTimeout(() => S.landed(game), wait.hit); leaping = setTimeout(go, wait.all);
  });
  btn.addEventListener("pointerdown", () => btn.classList.add("down"));
  for(const e of ["pointerup", "pointercancel", "pointerleave"]) btn.addEventListener(e, () => btn.classList.remove("down"));
}
for(const btn of document.querySelectorAll("[data-home]")){
  btn.addEventListener("click", home);
}

/* ---------- grown-up settings ---------- */
const panel = $("#panel"), letterGrid = $("#letterGrid"), littleGrid = $("#littleGrid"), warn = $("#warn"), nameIn = $("#kidname");

const done = what => { warn.innerHTML = "<i></i>"; warn.firstChild.textContent = "Done. " + what; };      /* green; a warning is red */

/* Green: he has it. Outlined: she has tapped it, and it comes next, by parcel, unless he knows
   it already. Tap to add or take out. */
function drawLetters(){
  const s = app.state;
  letterGrid.innerHTML = littleGrid.innerHTML = "";
  for(const c of L.LETTERS){
    const b = document.createElement("button"), has = s.set.includes(c), coming = s.soon.includes(c);
    b.type = "button";
    b.textContent = c;
    b.setAttribute("aria-pressed", has ? "true" : "false");
    b.classList.toggle("coming", coming);
    if(coming) b.setAttribute("aria-label", L.spell(c) + ", coming next"); else if(L.little(c)) b.setAttribute("aria-label", L.spell(c));
    b.addEventListener("click", () => {
      warn.textContent = "";
      if(has){
        if(s.set.length <= 2){ warn.textContent = "Keep at least two letters."; return; }
        s.set = s.set.filter(x => x !== c);
        s.off.push(c);                    /* and it doesn't creep back by itself */
      } else if(coming) s.soon = s.soon.filter(x => x !== c);
      else { s.soon.push(c); s.parcelDay = ""; s.off = s.off.filter(x => x !== c); }
      drawLetters(); refreshProgress(); app.save();
      warm();
    });
    (L.little(c) ? littleGrid : letterGrid).appendChild(b);
  }
  const it = s.soon.length < 2, them = it ? "it" : "them";
  $("#coming").hidden = !s.soon.length;
  $("#comingText").textContent = `${L.list(s.soon.map(L.spell))}: ${it ? "it comes next, in a parcel" : "they come next, one a day he plays, each in its parcel"}. If he knows ${them} already, put ${them} in now and the game will see for itself.`;
  $("#knowsBtn").textContent = `He knows ${it ? "this one" : s.soon.length === 2 ? "both of these" : `all ${s.soon.length} of these`}`;
}
$("#knowsBtn").addEventListener("click", () => {
  const n = app.state.soon.length;
  L.knows(app.state); app.save(); warm(); drawLetters(); refreshProgress();
  done(n < 2 ? "It is in the game now." : "They are in the game now.");
});

/* What he is on with every letter, hardest thing first, and what comes next. */
function refreshProgress(){
  const s = app.state, next = L.upcoming(s);
  $("#report").textContent = L.report(s);
  const chips = cs => cs.map(c => `<i>${c}</i>`).join("");
  $("#ladder").innerHTML = L.LEVELS.map((l, i) => {
    if(!s.sounds && l.from === L.SOUND) return "";
    const on = s.set.filter(c => L.levelOf(L.card(s.hist, c).box) === i);
    return `<li${on.length ? "" : ' class="none"'}><b>${l.name}</b><span>${l.how}</span><div>${chips(on)}</div></li>`;
  }).reverse().join("");
  $("#suggest").hidden = !next;
  if(!next) return;
  $("#suggestTitle").textContent = "Next letter: " + L.spell(next);
  $("#suggestText").textContent = L.plan(s);
  $("#order").innerHTML = chips(L.queue(s));
  $("#suggestBtn").hidden = !!L.arrival(s);
  $("#suggestBtn").textContent = "Bring " + L.spell(next) + " next time he plays";
  $("#suggestBtn").onclick = () => { s.soon = [next, ...s.soon.filter(c => c !== next)]; s.parcelDay = ""; app.save(); drawLetters(); refreshProgress(); };
}

/* Two taps, so a stray one can't do it */
const over = $("#startOver"), OVER = over.textContent;
let sure = 0;
const calm = () => { clearTimeout(sure); sure = 0; over.textContent = OVER; };
over.addEventListener("click", () => {
  if(!sure){ over.textContent = "Tap again to clear his progress"; sure = setTimeout(calm, 5000); return; }
  calm(); startOver(JSON.stringify(app.state)); app.save(); warm();
  drawLetters(); refreshProgress();
  done("He starts again with " + app.state.set.join(", ") + ".");
});

nameIn.addEventListener("input", () => {
  const s = app.state, was = s.name;
  s.name = nameIn.value;
  if(s.name.trim() === was.trim()) return app.save();        /* only a space */
  /* What he has met stays. His own letters come next, the strongest effect in the
     research, and then the easiest of the rest. */
  if(nameIn.value.trim().length >= 2){
    s.off = s.off.filter(c => !nameIn.value.toUpperCase().includes(L.big(c)));
    warn.textContent = "";
    drawLetters(); refreshProgress();
    warm();
  }
  app.save();
});

function toggle(id, get, set){
  const el = $(id);
  el.addEventListener("click", () => {
    set(!get());
    el.setAttribute("aria-pressed", get() ? "true" : "false");
    app.save();
  });
}
toggle("#swAuto",   () => app.state.auto,    v => { app.state.auto = v; refreshProgress(); });
toggle("#swSmall",  () => app.state.small,   v => { app.state.small = v; refreshProgress(); });
toggle("#swSounds", () => app.state.sounds,  v => { app.state.sounds = v; refreshProgress(); });
toggle("#swReading", () => app.state.reading, v => { app.state.reading = v; drawNext(); if(app.current === "home") app.show("home"); });
toggle("#swStill",  () => app.state.still,   v => app.state.still = v);
toggle("#swFlat",   () => app.state.flat,    v => { app.state.flat = v; solid(); if(app.current === "home") app.show("home"); });
toggle("#swSfx",    () => app.state.sfx,     v => { app.state.sfx = v; S.enable(v); });
toggle("#swMusic",  () => app.state.music,   v => { app.state.music = v; Tune.enable(v); });
toggle("#swPraise", () => app.state.praise,  v => app.state.praise = v);
toggle("#swWord",   () => app.state.sayWord, v => app.state.sayWord = v);

/* Held, not tapped. It sits in the corner little hands rest on, and one tap used
   to drop him into a page of settings. A keyboard still opens it directly. */
let holdT = 0;
/* the path: how many places, how many minutes, and waking them up again */
function drawPath(){
  const s = app.state, p = s.path, names = Object.fromEntries([...$("#opens").children, ...$("#looks").children].map(b => [b.dataset.open, b.textContent]));
  for(const [id, v] of [["#chooseSeg", s.choose], ["#minutesSeg", s.minutes]]) for(const b of $(id).children) b.setAttribute("aria-pressed", +b.dataset.n === v ? "true" : "false");
  $("#pathNow").textContent = [p.fav && "His favourite so far: " + names[p.fav] + ".", P.over(p, s.minutes) ? "He has had his " + s.minutes + " minutes. The letters are asleep until tomorrow." : `Played today: ${Math.floor(p.used / 60)} ${s.minutes ? `of ${s.minutes} minutes` : p.used >= 60 && p.used < 120 ? "minute" : "minutes"}.`, p.tree && `His tree has grown ${p.tree} time${p.tree > 1 ? "s" : ""}: once for every day he got to the end.`].filter(Boolean).join(" ");
  $("#pathAgain").hidden = !P.over(p, s.minutes); $("#pathAgain").textContent = `Wake them up: ${s.minutes} more minutes today`;
}
for(const [id, key] of [["#chooseSeg", "choose"], ["#minutesSeg", "minutes"]]) $(id).addEventListener("click", e => { const b = e.target.closest("button[data-n]"); if(!b) return; app.state[key] = +b.dataset.n; app.save(); drawPath(); if(app.current === "home") app.show("home"); });
$("#pathAgain").addEventListener("click", () => { P.again(app.state.path); app.save(); closePanel(); if(app.current === "home") app.show("home"); });
$("#opens").addEventListener("click", e => { const b = e.target.closest("[data-open]"); if(!b || !app.state.started) return; closePanel(); open(b.dataset.open); });
$("#looks").addEventListener("click", e => { const b = e.target.closest("[data-open]"); if(!b || !app.state.started) return; closePanel(); if(openNow().includes(b.dataset.open)) open(b.dataset.open); else lookAt(b.dataset.open); });
/* what comes after the letters, how far he is, and what she has still to record */
function drawNext(){
  const now = openNow(), left = Object.keys(MISSING).filter(n => !W.LATER.some(w => n === "slow-" + w || n === "word-" + w)).length;      /* sixteen words are for much later, and nothing waits for them */
  $("#soonText").textContent = [W.report(app.state), left ? `${left} of your lines for these are still to be recorded, and he doesn't see a game before its lines are there. You can look at one now: your missing words are written on the screen, and nothing you do there counts for him.` : now.length < P.EVERY.length ? "You can look at one before he gets to it. Nothing you do there counts for him." : ""].filter(Boolean).join(" ");
  for(const b of $("#looks").children) b.classList.toggle("later", !now.includes(b.dataset.open));
}

const cog = $("#cog");
cog.addEventListener("pointerdown", () => {
  cog.classList.add("holding");
  holdT = setTimeout(() => { letGo(); openPanel(); }, 800);
});
function letGo(){ clearTimeout(holdT); cog.classList.remove("holding"); }
for(const e of ["pointerup", "pointerleave", "pointercancel"]) cog.addEventListener(e, letGo);
cog.addEventListener("contextmenu", e => e.preventDefault());
cog.addEventListener("click", e => {
  if(e.detail === 0) return openPanel();
  $("#hold").hidden = false;
  clearTimeout(cog.t); cog.t = setTimeout(() => { $("#hold").hidden = true; }, 1800);
});
let openedAt = 0;
function openPanel(){
  calm();
  openedAt = Date.now();
  if(app.state.started) home();        /* or the game talks on behind the settings */
  $("#hold").hidden = true;
  warn.textContent = "";
  nameIn.value = app.state.name;
  drawLetters();
  refreshProgress();
  drawPath(); drawNext();
  $("#swReading").setAttribute("aria-pressed", app.state.reading ? "true" : "false");
  $("#swAuto").setAttribute("aria-pressed",   app.state.auto    ? "true" : "false");
  $("#swSmall").setAttribute("aria-pressed",  app.state.small   ? "true" : "false");
  $("#swSounds").setAttribute("aria-pressed", app.state.sounds  ? "true" : "false");
  $("#swStill").setAttribute("aria-pressed",  app.state.still   ? "true" : "false");
  $("#swFlat").setAttribute("aria-pressed",   app.state.flat    ? "true" : "false");
  $("#swSfx").setAttribute("aria-pressed",    app.state.sfx     ? "true" : "false");
  $("#swMusic").setAttribute("aria-pressed",  app.state.music   ? "true" : "false");
  $("#swPraise").setAttribute("aria-pressed", app.state.praise  ? "true" : "false");
  $("#swWord").setAttribute("aria-pressed",   app.state.sayWord ? "true" : "false");
  panel.hidden = false;
}
function closePanel(){ nameIn.blur(); panel.hidden = true; }
$("#panelDone").addEventListener("click", closePanel);
panel.addEventListener("click", e => { /* the finger that opened it is still coming up */
  if(e.target === panel && Date.now() - openedAt > 900) closePanel(); });

/* ---------- boot ---------- */
/* The opening comes up every time the game is started, as it does in any game. One tap
   and he is in, and that tap is also what lets a phone make any sound at all. */
const start = $("#start"), go = $("#go");
let hello = null, going = 0, met = null;
function title(){
  start.classList.remove("loading"); try { sessionStorage.removeItem("again"); } catch {}      /* from here on the button does something */
  app.current = "start"; Tune.want(true); start.hidden = false;
  if(!app.state.flat){ start.classList.add("soon"); setTimeout(() => start.classList.remove("soon"), 2000); }
  pack = real(app, "start", start, app.hello = hello = opening(start));
}
go.addEventListener("click", () => {
  if(going) return;
  app.state.started = true;
  app.save();
  warm();
  const r = go.getBoundingClientRect();
  P.morning(app.state.path, today()); const late = asleep();
  const enter = () => { going = 0; start.hidden = true; arriving = { walk: false }; app.show("home"); if(!app.reduced) iris(r.left + r.width / 2, r.top + r.width / 2); };
  const wait = hello ? hello.go() : 0;
  S.hop();
  if(!late) V.say("prompt-letsplay", V.named("call"));      /* she talks while it happens, not before it */
  if(!wait) return enter();
  setTimeout(() => S.landed("party"), 60);
  setTimeout(() => iris(r.left + r.width / 2, r.top + r.width / 2, true), wait - 240);
  going = setTimeout(enter, wait);
});
go.addEventListener("pointerdown", () => go.classList.add("down"));
for(const e of ["pointerup", "pointercancel", "pointerleave"]) go.addEventListener(e, () => go.classList.remove("down"));
/* the letters are there to be touched too: they jump, and she says who it is */
start.addEventListener("pointerdown", e => { met = going || e.target.closest("#go") || !hello ? null : hello.poke(e.clientX, e.clientY); });
start.addEventListener("click", e => {
  if(going || !met || e.target.closest("#go")) return;
  S.hop(); if(met !== "sheep"){ V.hush(); V.say("letter-" + met.toLowerCase()); }
  met = null;
});

fontsReady().then(() => {
  if(app.state.started) warm();
  /* #path goes straight to it, and #meadow to all five places at once: for the tests, and for working on it */
  every = location.hash === "#meadow";
  if(app.state.started && ["#meadow", "#path"].includes(location.hash)){ start.hidden = true; return app.show("home"); }
  V.ready("prompt-letsplay", V.named("call"), "letter-a", "letter-b", "letter-c", "letter-d");
  for(const el of document.querySelectorAll(".screen")) el.hidden = true;
  title();
});

window.app = app; app.games = games;   /* handy when poking at it in the console */

/* ---------- carry the whole game onto the device ----------
   Registered quietly and allowed to fail: on file://, in a sandboxed frame, or
   anywhere without a secure context there is simply no service worker, and the
   game must still run exactly as before. Nothing here is on the path to a tap. */
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
if("serviceWorker" in navigator){
  if(local){
    /* on the Mac it is served from the folder: an offline copy would only ever
       be an old one */
    navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
  } else {
    const had = navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if(had && !playing && panel.hidden) location.reload();       /* a new version, and he is not in a game */
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(() => {});
    });
  }
}

/* ---------- a tablet in a three-year-old's hands ----------
   Two fingers must not zoom the page, a long press must not open a menu, and
   the things that answer to a touch must answer to a keyboard too. */
for(const e of ["gesturestart", "gesturechange", "dblclick", "dragstart"])
  document.addEventListener(e, x => x.preventDefault());
document.addEventListener("contextmenu", e => { if(!e.target.closest("#panel")) e.preventDefault(); });
document.addEventListener("touchmove", e => { if(e.touches.length > 1 && !e.target.closest("#panel")) e.preventDefault(); }, { passive: false });
document.addEventListener("click", e => {
  const b = e.detail === 0 && e.target.closest && e.target.closest(".bub,.wagon,.waiting,.engine,.door,.duck,.pegged,.bowl,.cake,.cand,.float");
  if(b) b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
});
