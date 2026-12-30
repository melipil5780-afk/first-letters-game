/* A new letter comes to stay.
 *
 * A letter used to turn up unannounced, and the first he knew of it was being
 * asked to find it. That is a test, not teaching. So each one now arrives in a
 * parcel before the game he picked: he opens it, the letter climbs out, and she
 * says its name, its sound and its word, turning into the picture if it has one
 * inside it. Then he is off to play, and it is in
 * every game from that moment. A little letter comes to its big one, who is standing
 * there waiting for it, and they are called by their name together.
 *
 * Nothing here can be got wrong or got stuck in. If he doesn't touch the parcel
 * it opens by itself, and when she has finished it goes on to his game.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import { friend, jiggle, picture, suitFor, wordFor, anyHue } from "./art.js";
import { tell, yourTurn } from "./tell.js";
import { real } from "./stage.js";
import { playroom } from "./parcel.js";

const PARCEL = `<svg viewBox="0 0 120 110" aria-hidden="true">
  <path d="M14 42h92v56a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z" fill="#e0794a"/><path d="M14 42h92v12H14z" fill="#b85f32" opacity=".45"/><path d="M52 42h16v64H52z" fill="#f8d45c"/>
  <g class="lid"><rect x="8" y="26" width="104" height="20" rx="6" fill="#ea8a5c"/><rect x="52" y="26" width="16" height="20" fill="#f8d45c"/>
  <path d="M60 26C44 2 22 8 30 20c5 7 20 7 30 6 10 1 25 1 30-6 8-12-14-18-30 6z" fill="#f8d45c" stroke="#d9ae32" stroke-width="3" stroke-linejoin="round"/></g></svg>`;

export function makeArrive(app){
  const world = app.$("#arrive");
  let mum = null, hue = 0;            /* a little one has its big one waiting for it, in the same colour */
  let life = 0, timer = 0, nudges = 0, ch = null, then = null, box = null, him = null, done = false;

  /* the same parcel, solid: see parcel.js */
  const solid = playroom(world);
  let down = () => {};

  function enter(letter, next){
    life++; ch = letter; then = next; him = null; done = false; nudges = 0;
    world.innerHTML = `<button class="parcel" type="button" aria-label="A parcel">${PARCEL}</button>`;
    box = world.firstChild; mum = null; hue = anyHue(); world.classList.toggle("two", L.little(letter));
    if(L.little(letter)){
      mum = document.createElement("i"); mum.className = "mum"; mum.innerHTML = friend(L.big(letter), hue, suitFor(L.big(letter))); world.appendChild(mum);
    }
    box.addEventListener("pointerdown", e => { e.preventDefault(); openIt(); });
    app.show("arrive");
    down(); down = real(app, "arrive", world, solid);
    if(!app.reduced) box.animate([
      { transform: "translateY(-120vh)" }, { transform: "translateY(0) scale(1.12,.86)", offset: .7 },
      { transform: "translateY(-6%) scale(.97,1.04)", offset: .85 }, { transform: "none" }
    ], { duration: 900, easing: "ease-in" });
    const me = life;
    setTimeout(() => { if(me === life && !him){ S.clunk(); V.say(V.has("react-ooh")); } }, app.reduced ? 0 : 640);
    knock(1900);
  }

  /* somebody is in there */
  function knock(ms){
    clearTimeout(timer);
    timer = setTimeout(() => {
      if(him) return;
      if(document.hidden) return knock(1500);
      if(++nudges > 1) return openIt();
      S.bonk(); jiggle(box.firstChild, app.reduced); if(mum) jiggle(mum.firstChild, app.reduced);
      knock(1500);
    }, ms);
  }

  async function openIt(){
    if(him) return;
    const me = life;
    clearTimeout(timer);

    /* His from this moment, even if he goes home before she has finished. */
    app.join(ch);

    box.classList.add("open");
    him = document.createElement("button");
    him.type = "button"; him.className = "newcomer"; him.setAttribute("aria-label", "Letter " + ch);
    const suit = suitFor(ch);
    him.innerHTML = friend(ch, hue, suit); him.classList.toggle("tail", !him.querySelector(".feet"));      /* one that hangs down sits lower in the box */
    him.addEventListener("pointerdown", e => { e.preventDefault(); again(); });
    world.appendChild(him);
    S.pop(1.2); S.sparkle();
    if(!app.reduced) him.animate([
      { transform: "translateY(45%) scale(.2)" }, { transform: "translateY(-14%) scale(1.08,1.12)", offset: .6 },
      { transform: "translateY(3%) scale(1.06,.93)", offset: .82 }, { transform: "none" }
    ], { duration: 720, easing: "ease-out" });

    V.hush();
    await V.wait(app.reduced ? 100 : 450);
    /* a phone call: she waits, rather than telling an empty room */
    const back = async () => { while(document.hidden && me === life) await V.wait(400); return me === life; };
    if(!await back()) return;
    const pic = !suit && picture(wordFor(ch));
    let left;
    do {
      left = false;
      const away = () => { left = left || document.hidden; };
      document.addEventListener("visibilitychange", away);
      await tell(him.firstChild, ch, { here: () => me === life, onWord: () => { if(pic && !world.querySelector(".pic")) world.insertAdjacentHTML("beforeend", pic); } });
      document.removeEventListener("visibilitychange", away);
      if(!await back()) return;
    } while(left);                 /* he missed some of it, so he hears it again */
    await V.wait(250);
    if(me !== life) return;
    /* he has heard it: now he says it himself, and then she does */
    await yourTurn(him, () => me === life); if(!await back()) return;
    /* and once more, because the first time he was looking at the parcel */
    if(!V.talking()){ jiggle(him.firstChild, app.reduced); if(mum) jiggle(mum.firstChild, app.reduced);      /* the two of them: one name for both */ await V.say(V.letterClip(ch)); }
    if(me === life) goSoon(900);
  }

  /* He pokes it: it says its name, and stays a little longer. */
  function again(){
    jiggle(him.firstChild, app.reduced);
    if(!done || !V.label(ch)) S.drop();        /* she is telling him about it: she finishes */
    if(done) goSoon(1900);
  }
  function goSoon(ms){
    done = true;
    clearTimeout(timer);
    const me = life;
    timer = setTimeout(() => {
      if(me !== life) return;
      if(document.hidden || V.talking()) return goSoon(600);
      then();
    }, ms);
  }

  return {
    enter,
    freeze(){ V.hush(); },
    leave(){ down(); life++; clearTimeout(timer); V.hush(); world.innerHTML = ""; }
  };
}
