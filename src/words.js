/* From letters to words. Only rules in here, no pictures and no sound, so it can be tested.
 *
 *   The picnic   hearing how a word starts. It belongs with the letters, not after them:
 *                letters and listening taught together did better than letters alone.
 *   Level two    the robot (two pieces of a word become one), the slide (the sounds of a
 *                word run into each other along its letters) and the mail (he reads one).
 *
 * Why it is like this: docs/how-children-learn.md. How it was planned: docs/level-two.md.
 *
 * Level two opens by itself once he has mastered every letter of FOUR words, big and little
 * (his mother's decision, 30 December 2026). "Mastered" is as strict as it was: found by ear
 * on three different days, by its sound as well, and among letters that look like it. A word is
 * his once its own letters are, so nothing he is asked to read has a letter he doesn't know.
 *
 * The rule about luck is the one the letters have: a right one counts one, or a half when there
 * were only two, and a miss takes back two. A boy who taps anything goes nowhere.
 */
import { big, little, card, KNOWN, EAR, SETTLED, DAYS_TO_KNOW, shuffle, played, touched } from "./learn.js";

/* ---------- how a word starts ---------- */

/* Which sound a letter's own word begins with. X is missing: no word he knows starts with it.
   C, K and Q start with one and the same sound, so they are never up together. */
const SOUND = { C: "k", K: "k", Q: "k" };
const soundOf = c => SOUND[c] || c;
/* Close to each other in the ear, or nearly. Kept apart until he is good at it */
const CLOSE = ["BP", "DT", "GK", "FV", "SZ", "MN", "AEIOU", "GJ", "WV", "TK", "CGQ"];
const near = (a, b) => soundOf(a) === soundOf(b) || CLOSE.some(g => g.includes(a) && g.includes(b));
export const STARTS = "ABCDEFGHIJKLMNOPQRSTUVWYZ".split("");      /* all but X */

/* `first`: a small ladder for each letter. From OTHER_WAY on it is turned round: not "What starts
   with S, s?" but "Sun. What does it start with?", which is how the game finds out that he
   knows the sound. (She always says the name with it, so nothing else can.) */
export const OTHER_WAY = 3, HEARS = 6, TOP = 8;
/* one thing to choose from is no answer at all: right, it says nothing about him */
const step = (box, ok, n) => Math.max(0, Math.min(TOP, ok ? box + (n > 2 ? 1 : n > 1 ? .5 : 0) : box - 2));
export const starts = (s, c) => +(s.first || {})[big(c)] || 0;

/* The letters that can be asked: he has found them by ear at least once or twice, and they have a word */
export const canStart = s => STARTS.filter(c => s.set.some(x => big(x) === c && card(s.hist, x).box >= EAR));
export const PICNIC_FROM = 3;
export const picnicReady = s => canStart(s).length >= PICNIC_FROM;

/* The next thing to pack. { c, back, group }: the letter, whether it is turned round, and which letters'
   things (or the letters themselves) are there to choose from. The least sure come first, but not always */
export function packing(s, used = [], rnd = Math.random, back = true){
  const all = canStart(s), left = all.filter(c => !used.includes(c)), pool = left.length ? left : all;
  const c = shuffle(pool, rnd).sort((a, b) => starts(s, a) - starts(s, b))[rnd() < .65 ? 0 : Math.floor(rnd() * pool.length)];
  const box = starts(s, c), others = shuffle(all.filter(x => soundOf(x) !== soundOf(c)), rnd).sort((a, b) => box < HEARS ? near(a, c) - near(b, c) : 0), n = box < 1 ? 1 : 2, group = [c];
  for(const x of others) if(group.length <= n && !group.some(y => soundOf(y) === soundOf(x))) group.push(x);
  return { c, back: back && box >= OTHER_WAY, group };
}
export function packed(s, c, ok, n){ s.first = s.first || {}; s.first[big(c)] = step(starts(s, c), ok, n); played(s); for(const x of s.set) if(big(x) === big(c)) touched(s.hist, x); }

/* ---------- the words ---------- */

/* Put together from two pieces by ear. Every one has a recording and a picture from level one */
export const PIECES = { sun: ["s", "un"], moon: ["m", "oon"], fish: ["f", "ish"], leaf: ["l", "eaf"], nest: ["n", "est"], rain: ["r", "ain"], van: ["v", "an"], jam: ["j", "am"], hat: ["h", "at"], cup: ["c", "up"], duck: ["d", "uck"], goat: ["g", "oat"] };
/* Slid along and read. They start with a sound that can be held, which is the easier kind, and have
   three letters, each making the sound he knows it by */
export const READ = "sun fan van man mom run map mop net nut leg log lip rug red nap".split(" ");
export const FOUR = 4;

/* He has mastered it, once. A letter that slips for a day doesn't close anything */
export const mastered = (s, c) => { const a = s.hist[c]; return !!a && (!!a.knew || (a.box | 0) >= KNOWN); };
export const spells = (s, w) => [...w].every(c => mastered(s, c) && mastered(s, big(c)));
export const his = (s, has = () => true) => READ.filter(w => has(w) && spells(s, w));

export const fresh = () => ({ on: "", crossed: false /* the bridge: once */, ear: 0, robots: 0, words: {} });
/* what was saved, as far as it makes sense */
export function load(p){
  const t = fresh(); if(!p || typeof p !== "object") return t;
  if(typeof p.on === "string") t.on = p.on; t.crossed = !!p.crossed;
  t.ear = Math.max(0, Math.min(TOP, +p.ear || 0)); t.robots = Math.max(0, p.robots | 0);
  for(const w of READ){ const a = p.words && p.words[w]; if(a && typeof a === "object") t.words[w] = { slid: Math.max(0, a.slid | 0), box: Math.max(0, Math.min(TOP, +a.box || 0)), days: a.days | 0, on: typeof a.on === "string" ? a.on : "", seen: a.seen | 0 }; }
  return t;
}
export const word = (s, w) => (s.two && s.two.words[w]) || { slid: 0, box: 0, days: 0, on: "", seen: 0 };
const touch = (s, w) => s.two.words[w] || (s.two.words[w] = { ...word(s, w) });

/* Has it opened? Once it has, it stays open. `has`: is there a recording of that word? A grown-up can
   hold it back (s.reading === false) */
export function opens(s, day, has){
  if(s.reading === false) return false;
  if(s.two.on) return true;
  if(his(s, has).length < FOUR) return false;
  s.two.on = day || "yes"; return true;
}

/* ---- the robot ---- */
/* By ear alone does little for reading, so after a few right ones the letters appear on its front */
export const LETTERS_FROM = 3, ENOUGH_ROBOTS = 6;
export const showsLetters = (s, w) => s.two.ear >= LETTERS_FROM && [...PIECES[w][0]].every(c => s.set.includes(c));
export function robotSays(s, used = [], has = () => true, rnd = Math.random){
  const all = Object.keys(PIECES).filter(has), left = all.filter(w => !used.includes(w)), pool = left.length ? left : all, w = shuffle(pool, rnd)[0];
  /* at first the others begin differently, and later one of them begins like it if there is one */
  const n = s.two.ear < 1 ? 1 : 2, others = shuffle(all.filter(x => x !== w && x[0] !== w[0]), rnd);
  return { w, group: [w, ...others.slice(0, n)] };
}
export function heard(s, ok, n){ s.two.ear = step(s.two.ear, ok, n); played(s); }

/* ---- the slide ---- */
/* It opens once he puts two pieces together. Nothing on it can go wrong, so if the robot stays hard it opens anyway */
export const slideReady = s => s.two.ear >= LETTERS_FROM || s.two.robots >= ENOUGH_ROBOTS;
/* three to a round: one that is new or nearly, and otherwise those he has slid least lately */
export function sliding(s, used = [], has = () => true, rnd = Math.random){
  const all = his(s, has), left = all.filter(w => !used.includes(w)), pool = left.length ? left : all, met = pool.filter(w => word(s, w).slid), brandNew = pool.filter(w => !word(s, w).slid);
  /* one new word at a time: he meets it, and the next is one he has met */
  const from = brandNew.length && (!met.length || !used.some(w => word(s, w).slid < 2)) ? brandNew.slice(0, 1) : met.length ? met : pool;
  return shuffle(from, rnd).sort((a, b) => word(s, a).seen - word(s, b).seen)[0];
}
export function slid(s, w){ const a = touch(s, w); a.slid++; a.seen = ++s.round; played(s); }

/* ---- the mail ---- */
export const PRACTISED = 2, MAIL_FROM = 4;
/* The wrong ones start with the same letter: with hat, van and sun one letter is enough to win. So a word
   can only be asked if two others begin like it, and the ones that differ in one letter come first */
const same = (a, b) => [...a].filter((c, i) => b[i] === c).length;
export const alikes = (w, has = () => true) => READ.filter(x => x !== w && x[0] === w[0] && has(x)).sort((a, b) => same(b, w) - same(a, w));
export const canPost = (w, has) => alikes(w, has).length >= 2;
export const mailReady = (s, has) => his(s, has).filter(w => canPost(w, has)).length >= 1 && READ.filter(w => word(s, w).slid >= PRACTISED).length >= MAIL_FROM;
/* One in four is a word he has never slid, though he knows all its letters. Practised words can be known by
   heart; only a new one shows that he reads */
export function posting(s, used = [], has = () => true, rnd = Math.random){
  const all = his(s, has).filter(w => canPost(w, has)), left = all.filter(w => !used.includes(w)), pool = left.length ? left : all;
  const never = pool.filter(w => !word(s, w).slid), known = pool.filter(w => word(s, w).slid), from = never.length && (!known.length || rnd() < .25) ? never : known.length ? known : pool;
  const w = shuffle(from, rnd).sort((a, b) => word(s, a).seen - word(s, b).seen)[0];
  return { w, group: [w, ...alikes(w, has).slice(0, 2)], unpractised: !word(s, w).slid };
}
/* on three different days, like the letters */
export const READS = 4;
export const reads = (s, w) => word(s, w).box >= READS && word(s, w).days >= DAYS_TO_KNOW;
export function read(s, w, ok, n){
  const a = touch(s, w); a.box = step(a.box, ok, n); a.seen = ++s.round;
  if(ok && a.on !== s.lastDay){ a.on = s.lastDay || ""; a.days++; }
  played(s); return a;
}

/* ---------- which games there are, just now ----------
 * `rec`: has she recorded it? Without her voice there is no game: nothing is ever filled in with another. */
export const MORE = ["robot", "slide", "mail"];
export function games(s, rec, day){
  const out = [], word_ = w => rec("word-" + w), slow = w => word_(w) && rec("slow-" + w);
  if(rec("hunt-whatstarts") && picnicReady(s)) out.push("picnic");
  const pieces = Object.keys(PIECES).filter(w => rec("robot-" + w) && word_(w)).length;
  if(!pieces && !READ.some(slow) || !opens(s, day, slow)) return out;
  if(rec("robot-says") && pieces >= 3) out.push("robot");
  if((slideReady(s) || !out.includes("robot")) && rec("hunt-yourturn") && his(s, slow).length) out.push("slide");
  if(rec("mail-where") && mailReady(s, w => word_(w))) out.push("mail");
  return out;
}

/* For the grown-up, in words */
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
export function report(s){
  const hears = STARTS.filter(c => starts(s, c) >= HEARS), n = his(s).length, r = READ.filter(w => reads(s, w)), out = [];
  if(hears.length) out.push(`He hears how a word starts for ${list(hears)}.`);
  if(s.reading === false) out.push("The reading games are switched off.");
  else if(!s.two.on){
    /* the four words he is nearest to */
    const lack = w => [...w].filter(c => !mastered(s, c) || !mastered(s, big(c))), close = READ.map(w => [w, lack(w).length]).sort((a, b) => a[1] - b[1]).slice(0, FOUR).map(x => x[0]), left = [...new Set(close.flatMap(lack))];
    out.push(`Reading opens by itself when he has mastered the letters of four words. ${n ? n === 1 ? "One is ready" : n + " are ready" : "None is ready yet"}.` + (left.length && left.length <= 6 ? ` Still to go for ${list(close)}: ${list(left)}.` : ""));
  } else {
    out.push(`Reading is open. He knows all the letters of ${n} words.`);
    if(r.length) out.push(`He reads by himself: ${list(r)}.`);
  }
  return out.join(" ");
}

/* Her lines for the games that are open to him, to have in memory */
export function* lines(s, rec){
  const open = games(s, rec, ""); if(open.includes("robot")) yield* ["robot-says", ...Object.keys(PIECES).map(w => "robot-" + w)].filter(rec);
  if(open.includes("slide")) yield* his(s).flatMap(w => ["slow-" + w, "word-" + w]).filter(rec);
  if(open.includes("mail")) yield* ["mail-where", ...READ.map(w => "word-" + w)].filter(rec);
}
