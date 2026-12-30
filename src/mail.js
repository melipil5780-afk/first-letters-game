/* The mail: he reads a word by himself.
 *
 * A letter has come, with a word on it and nothing else. She doesn't say it: that is the
 * whole game. Three doors open, she says who lives there, and "Who gets this one?"
 * The three always begin with the same letter (sun, and never sun, hat and van), so the
 * first letter alone doesn't tell him. A wrong one says who it is and stays; then she says the
 * word slowly, each letter lighting as she comes to it, and he can hear which one it is.
 *
 * He may answer before she has asked, because he has read it, and that is what it is for.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import * as W from "./words.js";
import { picture } from "./art.js";
import { yourTurn } from "./tell.js";
import { chooser } from "./choose.js";
import { along } from "./slide.js";
import { garden, spell, print } from "./garden.js";
import { M, chain, rgb } from "./stage.js";

const HOUSES = [["#fbf0dc", "#d2604a", "#3b86b8"], ["#e3f1fb", "#4f83c4", "#e8a33a"], ["#fdeae6", "#7a5aa8", "#4a9d6a"], ["#eef6dd", "#3f9277", "#d9594c"], ["#fff3d1", "#b8743f", "#8a62b8"]];
const COTTAGE = c => `<svg class="home" viewBox="0 0 100 112" aria-hidden="true"><path d="M8 44L50 4l42 40z" fill="${c[1]}"/><path d="M14 42h72v68H14z" fill="${c[0]}"/><path d="M34 110V70q0-14 16-14t16 14v40z" fill="#ffd98f"/><path class="leaf" d="M34 110V70q0-14 16-14t16 14v40z" fill="${c[2]}"/></svg>`;

export function makeMail(app){
  let g = null, env = null, box = null, geo = null, doors = [0, 0, 0], open = [0, 0, 0], homes = [], lit = -1, flag = 1, up = 1;
  const world = () => app.$("#mail"), clear = (x, y) => y > .44;
  const look = () => [0, 1, 2].map(i => HOUSES[(i + (world().dataset.stamp | 0) * 2) % 5]);
  const swing = (i, on) => { open[i] = on ? 1 : 0; homes[i] && homes[i].classList.toggle("open", on); };
  /* the one in there comes out and stands at the door */
  const out = b => { if(!b.classList.contains("shut")) return; b.classList.remove("shut"); swing(g.picks.indexOf(b), true); S.drop(); };
  const light = i => { lit = i; env && [...env.querySelectorAll("i")].forEach((e, k) => e.classList.toggle("lit", k === i)); };
  const spec = {
    lay({ W, H, wide }){
      const hw = wide ? Math.min(W * .175, H * .50) : Math.min(W * .315, H * .19);
      geo = wide ? { hw, at: i => ({ x: W * (.485 + i * .195), y: H * (.76 + (i % 2) * .06) }), env: { x: W * .205, y: H * .955, w: Math.min(W * .345, H * .86) }, box: { x: W * .075, y: H * .47, w: H * .26 }, sheep: [W * .30, H * .40, H * .24] }
        : { hw, at: i => ({ x: W * (.175 + i * .325), y: H * (.475 + (i % 2) * .055) }), env: { x: W * .5, y: H * .945, w: Math.min(W * .76, H * .44) }, box: { x: W * .14, y: H * .665, w: W * .19 }, sheep: [W * .84, H * .655, W * .21] };
      geo.env.h = geo.env.w * .56;
    },
    seat(i){ const p = geo.at(i); return { x: p.x, y: p.y + geo.hw * .12, w: geo.hw, h: geo.hw * 1.25 }; },
    start(){
      doors = [0, 0, 0]; open = [0, 0, 0]; flag = up = 1; lit = -1;
      homes = look().map((c, i) => g.put(g.make("div", "house", COTTAGE(c)), { ...geo.at(i), w: geo.hw, h: geo.hw * 1.12 }));
      box = g.put(g.make("button", "postbox", "", "The mailbox"), { ...geo.box, h: geo.box.w }); g.touch(box, () => { g.bounce(box); S.squeak(); V.reactIfQuiet("tickle"); });
    },
    next(used){
      const { w, group } = W.posting(app.mine, used, x => V.has("word-" + x) || V.recorded("word-" + x));
      return { key: w, w, clips: ["slow-" + w], open: true, stay: true, options: L.shuffle(group).map(x => ({ id: x, html: picture(x), label: x, word: x, cls: "shut" })), before: [], ask: ["mail-where"], enough: 350,
        intro: async still => { for(const b of g.picks){ if(!still()) return; out(b); await V.wait(app.reduced ? 60 : 260); if(!still()) return; await V.say(V.wordClip(b.word)); await V.wait(160); } } };
    },
    set(job){
      flag = 1; light(-1); env = g.make("button", "env", [...job.w].map(c => `<i>${c}</i>`).join(""), "A letter in the mail"); g.touch(env, () => { g.bounce(env); S.drop(); });
      g.put(env, { x: geo.box.x, y: geo.box.y - geo.box.w * .3, w: geo.env.w * .2, h: geo.env.h * .2 }); S.whoosh(); g.hop(env, geo.env, 620, .5); flag = 0;
    },
    asked(){ g.picks.forEach(out); },
    named: id => [V.wordClip(id)],
    answer(job, ok, n){ W.read(app.mine, job.w, ok, n); if(!ok) g.picks.forEach(out); },
    help: (job, still) => along(job.w, light, still),
    again: job => [V.wordClip(job.w)],
    async found(b, job, how, all){
      const here = g.alive(), i = all.indexOf(b), first = !spec.said; spec.said = true; light(-1);
      all.forEach((x, k) => { if(x !== b){ x.classList.add("shut"); swing(k, false); } }); g.bounce(b); await V.wait(260); if(!here()) return;
      if(first) await yourTurn(env, here); if(!here()) return;
      await V.say(() => { g.bounce(env); g.bounce(b); }, V.wordClip(job.w), V.cheer(app.state.praise, how, 1)); if(!here()) return;
      S.whoosh(); const p = geo.at(i), old = env; await g.hop(env, { x: p.x, y: p.y + geo.hw * .10, w: geo.hw * .42, h: geo.hw * .235 }, 640, .3); if(!here()) return;
      S.flump(); g.bounce(b); await V.wait(app.reduced ? 80 : 420); if(!here()) return; old.remove(); env = null; b.classList.add("shut"); await V.wait(app.reduced ? 40 : 300); if(!here()) return;
      swing(i, false); S.clunk(); all.forEach(x => setTimeout(() => x.remove(), 380)); await V.wait(app.reduced ? 60 : 260);
      spec.last = [...all];
    },
    async finale(){
      const here = g.alive(); homes.forEach((_, i) => swing(i, true)); S.sparkle();
      const them = (spec.last || []).map((b, i) => { const e = g.make("div", "cand shut", b.innerHTML); e.word = b.word; g.put(e, spec.seat(i)); setTimeout(() => e.classList.remove("shut"), 30); return e; });
      for(let i = 0; i < 3 && here(); i++){ await V.wait(i ? 480 : 380); S.hop(); them.forEach((e, k) => setTimeout(() => here() && g.bounce(e), k * 90)); } await V.wait(560);
    },
    move(){ homes.forEach((e, i) => g.put(e, { ...geo.at(i), w: geo.hw, h: geo.hw * 1.12 })); g.put(box, { ...geo.box, h: geo.box.w }); if(env && g.phase !== "yes") g.put(env, geo.env); },
    clear(){ env = box = null; homes = []; spec.said = false; spec.last = null; },
    scene(api){
      const G = garden(17, { trees: [[[.34, .235, .30], [.67, .235, .28], [.99, .26, .36], [.01, .25, .34]], [[.39, .40, .34], [.02, .30, .30], [.99, .44, .40], [.60, .28, .26]]] }); let st;
      return { size(s){ st = s; }, frame(s, dt){
        st = s; G.tint = world().dataset.street | 0; G.begin(st, clear); if(!geo || !homes.length) return; const e = st.calm ? 1 : Math.min(1, dt * 9), T = G.things, C = look();
        homes.forEach((h, i) => { doors[i] += (open[i] - doors[i]) * e; const p = geo.at(i), [x, z0] = G.at(p.x, p.y), w = geo.hw * G.k(z0), z = z0 + w * .34; T.house((m, t, c, o) => st.put(m, chain(M.at(x, G.y - 2, z), M.at(0, 0, 0, w), t), c, o), { wall: C[i][0], roof: C[i][1], leaf: C[i][2], door: doors[i] }); st.touch(x, G.y - 3, z - w * .1, w * .62, .34, .5); });
        for(const p of api.world.querySelectorAll(".cand")) G.pic(p);
        up += (flag - up) * e; { const [x, z] = G.foot(box), r = st.rect(box), w = r.w * G.k(z); T.mailbox((m, t, c, o) => st.put(m, chain(M.at(x, G.y - 2, z), M.ry(.35), M.at(0, 0, 0, w * 1.1), t), c, o), up); st.touch(x, G.y - 3, z, w * .28, .4, .8); }
        { const [sx, sy, sw] = geo.sheep, [x, z] = G.at(sx, sy), s = sw * G.k(z); st.touch(x, G.y - 3, z, s * .42, .34, .7); G.K.sheep(x, G.y - 4, z, s, 2.4, 0, 0, 0, st.calm ? 0 : Math.max(0, Math.sin(st.t * .7)) * .4); }
        /* on its way it goes in front of the houses, whichever door it is for: it went through the middle one */
        if(env){ const r = st.rect(env), to = G.foot(env)[1] - (g.phase === "yes" ? geo.hw * .2 : 0), z = G.air(env, to, r.b, Math.min(G.before(geo.sheep[1], geo.sheep[2], r.b, geo.sheep[2] * .9), ...homes.map((_, i) => G.before(geo.at(i).y, geo.hw * .6)))), k = G.k(z), w = r.w * k, h = r.h * k, thick = w * .045, X = st.wx(r.cx, z), Y = st.wy(r.cy, z), word = g.job ? g.job.w : "", u = Math.min(w * .66 / Math.max(120, spell(word).w + 20), h * .0062);
          T.envelope((m, t, c, o) => st.put(m, t, c, o), M.at(X, Y, z + thick), w, h, thick); print(st, word, X - w * .035, Y + h * .15, z + thick * .3, u, i => i === lit ? rgb("#e8482f") : rgb("#37506b"), 5, 8); st.touch(X, G.y - 3, z + thick, w * .52, .38 * Math.max(0, 1 - (G.y - Y - h / 2) / (h * 1.4)), .22); }
      } };
    }
  };
  const game = chooser(app, "mail", spec); g = game.api; return game;
}
