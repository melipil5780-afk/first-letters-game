/* The path: which places he is shown, and when the day is over. Only rules in here, no
 * pictures (land.js draws it) and no storage (app.js keeps it).
 *
 * He plays one round, comes back to the path, and it splits: his favourite one way, the
 * next thing the other. Nothing is locked, nothing is counted where he can see it, and
 * nothing he has is ever taken away. When his minutes for the day are up, the letters go to sleep.
 *
 *   - His favourite is learned from what he plays, never typed in or guessed from his age.
 *   - "Next" means new, not harder. How hard the letters are is learn.js's business.
 *   - "Next" is never a place he saw a moment ago. He used to start with bubbles and the
 *     train, play the train, and be shown the train and bubbles: the same two. And one he
 *     walked past stood there again. Now it goes to the back, and comes round later.
 *   - Twice in a row, and that game has a turn off: both ways lead somewhere else, and after
 *     that it is back. A boy who only ever took the train would never have been anywhere else.
 *   - One of the places is always a game where he finds letters. After the bath or the
 *     doors, where nothing is asked, all of them are.
 *   - They change sides after every round. Boys of three tap a side as well as a thing: one
 *     who always took the same side had bubbles 120 times out of 120, and it was called his
 *     favourite. Now the side can't choose for him.
 *   - The minutes are the ones he plays: not on the path, not with the screen off, not when
 *     nobody has touched it for a while. They never stop a round. He gets to the end of it, and
 *     then it is night: no countdown and no warning, which are harder on a small child than
 *     an end that simply comes (docs/teaching-model.md, 6e).
 *   - A round he leaves half way changes nothing: the same places are there. */
export const GAMES = ["pop", "train", "plow", "party", "wash", "peek"];
export const FINDS = ["pop", "train", "party", "plow"];
/* The ones that open later, each when he is ready for it (words.js says when): `open` below is all there are
   for him just now. The first belongs with the letters; the others are the beginning of reading.
     - A game that has just opened is the next thing he is shown.
     - Once he reads, every other "next" is a reading game. Not every one: his letters go on.
     - Whatever else is there, one of the places is still a game where he finds letters.
     - "All" is never more than MOST: the letters keep their four, and the rest take turns. */
export const READS = ["robot", "slide", "mail", "wagons", "book"], MORE = ["picnic", ...READS], EVERY = [...GAMES, ...MORE], CALM = ["wash", "peek"], MOST = 7;
export const CHOICES = [2, 3, 6], MINUTES = [5, 10, 15, 20, 30, 0], USUAL = 10;      /* 0: no bedtime */
const finds = g => FINDS.includes(g), asks = g => !CALM.includes(g), reads = g => READS.includes(g);

const FADE = .9,         /* what he played long ago counts for less: he is three, it changes */
      ROW = 2,           /* this many times running, and it rests for one round */
      CLEAR = .5;        /* and a new favourite has to be clearly ahead, or the places would keep swapping */

export const fresh = () => ({ day: "", step: 0, used: 0, been: [], line: [...GAMES], score: {}, times: {}, fav: "", last: "", had: [], row: 0, side: 0, tree: 0, grew: "" });

/* what was saved, or as much of it as makes sense */
export function load(p){
  const s = fresh(); if(!p || typeof p !== "object") return s;
  for(const k of ["day", "grew"]) if(typeof p[k] === "string") s[k] = p[k];
  for(const k of ["step", "used", "row", "side", "tree"]) s[k] = Math.max(0, p[k] | 0);
  for(const k of ["fav", "last"]) if(EVERY.includes(p[k])) s[k] = p[k];
  if(Array.isArray(p.line)){ const had = [...new Set(p.line.filter(g => EVERY.includes(g)))]; s.line = [...GAMES.filter(g => !had.includes(g)), ...had]; }      /* a game that is new since then comes first: he has never seen it */
  if(Array.isArray(p.been)) s.been = p.been.filter(g => EVERY.includes(g)).slice(-9);
  if(Array.isArray(p.had)) s.had = p.had.filter(g => EVERY.includes(g)).slice(0, 3);
  for(const g of EVERY){ const v = p.score && Number(p.score[g]); if(v > 0 && v < 1e3) s.score[g] = v; const n = p.times && p.times[g] | 0; if(n > 0) s.times[g] = n; }
  return s;
}

/* a day's minutes: what was saved, or what goes with the rounds there were until 24 December 2026 */
export const minutes = s => MINUTES.includes(s.minutes) ? s.minutes : s.rounds === 0 ? 0 : USUAL;

/* A new day starts a new walk, from the same two places he was left with. */
export function morning(p, day){ if(p.day === day) return false; p.day = day; p.step = p.used = 0; p.been = []; return true; }

const best = (p, of) => [...of].sort((a, b) => (p.score[b] || 0) - (p.score[a] || 0))[0];      /* the first of equals */

/* { places: the ones the path leads to, in the order they stand, next: the new one among them, back: the one he has just come from, if he may
   want it again and it is not one of them } */
export function offer(p, many = 2, open = GAMES){
  /* what is open now, and one he has never seen first */
  const queue = [...open.filter(g => !p.line.includes(g)), ...p.line.filter(g => open.includes(g))];
  if(many >= GAMES.length) return { places: all(queue, open, p.step), next: "", back: "" };
  const calm = p.last && !asks(p.last), rests = p.row >= ROW ? p.last : "", ok = g => open.includes(g) && g !== rests && (!calm || asks(g));
  /* the ones he has not just seen come first. `had` is what was there last time */
  const unseen = l => [...l.filter(g => !p.had.includes(g)), ...l.filter(g => p.had.includes(g))];
  const fav = p.fav || GAMES[0], usual = ok(fav) ? fav : fav === rests ? unseen(queue.filter(ok)).find(finds) : best(p, FINDS.filter(ok));
  /* the first time a reading game is there at all, and every other time after that */
  const story = queue.filter(g => reads(g) && ok(g) && g !== usual), now = story.length && (story.some(g => !p.line.includes(g)) || p.step % 2 === 0), read = now && !reads(usual) ? unseen(story)[0] : "";
  const first = read && !finds(usual) ? best(p, FINDS.filter(ok)) : usual;
  const line = unseen(queue.filter(g => g !== first && ok(g))), calmer = line.filter(g => !reads(g)), places = [first, read || (finds(first) ? calmer[0] : line.find(finds))];
  if(many > 2) places.push(p.last && ok(p.last) && !places.includes(p.last) ? p.last : line.find(g => !places.includes(g)));
  const next = places[1], turn = many > 2 ? [0, 1, 2, 0, 2, 1][p.side % 6] : p.side % 2; places.push(...places.splice(0, turn));
  return { places, next, back: p.last && ok(p.last) && asks(p.last) && !places.includes(p.last) ? p.last : "" };
}
/* all of them, or as many as there is room for: the ones where he finds letters, and then whoever has waited longest */
function all(queue, open, step){
  if(open.length <= MOST) return EVERY.filter(g => open.includes(g));
  /* two that are for reading, and the others in turn from day to day and round to round */
  const story = queue.filter(reads).slice(0, 2), calm = queue.filter(g => !finds(g) && !story.includes(g)), at = step % calm.length, more = [...story, ...calm.slice(at), ...calm.slice(0, at)].slice(0, MOST - FINDS.length);
  return EVERY.filter(g => finds(g) || more.includes(g));
}

/* He has played a round of it, to the end. */
export function finished(p, game, many = 2, open = GAMES){
  if(!EVERY.includes(game)) return;
  const { places } = offer(p, many, open), last = g => { p.line = [...p.line.filter(x => x !== g), g]; };
  if(many < GAMES.length) places.forEach(last);      /* what he was shown goes to the back, taken or not */
  last(game); p.had = many < GAMES.length ? [...places] : [];
  for(const g in p.score) p.score[g] *= FADE;
  p.score[game] = (p.score[game] || 0) + 1; p.times[game] = (p.times[game] || 0) + 1;      /* how often, for good: change.js */
  const top = best(p, EVERY); if(!p.fav || p.score[top] > (p.score[p.fav] || 0) + CLEAR) p.fav = top;
  p.row = game === p.last ? p.row + 1 : 1; p.been = [...p.been.slice(-8), game]; p.last = game; p.step++; p.side = (p.side + 1) % 6;      /* 6 goes into twos and threes */
}

/* `ms` of playing, whole seconds of it: the rest waits for next time */
let left = 0;
export function spend(p, ms){ left += ms; const s = Math.floor(left / 1000); left -= s * 1000; p.used += s; }

/* The end of the path. The tree there grows once a day, and only ever grows. */
export const over = (p, most) => most > 0 && p.used >= most * 60;
export function grow(p){ if(p.grew === p.day) return false; p.grew = p.day; p.tree++; return true; }
/* 0 in the morning, 1 when it is time to sleep: how low the sun is */
export const late = (p, most) => most > 0 ? Math.min(1, p.used / 60 / most) : 0;
/* only a grown-up can do this one */
export function again(p){ p.step = p.used = 0; p.been = []; }
/* what he rides past on the way to the next two: the last three different ones, the latest first */
export const passed = p => [...new Set([...p.been].reverse())].slice(0, 3);
/* and what it looks like where he gets to. Another place after every round, and another first one every day */
export const VIEWS = ["meadow", "snow", "farm", "autumn"], view = (p, ago = 0) => VIEWS[(p.step + p.tree + VIEWS.length - ago) % VIEWS.length];      /* ago 1: where he comes from */
/* how big the tree is, of its full size: quick at first, so he can see it, and it never stops */
export const tall = n => .34 + .66 * (1 - Math.exp(-n / 16));
