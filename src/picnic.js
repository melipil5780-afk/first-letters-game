/* The picnic: how a word starts.
 *
 * A letter sits on a cloth in the grass with an empty basket, and he packs it. At first the
 * letter asks: "What starts with J, j?", and there are two or three things to choose from.
 * Once he does that well it is turned round: "Sun. What does it start with?", and now the
 * letters are there to choose from. That is the harder one, and the only way the game can
 * tell that he knows the sound, because she never says a sound without its name.
 *
 * It belongs with the letters and not after them: letters and listening for sounds, taught
 * together, did better than letters alone (docs/how-children-learn.md). It never moves a
 * letter up or down: it has a small ladder of its own (words.js).
 *
 * She names the things first as they are put down. A boy who calls the jam "jelly" would
 * otherwise be right and be told that he isn't. Three things, and the basket is full.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import * as W from "./words.js";
import { WORDS } from "./clips.js";
import { friend, picture, wordFor, anyHue } from "./art.js";
import { yourTurn } from "./tell.js";
import { chooser } from "./choose.js";
import { garden } from "./garden.js";
import { M, chain, rgb } from "./stage.js";

/* the things that start with a letter: she has said the word, and there is a picture of it. And they are things: nobody can
   say what "red" or "up" is from a picture, and Mom doesn't go in a basket */
const NOT = ["up", "run", "nap", "red", "man", "mom"];
export const things = c => (WORDS[c] || []).filter(w => picture(w) && !NOT.includes(w));
const BASKET = `<svg viewBox="0 0 120 100" aria-hidden="true"><path d="M20 46C20 -8 100 -8 100 46" fill="none" stroke="#b97f42" stroke-width="7"/><path d="M8 44h104l-12 48q-2 6-8 6H28q-6 0-8-6z" fill="#d9a55c"/><path d="M11 56h98M14 68h92M17 80h86M32 46l6 50M52 46l2 50M72 46l-2 50M92 46l-8 50" stroke="#b97f42" stroke-width="3" fill="none"/><rect x="4" y="38" width="112" height="12" rx="6" fill="#ecc386"/></svg>`;

export function makePicnic(app){
  let g = null, host = null, basket = null, full = [], named = new Set(), hue = 0, last = "", geo = null;
  const clear = (x, y) => y > .50 && y < .99 && x > .02 && x < .98;

  /* Up over the edge of the basket and down into it. It used to go in through the side. out: it isn't in there yet */
  const into = async (e, to) => {
    const dy = Math.abs(e.at.y - to.y); if(!app.reduced){ e.out = true; e.style.zIndex = 5; setTimeout(() => { e.out = false; e.style.zIndex = ""; }, 700 * .64); }
    e.classList.add("packed"); S.hop(); await g.hop(e, to, 700, Math.max(.9, geo.basket.w * .62 / Math.max(1, dy)));
  };
  /* and when the basket jumps, what is in it goes with it */
  const jump = () => { g.bounce(basket); full.forEach(e => !e.out && g.along(e, basket, .4)); };

  const spec = {
    lay({ W, H, wide }){
      const S = wide ? Math.min(W * .19, H * .50) : Math.min(W * .34, H * .25);
      geo = wide ? { S, host: { x: W * .115, y: H * .80, w: S * .86 }, by: { x: W * .19, y: H * .97, w: S * .62, h: S * .806 }, basket: { x: W * .335, y: H * .865, w: S * 1.22 }, cloth: [.015, .985, .50, .99] } : { S, host: { x: W * .24, y: H * .47, w: S * .92 }, by: { x: W * .26, y: H * .645, w: S * .92, h: S * 1.196 }, basket: { x: W * .66, y: H * .50, w: S * 1.36 }, cloth: [.03, .97, .30, .97] };
      geo.host.h = geo.host.w * 1.3; geo.basket.h = geo.basket.w * .92;
    },
    seat(i, n, { W, H, wide }){
      const x0 = wide ? W * .44 : W * .02, wd = wide ? W * .55 : W * .96, w = Math.min(wd / n * .80, wide ? H * .50 : H * .24, 210), letters = g.job && g.job.back;
      return { x: x0 + wd * (i + .5) / n, y: H * (wide ? .84 + (i % 2) * .05 : .80 + (n > 2 && i === 1 ? .07 : 0)), w: letters ? Math.min(w * 1.22, wd / n) : w, h: (letters ? Math.min(w * 1.22, wd / n) * 1.3 : w) };
    },
    start(){
      full = []; named = new Set(); last = ""; basket = g.put(g.make("button", "basket", BASKET, "The basket"), geo.basket); g.touch(basket, () => { jump(); S.boing && S.boing(); V.reactIfQuiet("tickle"); });
    },
    next(used){
      const { c, back, group } = W.packing(app.mine, used), word = L.shuffle(things(c))[0], hues = L.shuffle([4, 28, 145, 205, 268, 328]);
      hue = hues[5];
      return { key: c, c, back, word,
        options: L.shuffle(group).map((x, i) => back ? { id: x, html: friend(x, hues[i]), label: "Letter " + x, cls: "a-letter" } : (w => ({ id: x, html: picture(w), label: w, word: w }))(x === c ? word : L.shuffle(things(x))[0])),
        before: back ? [V.wordClip(word)] : ["hunt-whatstarts"], ask: back ? ["hunt-whatdoes"] : V.called(c, true),
        /* one after another they are put down, and she says what each one is */
        intro: back ? null : async still => { for(const b of g.picks){ if(!still()) return; if(named.has(b.word)) continue; named.add(b.word); g.bounce(b); S.drop(); await V.say(V.wordClip(b.word)); await V.wait(180); } } };
    },
    /* who asks: the letter, or the thing that wants to know its letter */
    set(job){
      const old = host; if(old){ old.classList.add("away"); setTimeout(() => old.remove(), 380); }
      host = g.make("button", "host" + (job.back ? " a-thing" : ""), job.back ? picture(job.word) : friend(job.c, hue), job.back ? job.word : "Letter " + job.c); host.word = job.back ? job.word : ""; g.put(host, job.back ? { ...geo.host, h: geo.host.w } : geo.host);
      g.touch(host, () => { g.bounce(host); if(!V.quietly(job.back ? V.wordClip(job.word) : V.letterClip(job.c))) S.drop(); });
    },
    asked(){ g.bounce(host); },
    named: (id, job) => job.back ? V.called(id, true) : [V.wordClip((g.picks.find(b => b.pid === id) || job).word)],
    answer: (job, ok, n) => W.packed(app.mine, job.c, ok, n),
    again: job => V.teach(job.c, job.word),
    async found(b, job, how){
      const here = g.alive(), i = full.length, slot = { x: geo.basket.x + (i - 1) * geo.basket.w * .25, y: geo.basket.y - geo.basket.w * (.30 + (i === 1 ? .05 : 0)), w: geo.basket.w * .40, h: geo.basket.w * .40 };
      const tell = () => V.say(() => g.bounce(host), ...(job.word === wordFor(job.c) ? V.teach(job.c, job.word) : [...V.called(job.c, true), V.wordClip(job.word)]), V.cheer(app.state.praise, how, 1));
      if(job.back){ S.hop();      /* the letter comes and stands by its thing, and then it is packed */
        await g.hop(b, geo.by); if(!here()) return; S.drop();
        await tell(); if(!here()) return; const thing = host; host = b; full.push(thing); thing.classList.remove("host"); await into(thing, slot);
      } else { full.push(b); await into(b, slot); } if(!here()) return;
      S.flump(); jump(); if(!job.back) await tell(); if(!here()) return;
      if(i === 1 || job.back && i === 0) await yourTurn(host, here); if(!here()) return;
      await V.wait(app.reduced ? 100 : 350);
    },
    /* the basket is full, and they have their picnic */
    async finale(){
      const here = g.alive(); S.sparkle(); for(let i = 0; i < 3 && here(); i++){ jump(); setTimeout(() => here() && g.bounce(host), 90); S.hop(); await V.wait(560); } await V.wait(420);
    },
    move(){ g.put(basket, geo.basket); if(host && g.job) g.put(host, g.job.back ? { ...geo.host, h: geo.host.w } : geo.host); full.forEach((e, i) => g.put(e, { x: geo.basket.x + (i - 1) * geo.basket.w * .25, y: geo.basket.y - geo.basket.w * .30, w: geo.basket.w * .40, h: geo.basket.w * .40 })); },
    clear(){ host = basket = null; full = []; },
    scene(api){
      const G = garden(3, { trees: [[[.05, .235, .34], [.93, .25, .40], [.60, .205, .24]], [[.03, .36, .34], [.30, .27, .26], [.62, .25, .24], [.97, .34, .36]]] }); let st;
      return { size(s){ st = s; }, frame(s){
        st = s; G.tint = world().dataset.cloth | 0; G.begin(st, clear); if(!geo || !basket) return; const { W, H } = st, on = (mesh, t, c, o) => st.put(mesh, t, c, o), T = G.things;
        /* the cloth, laid on the grass */
        const [a, b, y0, y1] = geo.cloth, far = G.at(W / 2, H * y0), near = G.at(W / 2, H * y1), k = G.k(near[1]); T.cloth(W / 2 + (a - .5) * W * k, W / 2 + (b - .5) * W * k, near[1], far[1], G.y - 2, W > H * 1.15 ? 16 : 9, ["#e2574c", "#4a90d0", "#e59a2e"][world().dataset.cloth | 0]);
        /* the basket, and what is in it */
        const [bx, bz] = G.foot(basket), r = st.rect(basket), w = r.w * G.k(bz), Y = G.y - 4 - Math.max(0, basket.offsetTop + basket.offsetHeight - r.b) * G.k(bz), B = chain(M.at(bx, Y, bz), M.ry(.12), M.at(0, 0, 0, w, r.h / basket.offsetHeight * w, w)), put = (mesh, t, c, o) => on(mesh, chain(B, t), c, o), look = world().dataset.basket | 0;
        T.basket(put, look); T.grip(put, look); st.touch(bx, G.y - 3, bz, w * .52, .42, .8);
        full.forEach((e, i) => G.pic(e, { z: bz + (e.out ? -.55 : i === 1 ? .10 : .02) * w }));
        if(host) host.classList.contains("a-thing") || host.word ? G.pic(host) : G.who(host);
        for(const p of api.world.querySelectorAll(".cand")){ if(full.includes(p) || p === host) continue; p.classList.contains("a-letter") ? G.who(p) : G.pic(p); }
        /* the sheep has smelled it, and has a look now and then */
        const wide = W > H * 1.15, [sx, sz] = wide ? G.at(W * .475, H * .43) : G.at(W * .905, H * .275), sw = (wide ? Math.min(W * .12, H * .30) : W * .19) * G.k(sz), nod = st.calm ? 0 : Math.max(0, Math.sin(st.t * .8)) * .5; st.touch(sx, G.y - 3, sz, sw * .42, .30, .7); G.K.sheep(sx, G.y - 4, sz, sw, 2.3, 0, 0, 0, nod);
      } };
    }
  };
  const world = () => app.$("#picnic");
  const game = chooser(app, "picnic", spec); g = game.api; return game;
}
