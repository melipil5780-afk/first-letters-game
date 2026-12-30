/* Mum's voice. Every word the child hears is a real recording — nothing synthetic. */
import { CLIPS, MISSING, pick as pickOne } from "./clips.js";

import { context, tapped } from "./sfx.js";
import { joints, grain, timeAt, pieces } from "./stretch.js";

/* Two ways to play a clip, because of the iPhone.
 *
 * Safari on a phone or tablet only lets an <audio> element make a sound if that
 * very element was started by a finished tap. Touching down does not count, and
 * nor does "the next word in her sentence". So on every visit after the first,
 * most of what she says would have been silently refused. An audio context is
 * unlocked once, by any tap at all, and after that every clip plays, instantly.
 *
 * So clips are decoded into the context the sound effects already use. One that is not in
 * yet is waited for. A single <audio> is kept for a device where none of that works.
 *
 * (Until 28 December 2026 every clip had an <audio> of its own as well, more than a hundred
 * of them, all woken by his first tap. A phone only lets a page have a few dozen.)
 */
const decoded = new Map();        /* name -> AudioBuffer */
const coming = new Map();         /* name -> the promise of one that is on its way */
let desk = null, box = null;      /* where they are decoded; and the one <audio> */
let busy = false;
let playing = null;               /* { name, stop } for whatever is sounding */

const file = name => "clips/" + name + ".mp3";
const speaker = () => box || (box = new Audio());

function decode(name){
  if(decoded.has(name)) return Promise.resolve();
  if(coming.has(name)) return coming.get(name);
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if(!Off || !window.fetch) return Promise.resolve();
  const p = fetch(file(name))
    .then(r => { if(!r.ok) throw 0; return r.arrayBuffer(); })
    .then(b => (desk = desk || new Off(1, 1, 44100)).decodeAudioData(b))
    .then(buf => { decoded.set(name, buf); }, () => {})          /* it didn't come: try again another time */
    .then(() => { coming.delete(name); });
  coming.set(name, p); return p;
}

/* Have these in memory before they are wanted. The opening line comes with the very first
   tap: read beforehand, it goes through the same player as the music and starts at once. */
export const ready = (...names) => names.filter(Boolean).forEach(decode);

/* Called on every finished tap, anywhere. Cheap once things are running. */
let primed = false;
/* Speech, so it should be heard even with the iPhone's ringer switched to silent. Asking
   is enough when the game has the page to itself. Inside somebody else's page, as on the
   link, Safari quietly ignores it (it goes by whether the frame may use a microphone) and
   the switch then mutes everything but <audio>. So there an <audio> of nothing plays round
   and round while he is here, and that makes the whole page count as playing sound. */
let hum = null;
function outLoud(){
  const s = navigator.audioSession;
  try { if(s) s.type = "playback"; } catch {}
  if(!/^Apple/.test(navigator.vendor || "") || (s && s.type === "playback")) return;
  if(!hum){
    const n = 8000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer);
    [["RIFF", 0], ["WAVEfmt ", 8], ["data", 36]].forEach(([t, at]) => [...t].forEach((c, i) => { b[at + i] = c.charCodeAt(0); }));
    v.setUint32(4, 36 + n, true); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); v.setUint32(40, n, true);
    hum = document.createElement("audio"); hum.loop = true;
    hum.src = "data:audio/wav;base64," + btoa(String.fromCharCode(...b));
  }
  if(hum.paused) hum.play().catch(() => {});
}
document.addEventListener("visibilitychange", () => { if(document.hidden && hum) hum.pause(); });
function unlock(){
  outLoud();
  tapped();
  if(primed) return;
  primed = true;
  const a = speaker(); if(a.paused !== false) try { a.load(); } catch {}      /* started by a tap once, it may play whatever it is given after that */
}
for(const e of ["touchend", "click", "keydown"])
  document.addEventListener(e, unlock, { capture: true, passive: true });

export function isBusy(){ return busy; }
/* Is any sound of hers coming out at this moment? */
export const talking = () => busy || !!playing;
/* May what he touches be answered at once? Yes if she is quiet, or only at "Where is the...".
   Never in the middle of a name; but once the name is out, its sound gives way if he has
   already gone on to another one, the same as behind the doors. */
export const mayStop = () => !talking() || (playing ? /^(prompt-(can|where)|hunt-what|robot-says|mail-|sound-|~)/.test(playing.name) : /^letter-/.test(ended.name));

/* Stop talking, at once. A child's finger always wins over a recording that is
   still playing: nothing he touches should sit there doing nothing because she
   is mid-sentence. */
export function hush(){ turn++; busy = false; stopClip(); }

/* Just the clip that is sounding. say() uses this between its own lines; hush()
   also ends the sentence. They used to be one function, so pressing Home cut off
   one word and then she carried on with the next one over the menu. */
function stopClip(){ const p = playing; playing = null; if(p) p.stop(); }

/* What is really in a recording. Every clip has its own bit of quiet at each end and its
   own loudness, whichever day she made it, so "B ... b" came out with a different gap each
   time and "leaf" was half as loud as the cheer after it. Read once, in seconds:
   where her voice starts and ends, and how much to turn it up or down. */
const LEVEL = .22;
/* A phone's speaker hardly plays anything low, and "mmm", "B" and "moon" are mostly low.
   So most of how loud a clip counts as is what is left of it above about 500 Hz. */
const facts = new Map();
function about(name){
  if(facts.has(name)) return facts.get(name);
  const buf = decoded.get(name); if(!buf) return null;
  const d = buf.getChannelData(0), n = Math.round(buf.sampleRate / 100), loud = [], thin = [], k = 1 / (1 + 2 * Math.PI * 500 / buf.sampleRate); let peak = 0, hi = 0, was = 0, hi2 = 0, was2 = 0;
  for(let i = 0; i + n <= d.length; i += n){ let s = 0, h = 0; for(let j = i; j < i + n; j++){ const x = d[j]; s += x * x; const v = Math.abs(x); if(v > peak) peak = v;
    hi = k * (hi + x - was); was = x; hi2 = k * (hi2 + hi - was2); was2 = hi; h += hi2 * hi2; } loud.push(Math.sqrt(s / n)); thin.push(Math.sqrt(h / n)); }
  const most = l => [...l].sort((a, b) => b - a)[Math.floor(l.length * .05)] || 0;
  const top = most(loud), heard = top ** .3 * (most(thin) * 1.7) ** .7, floor = top * .04;
  const first = loud.findIndex(v => v > floor); let last = loud.length - 1; while(last > first && loud[last] <= floor) last--;
  const f = top && first >= 0
    ? { from: Math.max(0, first / 100 - .03), to: Math.min(buf.duration, (last + 1) / 100 + .08), gain: Math.max(.35, Math.min(LEVEL / heard, 5, .30 / top, .97 / peak)) }
    : { from: 0, to: buf.duration, gain: 1 };
  facts.set(name, f); return f;
}

/* The same recording from the far end of a tunnel: said again, softly, once she has finished.
   Never while she is still saying it. A room that rings makes speech harder to follow, and most of
   all for the youngest, and B, D and V are a hair apart as it is. */
export const echo = name => "~" + name;
const AWAY = .36;

/* A grown-up is looking at a game before its lines are there (from the settings, never while he plays). What is
   missing is written down for as long as it would take her to say it. It is never said by anybody else. */
let rehearsing = false;
export function rehearse(on){ rehearsing = on; document.querySelector(".unsaid")?.remove(); }
function written(name){
  document.querySelector(".unsaid")?.remove(); if(!rehearsing) return Promise.resolve();
  const e = document.createElement("div"); e.className = "unsaid"; e.innerHTML = "<small>your voice, once it is recorded</small><b></b>"; e.lastChild.textContent = MISSING[name]; document.body.append(e);
  return new Promise(res => { let over = false; const me = { name, stop(){ if(over) return; over = true; clearTimeout(t); setTimeout(() => e.remove(), 350); if(playing === me) playing = null; res(); } }, t = setTimeout(() => { ended = { name, at: performance.now() }; me.stop(); }, 650 + MISSING[name].length * 45); playing = me; });
}

/* how long a line of hers takes, in milliseconds: the words of a sentence light up as she reads it */
export function lasts(name){ if(name in MISSING) return 650 + MISSING[name].length * 45; const f = about(name); return f ? (f.to - f.from) * 1000 : 2000; }

const PATIENT = 3000;             /* how long she waits for a recording that is still on its way */
export function play(called){
  const far = called[0] === "~", name = far ? called.slice(1) : called;
  if(name in MISSING){ stopClip(); return written(name); }
  return new Promise(res => {
    stopClip();
    if(document.hidden) return res();            /* never from a hidden tab */
    let t = 0, over = false, halt = () => {};
    const me = { name: called, stop(){ if(over) return; over = true; clearTimeout(t); halt(); if(playing === me) playing = null; res(); }, end(){ if(!over) ended = { name: called, at: performance.now() }; me.stop(); } };
    playing = me;

    const c = context();
    const go = () => {
      const src = c.createBufferSource(), g = c.createGain();
      const { from, to, gain: loud } = about(name), gain = far ? loud * AWAY : loud;
      src.buffer = decoded.get(name); g.gain.value = gain; src.connect(g); g.connect(c.destination);
      src.onended = me.end;
      /* a few milliseconds of fade, or being cut short makes a click */
      halt = () => { try { const now = c.currentTime;
        g.gain.setValueAtTime(gain, now); g.gain.linearRampToValueAtTime(0, now + .02); src.stop(now + .03); } catch {} };
      src.start(0, from, to - from);
      t = setTimeout(me.stop, (to - from) * 1000 + 700);
    };
    const element = () => {
      const a = speaker();
      halt = () => { a.onended = null; try { a.pause(); } catch {} };
      a.src = file(name); a.onended = me.end; a.volume = far ? AWAY : 1;
      const p = a.play();
      if(p && p.catch) p.catch(me.stop);
      t = setTimeout(me.stop, 9000);
    };
    if(!c) return element();
    if(decoded.has(name) && c.state === "running") return go();
    /* It is still on its way, or he is just back from a call, or this is his very first tap.
       An <audio> would be refused then, so she waits a moment rather than say nothing. */
    const awake = c.state === "running" ? null : c.resume().catch(() => {});      /* asked for now, while it is still his tap */
    (async () => {
      if(!decoded.has(name)) await Promise.race([decode(name), wait(PATIENT)]);
      if(!over && c.state !== "running") await Promise.race([awake || c.resume().catch(() => {}), wait(500)]);
      if(over) return;
      if(decoded.has(name) && c.state === "running") go(); else element();
    })();
  });
}

export const wait = ms => new Promise(r => setTimeout(r, ms));

/* Say several things in a row, with a breath between. */
/* Returns true if she got to the end, false if his finger cut her off. Anything
   that happens *after* a line must check, or an interrupted sentence will carry
   on and move the screen out from under him. That bug cost an afternoon. */
export async function say(...names){
  busy = true;
  const mine = ++turn;
  try {
    const lines = names.filter(Boolean);
    /* straight after something else she said, she takes the same breath as between two
       lines. Not when he has just touched something: that is answered at once */
    const since = performance.now() - ended.at, rest = ended.name ? breath(ended.name, lines.find(x => typeof x === "string") || "") - since : 0;
    if(rest > 20 && performance.now() - finger > 250){ await wait(rest); if(turn !== mine) return false; }
    for(const [i, n] of lines.entries()){
      if(typeof n === "function"){ n(); continue; }          /* something to do as she gets to that word */
      const next = lines.slice(i + 1).find(x => typeof x === "string");
      await play(n);
      /* nobody heard it if he is out of the app: that is not a question asked */
      if(turn !== mine || document.hidden) return false;
      if(next) await wait(breath(n, next));
      if(turn !== mine) return false;
    }
    return turn === mine;
  } finally { if(turn === mine) busy = false; }
}
let turn = 0;
let ended = { name: "", at: 0 }, finger = 0;       /* the last line she got to the end of, and his last touch */
document.addEventListener("pointerdown", () => { finger = performance.now(); }, { capture: true, passive: true });
/* The quiet between two of her lines, on top of the tenth of a second or so left on the
   clips themselves. A name and its sound belong together; a new thought gets longer. */
const breath = (a, b) => /^(prompt-(can|where)|hunt-whatst|robot-says)/.test(a) ? 110 : /^letter-/.test(a) && /^sound-/.test(b) ? 170 : /^cheer-/.test(a) || /^cheer-/.test(b) ? 300 : 230;

/* She asks for a letter: by its name, or once he is learning its sound, by its name and
   then its sound. Never the bare sound: "Where is the... ah?" is not what an A is called.

   `heard` is called once enough of the letter has been said to answer it. It used to be
   when she had finished, so a boy quick enough to pop it while she was still saying
   "nnnn" got nothing for knowing. `named` is called as she begins to say it: that is when a
   letter he needs to see comes into view, so he sees it and hears it together. Resolves
   true if she got to the end. */
const ENOUGH = 600;          /* near the end of the name. A tap before that was on its way before he heard it */
export const question = (c, sound, heard, named) => riddle([ask()], called(c, sound), heard, named);
/* The same with other words: what she says first, and then what he has to hear before he can answer */
export function riddle(before, key, heard, named = () => {}, enough = ENOUGH){
  let mine = 0;
  const line = say(...before, named, () => setTimeout(() => { if(turn === mine && !document.hidden) heard(); }, enough), ...key);
  mine = turn;
  return line;
}

/* Fire and forget — used for the little labels that must not block play. */
export function blurt(name){ if(name){ turn++; busy = false; play(name); } }

/* A letter he touches while nothing is being asked says who it is, but never on top of her:
   drummed on, they used to cut each other off and he heard "b", "d", "b" and no names.
   False if she was talking; then it only wobbles. */
export const label = c => quietly(letterClip(c));
export function quietly(name){ if(!name || !free()) return false; blurt(name); return true; }

/* She has something to say next. Until she does, what he touches makes no more words: a boy
   who never stopped tapping kept her saying names, and the next question never came. */
let kept = 0;
export const keep = (ms = 500) => { kept = performance.now() + ms; };
const free = () => !talking() && performance.now() >= kept;

/* Waits for her to finish, but not for ever. */
export async function done(ms = 2500){ for(const t = performance.now(); talking() && performance.now() - t < ms;){ keep(200); await wait(60); } }
/* Says it as soon as she has finished what she is saying, if he is still here. */
export async function next(here, ...names){ await done(); return here() && say(...names); }

/* Things to tell him, one after another, when his finger is quicker than her voice. */
export function makeLine(){
  let jobs = [], going = null;
  const go = async () => { while(jobs.length) try { await jobs.shift().f(); } catch(e){ console.error(e); } going = null; };      /* one that goes wrong must not silence the rest */
  return {
    add(f, key){ if(!jobs.some(j => key && j.key === key)) jobs.push({ f, key }); return going || (going = go()); },
    only(f){ jobs = []; return this.add(f); },
    waiting: () => jobs.length, busy: () => !!going, clear(){ jobs = []; }
  };
}

export const letterClip = c => "letter-" + c.toLowerCase();
export const soundClip  = c => "sound-"  + c.toLowerCase();
export const wordClip   = w => "word-"   + w;

/* What he hears for a letter: its name, and its sound after it: "B, b". Always both when he
   has found it; in the question only once he is on to sounds. Never the sound alone, or he meets a B that is suddenly called something else. */
export const called = (c, sound) => sound ? [letterClip(c), soundClip(c)] : [letterClip(c)];

/* He found it, in every game: its name and its sound, then its word, and then how well he did.
   The letter comes first because it is what he has just learned something about.
   `onName` and `onWord` are for the eyes: the letter hops as she names it, and its picture
   comes on the word itself. */
export const found = (c, sound, cheer, word, onName = () => {}, onWord = () => {}) => say(onName, ...called(c, sound), word && onWord, word, cheer);

/* Everything about one letter: its name, its sound and its word. Hearing the name
   and the sound together is the best-supported finding there is on teaching
   letters. If she has recorded all three in one breath, that recording wins. */
export const teach = (c, word) => CLIPS.sayit[c.toUpperCase()] ? [CLIPS.sayit[c.toUpperCase()]] : [letterClip(c), soundClip(c), wordClip(word)];

/* Where the last word starts in a recording that says several things, in milliseconds:
   "B ... b-b-b ... ball" turns into a ball on "ball". Read off the recording itself,
   because she takes a different time over every one. The end of a word can be a little
   burst of its own (the p of "cup"), so it counts back over anything shorter than a
   breath. Null until the recording is in memory. */
const words = new Map();
export function lastWord(name){
  if(words.has(name)) return words.get(name);
  const buf = decoded.get(name); if(!buf) return null;
  const d = buf.getChannelData(0), n = Math.round(buf.sampleRate / 50), loud = [];
  for(let i = 0; i + n <= d.length; i += n){ let s = 0; for(let j = i; j < i + n; j += 4) s += d[j] * d[j]; loud.push(Math.sqrt(s / (n / 4))); }
  const floor = [...loud].sort((a, b) => b - a)[Math.floor(loud.length * .05)] * .10;
  let i = loud.length - 1; while(i > 0 && loud[i] < floor) i--;
  let start = i; for(let quiet = 0; i >= 0 && quiet < 13; i--) if(loud[i] < floor) quiet++; else { quiet = 0; start = i; }
  const skip = about(name).from * 1000, ms = start * 20 - skip, all = buf.duration * 1000, at = ms > all * .4 && ms < all * .95 ? ms : all * .72;
  words.set(name, at); return at;
}

/* The two pieces of a robot's word, "sss ... un": when the first one ends and when the second begins, in
   milliseconds from the start. A fair guess until the recording is in memory. */
export function twoParts(name){
  const buf = decoded.get(name); if(!buf) return [500, 900];
  const f = about(name); return pieces(buf.getChannelData(0), buf.sampleRate, f.from, f.to).map(t => (t - f.from) * 1000);
}

/* The slide: her slow word, "sssuuunnn", going along with his finger (stretch.js). `at` says how long each letter of
   it lasts, in seconds; go(p) is where he is now, from 0 to n; still() is that he has stopped, and she holds the
   sound for a moment and is quiet. Null where it can't be done, or it isn't in memory yet. */
const HOP = .03, HELD = 420;
export function glide(name, n){
  const c = context(), buf = decoded.get(name); if(!c || !buf || c.state !== "running") return null;
  stopClip(); turn++; busy = false;
  const d = buf.getChannelData(0), R = buf.sampleRate, f = about(name), at = joints(d, R, f.from, f.to, n), hop = Math.round(R * HOP), out = c.createGain();
  out.gain.value = 0; out.connect(c.destination);
  let p = 0, last = null, next = 0, on = false, rest = 0, over = false;
  const lay = () => {
    if(document.hidden) return me.stop(); if(!on) return;
    if(next < c.currentTime){ next = c.currentTime + .015; last = null; }
    for(; next < c.currentTime + .075; next += HOP){
      last = grain(d, R, last, Math.round(timeAt(at, p) * R), hop);
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.connect(g); g.connect(out);
      g.gain.setValueAtTime(0, next); g.gain.linearRampToValueAtTime(1, next + HOP); g.gain.linearRampToValueAtTime(0, next + 2 * HOP); s.start(next, last / R, 2 * HOP + .005);
    }
  };
  const loud = (v, t) => { try { const now = c.currentTime; out.gain.cancelScheduledValues(now); out.gain.setTargetAtTime(v, now, t); } catch {} };
  const pump = setInterval(lay, 12);
  const me = playing = { name: "glide", get on(){ return on; }, at: at.slice(1).map((v, i) => v - at[i]),
    go(x){ if(over) return; clearTimeout(rest); rest = 0; p = Math.max(p, Math.min(n, x)); if(!on){ on = true; loud(f.gain, .012); } if(p >= n) this.still(0); },
    still(ms = HELD){ if(over || rest || !on) return; rest = setTimeout(() => { loud(0, .05); rest = setTimeout(() => { on = false; rest = 0; }, 160); }, ms); },
    stop(){ if(over) return; over = true; clearTimeout(rest); clearInterval(pump); loud(0, .02); setTimeout(() => out.disconnect(), 200); if(playing === me) playing = null; } };
  return me;
}

/* still hers to say? Something else may have been said since */
export const gliding = g => !!g && playing === g;

/* Sound tied to the finger.
 * Endless Alphabet's one great idea: while the child is moving the letter, the
 * letter keeps speaking. Rather than looping a clip into a machine-gun, this
 * re-triggers it every time the finger has travelled far enough — so the sound
 * is caused by his own movement, which is the whole point.
 */
export function dragVoice(name, perPx = 170, minGap = 420){
  let travel = 0, last = 0, px = null, py = null;
  return {
    start(x, y){ px = x; py = y; travel = 0; last = Date.now(); if(free()) blurt(name); },
    move(x, y){
      if(px === null){ px = x; py = y; return; }
      travel += Math.hypot(x - px, y - py); px = x; py = y;
      const now = Date.now();
      if(travel >= perPx && now - last >= minGap && free()){ travel = 0; last = now; blurt(name); }
    },
    stop(){ px = py = null; }
  };
}

/* Fetch what she may be about to say, what he needs first: the question, his letters, and
   then everything else she has actually recorded (from the generated manifest: a list
   written out by hand here went stale the moment a new clip was added, and the failure was
   silent). A few at a time, so that one that is wanted now isn't behind a hundred others. */
const AT_ONCE = 6;
let line = [], loading = 0;
/* These are needed in a moment: her slow word can only go with his finger from memory. Waits for them, but never long */
export const getReady = (...names) => Promise.race([Promise.all(names.filter(n => n && !(n in MISSING)).map(n => decode(n))), wait(PATIENT)]);
export function warm(set, wordFor, first = []){
  line = [...new Set([].concat(CLIPS.prompt, first,
    set.flatMap(c => [letterClip(c), soundClip(c), wordClip(wordFor(c))]), set.map(c => CLIPS.sayit[c.toUpperCase()]),
    CLIPS.hunt, CLIPS.react, CLIPS.cheer, CLIPS.name, CLIPS.party, CLIPS.touch, CLIPS.retry, CLIPS.open, CLIPS.end))].filter(Boolean);
  more();
}
function more(){
  while(loading < AT_ONCE && line.length){
    const n = line.shift(); if(decoded.has(n) || coming.has(n)) continue;
    loading++; decode(n).then(() => { loading--; more(); });
  }
}

/* Praise. Every recording but one names what he DID ("You found it!").
 * "Clever boy!" is praise of the child rather than the act, which the evidence
 * says builds less persistence. It is off unless a grown-up asks for it. */
const PERSON = "cheer-6";
/* "You kept going." and "That was a tricky one." are for when it was, and he did. */
const EFFORT = ["cheer-16", "cheer-17"];
/* Every one of them comes round before any comes again, so he never hears the same praise
   twice running. */
const bags = {};
function fromBag(key, list){
  if(!list.length) return null;
  let left = (bags[key] || []).filter(n => list.includes(n));
  if(!left.length) left = list.filter(n => n !== bags[key + "/last"] || list.length < 2);
  const n = pickOne(left); bags[key] = left.filter(x => x !== n); bags[key + "/last"] = n;
  return n;
}
/* "You looked carefully." and "Well spotted!" say what we want him to do, so they are only
   said when he did it. */
const CAREFUL = ["cheer-11", "cheer-12"];
/* She says something nice when it tells him something: that he has got better at it. And more
   while it is new or hard for him, when a three-year-old needs it from outside, fading as he
   gets to know the letter and finding it is the fun of it. Said every time it stops meaning
   anything, and it held up the game: his letter, its word and the sparkle are there whatever
   she says. `how` is from ask.js:
     "hard"     he missed this one last time and knows it now: always
     "up"       he has just gone up a step with it: always
     "waited"   he listened first: now and then, and it may be for looking carefully
     ""         now and then
     "helped"   she had shown him which one: nothing. It used to be always, so a boy who tapped
                everything till one worked was praised every time, and one who listened one
                time in three
   Nothing comes back when there is nothing to say. */
let quiet = 0, gap = 1;
export const OFTEN = [[1, 2], [2, 4], [4, 6]];      /* one in how many: new or hard for him, getting there, knows it */
export function cheer(allowPerson, how = "", need = 1){
  if(how === "helped") return null;
  const [least, most] = OFTEN[need];
  if(how !== "hard" && how !== "up" && ++quiet < Math.min(gap, most)) return null;
  quiet = 0; gap = least + Math.floor(Math.random() * (most - least + 1));
  const effort = CLIPS.cheer.filter(n => EFFORT.includes(n)), careful = CLIPS.cheer.filter(n => CAREFUL.includes(n));
  if(how === "hard" && effort.length && Math.random() < 0.6) return fromBag("effort", effort);
  if(how === "waited" && careful.length && Math.random() < 0.4) return fromBag("careful", careful);
  if(allowPerson && Math.random() < 0.25) return PERSON;
  const action = CLIPS.cheer.filter(n => n !== PERSON && !EFFORT.includes(n) && !CAREFUL.includes(n));
  return fromBag("cheer", action) || pickOne(CLIPS.cheer);
}

export const retry = () => pickOne(CLIPS.retry);

const ASKS = ["prompt-canyoufind","prompt-whereis"];
export const ask = () => ASKS[Math.floor(Math.random() * ASKS.length)];

/* ---------- the half-second ones ----------
 *
 * These play the instant he touches anything at all, right or wrong, letter or
 * empty water. A thing that answers every touch is the whole difference between
 * a toy and a worksheet, and it is what the game was missing.
 *
 * Two rules keep it from becoming noise: never the same one twice running, and
 * never on top of something she is in the middle of saying — a reaction must
 * not talk over the letter he just asked for. */
let lastReact = null, reactedAt = -9999;

/* What fits what he touched. They used to come out of one bag, so a balloon could say
   "Shhh..." or "Ready?", and an empty bubble "You got it!" while she was asking for a
   letter, which told him he was right. The rest of the recordings belong to one moment
   each ("Here it comes!" is the train) and are only ever played there. Never "Aah!":
   to somebody learning letters, that is the sound of one. */
const FITS = {
  pop:    ["pop", "wow", "haha", "ooh"],                  /* an empty bubble, a balloon */
  water:  ["splash", "haha", "ooh"],
  tickle: ["haha", "silly", "boing"],                     /* a letter, the sun, a door he shuts */
  foam:   ["ooh", "aah", "wow"],                          /* something shows in the foam */
  pour:   ["more", "wow", "ooh"],
  poured: ["wow", "lookatthat", "ooh"],                   /* the last of the cake, sprinkles */
};
const AGAIN = 2200;                    /* patting the water is not a conversation, and she has a letter to ask for */

/* For a touch that is just a touch. Skipped while she is talking, so the game
   never shouts over itself. */
export function reactIfQuiet(what){
  if(!free() || performance.now() - reactedAt < AGAIN) return false;      /* a blurted letter counts too: "D" was being cut off by "ooh" */
  const all = FITS[what].map(n => has("react-" + n)).filter(Boolean), n = pickOne(all.filter(n => n !== lastReact)) || all[0];
  if(!n) return false;                 /* none recorded yet: stay silent */
  lastReact = n; reactedAt = performance.now();
  play(n);
  return true;
}

/* A clip by name, but only if she has recorded it; otherwise nothing, and
   say() steps over nothing. */
export const has = n => (Object.values(CLIPS).some(v => Array.isArray(v) && v.includes(n)) || rehearsing && n in MISSING ? n : null);
/* Really recorded, and not only written on the screen */
export const recorded = n => !(n in MISSING) && !!has(n);
/* The recordings with his name in them: look, turn, your, call... */
export const named = which => has("name-" + which);
