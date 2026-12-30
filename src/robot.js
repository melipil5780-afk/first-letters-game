/* The slow robot: two pieces of a word become one.
 *
 * It is so slow that it says everything in two pieces, "sss ... un", and he finds what it
 * means. That is the easiest step there is into reading: children can put two pieces
 * together well before they can put three, and before they can take a word apart
 * (docs/how-children-learn.md).
 *
 * As each piece is said, one half of its front lights up; when he has found it the two
 * halves slide together and the word is whole. Listening alone does little for reading, so
 * after a few right ones the letters are on its front too: S on one half and "un" on the other.
 * They belong to what she says, and nothing about the question changes.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as L from "./learn.js";
import * as W from "./words.js";
import { picture } from "./art.js";
import { yourTurn } from "./tell.js";
import { chooser } from "./choose.js";
import { garden, spell, print } from "./garden.js";
import { M, chain, rgb } from "./stage.js";

const BOT = `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M50 4v12" stroke="#b9c4cc" stroke-width="3"/><path d="M50 10C44 6 42 2 45 0s5 2 5 2 2-4 5-2 1 6-5 10z" fill="#dd5347"/><rect x="25" y="16" width="50" height="33" rx="11" fill="#4db6b0"/><rect x="30" y="21" width="40" height="23" rx="7" fill="#f7f7f5"/><circle cx="41" cy="30" r="4.500" fill="#3b352e"/><circle cx="59" cy="30" r="4.500" fill="#3b352e"/><path d="M44 37q6 5 12 0" fill="none" stroke="#c9564a" stroke-width="2.400" stroke-linecap="round"/>
  <path d="M16 62v22M84 62v22" stroke="#b9c4cc" stroke-width="7" stroke-linecap="round"/><rect x="21" y="53" width="58" height="45" rx="11" fill="#4db6b0"/><path d="M37 98v10M63 98v10" stroke="#b9c4cc" stroke-width="8"/><rect x="26" y="107" width="20" height="10" rx="5" fill="#3b352e"/><rect x="54" y="107" width="20" height="10" rx="5" fill="#3b352e"/></svg><i class="half"></i><i class="half"></i>`;

export function makeRobot(app){
  let g = null, bot = null, halves = [], full = [], geo = null, told = 0;
  /* how it stands: the drawing reads this. lit goes up and down by itself */
  const pose = { lit: [0, 0], on: [0, 0], join: 0, joined: 0, arm: 0, arms: 0, talk: 0, walk: 0, letters: null };
  const world = () => app.$("#robot"), clear = (x, y) => y > .50 && x > .05 && x < .95;
  const light = (i, on) => { pose.on[i] = on ? 1 : 0; halves[i] && halves[i].classList.toggle("lit", on); };
  let beats = [];
  /* it jumps, and what it has on its head goes with it */
  const HEAD = .85, jump = () => { g.bounce(bot); full.forEach(e => e.held === 1 && !(e.fly > performance.now()) && g.along(e, bot, HEAD)); };
  const quiet = () => { beats.forEach(clearTimeout); beats = []; light(0, false); light(1, false); };
  /* its front, in time with her: the first piece, and then the second */
  function speak(word){
    quiet(); const [end, begin] = V.twoParts("robot-" + word), me = g.alive(), at = (ms, f) => beats.push(setTimeout(() => me() && f(), ms));
    light(0, true); jump(); at(end + 60, () => light(0, false)); at(begin, () => light(1, true)); at(begin + 900, () => light(1, false));
  }
  const spec = {
    lay({ W, H, wide }){ geo = wide ? { x: W * .19, y: H * .95, h: H * .70 } : { x: W * .5, y: H * .585, h: Math.min(H * .425, W * 1.0) }; geo.w = geo.h * .83; },
    seat(i, n, { W, H, wide }){ const x0 = wide ? W * .40 : W * .02, wd = wide ? W * .58 : W * .96, w = Math.min(wd / n * .82, wide ? H * .50 : H * .23, 210); return { x: x0 + wd * (i + .5) / n, y: H * (wide ? .84 : n > 2 && i === 1 ? .945 : .885), w }; },
    start(){
      full = []; told = 0; Object.assign(pose, { lit: [0, 0], on: [0, 0], join: 0, joined: 0, arm: 0, arms: 0, talk: 0, letters: null });
      bot = g.put(g.make("button", "bot", BOT, "The robot"), geo); halves = [...bot.querySelectorAll(".half")]; g.touch(bot, () => { jump(); S.beep(); V.reactIfQuiet("tickle"); });
    },
    next(used){
      const rec = w => V.has("robot-" + w) && V.wordClip(w), { w, group } = W.robotSays(app.mine, used, rec);
      return { key: w, w, clips: ["robot-" + w, "word-" + w], options: L.shuffle(group).map(x => ({ id: x, html: picture(x), label: x, word: x })), before: ["robot-says"], ask: [() => speak(w), "robot-" + w], enough: () => V.twoParts("robot-" + w)[1] + 260 };
    },
    set(job){ pose.join = 0; bot.classList.remove("whole"); pose.letters = W.showsLetters(app.mine, job.w) ? W.PIECES[job.w] : null; halves.forEach((h, i) => { h.textContent = pose.letters ? pose.letters[i] : ""; }); },
    named: id => [V.wordClip(id)],
    answer: (job, ok, n) => W.heard(app.mine, ok, n),
    again: job => [V.wordClip(job.w)],
    async found(b, job, how){
      /* up it goes, past its face, and lands on its head. It went through the robot, and then hung in the air over it */
      const here = g.alive(), i = full.push(b) - 1; quiet(); b.classList.add("packed"); b.held = 1; b.style.zIndex = 5; pose.arm = 1; S.hop();
      const { W: w, H, wide } = g.w; await g.hop(b, { x: geo.x, y: geo.y - geo.h * HEAD, w: geo.h * (wide ? .30 : .34) }, 700, .35); if(!here()) return; S.drop();
      /* the pieces once more, and then together. He may say it before she does */
      if(told++ === 0 || i === 2){ await V.say(() => speak(job.w), "robot-" + job.w); if(!here()) return; quiet(); }
      if(i === 0) await yourTurn(bot, here); if(!here()) return;
      pose.join = 1; bot.classList.add("whole"); S.clunk(); light(0, true); light(1, true); await V.wait(app.reduced ? 60 : 260); if(!here()) return;
      await V.say(() => g.bounce(b), V.wordClip(job.w), V.cheer(app.state.praise, how, 1)); if(!here()) return;
      quiet(); pose.arm = 0; b.held = .001; S.hop(); await g.hop(b, slot(i, w, H, wide), 620, .3); if(!here()) return; b.held = 0; b.style.zIndex = ""; S.drop(); await V.wait(app.reduced ? 80 : 260);
    },
    async finale(){
      const here = g.alive(), s = app.mine; s.two.robots++; app.save(); pose.arm = 1; S.sparkle();
      for(let i = 0; i < 4 && here(); i++){ pose.walk = i % 2 ? 1 : -1; light(i % 2, true); light(1 - i % 2, false); g.bounce(bot); full.forEach((e, k) => setTimeout(() => here() && g.bounce(e), k * 110)); S.beep(); await V.wait(480); }
      pose.walk = 0; quiet(); await V.wait(450);
    },
    move(){ g.put(bot, geo); const { W: w, H, wide } = g.w; full.forEach((e, i) => g.put(e, slot(i, w, H, wide))); },
    clear(){ beats.forEach(clearTimeout); beats = []; bot = null; full = []; },
    scene(api){
      const G = garden(7, { trees: [[[.10, .24, .36], [.95, .26, .40], [.82, .205, .22]], [[.44, .29, .28], [.70, .26, .22], [.97, .36, .38], [.01, .34, .30]]] }); let st;
      return { size(s){ st = s; }, frame(s, dt){
        st = s; G.tint = world().dataset.yard | 0; G.begin(st, clear); if(!bot) return; const ease = (a, b, k) => a + (b - a) * (dt && !st.calm ? Math.min(1, dt * k) : 1);
        pose.lit = pose.lit.map((v, i) => ease(v, pose.on[i], 14)); pose.joined = ease(pose.joined, pose.join, 12); pose.arms = ease(pose.arms, pose.arm, 9); pose.talk = ease(pose.talk, Math.max(...pose.on) * (.5 + .5 * Math.sin(st.t * 24)), 20);
        const [x, z] = G.foot(bot), r = st.rect(bot), k = G.k(z), h = r.h * k / 1.09, up = Math.max(0, bot.offsetTop + bot.offsetHeight - r.b) * k, wide = r.w / bot.offsetWidth, B = chain(M.at(x, G.y - 4 - up, z), M.at(0, 0, 0, h * wide, h, h)), on = (mesh, t, c, o) => st.put(mesh, chain(B, t), c, o);
        const job = api.job, i = job && api.picks.length ? api.picks.length : 0, look = st.calm || !i ? 0 : Math.sin(st.t * .9), wink = !st.calm && st.t % 4.3 < .13 ? 1 : 0;
        const at = G.things.robot(on, { lit: pose.lit, join: pose.joined, arm: pose.arms, look, wink, coat: world().dataset.coat | 0, talk: pose.talk, walk: pose.walk }); st.touch(x, G.y - 3, z, h * .34, .42, .8);
        /* the letters on its front, painted on */
        if(pose.letters) pose.letters.forEach((l, i) => { const u = Math.min(h * .0020, h * .180 / spell(l).w); print(st, l, x + (i ? 1 : -1) * at * h * wide, G.y - 4 - up - h * .372 + 27 * u, z - h * .250, u * wide, i ? rgb("#2f6fae") : rgb("#d8344a")); });
        const now = performance.now(); for(const e of full) G.pic(e, e.held ? { z: z - h * (e.fly > now ? .38 : .07), held: e.held } : {});
        for(const p of api.world.querySelectorAll(".cand")) if(!full.includes(p)) G.pic(p);
      } };
    }
  };
  /* what he has found stands beside it, in the grass */
  const slot = (i, W_, H, wide) => wide ? { x: W_ * (.375 + i * .075), y: H * .50, w: Math.min(W_ * .075, H * .18) } : { x: W_ * [.12, .88, .14][i], y: H * [.50, .50, .605][i], w: W_ * .17 };
  const game = chooser(app, "robot", spec); g = game.api; return game;
}
