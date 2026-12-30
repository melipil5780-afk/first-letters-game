/* The rules of a question, the same in every game that asks one: the bubbles, the train
 * and the candles. They used to each have their own copy, and had begun to differ.
 *
 *   told    he touches one while she is still at "Where is the...". She stops and says who
 *           that is, and then asks again. It isn't an answer. It used to only wobble, and
 *           then the next name he heard was the one she was asking for: a boy who tapped
 *           whatever was in front of him touched N and heard "D" one time in three. After
 *           TELLS of them in a row she gets to the end of her question.
 *   early   the same, but she is in the middle of a name, or has told him TELLS already:
 *           the letter only wobbles, and no name is ever cut in half. If it was only just
 *           now, she says who it was before she asks again (`held`).
 *           When she asks a second time he knows which one, so the right one counts at once;
 *           a wrong one still lets her finish.
 *   wrong   it says its name and stays where it is, and she asks again. A letter that is still
 *           new to him he is shown at once: at three, being told no and shown the right one is
 *           what stays with them, and one more guess is only a guess (docs/how-children-learn.md).
 *           One he knows gets another try, and he is shown after MISSES. Shown means: as she says
 *           the name again, that one lights up and hops. Not before, or it hops while she is
 *           saying who the wrong one was.
 *   right   she tells him he found it. How she says it is up to `how`: praise is for
 *           listening, not for tapping until something works.
 *
 * Only his first answer to a question says anything about what he knows, and one he was
 * shown says nothing.
 */
import * as L from "./learn.js";

export const MISSES = 2, TELLS = 3;
/* After a wrong one its name is said before anything else counts, or a boy drumming on all
   of them gets the right one a moment later and never hears a thing. */
const NAMING = 700;
/* and after this long he has forgotten that he touched it */
const OWES = 3000;
/* Drumming: this many taps before she had said which one, on more than one letter. Whatever he
   hits next is the end of a drum roll and not an answer, so it counts neither way. */
const DRUM = 3;

/* Who keeps the score. The letters do it by learn.js; the games with words have ladders of their own (words.js) */
export const letters = app => ({
  fresh: ch => L.isNew(app.state.hist, ch),
  /* the ones she has just told him are not to choose from any more, and if it was this one it is no answer at all */
  answer: (ch, ok, n, tapped) => L.answer(app.state, ch, ok, n, tapped),
  helped: ch => L.helped(app.state, ch)
});
/* `free`: may she be stopped just now? (voice.js knows) */
export function makeAsk(app, free = () => false, judge = letters(app)){
  const missed = new Set();            /* letters he got wrong the last time she asked */
  let waiting = null, row = 0, told = new Set(), eager = false;
  let fresh = true /* it was still new to him when she asked */, counts = false, graded = false, missedAt = -9999 /* when she last began to name one he touched */, now = false, many = 0, early = [];      /* now: heard it this time round */
  const q = {
    ch: null, sound: false, heard: false, helped: false, misses: 0,
    /* `real`: it was a true choice, so his answer moves the letter up or down */
    /* `n`: how many there are to choose from */
    start(ch, sound, real = true, n = undefined){ q.ch = ch; q.sound = sound; fresh = judge.fresh(ch); counts = real; many = n; early = []; q.heard = q.helped = graded = eager = false; q.misses = row = 0; missedAt = -9999; told = new Set(); q.how = ""; },
    stop(){ q.ch = null; },
    /* she is asking, for the first time or again. Gives back what to call once the letter has been said */
    asking(still){ now = false; return () => { if(still()){ q.heard = now = true; row = 0; } }; },
    /* the letter itself is on show at the top, or its wagon lit */
    /* what to put up there: for a little one its big one, so that he has to know they go
       together. When he needs help it is the very one he is looking for */
    face: () => q.helped ? q.ch : L.big(q.ch),
    shown: () => q.helped || L.tired(app.state) || L.card(app.state.hist, q.ch).box < L.EAR,
    /* touched while she could not answer: she owes him that name */
    hold(ch){ waiting = { ch, t: performance.now() }; },
    /* she does: then she doesn't sit and wait, she says it and asks again */
    owes: () => !!waiting && !!q.ch && row < TELLS && performance.now() - waiting.t <= OWES,
    held(up){
      const w = waiting; waiting = null;
      if(!w || !q.ch || row >= TELLS || performance.now() - w.t > OWES || !up(w.ch)) return null;
      row++; told.add(w.ch); missedAt = performance.now(); return w.ch;
    },
    /* what he did to find it, once he has:
         "hard"    the last time he missed this one, and now he heard it and knew it
         "up"      with this one he has gone up a step
         "waited"  he let her finish, and it was the right one
         "helped"  she had shown him, or just told him which one it is
         ""        anything else */
    how: "",
    /* how much he needs to hear it: 0 the letter is new or it is all hard for him just now, 2 he knows it well */
    need: () => L.isNew(app.state.hist, q.last) || L.form(app.state).how === "hard" ? 0 : L.card(app.state.hist, q.last).box >= L.APART ? 2 : 1,
    last: "A",
    tap(ch){
      if(!q.ch) return "idle";
      if(!q.heard) early.push(ch);
      const right = ch === q.ch, soon = performance.now() - missedAt < NAMING;
      if(!q.heard || soon || !right && !now){
        eager = true;
        if(row >= TELLS || !free()){ q.hold(ch); return "early"; }
        row++; told.add(ch); missedAt = performance.now(); return "told";      /* its name is said whole, as after a wrong one */
      }
      const step = () => L.levelOf(L.card(app.state.hist, q.ch).box), was = step();
      if(counts && !graded){
        graded = true;
        const left = many === undefined ? many : many - told.size;
        if(right && (q.helped || told.has(ch)) || early.length >= DRUM && new Set(early).size > 1) judge.helped(q.ch); else judge.answer(q.ch, right, right ? left : many, ch);
      }
      q.last = q.ch;
      if(right){
        q.how = q.helped || told.has(ch) ? "helped" : q.misses ? "" : missed.has(ch) ? "hard" : step() > was ? "up" : eager ? "" : "waited";
        if(q.how && q.how !== "helped") missed.delete(ch);
      } else missed.add(q.ch);
      if(right) q.stop(); else { missedAt = performance.now(); if(++q.misses >= (fresh ? 1 : MISSES)) q.helped = true; }
      app.save();
      return right ? "right" : "wrong";
    }
  };
  return q;
}
