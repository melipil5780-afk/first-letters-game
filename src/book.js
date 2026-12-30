/* Our little book: he reads a page.
 *
 * One short sentence, and a paper flap where the picture should be. He puts his finger under each
 * word, from left to right, and reads it: to her, to whoever's lap he is on. The game doesn't say
 * it for him. When he has come to the end she reads it too, the flap goes up, and there it is, and it moves.
 *
 * The picture comes last on purpose. A child who sees it first reads the picture and not the words
 * (docs/how-children-learn.md). Every word is one he has slid, but for "the" and "is", which can't be sounded
 * out: those she says for him, until he has had a few books.
 *
 * Nothing in here is right or wrong, and nothing is counted but that the book has been read. The game can't hear
 * him, and it doesn't pretend to. When he is stuck, the next word is said slowly, letter by letter; if he only
 * looks, she reads it to him. He turns the page himself. At the end all four pictures are there, and he tells the story.
 */
import * as V from "./voice.js";
import * as S from "./sfx.js";
import * as W from "./words.js";
import { picture, jiggle } from "./art.js";
import { PICTURES } from "./pages.js";
import { LISTENS } from "./tell.js";
import { along } from "./slide.js";
import { garden } from "./garden.js";
import { M, rgb, real } from "./stage.js";

const NUDGE = 6, HELP = 12 /* seconds with nothing happening: the next word hops, and then she helps with it */, HELPS = 3 /* and after that many words she reads the page */, LOOKS = 1500, TURNS = 14000 /* he can turn after the first, and it turns by itself after the second */, TELLS = 16000;
export const COVER = ["#d9483b", "#3f86c9", "#4a9d6a", "#8f6fc9"];
const FRONT = { mud: "mud", map: "map" };

export function makeBook(app){
  const world = app.$("#book"); let life = 0, phase = "", book = null, at = 0, words = [], next = 0, idle = 0, nudged = false, helps = 0, helping = false, paper = null, geo = null, tick = 0, turnT = 0, since = 0, dragging = null, rt = 0, seen = "", shut = () => {}, solid = null;
  const here = me => me === life, $ = s => paper && paper.querySelector(s), bounce = e => jiggle(e, app.reduced), el = (tag, cls, html = "", label = "") => { const e = document.createElement(tag); if(tag === "button") e.type = "button"; e.className = cls; e.innerHTML = html; if(label) e.setAttribute("aria-label", label); return e; };

  function lay(){
    const w = world.clientWidth, h = world.clientHeight, wide = w > h * 1.1; seen = w + "x" + h; geo = { W: w, H: h, wide };
    const pw = wide ? Math.min(w * .90, h * 1.95) : Math.min(w * .92, h * .62), ph = wide ? Math.min(h * .88, pw * .52) : Math.min(h * .82, pw * 1.70); geo.p = { x: (w - pw) / 2, y: wide ? (h - ph) * .42 : h * .035, w: pw, h: ph };
    if(paper){ Object.assign(paper.style, { left: geo.p.x + "px", top: geo.p.y + "px", width: pw + "px", height: ph + "px" }); paper.classList.toggle("wide", wide); fit(); }
  }
  /* the words as big as they can be, two or three to a line, or all of them on one, whichever makes them biggest.
     Never one word left over on a line where there could have been two */
  function fit(){
    const line = $(".line"); if(!line || !words.length) return; const n = words.length, css = getComputedStyle(line), w = line.clientWidth, h = line.clientHeight - parseFloat(css.paddingBottom); if(!w || h < 20) return;
    const set = (k, f) => { line.querySelectorAll(".br").forEach(e => e.remove()); words.forEach((b, i) => { if(i % k === k - 1 && i < n - 1) b.after(el("div", "br")); }); line.style.fontSize = f + "px"; };
    let best = [n, 0]; for(const k of new Set([n, 3, 2])) for(let f = Math.min(w * .30, h * .60, 124); f > Math.max(18, best[1]); f *= .95){ set(k, f); const last = words[n - 1], rows = new Set(words.map(b => b.offsetTop)).size;
      if(rows === Math.ceil(n / k) && words.every(b => b.offsetLeft >= -1 && b.offsetLeft + b.offsetWidth <= w + 1) && words[0].offsetTop >= -1 && last.offsetTop + last.offsetHeight <= h + 1){ best = [k, f]; break; } }
    set(...(best[1] ? best : [n, 18]));
  }
  function clear(){ clearTimeout(turnT); clearInterval(tick); V.wait(0); dragging = null; for(const e of [...world.children]) if(!e.classList.contains("real3d")) e.remove(); paper = null; words = []; helping = false; }

  async function begin(){
    clear(); const me = life; book = W.reading(app.mine, n => !!(V.has(n) || V.recorded(n))) || W.BOOKS[0]; at = 0; phase = "open";
    paper = el("div", "paper", '<div class="inner"><div class="view"></div><div class="line"></div></div><div class="spine"></div>'); paper.style.setProperty("--cover", COVER[(world.dataset.cover | 0) % 4]); world.append(paper); lay();
    /* the cover, and it opens */
    const front = el("div", "turning front", picture(FRONT[book.id])); paper.append(front); paper.classList.add("closed");
    const names = [...book.pages.map((_, i) => W.page(book, i)), "book-read", ...W.SIGHT.map(w => "word-" + w), ...W.inBook(book).map(w => "slow-" + w)];
    await Promise.all([V.wait(app.reduced ? 200 : 900), V.getReady(...names)]); if(!here(me)) return;
    S.whoosh(); paper.classList.remove("closed"); await over(front); if(!here(me)) return; tick = setInterval(second, 500); show(true);
  }
  /* a sheet goes over, from right to left. It is empty: no letter is ever seen turning */
  async function over(sheet){ sheet.classList.add("over"); await V.wait(app.reduced ? 60 : 720); sheet.remove(); }

  /* ---------- a page ---------- */
  async function show(first){
    const me = life, text = book.pages[at], id = book.id + (at + 1); phase = "in"; next = 0; idle = 0; helps = 0; nudged = false;
    const view = $(".view"), line = $(".line"); paper.classList.remove("end"); view.innerHTML = PICTURES[id] + '<div class="flap"><i></i></div>'; view.classList.remove("open", "go"); line.innerHTML = "";
    words = text.split(" ").map((w, i) => { const b = el("button", "w", [...w].map(c => /[a-z]/i.test(c) ? `<i>${c}</i>` : `<s>${c}</s>`).join(""), w); b.style.animationDelay = i * 90 + "ms"; line.append(b); return b; }); fit(); if(document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => here(me) && fit());
    S.drop(); await V.wait(app.reduced ? 60 : 420); if(!here(me)) return; phase = "read"; mark(); if(first && V.has("book-read")) V.say("book-read");
  }
  /* which one is next: a small finger mark under it */
  const mark = () => words.forEach((b, i) => b.classList.toggle("next", phase === "read" && i === next));
  const letters = b => [...b.querySelectorAll("i")], light = b => i => letters(b).forEach((e, k) => e.classList.toggle("lit", k === i));

  function touchWord(k, sliding){
    if(phase === "look" && !V.talking()){ bounce(words[k]); return V.say(sound(k)); }
    if(phase !== "read") return; idle = 0; nudged = false; helps = 0;
    if(k > next){ if(!sliding){ bounce(words[next]); S.drop(); } return; }
    if(k < next){ if(!sliding && !V.talking()){ bounce(words[k]); V.say(sound(k)); } return; }
    if(helping){ helping = false; V.hush(); light(words[k])(-1); }
    got(k);
  }
  const word = k => W.plain(book.pages[at].split(" ")[k]), sound = k => V.wordClip(word(k));
  function got(k){
    words[k].classList.add("read"); S.tick(k); bounce(words[k]); next = k + 1; mark();
    if(W.SIGHT.includes(word(k)) && W.newToBooks(app.mine)) V.quietly(sound(k));
    if(next === words.length) whole();
  }
  /* he has read it. A breath for him to say it in one piece, then she reads it, and then the picture */
  async function whole(){
    const me = life; phase = "yours"; mark(); await V.done(); if(!here(me)) return; world.classList.add("listens"); const t = performance.now(); while(here(me) && performance.now() - t < LISTENS * .55){ V.keep(200); await V.wait(80); } world.classList.remove("listens"); if(!here(me)) return;
    phase = "hers"; const name = W.page(book, at), total = V.lasts(name), chars = book.pages[at].split(" ").map(w => W.plain(w).length + 1.6), sum = chars.reduce((a, b) => a + b, 0); let run = 0;
    const timers = [], stop = () => timers.forEach(clearTimeout); await V.say(() => words.forEach((b, i) => { timers.push(setTimeout(() => { if(!here(me)) return; words.forEach((x, k) => x.classList.toggle("say", k === i)); bounce(b); }, run / sum * total)); run += chars[i]; }), name);
    stop(); if(!here(me)) return; words.forEach(b => b.classList.remove("say")); while(document.hidden && here(me)) await V.wait(400); if(!here(me)) return;
    phase = "look"; since = performance.now(); app.mine.round++; app.save(); S.whoosh(); const v = $(".view"); v.classList.add("open", "go"); await V.wait(app.reduced ? 40 : 330); if(!here(me)) return; S.sparkle();
    corner(LOOKS, TURNS);
  }
  /* the corner of the page: his to turn */
  function corner(from, after){
    const me = life; clearTimeout(turnT); turnT = setTimeout(() => { if(!here(me)) return; if(document.hidden) return corner(from, 4000); const c = el("button", "corner", '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M60 2v58H2z" fill="var(--cover)"/><path d="M60 2Q42 12 20 11q3 2 2 9Q18 40 2 60 32 32 60 2z" fill="#f3e6c8" stroke="#d9c594" stroke-width="1.500" stroke-linejoin="round"/><path d="M33 45h15m-6-7l7 7-7 7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>', "Turn the page"); paper.append(c);
      c.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); turn(); }); turnT = setTimeout(() => here(me) && (document.hidden ? corner(0, 4000) : turn()), after); }, from);
  }
  async function turn(){
    if(phase !== "look" && phase !== "told") return; const me = life, last = phase === "told"; phase = "turn"; clearTimeout(turnT); V.hush(); $(".corner")?.remove(); if(last){ S.sparkle(); await V.wait(320); if(here(me)) app.roundOver("book"); return; }      /* or the end of this very tap would land on the path, and open whatever is there */
    paper.classList.add("bare"); S.whoosh(); await V.wait(app.reduced ? 20 : 180); if(!here(me)) return; const s = el("div", "turning"); paper.append(s); $(".view").innerHTML = ""; $(".line").innerHTML = ""; words = []; paper.classList.remove("bare"); await over(s); if(!here(me)) return;
    if(++at < book.pages.length) return show(false); story();
  }
  /* and all of it once more, for him to tell */
  async function story(){
    const me = life; phase = "in"; W.finishedBook(app.mine, book.id); app.save(); paper.classList.add("end"); const view = $(".view"); view.classList.remove("open", "go");
    view.innerHTML = book.pages.map((_, i) => `<button class="small" type="button" aria-label="${book.pages[i]}" style="animation-delay:${i * 160}ms">${PICTURES[book.id + (i + 1)]}</button>`).join("");
    [...view.children].forEach((b, i) => b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); bounce(b); b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); if(!V.talking()) V.say(W.page(book, i)); else S.drop(); }));
    S.sparkle(); await V.wait(app.reduced ? 60 : 900); if(!here(me)) return; if(V.has("book-tellme")) await V.say("book-tellme"); if(!here(me)) return; phase = "told"; world.classList.add("listens"); setTimeout(() => world.classList.remove("listens"), LISTENS * 2); corner(1200, TELLS);
  }

  /* ---------- when nothing happens ---------- */
  async function help(k){
    if(helping || phase !== "read" || k >= words.length) return; const me = life, page = at, still = () => here(me) && helping && phase === "read" && at === page; helping = true; idle = 0; nudged = false; bounce(words[k]);
    if(W.SIGHT.includes(word(k))) await V.say(sound(k)); else { await along(word(k), light(words[k]), still); if(still()) await V.say(() => bounce(words[k]), sound(k)); }
    if(here(me) && at === page) light(words[k] || el("i"))(-1); helping = false;
  }
  function second(){
    if(document.hidden || phase !== "read" || helping || V.talking() || dragging) return; idle += .5;
    if(idle >= NUDGE && !nudged){ nudged = true; bounce(words[next]); }
    if(idle < HELP) return;
    /* he has been helped with this one, and still only looks: then on to the next, so he hears them one after another, each as it lights up */
    if(helps){ words[next].classList.add("read"); next++; mark(); }
    if(helps++ >= HELPS || next >= words.length){ words.forEach(b => b.classList.add("read")); next = words.length; return whole(); } help(next);
  }

  /* his finger: on a word, or going along under all of them */
  const under = e => { let k = -1; words.forEach((b, i) => { const r = b.getBoundingClientRect(); if(e.clientX > r.left - 4 && e.clientX < r.right + 4 && e.clientY > r.top - 6 && e.clientY < r.bottom + r.height * .45) k = i; }); return k; };
  world.addEventListener("pointerdown", e => { e.preventDefault(); if(dragging) return; const k = under(e); dragging = { id: e.pointerId, k };
    if(k > -1) return touchWord(k, false); if(phase === "look" && e.target.closest(".view")){ const v = $(".view"); if(performance.now() - since > 900){ v.classList.remove("go"); void v.offsetWidth; v.classList.add("go"); if(!V.talking()) V.say(W.page(book, at)); } return; }
    if(phase === "read"){ bounce(e.target.closest(".view") ? $(".flap") : words[next]); S.drop(); } });
  window.addEventListener("pointermove", e => { if(!dragging || e.pointerId !== dragging.id || phase !== "read") return; const k = under(e); if(k > -1 && k !== dragging.k){ dragging.k = k; touchWord(k, true); } });
  for(const up of ["pointerup", "pointercancel"]) window.addEventListener(up, e => { if(dragging && e.pointerId === dragging.id) dragging = null; });
  app.$("#bookAgain").addEventListener("click", () => { if(phase === "read"){ helps = 0; help(next); } else if(phase === "look" && !V.talking()) V.say(W.page(book, at)); else if(phase === "told" && !V.talking()) V.say("book-tellme"); });
  window.addEventListener("resize", () => { if(app.current !== "book") return; clearTimeout(rt); rt = setTimeout(() => { if(app.current === "book" && paper && seen !== world.clientWidth + "x" + world.clientHeight) lay(); }, 220); });

  /* ---------- where they are sitting ---------- */
  function scene(){
    const G = garden(31, { edge: .13, trees: [[[.06, .20, .30], [.94, .22, .34]], [[.03, .32, .40], [.97, .30, .38]]] }); let st;
    return { size(s){ st = s; }, frame(s){
      st = s; G.tint = world.dataset.yard | 0; G.begin(st, (x, y) => { if(!geo) return true; const { p } = geo; y *= geo.H; return y > p.y + p.h * .45 && y < p.y + p.h * 1.08 || !geo.wide && x > .55 && y > geo.H * .80; }); if(!geo) return; const { W: w, H: h, wide, p } = geo, put = (sx, sy, sw, way, nod) => { const [x, z] = G.at(sx, sy), k = sw * G.k(z); st.touch(x, G.y - 3, z, k * .42, .36, .7); G.K.sheep(x, G.y - 4, z, k, way, 0, 0, 0, nod); };
      const [x0, z0] = G.at(p.x - w * .03, p.y + p.h * 1.03), [x1] = G.at(p.x + p.w + w * .03, p.y + p.h * 1.03), z1 = G.at(w / 2, p.y + p.h * .55)[1]; G.things.cloth(x0, x1, z0, z1, G.y, wide ? 14 : 9, ["#e2574c", "#4aa3df", "#8f74d8"][G.tint % 3]);
      const nod = world.classList.contains("listens") ? .3 : st.calm ? 0 : Math.max(0, Math.sin(st.t * .7)) * .25; if(wide){ if(p.x > h * .16) put(p.x * .48, h * .95, Math.min(h * .24, p.x * .9), .5, nod); } else put(w * .80, h * .985, Math.min(w * .24, h * .13), 2.5, nod);
      st.touch(st.wx(w / 2, z0), G.y - 3, z0, (x1 - x0) * .40, .30, .25);
    } };
  }

  return { api: { get phase(){ return phase; }, get words(){ return words; }, get next(){ return next; }, get at(){ return at; }, get book(){ return book; }, get helping(){ return helping; } },
    enter(){ life++; app.show("book"); app.wear("book", world); begin(); shut(); shut = real(app, "book", world, solid || (solid = scene())); },
    freeze(){ V.hush(); dragging = null; helping = false; }, thaw(){ idle = 0; },
    leave(){ shut(); shut = () => {}; life++; phase = ""; world.classList.remove("listens"); clear(); }
  };
}
