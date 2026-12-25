/* Who's hiding? — six doors, and something behind each one.
 *
 * This replaced a grid of letter cards you tapped to hear. That was a flashcard
 * with the word "game" written on it, and no two-year-old would ever choose it.
 *
 * Opening a door is the oldest game there is. It is object permanence, which is
 * exactly the thing a child this age is busy working out, and it is why peekaboo
 * never gets old. There is no question, no score, nothing to get wrong, and the
 * letter still gets said out loud in her voice every single time — which is the
 * only part that was ever doing the teaching.
 *
 * He can also shut them again. Closing is half the fun and most apps forget it.
 */

import * as V from "./voice.js";
import * as L from "./learn.js";
import * as S from "./sfx.js";
import { friend, jiggle, picture, suitFor, wordFor, HUES } from "./art.js";
import { real } from "./stage.js";
import { hallway } from "./doors.js";
import { funny, play } from "./silly.js";

const DOORS = 6;

export function makePeek(app){
  const wrap = app.$("#peek");
  const tells = V.makeLine();
  let open = 0, busy = false, life = 0;

  /* Six letters. The ones he is still learning are always behind a door, up to
     three of them; the rest are whichever of his letters come up, so once he has
     twenty the new one still isn't lost among them. */
  function letters(){
    const set = app.state.set, fresh = L.shuffle(L.learning(app.state.hist, set)).slice(0, 3);
    let out = L.shuffle(fresh.concat(L.shuffle(set.filter(c => !fresh.includes(c))).slice(0, DOORS - fresh.length)));
    while(out.length < DOORS) out = out.concat(L.shuffle(set));
    return out.slice(0, DOORS);
  }

  function draw(){
    for(const d of wrap.querySelectorAll(".door")) d.remove();
    open = 0;
    letters().forEach((c, i) => {
      const d = document.createElement("button");
      d.type = "button";
      d.className = "door";
      d.dataset.hue = String(i % 4);
      d.setAttribute("aria-label", "A door");
      /* A picture and a letter with eyes. This used to be the word "ball" in
         small grey type, which is nothing at all to somebody who is three. */
      d.innerHTML = '<span class="back">' + friend(c, HUES[(i * 5 + 1) % HUES.length], suitFor(c)) +
        (suitFor(c) && app.state.sayWord ? "" : picture(wordFor(c))) + '</span><span class="leaf"><span class="pane"></span><span class="knob"></span></span>';
      d.addEventListener("pointerdown", e => { e.preventDefault(); toggle(d, c); });
      wrap.appendChild(d);
    });
  }

  function toggle(d, c){
    knocks = 0;
    if(busy){ for(const x of d.querySelectorAll(".friend,.pic")) jiggle(x, app.reduced); return; }
    if(d.classList.contains("open")){        /* shutting one is a move too */
      d.classList.remove("open");
      d.setAttribute("aria-label", "A door");
      open--;
      S.clunk(); knock();
      V.reactIfQuiet("tickle");      /* shutting a door is a move, so she answers it */
      return;
    }

    d.classList.add("open");
    clearTimeout(knockT); knock();
    setTimeout(() => { for(const x of d.querySelectorAll(".friend,.pic")) jiggle(x, app.reduced); }, 260);
    /* the letter first, and then on its word the picture that is inside it */
    const f = d.querySelector(".friend");
    clearTimeout(d.t); f.classList.remove("dressed");
    const sound = L.bySound(app.state, c), name = V.called(c, sound);
    d.setAttribute("aria-label", "Letter " + c + ", " + wordFor(c));
    open++;
    S.clunk();

    /* he has met this letter once more */
    const a = app.state.hist[c] || (app.state.hist[c] = L.blank());
    a.seen = (a.seen | 0) + 1; L.played(app.state);
    app.save();

    /* He opens them faster than she can say it, so they take turns: every one gets its whole
       name, and the last one its word too. (They used to cut each other off.) */
    const me0 = life, still = () => me0 === life && d.isConnected && d.classList.contains("open");
    const dress = () => { if(!still()) return; f.classList.add("dressed"); d.t = setTimeout(() => f.classList.remove("dressed"), 2200); };
    const said = tells.add(async () => {
      if(!still()) return;
      jiggle(f, app.reduced);
      const whole = await V.say(...(tells.waiting() ? [V.letterClip(c)] : name));      /* just its name, if there are more waiting */
      if(!app.state.sayWord || !still()) return;
      if(!whole || tells.waiting()) return dress();
      const heard = await V.say(dress, V.wordClip(wordFor(c)));
      if(!heard || !still() || tells.waiting()) return;
      const joke = funny(); if(joke){ await V.wait(500); if(!still() || tells.waiting()) return; clearTimeout(d.t); f.classList.remove("dressed"); await play(f, joke, app.reduced); }
    }, d);

    /* the last one: she finishes telling him who it is before the doors swing shut */
    if(open >= DOORS){ busy = true; const me = life; Promise.all([said, V.wait(2600)]).then(() => { if(me === life) allOpen(); }); }
  }

  /* Somebody in there is knocking. It says "open me" without a word. */
  let knockT = 0, knocks = 0;
  function knock(){
    clearTimeout(knockT);
    if(knocks > 9) return;              /* nobody there: stop until a door is touched */
    knockT = setTimeout(() => {
      const shut = [...wrap.querySelectorAll(".door:not(.open)")];
      const d = shut[Math.floor(Math.random() * shut.length)];
      if(d && !busy && !document.hidden){
        knocks++;
        d.classList.add("knock"); S.bonk();
        setTimeout(() => d.classList.remove("knock"), 700);
      }
      knock();
    }, 3600);
  }

  /* every door open: a small shower, they all swing shut, and that was a round of it */
  function allOpen(){
    const me = life;
    S.sparkle();
    if(!app.reduced){
      const r = wrap.getBoundingClientRect();
      for(let i = 0; i < 22; i++){
        const p  = document.createElement("div");
        const sz = 6 + Math.random() * 11;
        p.className = "drop confetti";
        p.style.cssText = `position:fixed;width:${sz}px;height:${sz}px;` +
          `left:${r.left + Math.random() * r.width}px;top:${r.bottom - 10}px;` +
          `animation-delay:${Math.random() * 240}ms;z-index:40`;
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 1600);
      }
    }
    [...wrap.querySelectorAll(".door")].forEach((d, i) =>
      setTimeout(() => d.classList.remove("open"), 900 + i * 90));
    setTimeout(() => { if(me === life) app.roundOver("peek"); }, 1900);
  }

  /* the same six doors, solid: see doors.js */
  const solid = hallway(wrap);
  let down = () => {};

  return {
    enter(){ life++; tells.clear(); busy = false; knocks = 0; app.wear("peek", wrap); draw(); app.show("peek"); knock(); down(); down = real(app, "peek", wrap, solid); },
    freeze(){ V.hush(); },
    leave(){ down(); life++; tells.clear(); clearTimeout(knockT); V.hush(); busy = false; }
  };
}
