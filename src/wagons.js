/* The word train: he builds a word.
 *
 * She says "Let's make... sun!" and then slowly, "sssuuunnn". The first wagon is lit: which
 * letter goes there? One of three, and it hops on, and says its name and its sound. Then the
 * next one, from left to right behind the engine, as a word is written. When it is whole she
 * says it, there it is, and off it goes.
 *
 * After that a single letter gets off, and another gets on: map, mop, top. Changing one letter
 * is how he finds out that every one of them counts, and most of all the one in the middle,
 * which is the hardest to hear. Only words he has slid, and only his own letters (words.js).
 *
 * A wrong one says its name and its sound and stays; then the word comes slowly, each wagon lighting as she
 * gets to it, and he is shown. A word he built without a miss counts for one, and a tap in the dark for nothing.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import * as W from "./words.js";
import { friend, picture } from "./art.js";
import { yourTurn } from "./tell.js";
import { chooser } from "./choose.js";
import { along } from "./slide.js";
import { garden, spell } from "./garden.js";
import { M, chain, rgb, mix } from "./stage.js";

const WORDS = 3, MOST = 7 /* letters in a round: three words of three are too many for him */, IN = 1150, OUT = 1250;
const HUES = [[4, 205, 145], [268, 28, 205], [145, 328, 28], [205, 4, 268]];
export const PAINT = ["#dd5347", "#3f97d6", "#4a9d6a", "#8f74d8"], DECK = ["#ff9a5c", "#ff9fb8", "#7fc8ee", "#8ed27a"];
const wheel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#3b352e"/><circle cx="${x}" cy="${y}" r="${r * .5}" fill="#f6d87a"/>`;
const ENGINE = c => `<svg viewBox="0 0 120 120" aria-hidden="true"><g transform="matrix(-1 0 0 1 120 0)"><path d="M78 34l-5-24h24l-5 24z" fill="#3b352e"/><rect x="69" y="5" width="32" height="9" rx="4" fill="#f6d87a"/><rect x="40" y="34" width="68" height="50" rx="20" fill="${c}"/><rect x="6" y="14" width="50" height="70" rx="8" fill="${c}"/><rect x="0" y="6" width="62" height="12" rx="6" fill="#3b352e"/><rect x="16" y="27" width="30" height="27" rx="6" fill="#dff1fb"/><circle cx="108" cy="56" r="8" fill="#fff3bf"/><path d="M100 84h12l8 18H96z" fill="#3b352e"/><rect x="4" y="80" width="104" height="11" rx="4" fill="#3b352e"/>${wheel(30, 102, 17)}${wheel(82, 104, 15)}</g></svg>`;
const CAR = c => `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M-6 17h112v5H-6z" fill="#3b352e"/><rect class="deck" x="2" y="2" width="96" height="17" rx="5" fill="${c}"/>${wheel(24, 29, 10)}${wheel(76, 29, 10)}</svg>`;

export function makeWagons(app){
  let g = null, geo = null, engine = null, cars = [], riding = [], pic = null, sheep = null, word = "", from = "", slots = [], plan = null, done = 0, asked = 0, words = [], missed = false, good = 0, of = 0, lit = -1, fresh = false, coming = null, moving = [];
  const world = () => app.$("#wagons"), clear = (x, y) => !geo || Math.abs(y * geo.H - geo.rail) < geo.car * .5 || [0, 1, 2].some(i => { const p = geo.at(i); return Math.abs(x * geo.W - p.x) < geo.pick * .62 && y * geo.H > p.y - geo.pick * .3; }), rec = w => V.has("slow-" + w) && (V.has("word-" + w) || V.recorded("word-" + w));
  const deckY = () => geo.rail - geo.car * .335, seatIn = i => ({ x: geo.x(i), y: deckY() + spell(word)[i].drop / 100 * geo.ride, w: geo.ride, h: geo.ride * 1.3 }), put = (e, p) => g.put(e, p);
  const light = i => { lit = i; cars.forEach((c, k) => c.classList.toggle("lit", k === i)); if(i > -1 && riding[i]) g.bounce(riding[i]); };
  const all = () => [engine, ...cars, ...riding].filter(Boolean);

  /* the whole train, from so far to so far to the side. It pulls away slowly and it comes in slowly */
  async function roll(a, b, ms, ease){
    const here = g.alive(); moving.forEach(m => m.cancel()); moving = []; if(app.reduced) return V.wait(60);
    moving = all().map(e => e.animate([{ translate: a + "px 0" }, { translate: b + "px 0" }], { duration: ms, easing: ease, fill: "both" }));
    for(let i = 0; i < 5; i++) setTimeout(() => here() && !document.hidden && S.chug(), 60 + ms * (b ? 1 - (1 - i / 5) ** .6 : (i / 5) ** 1.7)); await V.wait(ms); if(here() && !b){ moving.forEach(m => m.cancel()); moving = []; }
  }
  const comes = () => { cars.forEach(c => c.hidden = false); engine.hidden = false; return roll(geo.W * 1.15, 0, IN, "cubic-bezier(.15,.6,.3,1)"); };
  async function goes(){ S.toot(); const here = g.alive(); await V.wait(app.reduced ? 40 : 240); if(!here()) return; await roll(0, -geo.W * 1.2, OUT, "cubic-bezier(.6,0,.85,.5)"); if(!here()) return; riding.forEach(e => e && e.remove()); riding = []; }

  const spec = {
    lay({ W: w, H: h, wide }){
      const car = wide ? Math.min(w * .175, h * .40) : w * .232, eng = car * 1.05, gap = car * 1.035, x0 = wide ? w * .52 - (eng + gap * 3) / 2 : w * .006;
      geo = { W: w, H: h, wide, car, eng, rail: h * (wide ? .625 : .485), x: i => x0 + eng + gap * (i + .5), ex: x0 + eng / 2, ride: car * (wide ? .74 : .80),
        pick: wide ? Math.min(h * .245, w * .13) : Math.min(w * .275, h * .165), at: i => wide ? { x: w * (.5 + (i - 1) * .19), y: h * .965 } : { x: w * (.5 + (i - 1) * .325), y: h * (i === 1 ? .945 : .915) },
        pic: wide ? { x: w * .105, y: h * .56, w: Math.min(h * .40, w * .17) } : { x: w * .5, y: h * .285, w: Math.min(w * .40, h * .20) }, sheep: wide ? [w * .935, h * .93, h * .22] : [w * .87, h * .66, w * .19] };
    },
    seat(i){ const p = geo.at(i); return { ...p, w: geo.pick, h: geo.pick * 1.3 }; },
    start(){
      const k = (world().dataset.engine | 0) % 4; done = asked = 0; words = []; word = from = ""; slots = []; plan = null; riding = []; lit = -1; spec.said = false;
      engine = put(g.make("button", "loco", ENGINE(PAINT[k]), "The engine"), spec.eng()); g.touch(engine, () => { g.bounce(engine); S.toot(); V.reactIfQuiet("tickle"); });
      cars = [0, 1, 2].map(i => put(g.make("div", "car", CAR(DECK[k])), spec.wag(i))); all().forEach(e => e.hidden = true); coming = null;
    },
    eng: () => ({ x: geo.ex, y: geo.rail, w: geo.eng, h: geo.eng }), wag: i => ({ x: geo.x(i), y: geo.rail, w: geo.car, h: geo.car * .40 }),
    next(){
      const first = !slots.length;
      if(first){ const p = plan || W.making(app.mine, "", words, rec); plan = null; from = word; word = p.w; slots = [...p.slots]; of = slots.length; words.push(word); missed = false; good = 0; }
      const i = slots[0], was = of === 1 ? from[i] : "", ids = L.shuffle(W.tray(app.mine, word, i, was)), hue = HUES[(asked + words.length) % 4]; fresh = first && of > 1;
      return { key: word[i], w: word, i, first, clips: ["slow-" + word, "word-" + word], options: ids.map((c, k) => ({ id: c, html: friend(c, hue[k]), label: "Letter " + c, word: c })),
        before: first ? [of > 1 ? "make-word" : "make-now"] : [], ask: first ? ["word-" + word, "slow-" + word] : ["slow-" + word], enough: first ? 450 : 500,
        intro: async still => { if(coming) await coming; if(!still()) return; await V.wait(app.reduced ? 20 : 120); } };
    },
    set(job){
      asked++; light(-1); if(fresh) coming = comes();
      else if(job.first){ const old = riding[job.i]; riding[job.i] = null; coming = null;      /* the one that has to go gets off, and there is room */
        if(old){ S.hop(); const p = old.at; g.hop(old, { ...p, x: p.x + geo.car * .1, y: geo.rail + geo.ride * .5 }, 420, 1); setTimeout(() => old.classList.add("away"), 300); setTimeout(() => old.remove(), 700); } }
      else coming = null;
    },
    asked: job => light(job.i),
    named: id => V.called(id, true),
    answer(job, ok){ if(ok) good++; else missed = true; },
    help: (job, still) => along(job.w, i => light(i < 0 ? job.i : i), still),
    again: job => [V.wordClip(job.w)],
    more: () => slots.length > 0 || done < WORDS && !(plan && plan.slots.length > 1 && asked + 3 > MOST),
    async found(b, job, how){
      const here = g.alive(); light(-1); riding[job.i] = b; b.classList.add("rides"); S.hop(); await g.hop(b, seatIn(job.i), 540, .35); if(!here()) return;
      S.clunk(); g.bounce(cars[job.i]); await V.say(() => g.bounce(b), ...V.called(b.pid, true)); if(!here()) return; slots.shift(); if(slots.length) return V.wait(app.reduced ? 20 : 120);
      /* the whole word */
      S.toot(); await V.wait(app.reduced ? 40 : 260); if(!here()) return; if(!spec.said){ spec.said = true; await yourTurn(world(), here); if(!here()) return; }
      pic = put(g.make("div", "shown", picture(word)), { x: geo.ex - geo.eng * .23, y: geo.rail - geo.eng * .95, w: geo.pic.w * .2 }); g.hop(pic, geo.pic, 520, .2); S.sparkle();
      if(missed) W.built(app.mine, word, false); else if(good === of) W.built(app.mine, word, true); app.save();
      await V.say(() => { riding.forEach(e => g.bounce(e)); g.bounce(pic); }, V.wordClip(word), V.cheer(app.state.praise, how, 1)); if(!here()) return; await V.wait(app.reduced ? 200 : 900); if(!here()) return;
      const old = pic; pic = null; if(++done < WORDS){ plan = W.making(app.mine, word, words, rec); if(!spec.more()) plan = null; }
      if(plan || done < WORDS && spec.more()){ old.classList.add("away"); setTimeout(() => old.remove(), 320); if(plan && plan.slots.length > 1) await goes(); else await V.wait(120); } else pic = old;
    },
    async finale(){ const here = g.alive(); for(let i = 0; i < 2 && here(); i++){ S.hop(); [...riding, pic].forEach((e, k) => setTimeout(() => here() && g.bounce(e), k * 80)); await V.wait(app.reduced ? 80 : 460); } if(here()) await goes(); },
    move(){ put(engine, spec.eng()); cars.forEach((c, i) => put(c, spec.wag(i))); riding.forEach((e, i) => e && put(e, seatIn(i))); if(pic) put(pic, geo.pic); },
    clear(){ moving.forEach(m => m.cancel()); moving = []; engine = pic = null; cars = []; riding = []; },
    scene(api){
      const G = garden(23, { edge: .15, trees: [[[.10, .215, .30], [.90, .225, .32], [.97, .40, .34]], [[.04, .30, .34], [.965, .36, .40], [.30, .245, .24]]] }); let st;
      return { size(s){ st = s; }, frame(s){
        st = s; G.tint = world().dataset.yard | 0; G.begin(st, clear); if(!geo || !engine) return;
        const T = G.things, K = G.K, k = (world().dataset.engine | 0) % 4, A = rgb(PAINT[k]), B = rgb(DECK[k]), z = G.at(geo.W / 2, geo.rail)[1], q = G.k(z), w = geo.car * q, D = w * .42, mid = z + D * .55, IRON = rgb("#8b8f96"), SLEEP = rgb("#8a6440"), O = { gloss: .5 };
        /* two rails and what they lie on, from one side to the other */
        const left = st.wx(-geo.W * .12, z), right = st.wx(geo.W * 1.12, z), n = Math.ceil((right - left) / (w * .30));
        for(let i = 0; i <= n; i++) st.put(T.m("soft"), M.at(left + i * w * .30, G.y - w * .010, mid, w * .10, w * .040, D * 1.55), SLEEP, { gloss: .04, cast: false });
        for(const e of [-1, 1]) st.put(T.m("box"), M.at((left + right) / 2, G.y - w * .045, mid + e * D * .46, right - left, w * .035, w * .030), IRON, { gloss: .7, cast: false });
        const on = (mesh, t, c, o) => st.put(mesh, t, c, o), low = G.y - w * .062;
        if(!engine.hidden){ const r = st.rect(engine), x = st.wx(r.cx, z), u = r.w * q / 122; K.loco(on, chain(M.at(x, low, mid), M.ry(Math.PI), M.at(0, 0, 0, u)), r.cx / 11, A); st.touch(x, G.y - 3, mid, r.w * q * .5, .34, .4);
          if(moving.length && !st.calm) for(let i = 0; i < 6; i++){ const f = (st.t * 1.6 + i / 6) % 1; st.puff(x - 30 * u + f * w * .9, low - 100 * u - f * w * .55, mid, w * (.06 + f * .15), [1, 1, 1], .8 * (1 - f)); } }
        const top = st.wy(deckY(), z);
        cars.forEach((c, i) => { if(c.hidden) return; const r = st.rect(c), x = st.wx(r.cx, z), t = M.at(x, low, mid), glow = lit === i ? .55 + (st.calm ? 0 : Math.sin(st.t * 6) * .18) : 0, h = low - top;
          st.put(T.m("round"), M.at(x, top + h * .20, mid, w * .95, h * .40, D * .98), mix(B, [1, .92, .45], glow * 1.25), { gloss: .5, glow: glow * .55 }); st.put(T.m("box"), M.at(x, top + h * .46, mid, w * 1.12, h * .16, D * .40), rgb("#3b352e"), O); st.put(T.m("soft"), M.at(x, top + h * .20, mid - D * .48, w * .80, h * .16, D * .06), mix(B, [1, 1, 1], .45), { gloss: .3, cast: false });
          if(glow && !riding[i]) for(const [a, b] of [[-.30, .5], [0, 0], [.30, .5]]){ const y = top - w * (.16 + (st.calm ? 0 : Math.abs(Math.sin(st.t * 3 + b)) * .10)); st.put(T.m("dot"), M.at(x + a * w, y, mid - D * .2, w * .050), rgb("#ffd44d"), { gloss: .5, glow: .8, cast: false }); }
          for(const e of [-1, 1]) for(const a of [-.27, .27]) K.wheel(on, t, a * w, h * .36, e * D * .42, r.cx / (h * .36 / q)); st.touch(x, G.y - 3, mid, w * .5, .32, .4); });
        for(const e of riding) if(e) G.who(e, { z: z - 2, on: top, front: b => G.before(geo.sheep[1], geo.sheep[2], b, geo.sheep[2] * .9) });
        for(const e of api.world.querySelectorAll(".cand")) if(!riding.includes(e)) G.who(e);
        for(const e of api.world.querySelectorAll(".shown")) G.pic(e, { z: mid, air: true });
        { const [sx, sy, sw] = geo.sheep, [x, zz] = G.at(sx, sy), s1 = sw * G.k(zz); st.touch(x, G.y - 3, zz, s1 * .42, .34, .7); K.sheep(x, G.y - 4, zz, s1, 2.7, 0, 0, 0, world().classList.contains("listens") ? .3 : st.calm ? 0 : Math.max(0, Math.sin(st.t * .6)) * .3); }
      } };
    }
  };
  const game = chooser(app, "wagons", spec); g = game.api; return game;
}
