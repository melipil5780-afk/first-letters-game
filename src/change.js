/* The same game, a little different. Only rules in here, no pictures.
 *
 * What he does never changes: a bubble is always for popping and the plow always plows, so
 * there is nothing new to work out and his mind is free for the letter. What changes is one
 * small thing at a time: the plow is blue today, a little fish is swimming behind the big one.
 *
 *   - The first PLAIN rounds of a game are the plain ones. He learns the game first.
 *   - After that ONE thing is different every time he comes back to it, and the rest is as he
 *     left it. The parts take turns, so it is never the same kind of change twice running.
 *   - It goes by rounds played, not by right answers. Nothing is earned and nothing is
 *     promised, so there is nothing to play badly for (docs/teaching-model.md, 6f).
 *   - The letters, the questions and where things are to be touched are never part of it.
 *
 * Each part has so many looks, and 0 is the plain one. The game puts them on its own element
 * as data-…, and the pictures (3D and flat) read them from there. */
export const PLAIN = 2;
export const CHANGE = {
  pop:   { fish: 4, light: 3, little: 3 },           /* his colour, the time of day, and who swims after him */
  train: { engine: 4, sky: 4, smoke: 4 },            /* what is on the engine, what is in the sky, and the steam */
  plow:  { truck: 4, man: 4, house: 4 },             /* its paint, the snowman's hat and scarf, and who lives there */
  party: { cloth: 4, balloon: 3, hats: 3 },
  wash:  { tiles: 4, duck: 4, sponge: 3 },
  peek:  { wall: 4, doors: 3, step: 3 },             /* the colours, and what stands by the doors */
  picnic: { cloth: 3, basket: 3 },
  robot: { coat: 4, yard: 3 },                       /* its paint, and where it stands */
  slide: { paint: 4, yard: 3 },
  mail:  { street: 3, stamp: 3 },
  wagons: { engine: 4, yard: 3 },
  book:  { cover: 4, yard: 3 }
};

/* what it looks like after `n` rounds of it */
export function look(game, n = 0){
  const parts = CHANGE[game] || {}, names = Object.keys(parts), k = Math.max(0, n - PLAIN + 1), out = {};
  names.forEach((name, i) => { out[name] = Math.floor((k + names.length - 1 - i) / names.length) % parts[name]; });
  return out;
}
/* on to the page */
export function wear(el, game, n){ const l = look(game, n); for(const k in l) el.dataset[k] = l[k]; return l; }
