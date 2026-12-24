/* Someone who lives in the water.
 *
 * Everything in this game so far has been things to do. There was nobody in
 * it. That is the difference between the games a three-year-old asks for
 * again and the ones he puts down: something that notices him. The fish is
 * not a target, it teaches nothing, and popping it is not a thing you can do.
 * It swims about, it looks at whatever he just touched, and it is pleased
 * when something pops. That is all, and that is the point.
 *
 * A fish because the rule for this game is kosher creatures only, and because
 * "fish" is already one of his picture words. No teeth, no scowl, nothing
 * that could read as frightening to someone who is three.
 *
 * It draws itself once as SVG and is moved with transforms only.
 */

const SVG = `
<svg viewBox="0 0 120 80" width="120" height="80" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="fishBody" cx="38%" cy="32%" r="78%">
      <stop offset="0%"  stop-color="#ffd98a"/>
      <stop offset="52%" stop-color="#ffb545"/>
      <stop offset="100%" stop-color="#f08a2a"/>
    </radialGradient>
    <linearGradient id="fishFin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"  stop-color="#ffcf7a"/>
      <stop offset="100%" stop-color="#f29a38"/>
    </linearGradient>
  </defs>

  <!-- tail: wags on its own, from the root outward -->
  <g class="tail">
    <path d="M26 40 C 12 24, 4 28, 6 40 C 4 52, 12 56, 26 40 Z" fill="url(#fishFin)"/>
  </g>

  <!-- top fin -->
  <path d="M58 16 C 66 6, 78 8, 80 20 Z" fill="url(#fishFin)" opacity=".95"/>
  <!-- bottom fin -->
  <path d="M58 62 C 64 72, 74 70, 76 60 Z" fill="url(#fishFin)" opacity=".9"/>

  <!-- body -->
  <ellipse cx="66" cy="40" rx="42" ry="26" fill="url(#fishBody)"/>
  <!-- belly -->
  <ellipse cx="68" cy="50" rx="30" ry="13" fill="#fff" opacity=".35"/>
  <!-- side fin -->
  <ellipse cx="62" cy="46" rx="11" ry="7" fill="#f6a236" opacity=".95"
           transform="rotate(-18 62 46)"/>

  <!-- scales, so it reads as a fish and not a balloon -->
  <g fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round">
    <path d="M74 28 a10 10 0 0 1 0 10"/>
    <path d="M86 32 a10 10 0 0 1 0 10"/>
    <path d="M74 44 a10 10 0 0 1 0 10"/>
    <path d="M86 48 a10 10 0 0 1 0 8"/>
  </g>

  <!-- eye: the white stays put, the pupil looks where he touched -->
  <circle cx="86" cy="33" r="9.5" fill="#fff"/>
  <circle class="pupil" cx="88" cy="33" r="5" fill="#2b2118"/>
  <circle class="shine" cx="90" cy="30.5" r="1.8" fill="#fff"/>
  <!-- eyelid, dropped only to blink -->
  <path class="lid" d="M76.5 33 a9.5 9.5 0 0 1 19 0 z" fill="#f0a23c" opacity="0"/>

  <!-- a small content mouth -->
  <path class="mouth" d="M100 45 q 5 4 9 0" fill="none" stroke="#b96c18"
        stroke-width="2.6" stroke-linecap="round"/>
</svg>`;

/* `bubbles` is a function giving back whatever is in the water right now, so he
 * can get out of the way of a letter rather than sit on top of it. */
export function makeFish(field, bubbles){
  const host = document.createElement("div");
  host.className = "fish";
  host.innerHTML = SVG;
  host.style.visibility = "hidden";        /* until he has somewhere to be */
  field.appendChild(host);

  const svg   = host.querySelector("svg");
  const pupil = host.querySelector(".pupil");
  const lid   = host.querySelector(".lid");
  const tail  = host.querySelector(".tail");
  const mouth = host.querySelector(".mouth");

  const W = () => field.clientWidth;
  const H = () => field.clientHeight;

  /* How big he is drawn.
   *
   * The bubbles are sized from the short side of the water, so on a wide screen
   * they come out twice as big — and he stayed a fixed 120px, which turned him
   * from someone who lives here into a minnow swimming among beach balls. He is
   * sized off the same measurement now, which puts him at about one middling
   * bubble wherever the game is opened. The 0.0024 works out as roughly 100px
   * across on a phone and 190px on a desktop. */
  const K = () => Math.max(0.8, Math.min(1.9, Math.min(W(), H()) * 0.0024));

  /* Not W() * 0.3 here: enter() builds this before the browser has laid the
     field out, so clientWidth is still 0 and he started life swimming out of
     the left-hand wall. His place is worked out on the first frame, when the
     field has a real size. */
  let x = 0, y = 0, placed = false;
  let dir = 1;                     /* 1 = facing right */
  let speed = 26;                  /* px per second: slow enough to watch */
  let t = 0;
  let aim = null;                  /* where he last touched */
  let aimFor = 0;
  let happy = 0;                   /* counts down after a pop */
  let blink = 2 + Math.random() * 4;
  let lidOpen = 1;
  let duck = 0;                    /* how far off his lane a bubble has pushed him */
  let at = { x: 0, y: 0, tilt: 0, look: [0, 0] };     /* the same, for whoever draws him in 3D */

  /* He touched something: look at it. */
  function look(px, py){
    aim = { x: px, y: py };
    aimFor = 2.2;
  }

  /* Something popped: a wiggle and a wider smile. */
  function pleased(){ happy = 0.9; }

  function step(dt){
    if(!placed){
      /* Wait for a field with a believable size. 10px was too forgiving: mid
         layout the field briefly measures a couple of hundred pixels tall, and
         he latched onto that and spent the rest of his life near the ceiling. */
      /* but half the window is enough: a phone on its side never has 240, and
         he sat in the corner for good */
      if(W() < 120 || H() < Math.min(240, window.innerHeight * .4)) return;
      x = W() * 0.3; y = H() * 0.74; placed = true; host.style.visibility = "";
    }
    t += dt;

    /* swim, and turn round before the edge */
    x += dir * speed * (1 + happy * 1.4) * dt;
    /* measured from his own nose and tail, not his middle, so he never clips
       through the side of the water — and he is drawn bigger on a big screen,
       so the margin has to grow with him */
    const half = 66 * K();
    if(x > W() - half){ x = W() - half; dir = -1; }
    if(x < half){ x = half; dir = 1; }

    /* drift up and down, never into the top half where the letters are */
    const lane = H() * 0.74 + Math.sin(t * 0.55) * Math.min(42, H() * 0.07);
    /* He is drawn in FRONT of the bubbles now — behind them he spent half his
       life as an orange sliver poking out from under a letter, which reads as a
       rendering fault rather than as a fish. In front he is never hidden; the
       price is that he could park on top of the letter being looked for, so he
       gives way instead, smoothly, and comes back to his lane the moment the
       bubble has gone by. */
    const want = Math.max(-H() * 0.16, Math.min(H() * 0.16, clearance(x, lane)));
    duck += (want - duck) * Math.min(1, dt * 4);
    /* and never through the floor, which a short screen used to allow */
    y = Math.min(lane + duck, H() - 46 * K());

    /* tail wags faster when pleased */
    const wag = Math.sin(t * (happy > 0 ? 15 : 6)) * (happy > 0 ? 13 : 7);
    tail.setAttribute("transform", `rotate(${wag} 26 40)`);

    /* the pupil goes where he touched, then drifts back to straight ahead */
    let px = 88, py = 33;
    if(aim && aimFor > 0){
      aimFor -= dt;
      /* aim is in field coordinates; turn it into a small offset in the eye */
      const dx = (aim.x - x) * dir, dy = aim.y - y;
      const len = Math.max(1, Math.hypot(dx, dy));
      px = 88 + (dx / len) * 3.2;
      py = 33 + (dy / len) * 3.2;
    }
    pupil.setAttribute("cx", px.toFixed(2));
    pupil.setAttribute("cy", py.toFixed(2));

    /* a blink now and then, so he is never a staring thing */
    blink -= dt;
    if(blink <= 0){ lidOpen = 0; blink = 2.5 + Math.random() * 5; }
    if(lidOpen < 1){ lidOpen = Math.min(1, lidOpen + dt * 7); }
    lid.setAttribute("opacity", (1 - lidOpen).toFixed(2));

    if(happy > 0){
      happy = Math.max(0, happy - dt * 1.4);
      mouth.setAttribute("d", "M100 44 q 5 7 9 0");
    } else {
      mouth.setAttribute("d", "M100 45 q 5 4 9 0");
    }

    const bob = Math.sin(t * 2.1) * 2;
    const tilt = dir * Math.sin(t * 0.9) * 3;
    const k = K();
    at = { x, y: y + bob, tilt: tilt * Math.PI / 180, look: [(px - 88) / 3.2, (py - 33) / 3.2] };
    host.style.transform =
      `translate3d(${(x - 60).toFixed(1)}px, ${(y - 40 + bob).toFixed(1)}px, 0)`;
    svg.style.transform =
      `rotate(${tilt.toFixed(2)}deg) scale(${(dir * k).toFixed(3)}, ${k.toFixed(3)})`;
  }

  /* How far he should move to stop covering a letter at this spot. Positive is
     downwards, which is preferred: the letters are all on their way up. */
  function clearance(fx, fy){
    const near = bubbles ? bubbles() : [];
    let most = 0;
    for(const b of near){
      if(Math.abs(b.bx + b.dx - fx) > b.r + 48 * K()) continue;
      /* He keeps well clear of a letter, because covering one is the whole
         problem. A clear bubble hides nothing, so he only moves when he is
         properly inside it — otherwise he reads as a fish in a jar. */
      /* He gives a letter a wide berth, because covering one is the whole
         problem. He clears a clear bubble too, but only just: half-inside one
         he looked like a fish in a jar, which is not a thing that happens in
         water, while a wide berth from everything left him pinned against the
         floor on a crowded screen. */
      const room = b.ch ? b.r + 32 * K() : b.r + 6 * K();
      const dy = fy - b.y;
      if(Math.abs(dy) > room) continue;
      const push = (dy >= 0 ? 1 : -1) * (room - Math.abs(dy));
      if(Math.abs(push) > Math.abs(most)) most = push;
    }
    return most;
  }

  /* Reduced motion: he is still there, still looks at things, but he stops
     swimming about. Someone in the water matters more than the swimming. */
  function stepStill(){
    if(W() < 10 || H() < 10) return;
    host.style.visibility = "";
    const fx = W() * 0.5;
    const lane = H() * 0.74;
    /* held still he gets no frames to ease out of the way, so take the whole
       step at once — otherwise the paused screen keeps him under a letter */
    duck = Math.max(-H() * 0.16, Math.min(H() * 0.16, clearance(fx, lane)));
    host.style.transform =
      `translate3d(${(fx - 60).toFixed(1)}px, ${(lane + duck - 40).toFixed(1)}px, 0)`;
    svg.style.transform = `scale(${K().toFixed(3)})`;
    dir = 1; happy = 0; lidOpen = 1;
    at = { x: fx, y: lane + duck, tilt: 0, look: [0, 0] };
  }
  const pose = () => at.x ? { ...at, dir, happy, lid: 1 - lidOpen, k: K() } : null;

  return { pose, step, stepStill, look, pleased, el: host };
}
