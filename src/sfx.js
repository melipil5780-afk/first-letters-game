/* The little game noises, made in code. No files, no downloads, and a grown-up
 * can switch the lot off to leave only Mum's voice. */

let AC = null, dead = false, on = true;

export function enable(v){ on = !!v; }

/* The one audio context, shared with her voice. An iPhone parks it as
   "interrupted" after a phone call or a locked screen, not only "suspended", so
   anything that is not running gets asked to run. And sometimes it comes back saying
   "running" with its clock stopped, and then nothing is ever heard again: so every
   finished tap looks whether the clock is moving, and if not the next one makes a new
   one. Her recordings are decoded apart from it and simply carry on in the new one. */
/* Only waking up is not stuck: Safari can take most of a second over it. The next tap used
   to throw that one away and start again, so a boy who kept tapping heard nothing at all. */
const WAKING = 3000;
let stuck = false, looking = false, asked = 0;
export function tapped(){
  if(stuck && AC){ try { AC.close().catch(() => {}); } catch {} AC = null; asked = 0; }
  stuck = false;
  const c = context(); if(!c || looking) return;
  looking = true;
  const was = c.currentTime, going = c.state === "running";
  if(going) asked = 0; else asked = asked || performance.now();
  setTimeout(() => { looking = false; if(c.currentTime !== was) asked = 0; stuck = c === AC && !document.hidden && c.currentTime === was && (going || performance.now() - asked > WAKING); }, 400);
}
export function context(){
  if(!AC && !dead){
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { dead = true; }
  }
  if(AC && AC.state !== "running"){ try { AC.resume().catch(() => {}); } catch {} }
  return AC;
}
/* The same one, but only if it is already going: this never makes or wakes it. */
export const running = () => AC && AC.state === "running" ? AC : null;
/* Nothing makes a noise from a tab nobody is looking at. */
const ctx = () => (on && !document.hidden ? context() : null);

function noise(c, dur){
  const n = Math.max(1, c.sampleRate * dur | 0);
  const b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for(let i=0;i<n;i++) d[i] = (Math.random()*2 - 1) * (1 - i/n);
  return b;
}

function tone(c, t, f0, f1, dur, vol, type = "sine"){
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function hiss(c, t, dur, vol, type, freq, q = 1){
  const s = c.createBufferSource(); s.buffer = noise(c, dur);
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
}

/* The bubble burst: a wet little snap. Pitched by size, so small bubbles
   pop higher than big ones — the sort of detail that makes a tap feel real. */
export function pop(size = 1){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  const k = 1 / Math.max(0.5, size);
  hiss(c, t, 0.07, 0.3, "bandpass", 1500 * k, 1.1);
  tone(c, t, 880 * k, 230 * k, 0.1, 0.26);
}

/* A wooden shape-sorter clunk. */
export function clunk(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  tone(c, t, 190, 58, 0.18, 0.4);
  hiss(c, t, 0.05, 0.24, "lowpass", 760);
}

/* The card did not fit. Soft, blunt, not a buzzer — the material says no,
   nobody tells him off. */
export function bonk(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  tone(c, t, 300, 210, 0.12, 0.16, "triangle");
}

export function drop(){
  const c = ctx(); if(!c) return;
  tone(c, c.currentTime, 620, 940, 0.09, 0.15, "triangle");
}

/* A dot lights up under his finger. Tiny, so hundreds of them do not grate. */
export function tick(step = 0){
  const c = ctx(); if(!c) return;
  const f = 560 + (step % 9) * 55;
  tone(c, c.currentTime, f, f, 0.045, 0.05, "sine");
}

export function sparkle(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  [523, 659, 784, 1047].forEach((f,i) => tone(c, t + i*0.09, f, f, 0.25, 0.16, "triangle"));
}

/* A bubble that nobody caught, fizzing out at the top. */
export function fizz(){
  const c = ctx(); if(!c) return;
  hiss(c, c.currentTime, 0.11, 0.07, "highpass", 2600);
}

/* The train's whistle: two notes together, warm rather than shrill. */
export function toot(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  for(const [at, dur] of [[0, .2], [.27, .5]])
    for(const f of [466, 587]) tone(c, t + at, f, f * .98, dur, 0.13, "triangle");
}
export function chug(){
  const c = ctx(); if(!c) return;
  hiss(c, c.currentTime, 0.11, 0.11, "lowpass", 900);
}
/* The sponge: thick and wet while foam is coming off, and thin where there is none left. */
export function scrub(foam = 1){
  const c = ctx(); if(!c) return;
  if(foam) hiss(c, c.currentTime, 0.10, 0.08, "bandpass", 1000 + Math.random() * 500, .9);
  else hiss(c, c.currentTime, 0.07, 0.04, "bandpass", 2000 + Math.random() * 900, 1.4);
}
/* a dollop of foam drops into the water */
export function dab(){
  const c = ctx(); if(!c) return; const t = c.currentTime, f = 280 + Math.random() * 120;
  tone(c, t, f, f * .5, 0.09, 0.07); hiss(c, t, 0.06, 0.05, "lowpass", 700);
}
export function splash(){
  const c = ctx(); if(!c) return;
  hiss(c, c.currentTime, 0.7, 0.16, "bandpass", 1300, .6);
}
export function squeak(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  tone(c, t, 700, 1250, 0.09, 0.14, "triangle"); tone(c, t + .11, 1150, 640, 0.12, 0.12, "triangle");
}

/* The sheep takes off, and comes down in the pond, on the train, and so on. */
export function hop(){
  const c = ctx(); if(!c) return;
  tone(c, c.currentTime, 260, 620, 0.22, 0.13, "triangle");
}
export function landed(where){
  if(where === "pop" || where === "wash"){ plop(where === "wash" ? 3 : 0); splash(); }
  else if(where === "train" || where === "wagons") toot();
  else if(where === "party") sparkle();
  else if(where === "plow" || where === "picnic") flump();
  else if(where === "robot") beep();
  else if(where === "slide") whoosh();
  else if(where === "mail") boing();
  else if(where === "book") whoosh();
  else clunk();
}

/* the party: a layer landing, sprinkles, a match, a breath, and a good bite */
export function plop(n = 0){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  tone(c, t, 150 + n * 45, 70 + n * 25, 0.2, 0.34); hiss(c, t, 0.09, 0.12, "lowpass", 520);
}
export function shake(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  for(let i = 0; i < 3; i++) hiss(c, t + i * .06, 0.05, 0.05, "highpass", 5200);
}
export function light(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  hiss(c, t, 0.24, 0.10, "bandpass", 2400, .7); tone(c, t + .10, 520, 880, 0.22, 0.09, "triangle");
}
export function blow(){
  const c = ctx(); if(!c) return;
  hiss(c, c.currentTime, 0.34, 0.20, "bandpass", 620, .5);
}
export function munch(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  hiss(c, t, 0.06, 0.20, "bandpass", 900, .9); hiss(c, t + .07, 0.05, 0.13, "bandpass", 640, .9);
}

/* the snow: under a blade, a heap of it coming down, and the plow's little horn */
export function crunch(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  hiss(c, t, 0.10, 0.10, "bandpass", 1500 + Math.random() * 500, .8); hiss(c, t + .02, 0.09, 0.08, "lowpass", 480);
}
export function whoosh(){
  const c = ctx(); if(!c) return;
  hiss(c, c.currentTime, 0.45, 0.10, "bandpass", 900, .5);
}
export function flump(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  tone(c, t, 130, 48, 0.24, 0.34); hiss(c, t, 0.30, 0.22, "lowpass", 620);
}
export function beep(){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  for(const at of [0, .17]) for(const f of [392, 494]) tone(c, t + at, f, f, 0.11, 0.09, "triangle");
}

/* a letter being silly: a spring, higher each time, and a breath going in */
export function boing(n = 0){
  const c = ctx(); if(!c) return; const t = c.currentTime, k = 1 + n * .22;
  tone(c, t, 170 * k, 420 * k, 0.16, 0.16, "triangle"); tone(c, t + .10, 400 * k, 250 * k, 0.16, 0.09, "triangle");
}
export function puff(n = 0){
  const c = ctx(); if(!c) return; const t = c.currentTime;
  hiss(c, t, 0.17, 0.10, "bandpass", 700 + n * 260, .8); tone(c, t, 240 + n * 70, 330 + n * 90, 0.16, 0.06, "triangle");
}
