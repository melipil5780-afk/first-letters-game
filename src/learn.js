/* The teaching model. Pure functions, no DOM, no audio — so it can be tested.
 *
 * It follows him rather than a timetable:
 *   1. Every LETTER has its own level (LEVELS). He meets it, finds it by ear, finds
 *      it by its sound, and tells it from its lookalikes. T can be three levels on
 *      from N. A miss takes it back a step. He never sees any of this.
 *   2. How HE is doing lately (form) sets how many letters he chooses between and
 *      how fast new ones come. His age only sets the ceiling.
 *   3. New letters arrive one at a time, by themselves (arrival).
 *   4. What he gets right rests longer; what he misses comes back soon; and new
 *      ones are mixed in among ones he knows (pick).
 */

export const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
/* The little ones. "a" is a letter of its own, with its own levels: it has the same name,
   sound and word as "A", and only the look of it is new. */
export const az = AZ.map(c => c.toLowerCase());
export const big = c => c.toUpperCase();
export const little = c => c !== big(c);
export const LETTERS = AZ.concat(az);
/* how a grown-up reads it: "l" on its own could be anything */
export const spell = c => little(c) ? "little " + c : c;

/* Kosher words only: no pig, no octopus, no shellfish, no monsters anywhere. */
export const WORD = {
  A:"apple", B:"ball", C:"cat", D:"duck", E:"egg", F:"fish", G:"goat",
  H:"hat", I:"igloo", J:"jam", K:"kite", L:"lion", M:"moon", N:"nest",
  O:"orange", P:"pencil", Q:"queen", R:"rain", S:"sun", T:"tree",
  U:"umbrella", V:"van", W:"web", X:"box", Y:"yo-yo", Z:"zebra"
};

/* Capitals children mix up, by shared shape. Only used once a letter is solid. */
export const LOOKALIKE = {
  A:["R","V","H"],      B:["D","P","R","E"], C:["G","O","Q","U"],
  D:["O","B","P","Q"],  E:["F","B","L"],     F:["E","P","T"],
  G:["C","O","Q","S"],  H:["N","M","K"],     I:["L","T","J"],
  J:["I","L","U"],      K:["X","R","H"],     L:["I","J","E"],
  M:["N","W","H"],      N:["M","H","Z"],     O:["Q","C","G","D"],
  P:["R","B","F","D"],  Q:["O","G","C"],     R:["P","B","K"],
  S:["G","Z","C"],      T:["I","F","L"],     U:["V","J","O"],
  V:["W","Y","U"],      W:["M","V","N"],     X:["K","Y","Z"],
  Y:["V","X","T"],      Z:["N","S","X"],
  /* and little ones. b, d, p and q are one shape turned about, the best known mix-up of all */
  a:["o","d","e","u"],  b:["d","p","q","h"], c:["o","e","a"],
  d:["b","q","p","a"],  e:["c","o","a"],     f:["t","l"],
  g:["q","y","p"],      h:["n","b","k"],     i:["j","l","r"],
  j:["i","y","g"],      k:["h","x","t"],     l:["i","t","f"],
  m:["n","w","u"],      n:["m","u","h","r"], o:["c","e","a"],
  p:["q","b","d"],      q:["p","g","d","b"], r:["n","i"],
  s:["z","e"],          t:["f","l"],         u:["n","v","y"],
  v:["u","w","y"],      w:["v","m"],         x:["k","z","v"],
  y:["v","g","u"],      z:["s","x"]
};

/* Alike is alike whichever way round it is written above */
export const alike = (a, b) => LOOKALIKE[a].includes(b) || LOOKALIKE[b].includes(a);

/* ---------- the levels, one ladder for each letter ----------
 *
 * `box` counts right answers minus wrong ones, 0 to 12, three to a level. Finding a
 * letter you can also see at the top of the screen is matching, not knowing, so from
 * the second level on it is no longer shown. Then the sound, because practice at
 * sounds is what improves sounds (Piasta and Wagner, 2010) and until 21 December
 * 2026 he only ever heard them. Lookalikes last: shape is the main cause of mix-ups. */
export const LEVELS = [
  { from: 0,  name: "Meeting it",          how: "He hears it and sees it." },
  { from: 3,  name: "Finding it by ear",   how: "You say its name. Nothing is shown." },
  { from: 6,  name: "Learning its sound",  how: "You say its name and its sound together." },
  { from: 9,  name: "Telling it apart",    how: "Mixed in with letters that look like it." },
  { from: 12, name: "Knows it",            how: "It comes back now and then, so it stays." }
];
export const [MEET, EAR, SOUND, APART, KNOWN] = LEVELS.map(l => l.from);
export const levelOf = box => LEVELS.reduce((n, l, i) => box >= l.from ? i : n, 0);
/* Settled: he has found it by ear, not just matched it to the one at the top. Until
   then it counts as one he is still learning. */
export const SETTLED = EAR + 2;
/* and nobody "knows it" from one good afternoon: he has found it by ear, with nothing shown,
   on this many different days */
export const DAYS_TO_KNOW = 3;

/* How many rounds a letter rests before it is worth asking again. The first rung of
   each level is short, because there is something new to it. */
export const BOX_GAP = [0, 2, 4,  3, 5, 8,  3, 6, 10,  5, 10, 16,  24];
export const TOP_BOX = BOX_GAP.length - 1;

/* ---------- which letters are hard, and why ----------
 *
 * Not a guess. Treiman and colleagues (1998, 2004, 2007) showed that the single
 * biggest thing making one letter harder than another is where the letter's own
 * sound sits inside the letter's NAME:
 *
 *   "start"  B (bee), D (dee), J, K, P, T, V, Z — you say /b/ as you say "bee".
 *            Easiest: the name teaches the sound for free.
 *   "end"    F (ef), L (el), M (em), N, R, S, X — the sound is in there, at the
 *            end. Harder than "start", still far easier than:
 *   "none"   H (aitch), W (double-u), Y (wy) — the sound is nowhere in the name.
 *            The hardest letters in English, and the ones to leave till last.
 *   "vowel"  A E I O U — the name says the long sound, the word usually wants
 *            the short one. A different kind of hard.
 *   "multi"  C (/k/ and /s/), G (/g/ and /j/) — Treiman found letters with two
 *            sounds confuse children more than letters with one.
 *
 * Piasta et al. (2010) then found children taught names AND sounds learnt the
 * sound-cued letters faster than the uncued ones, whichever end the cue was at.
 */
export const NAME_CUE = {
  B:"start", D:"start", J:"start", K:"start", P:"start", T:"start", V:"start", Z:"start",
  F:"end",   L:"end",   M:"end",   N:"end",   R:"end",   S:"end",   X:"end",
  H:"none",  W:"none",  Y:"none",
  A:"vowel", E:"vowel", I:"vowel", O:"vowel", U:"vowel",
  C:"multi", G:"multi", Q:"multi"
};

const CUE_COST = { start: 0, end: 3, vowel: 4, multi: 6, none: 9 };

/* How often each letter turns up in English print, commonest first. Kim et al.
   (2020) settled a long-running argument and found frequency really does make a
   letter easier: he simply meets it more often, on signs, in books, everywhere. */
export const FREQ = "ETAOINSHRDLCUMWFGYPBVKJXQZ".split("");

/* McBride-Chang (1999): letters early in the alphabet are easier, most likely
   because the ABC song and nearly every alphabet book drill the front of it. */
export function difficulty(c){
  var cue  = CUE_COST[NAME_CUE[c]];
  var freq = FREQ.indexOf(c);            /* 0 = commonest */
  var abc  = AZ.indexOf(c);              /* 0 = earliest */
  return cue * 3 + freq * 0.8 + abc * 0.25;
}

/* The order to introduce letters in, easiest first — but his own name's letters
   come first whatever their difficulty. Treiman and Broderick (1998) found the
   own-name advantage is the strongest single effect in letter learning, and
   Huang et al. (2014) found it carries into letter SOUNDS too, not just names.
   No agreed-on sequence exists in the research; this is a defensible one, built
   from the difficulty factors the research does agree on.

   Two letters that look alike (E/F, M/N) are never brought in back to back: in
   the largest study of three-to-five-year-olds' mix-ups, shape was the main cause
   (Treiman, Kessler and Pollo, 2006). Nor are two whose names rhyme, if it can be
   helped. That second one is judgement, not a finding: this game asks by ear, and
   without it the first five letters were T, D, E, A, B: tee, dee, ee, bee. */
const RHYME = ["BCDEGPTVZ", "AJK", "FLMNSX", "IY", "UQW"];
export const rhymes = (a, b) => !!b && RHYME.some(g => g.includes(big(a)) && g.includes(big(b)));

export function teachOrder(name){
  const own = String(name || "").trim().split(/\s+/)[0].toUpperCase().split("")
    .filter((c, i, all) => AZ.includes(c) && all.indexOf(c) === i);
  const out = own.slice();
  const rest = AZ.filter(c => !out.includes(c)).sort((a, b) => difficulty(a) - difficulty(b));
  while(rest.length){
    const was = out[out.length - 1], apart = c => !was || !alike(c, was);
    let i = rest.findIndex(c => apart(c) && !rhymes(c, was));
    if(i < 0) i = rest.findIndex(apart);
    out.push(rest.splice(Math.max(0, i), 1)[0]);
  }
  return out;
}

export function blank(){ return {box:0, seen:0, right:0, wrong:0, last:-99}; }

/* What was saved about his letters, as far as it makes sense. One damaged entry used to stop
   the whole game from opening. */
export const mend = hist => Object.fromEntries(Object.entries(hist && typeof hist === "object" ? hist : {})
  .filter(([c, a]) => LETTERS.includes(c) && a && typeof a === "object" && !Array.isArray(a)));

export function card(hist, c){
  var x = hist[c];
  if(!x) return blank();
  return {box:x.box|0, seen:x.seen|0, right:x.right|0, wrong:x.wrong|0,
          last:(x.last==null?-99:x.last|0)};
}

/* ---------- how he is doing ----------
 *
 * His last twenty answers. With two or three to choose from, a child who is only
 * guessing gets a third to a half of them right, so under 55% means it is too hard. */
export const LATELY = 20;
export function form(s){
  const r = s.recent || [], right = r.filter(Boolean).length, n = r.length;
  return { n, right, how: n < 12 ? "new" : right / n >= .85 ? "easy" : right / n < .55 ? "hard" : "well" };
}

/* How many letters he chooses between. A brand new letter gets one rival.
   There was an age to set here until 28 December 2026. It made no practical difference:
   three pretend children, 24 lives each, met and learned as many letters at every setting
   (docs/teaching-model.md, 2). A boy of three and a boy of four are told apart by how they do,
   and by what they know already, which a grown-up can say: see knows(). */
const room = s => ({ easy: 4, hard: 2 }[form(s).how] || 3);
export const choices = (s, c) => tired(s) || card(s.hist, c).box < 1 ? 2 : room(s);

/* Ask for it by its sound? Always while he is learning the sound, and every other
   time that letter comes up after that, so that he keeps both. It goes by the letter's
   own answers: new and known letters take turns, so counting rounds would always land a
   known one on the same side, and so would counting looks (a cake is two of them, one to
   find it and one to feed it). */
export function bySound(s, c){
  const { box, right, wrong } = card(s.hist, c);
  return s.sounds !== false && box >= SOUND && (box < APART || (right + wrong) % 2 === 1);
}
/* Telling is not asking. When he has found a letter, or opened its door, he hears its name and
   its sound every time, from the first day: children taught both learned as many names as those
   taught only names, and the sounds as well (Roberts, Vadasy and Sanders, 2018). */
export const tellSound = s => s.sounds !== false;

/* The letters to put next to it: at most choices() of them in all. C, K and Q sound
   alike, so they are never up together when she asks by sound. Before he is ready to
   tell lookalikes apart those keep away, and so do names that rhyme (bee, dee) and,
   by sound, a second vowel. After that the lookalikes come first. A and a are never up
   together, since both would be right, and while he is new to finding a little one the
   others are little too, if there are any.

   And nothing on the screen may give the answer away. Until 24 December 2026 a new letter
   was up nearly only when it was the answer (82 times in 100 for a new little one), so a
   boy who tapped "the new one" was right two times in three and climbed without listening.
   So each letter is owed: every time it is the answer it should also be up as a wrong one
   as often as luck would have it, and the ones owed most go first. `last`, just asked and
   never asked twice running, keeps out of the way if it can: it can't be the answer. */
export function rivals(s, c, sound, rnd = Math.random, last = null){
  const box = card(s.hist, c).box, ready = box >= APART, owed = x => (s.hist[x] || {}).owed || 0;
  const twin = x => sound && "CKQ".includes(big(c)) && "CKQ".includes(big(x));
  const near = x => sound ? "AEIOU".includes(big(c)) && "AEIOU".includes(big(x)) : rhymes(c, x);
  const cost = x => (ready ? 0 : alike(c, x) * 200 + near(x) * 100) + (box < EAR && little(c) && !little(x)) * 20 + (last && big(x) === big(last)) * 3 - owed(x);
  const all = shuffle(s.set.filter(x => big(x) !== big(c) && !twin(x) && x !== (little(c) ? "I" : "l")), rnd).sort((a, b) => cost(a) - cost(b)), n = choices(s, c) - 1;
  /* nor a B and a b next to each other, if there is anybody else */
  const take = l => { const out = []; for(const x of l) if(out.length < n && !out.some(y => clash(x, y))) out.push(x); for(const x of l) if(out.length < n && !out.includes(x)) out.push(x); return out; };
  if(!ready) return take(all);
  /* telling it apart: at least one that looks like it, and more often two */
  const like = all.filter(x => alike(c, x)), some = like.slice(0, Math.max(1, rnd() < .6 ? n : n - 1));
  return take(some.concat(all.filter(x => !some.includes(x))));
}
/* Two that can't both be asked for, one after the other: a B and a b have one name, and a big I and a
   little l are one and the same to look at. */
export const clash = (a, b) => big(a) === big(b) || a + b === "Il" || a + b === "lI";

/* The next question, the same way in every game: which letter, by name or by sound, and
   what goes next to it. The first of a sitting is one he knows, and so is every one while
   he is tired. `pool`: the letters it may be, if not all of his. */
export function question(s, last = null, pool = s.set, rnd = Math.random){
  const other = pool.filter(c => !last || big(c) !== big(last));
  const ch = s.firstOfSession || tired(s) ? opener(s.hist, tired(s) && other.length ? other : pool, rnd) : pick(s.hist, pool, s.round, last, rnd);
  s.firstOfSession = false;
  const sound = bySound(s, ch), wrong = rivals(s, ch, sound, rnd, last);
  owing(s, ch, wrong);
  return { ch, sound, group: [ch, ...wrong] };
}
const OWED = 10;
function owing(s, ch, wrong){
  const owe = (c, n) => { const a = s.hist[c] || (s.hist[c] = blank()); a.owed = Math.max(-OWED, Math.min(OWED, (a.owed || 0) + n)); };
  owe(ch, wrong.length); for(const x of wrong) owe(x, -1);
}

/* The train asks twice about the same few: who gets on, and a ride later who gets off. The
   second time it is one he missed on the platform, if there was one: he has been told since,
   and now he can know it. Otherwise it is any but the one he was asked first, chosen the way
   every letter is. Null if there is nothing to choose. */
export function again(s, group, first, missed = [], rnd = Math.random){
  const mine = group.filter(c => s.set.includes(c)); if(mine.length < 2) return null;
  const ch = mine.find(c => missed.includes(c)) || pick(s.hist, mine, s.round, first, rnd);
  owing(s, ch, mine.filter(c => c !== ch));
  return ch;
}

/* He answered. How much does that say?
 *
 * It depends how likely the same tap was from a boy who doesn't know the letter. Say one
 * who knows it is right nine times in ten. Then, weighing the two against each other
 * (the logarithm of the odds, Wald's test, which is how a run of answers is judged):
 *
 *     right, out of two        +0.6         wrong, out of two        -1.6
 *     right, out of three      +1.0         wrong, out of three      -1.9
 *     right, out of four       +1.3         wrong, out of four       -2.0
 *
 * So a right one counts one, or a half when there were only two; a miss takes back two.
 * Three clear is twenty to one that it wasn't luck, and that is one level. While he can
 * see the letter at the top it is matching, and a right one simply counts one.
 *
 * `n` is how many there really were to choose from. With only one there was no choice, and
 * it says nothing.
 *
 * `tapped` is the one he took instead. If she asks for B and he taps E, he doesn't know E
 * either, or he would have left it alone: so that one goes back one step as well. Without
 * it, whichever letter a boy likes to tap is always right when its turn comes, and climbs. */
export function answer(s, c, ok, n = Math.min(choices(s, c), s.set.length), tapped = null){
  if(n < 2) return helped(s, c);
  if(tired(s)) return resting(s, c, ok);
  const was = card(s.hist, c).box, half = ok && was >= EAR && n <= 2 && !(s.hist[c] || {}).half;
  watch(s, c, ok, n);
  if(!ok && tapped && tapped !== c) mistook(s, tapped);
  const a = grade(s.hist, c, ok, s.round, 2, half ? 0 : 1);
  a.half = half ? 1 : 0;
  if(ok && was >= EAR && s.lastDay && a.on !== s.lastDay){ a.on = s.lastDay; a.days = (a.days | 0) + 1; }
  if(was < KNOWN && a.box >= KNOWN && s.lastDay && a.days < DAYS_TO_KNOW) a.box = KNOWN - 1;
  if(a.box >= KNOWN) a.knew = true;                      /* for good: a word of its own can open now (words.js) */
  played(s);
  if(s.sounds === false && a.box >= SOUND && a.box < APART) a.box = ok ? APART : was >= APART ? a.box - 3 : SOUND - 1;      /* no sounds: that level isn't there, so it is stepped over both ways */
  s.recent = (s.recent || []).concat(ok ? 1 : 0).slice(-LATELY);
  if(s.run && s.run.t >= ENOUGH && s.run.missed.length >= 3) enough(s);
  return a;
}

/* ---------- when he has had enough ----------
 *
 * A wrong tap can mean he doesn't know it, or that he has stopped listening. One day of
 * tapping anything used to take one letter in seven down a level. What tells the two apart
 * is WHICH ones he misses: forgetting is one letter, and a boy who has had enough misses all
 * kinds that he knew yesterday. So, over the letters he is well on with (SOUND and up), the
 * same odds as above are added up the other way round (a running sum that never goes below
 * nothing: Page's CUSUM, the usual way to notice that something has changed). When three
 * different ones have been missed and it is far likelier that he is guessing:
 *   - everything since the first of those misses is taken back, the lucky ones too;
 *   - nothing counts, up or down, and he gets easy ones: two to choose from, one of them
 *     showing at the top, all letters he knows;
 *   - until he finds CALM of them running, or it is another day;
 *   - no new letter comes that day, and the settings say so.
 * Not again until he has played on FRESH more days, and not after a week away: then it is likelier that he has
 * forgotten, and the letters should come down so that he learns them again. */
export const ENOUGH = 5, CALM = 4, AWAY = 7, FRESH = 3;
export const tired = s => !!s.rest;
function watch(s, c, ok, n){
  if(s.forgive === false) return;
  const a = s.hist[c] || blank(), run = s.run, box = run && run.was[c] ? run.was[c].box : a.box;
  const strong = box >= SOUND;
  if(!run && (ok || !strong)) return;
  const r = run || (s.run = { t: 0, missed: [], was: {}, recent: (s.recent || []).slice() });
  if(!r.was[c]) r.was[c] = { ...a };
  if(!strong) return;
  r.t += ok ? -Math.log(.9 * n) : Math.log((1 - 1 / n) / .1);
  if(!ok && !r.missed.includes(c)) r.missed.push(c);
  if(r.t <= 0) s.run = null;
}
function mistook(s, x){
  const a = s.hist[x] || (s.hist[x] = blank());
  if(s.run && !s.run.was[x]) s.run.was[x] = { ...a };
  if((a.box | 0) < SETTLED) return;                      /* still new: nobody has said he knows it */
  a.box--; a.half = 0;
  if(s.sounds === false && a.box >= SOUND && a.box < APART) a.box = SOUND - 1;
}
function enough(s){
  for(const c in s.run.was){ const { last, seen, owed } = s.hist[c]; s.hist[c] = { ...s.run.was[c], last, seen, owed }; }
  s.recent = s.run.recent; s.run = null;
  s.rest = { calm: 0 }; s.tiredOn = s.lastDay;
}
function resting(s, c, ok){
  s.rest.calm = ok ? s.rest.calm + 1 : 0;
  if(s.rest.calm >= CALM) s.rest = null;
  return helped(s, c);
}

/* He found it, but only once the game had shown him which one it was. That is help, not
   knowing: it moves nothing up and nothing down, and he is asked again another time. */
export function helped(s, c){
  const a = touched(s.hist, c);
  a.last = s.round; played(s);
  return a;
}

/* ---------- when new letters come ----------
 *
 * The first four, A, B, C and D, are simply there (his mother's choice: where the alphabet
 * begins, whatever his name is): he taps a game and it is the game. They used to come
 * by parcel too, two before his very first game and one before each of the next, and it
 * was all parcels and no playing. He meets them by matching what he sees (Meeting it, in
 * LEVELS), so nothing is asked that he can't answer. After that he sets the pace:
 *   - usually one every other day that he plays (Piasta and Wagner's preschoolers got
 *     three or four a week), daily if he finds it easy, or if he plays a lot (newDay);
 *   - none while he is still meeting NEW_AT_ONCE others, or finding it hard;
 *   - never two in a day, and a parcel he walks away from waits for another day;
 *   - but after STUCK_AFTER days of play one comes anyway. A hard letter must not
 *     hold up the rest, and the bath and the doors never ask him anything, so a boy
 *     who only likes those would otherwise stay on four for ever;
 *   - except while his answers are mostly wrong, or MOST_NEW are still new to him. A boy
 *     tapping anything used to be handed all twenty-six that way.
 *
 * Until 21 December 2026 nothing added a letter at all and he sat on A, B, C, D.
 * test/learn.test.mjs now plays whole months. */
export const START = ["A", "B", "C", "D"], START_SET = START.length;
export const NEW_AT_ONCE = 4;
export const MOST_NEW = 5;
export const STUCK_AFTER = 5;
export const isNew = (hist, c) => card(hist, c).box < SETTLED;
export const learning = (hist, set) => set.filter(c => isNew(hist, c));
export const USUALLY = 2;
export const every = s => form(s).how === "easy" ? 1 : USUALLY;

/* How much he plays sets the pace too. A day he plays counts one, a day he plays a lot
   counts two, and a day he only opened it and wandered off counts nothing. */
export const PLENTY = 20;
export const played = s => { s.did = (s.did | 0) + 1; };
export function newDay(s, day){
  if(s.lastDay === day) return false;
  const away = daysBetween(s.lastDay, day) >= AWAY;
  if(s.lastDay) s.since += s.did == null ? 1 : s.did >= PLENTY ? 2 : s.did > 0 ? 1 : 0;
  if(away) s.since = 0;                                  /* back after a week or more: the ones he had come first */
  s.fresh = s.tiredOn && s.tiredOn === s.lastDay ? 1 : (s.fresh || 0) + 1;      /* days he has played since */
  s.forgive = !away && (!s.tiredOn || s.fresh > FRESH);
  s.run = s.rest = null;
  s.did = 0; s.lastDay = day;
  return true;
}

/* days are written year-month-day; anything else counts as the next day */
const daysBetween = (a, b) => { const t = d => { const [y, m, n] = String(d).split("-").map(Number); return Date.UTC(y, m - 1, n); }; return Math.round((t(b) - t(a)) / 864e5) || 1; };

/* ---------- the little ones ----------
 *
 * Nearly all he will ever read is in little letters, so they matter more in the end. They
 * come second all the same. Capitals are easier to tell apart, he meets them first, and a
 * child who knows a capital is many times likelier to know its little one (Pence Turnbull
 * and colleagues, 2010), most of all where the two look the same, as C and c do.
 *
 * So each comes to join its own big one, once he knows that by its name: after the sound
 * begins if they look alike, and otherwise once he has the sound as well. Never one while
 * another that looks like it is still new to him: d waits until he has b. His name's come
 * first, then the ones that look like their big one, then the ones he will see most. And
 * two capitals in between, while there are any, so that the big ones keep coming. */
export const SAME = "ckopsuvwxz";
export function smallNext(s){
  if(!s.small) return [];
  const own = String(s.name || "").trim().split(/\s+/)[0].toLowerCase(), has = c => s.set.includes(c);
  const rank = c => own.includes(c) ? own.indexOf(c) : 100 + !SAME.includes(c) * 100 + FREQ.indexOf(big(c));
  return az.filter(c => has(big(c)) && card(s.hist, big(c)).box >= (SAME.includes(c) ? SOUND : APART))
    .filter(c => !az.some(x => x !== c && alike(c, x) && has(x) && isNew(s.hist, x))).sort((a, b) => rank(a) - rank(b));
}

/* The letters still to come, in order: any a grown-up asked for, then his name, then
   the easiest, with the little ones he is ready for in among them. */
export function queue(s){
  const soon = s.soon || [], out = c => s.set.includes(c) || (s.off || []).includes(c) || soon.includes(c);
  const large = teachOrder(s.name).filter(c => !out(c)), small = smallNext(s).filter(c => !out(c)), mixed = [];
  let since = s.set.slice(-2).findIndex(little, 0) < 0 ? 2 : s.set.length && little(s.set[s.set.length - 1]) ? 0 : 1;
  while(large.length || small.length){
    if(small.length && (since >= 2 || !large.length)){ mixed.push(small.shift()); since = 0; } else { mixed.push(large.shift()); since++; }
  }
  return soon.filter(c => !s.set.includes(c) && !(s.off || []).includes(c)).concat(mixed);
}
export const upcoming = s => queue(s)[0] || null;

/* The letters he starts with. Any a grown-up asked for still come by parcel. */
export function begin(s){
  const least = s.auto === false || (s.off || []).length ? 2 : START_SET;      /* fewer, if a grown-up took some out */
  const next = () => START.concat(queue(s)).find(c => !little(c) && !s.set.includes(c) && !(s.off || []).includes(c) && !(s.soon || []).includes(c));
  while(s.set.length < least && next()) s.set.push(next());
  return s;
}

/* The letter that should arrive right now, or null. `since` is how many new days he
   has played on since the last one came. */
const doneToday = s => !!s.parcelDay && s.parcelDay === s.lastDay;
export function arrival(s, anyDay = false){
  const next = upcoming(s);
  if(!next || (doneToday(s) && !anyDay)) return null;
  if((s.soon || []).includes(next)) return next;
  if(s.auto === false) return null;
  if(tooMuch(s) || tiredToday(s)) return null;
  if(s.since >= STUCK_AFTER) return next;
  return s.since >= every(s) && learning(s.hist, s.set).length < NEW_AT_ONCE ? next : null;
}
/* Not another one yet, however long it has been. Never for a boy who is hardly ever asked. */
const tooMuch = s => form(s).how === "hard" || form(s).how !== "new" && learning(s.hist, s.set).length >= MOST_NEW;

export const tiredToday = s => !!s.tiredOn && s.tiredOn === s.lastDay;

/* It has arrived: his from now on. */
export function join(s, c){
  if(!s.set.includes(c)) s.set.push(c);
  s.soon = (s.soon || []).filter(x => x !== c);
  s.since = 0;
  touched(s.hist, c);
}

/* A grown-up says he knows these already, which many boys of four do. All of them are his at
   once, with no parcels: he would open one a day for weeks to be shown letters he knows. She
   asks for them by ear, so he shows it himself. One he misses goes back to being matched, and
   nothing new comes until he has shown nearly all of them (learning, above). */
export function knows(s, them = s.soon || []){
  for(const c of them){
    if(!s.set.includes(c)) s.set.push(c);
    const a = touched(s.hist, c); a.box = Math.max(a.box | 0, EAR);
  }
  s.soon = (s.soon || []).filter(c => !them.includes(c)); s.off = (s.off || []).filter(c => !them.includes(c));
}

export const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const cap = t => t[0].toUpperCase() + t.slice(1);
const days = n => n === 1 ? "1 more day" : n + " more days";

/* When the next one comes, in words, for the grown-up. */
export function plan(s){
  const next = upcoming(s);
  if(!next) return !s.small || az.every(c => s.set.includes(c)) ? "Every letter is in play." : "Every big letter is in play. The little ones come as he gets to know their big ones.";
  const it = cap(spell(next));
  if(arrival(s)) return it + " will be waiting the next time he opens a game.";
  if(arrival(s, true)) return it + " comes the next day he plays.";
  if(s.auto === false) return "Switched off, so " + spell(next) + " only comes if you bring it.";
  if(tiredToday(s)) return it + " waits for another day, because he had enough today.";
  const busy = learning(s.hist, s.set).map(spell), late = days(STUCK_AFTER - s.since);
  if(form(s).how === "hard") return it + " is waiting, because it is hard for him just now. It comes when it gets easier.";
  if(busy.length > MOST_NEW + 1) return it + " is waiting while the game finds out how well he knows the ones he has: " + busy.length + " still to show.";
  if(tooMuch(s)) return it + " is waiting, because he is still getting to know " + list(busy) + ". It comes when he can find one of those by ear.";
  if(busy.length >= NEW_AT_ONCE) return it + " is waiting, because he is still getting to know " + list(busy) +
    ". It comes when he can find one of those by ear, or after he plays on " + late + ".";
  const left = every(s) - s.since;
  return it + " comes after he plays on " + days(left) + (left > 1 ? ", or sooner if he plays a lot." : ".");
}

/* How he is doing, and what the game is doing about it. Only a grown-up sees this. */
export function report(s){
  const f = form(s), more = !!upcoming(s);
  const lately = f.right + " of his last " + f.n + " answers were right. ";
  const enough = tiredToday(s) ? "The last time he played he seemed to have had enough: he kept missing letters he knows. Those misses were not counted, and he got easy ones instead. " : "";
  return enough + (f.how === "new" ? "Too soon to say. After about twelve answers the game starts to fit itself to him."
    : lately + (f.how === "easy" ? "That is easy for him" + (more ? ", so new letters can come every day he plays. If he knows more than the green ones below, tap those too." : ".")
    : f.how === "hard" ? "That is hard for him, so he gets fewer to choose from" + (more ? ", and new letters wait." : ".")
    : "That is a good level for him, so it stays as it is.") + " He chooses between up to " + room(s) + " letters.");
}

export function overdue(hist, c, round){
  var a = card(hist,c);
  return (round - a.last) - BOX_GAP[Math.min(a.box, TOP_BOX)];
}

/* Pick what to ask for. After a letter he is still learning comes one he knows,
   so at least every other question is one he can win and the old letters keep
   getting reviewed. Within each kind, whichever has waited longest is likeliest.
   `avoid` is the letter just asked: never the same one twice running, big or little. And a new one
   rests at least two questions, longer as he gets it: asked every other time, which is
   what happened when only one was new, he is answering from a moment ago and not from
   knowing, and if it is one he keeps missing, half of everything goes wrong. */
const REST_NEW = 3;
export function pick(hist, set, round, avoid, rnd){
  rnd = rnd || Math.random;
  let pool = set.filter(c => !avoid || big(c) !== big(avoid));
  if(!pool.length) pool = set.filter(c => c !== avoid);
  if(!pool.length) pool = set;
  if(!pool.length) return null;

  const fresh = learning(hist, pool), known = pool.filter(c => !fresh.includes(c));
  const rested = fresh.filter(c => overdue(hist, c, round) >= 0 && round - card(hist, c).last >= REST_NEW);
  const from = !known.length ? fresh : !rested.length || (avoid && isNew(hist, avoid)) ? known : rested;
  const due = from.filter(c => overdue(hist, c, round) >= 0), use = due.length ? due : from;

  let tot = 0;
  const w = use.map(c => {
    const x = Math.max(1, overdue(hist, c, round) + 1) * (card(hist, c).box ? 1 : 2);
    tot += x; return x; });
  let r = rnd() * tot;
  for(let i = 0; i < use.length; i++){ r -= w[i]; if(r <= 0) return use[i]; }
  return use[use.length - 1];
}

/* Open a session on something he knows, so the first thing that happens is a win. One of
   his strongest, not the strongest: that one went up again for being asked, so it was
   the same letter every time he opened the game. */
export function opener(hist, set, rnd = Math.random){
  const top = Math.max(...set.map(c => card(hist, c).box)), good = set.filter(c => card(hist, c).box >= Math.min(top, Math.max(top - 2, SETTLED)));
  return good[Math.floor(rnd() * good.length)];
}

export function shuffle(a, rnd){
  rnd = rnd || Math.random; a = a.slice();
  for(var i=a.length-1;i>0;i--){ var j=Math.floor(rnd()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; }
  return a;
}

/* Record an answer and move the letter up or down a box. */
export function grade(hist, c, ok, round, cost = 1, gain = 1){
  var a = hist[c] || (hist[c] = blank());
  a.seen = (a.seen|0) + 1;
  if(ok){ a.right = (a.right|0) + 1; a.box = Math.min(TOP_BOX, (a.box|0) + gain); }
  else  { a.wrong = (a.wrong|0) + 1; a.box = Math.max(0, (a.box|0) - cost); }
  a.last = round;
  return a;
}

/* Something he simply played with rather than was tested on still counts as a look. */
export function touched(hist, c){
  var a = hist[c] || (hist[c] = blank());
  a.seen = (a.seen|0) + 1;
  return a;
}
