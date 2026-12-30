/* The bubble screen in real 3D.
 *
 * Only the drawing lives here. Where the bubbles are, what a finger hits, what
 * she says and what he learns are all still pop.js: every bubble is the same
 * button it always was, made see-through, with this drawn underneath it.
 *
 * The screen is a window. Bubbles float exactly at the glass, one unit to a
 * pixel, so a letter is always where the finger lands. Everything else is behind
 * it, and the eye drifts a little, so the near stones slide past the far ones.
 *
 * Two rules:
 *   A letter never turns, tips or leans. It has thickness and it catches the
 *   light, but it faces him. Turned round, b is d, and that is the very thing he
 *   is learning to tell apart.
 *   Sand, stones and seaweed. No shells, no coral, no creatures but the fish.
 *
 * No library. WebGL 2 comes with the phone. Without it, or if the phone turns
 * out to be too slow, the flat screen is still there and takes over.
 */

import { people } from "./stage.js";

/* ---------- shaders ---------- */

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 uRes;      /* the water, in css pixels */
uniform float uPx;      /* device pixels to a css pixel */
uniform vec3 uCam;      /* eye x, eye y, distance to the glass */
uniform float uT, uFloor, uUnit;
`;

const SEA = `
vec2 here(){ return vec2(gl_FragCoord.x, uRes.y * uPx - gl_FragCoord.y) / uPx; }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
/* the net of light that ripples throw on the bottom */
float net(vec2 p, float t){
  p += .6 * vec2(sin(p.y * 1.3 + t), sin(p.x * 1.1 - t * .8));
  p += .4 * vec2(sin(p.y * 2.3 - t * 1.1), sin(p.x * 2.7 + t * .9));
  vec2 s = 1. - abs(sin(p));
  return pow(max(s.x, s.y), 7.);
}
float caustic(vec2 p){ return net(p, uT * .55) * .6 + net(p.yx * 1.37 + 4., uT * .43) * .5; }
vec3 water(vec2 q){
  vec2 u = q / uRes;
  vec3 c = mix(vec3(.72, .92, .97), vec3(.45, .79, .91), smoothstep(0., .42, u.y));
  c = mix(c, vec3(.30, .66, .83), smoothstep(.25, .75, u.y));
  float sun = length((u - vec2(.3, -.12)) * vec2(uRes.x / uRes.y, 1.));
  return c + vec3(.14, .10, .06) * exp(-sun * sun * 5.);
}
float haze(float d){ return 1. - exp(-pow(max(d, 0.) / (uCam.z * 1.45), 1.35)); }
`;

const FULL = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP, 0., 1.); }`;

/* water, sand, and the light coming down */
const SEABED = HEAD + SEA + `
out vec4 o;
void main(){
  vec2 q = here();
  vec3 far = water(q), c = far;
  float down = q.y - uCam.y;
  if(down > 1.){
    float k = (uFloor - uCam.y) / down, d = uCam.z * (k - 1.);
    vec2 p = vec2(uCam.x + (q.x - uCam.x) * k, d) / uUnit;
    float big = noise(p * vec2(.32, .5)), fine = noise(p * 5.);
    float rib = sin(p.y * 5.5 + noise(p * vec2(.7, .5)) * 6.) * .5 + .5;
    vec3 sand = mix(vec3(.90, .77, .53), vec3(1., .91, .70), big * .55 + rib * .35 + fine * .10);
    sand *= .93 + .10 * noise(p * 17.);
    sand += vec3(1., .96, .78) * caustic(p * .95) * .27;
    c = mix(sand * vec3(.92, 1., 1.02), far, haze(d));
  }
  /* shafts, fanned out from above the glass */
  vec2 s = q / uRes.y - vec2(.3 * uRes.x / uRes.y, -.55);
  float a = atan(s.x, s.y) * 9.;
  float ray = noise(vec2(a * 1.6 + uT * .10, uT * .06)) * noise(vec2(a * 3.7 - uT * .07, 3.));
  c += vec3(1., .98, .88) * smoothstep(.24, .85, ray) * .24 * smoothstep(1., .0, q.y / uRes.y);
  o = vec4(c, 1.);
}`;

/* stones and seaweed */
const MESH_V = HEAD + `
in vec3 aPos, aNor, aCol; in vec2 aBend;    /* how far up the stalk, and whose stalk */
out vec3 vN, vC; out vec3 vP;
uniform vec2 uZ;
void main(){
  vec3 p = aPos;
  float up = aBend.x * aBend.x, a = uT * .9 + aBend.y;
  p.x += (sin(a) * .55 + sin(a * .53 + aBend.x * 2.2) * .45) * up * uUnit * 1.15;
  p.z += cos(a * .7) * up * uUnit * .5;
  float w = (uCam.z + p.z) / uCam.z;
  vec2 s = uCam.xy + (p.xy - uCam.xy) / w;
  gl_Position = vec4((s / uRes * 2. - 1.) * vec2(1., -1.) * w, uZ.x * w + uZ.y, w);
  vN = aNor; vC = aCol; vP = p;
}`;
const MESH_F = HEAD + SEA + `
in vec3 vN, vC, vP; out vec4 o;
void main(){
  if(vP.y > uFloor + 1.) discard;                               /* the part that is in the sand */
  vec3 n = normalize(vN); if(!gl_FrontFacing && vC.g > vC.r * 1.25) n = -n;
  float sun = max(dot(n, normalize(vec3(-.45, -.85, -.38))), 0.), sky = .5 - .5 * n.y;
  vec3 c = vC * (vec3(.42, .52, .60) + vec3(.34, .36, .34) * sky + vec3(.62, .56, .42) * sun);
  c += vC * caustic(vP.xz / uUnit * .95 + vP.y / uUnit * .3) * max(-n.y, 0.) * .75;
  c += vC * vec3(.20, .17, .10) * max(n.y, 0.);                /* light off the sand */
  c *= .58 + .42 * smoothstep(0., .55, (uFloor - vP.y) / uUnit);   /* darker where it meets the sand */
  o = vec4(mix(c, water(here()), haze(vP.z)), 1.);
}`;

/* one square, put anywhere: shadows, bubbles, drops, letters and the fish */
const QUAD_V = HEAD + `
in vec2 aP; out vec2 vU; uniform vec4 uAt;    /* x, y, half width, half height */
void main(){
  vU = aP; vec2 s = uAt.xy + aP * uAt.zw;
  gl_Position = vec4((s / uRes * 2. - 1.) * vec2(1., -1.), 0., 1.);
}`;

const SHADOW_F = HEAD + `
in vec2 vU; out vec4 o; uniform float uA;
void main(){ float l = dot(vU, vU); o = vec4(.10, .20, .30, uA * exp(-l * 4.) * step(l, 1.)); }`;

/* The letter: a flat shape with a distance to its own edge, which is enough to
   round the edge off, give it thickness and light it. It has no turn to give it. */
const GLYPH = `
uniform sampler2D uGlyph;
uniform float uSize;        /* the letter's box, against the bubble */
uniform vec2 uLean;         /* where its back is: towards the vanishing point */
uniform float uHue, uInk;
vec3 hsl(float h, float s, float l){
  vec3 k = clamp(abs(mod(h / 60. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.);
  return l + s * (k - .5) * (1. - abs(2. * l - 1.));
}
float edge(vec2 u){ vec2 t = u / uSize * .5 + .5; return all(lessThan(abs(t - .5), vec2(.5))) ? texture(uGlyph, t).r : -1.; }
vec4 letter(vec2 u, float soft){
  float face = edge(u), side = -1., deep = 0.;
  for(int i = 1; i <= 10; i++){
    float k = float(i) / 10., e = edge(u - uLean * k);
    if(e > side){ side = e; deep = k; }
  }
  float aFace = smoothstep(-soft, soft, face), aSide = smoothstep(-soft, soft, side);
  const float e = .03;
  vec2 g = vec2(edge(u + vec2(e, 0.)) - edge(u - vec2(e, 0.)), edge(u + vec2(0., e)) - edge(u - vec2(0., e)));
  float round_ = 1. - smoothstep(0., .34, face);
  vec3 n = normalize(vec3(-g * round_ * 3.4, 1.));
  vec3 L = normalize(vec3(-.5, -.72, .62));
  float lit = dot(n, L), shine = pow(max(dot(reflect(-L, n), vec3(0., 0., 1.)), 0.), 22.);
  vec3 ink = mix(vec3(.065, .17, .24), hsl(uHue, .55, .24), .45);
  vec3 top = ink * (.62 + .75 * max(lit, 0.)) + vec3(.55, .66, .72) * shine * round_ + vec3(.20, .27, .32) * max(lit - .62, 0.) * round_ * 1.4;
  vec3 flank = hsl(uHue, .58, .56) * (1.06 - .30 * deep);        /* paler than the face, so the face is what he reads */
  return vec4(mix(flank, top, aFace), max(aFace, aSide));
}`;

const BUBBLE_F = HEAD + GLYPH + `
in vec2 vU; out vec4 o;
uniform sampler2D uScene;
uniform vec4 uAt;
uniform float uA, uSeed, uPop, uMilk, uMini, uOnly;
float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float wave(float a, float k){ float x = a * k / 6.2832, i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(mod(i, k)), hash(mod(i + 1., k)), f); }
void main(){
  vec2 u = vU * 1.12;
  float px = 1.12 / (uAt.z * uPx);
  if(uOnly > .5){                       /* a letter by itself, sailing at him */
    vec4 g = letter(u, px * 3.);
    float glow = smoothstep(-.55, .1, edge(u)) * .75;
    o = vec4(mix(vec3(1.), g.rgb, g.a), max(g.a, glow * (1. - g.a)) * uA); return;
  }
  float a = atan(u.y, u.x);
  float skin = 1. + .010 * sin(a * 3. + uT * 1.7 + uSeed) + .007 * sin(a * 5. - uT * 1.3 + uSeed * 2.);
  float l = length(u) / skin;
  if(l > 1.02) discard;
  float in_ = 1. - smoothstep(1. - px * 2.2, 1., l), z = sqrt(max(0., 1. - l * l));
  vec3 n = vec3(u / skin, z);
  float rim = pow(1. - z, 2.2);
  vec2 q = uAt.xy + vU * uAt.zw;
  if(uMini > .5){
    float hi = smoothstep(.34, .0, length(u - vec2(-.36, -.40)));
    o = vec4(vec3(.93, .99, 1.), uA * in_ * min(1., rim * .75 + .10 + hi)); return;
  }
  /* what is behind it, bent: hardly at all in the middle, right round at the edge */
  vec2 b = q - u * uAt.z * (.10 + .95 * pow(l, 5.));
  vec3 back = textureLod(uScene, vec2(b.x, uRes.y - b.y) / uRes, 1. + 2.2 * uMilk).rgb;
  vec3 pale = hsl(uHue, .88, .87), mid = hsl(uHue, .80, .70), dark = hsl(uHue, .62, .47);
  float lit = dot(n, normalize(vec3(-.48, -.66, .58)));
  vec3 body = mix(mid, pale, smoothstep(-.35, .85, lit));
  vec3 c = mix(back, body, mix(.40, .80, uMilk) + rim * .10);
  c = mix(c, dark, smoothstep(.35, -.75, lit) * .42);                           /* the side away from the sun */
  float film = noiseless(n, a);
  c += (.5 + .5 * cos(6.2832 * (film + vec3(0., .33, .67)))) * rim * .30;       /* soap colours, at the rim only */
  c += pale * smoothstep(.70, .97, l) * smoothstep(-.1, .9, dot(normalize(u), vec2(.55, .83))) * .55;   /* light gathered at the far side */
  /* the letter sits in the middle of it, with a little daylight round it */
  float solid = 0.;
  if(uInk > .003){
    vec4 g = letter(u, px * 3.);
    c = mix(c, vec3(1.), smoothstep(-.42, .05, edge(u)) * .50 * uInk);
    c = mix(c, c * vec3(.70, .76, .82), smoothstep(-.20, .10, edge(u - vec2(.07, .13))) * .55 * uInk);
    c = mix(c, g.rgb, g.a * uInk); solid = g.a * uInk;
  }
  /* and the glass is in front of the letter: a window, curved the way the bubble is */
  float round_ = atan(u.y, u.x) + 2.28, out_ = l - .80;          /* measured round the rim, so it bends with it */
  vec2 w = abs(vec2(round_ * .80, out_)) - vec2(.26, .035);
  float win = 1. - smoothstep(-.012, .062, length(max(w, 0.)) - .035);
  c = mix(c, vec3(1.), win * .90);
  float dot_ = length(vec2((round_ - .56) * .80, out_));
  c = mix(c, vec3(1.), (1. - smoothstep(.030, .075, dot_)) * .85);
  c += pow(max(dot(n, normalize(vec3(.50, .60, .62))), 0.), 60.) * .55;
  c = mix(c, vec3(1.), pow(l, 14.) * .55);
  float al = in_ * max(solid, 1. - .20 * uInk * (1. - rim));      /* a fish behind it can just be seen */
  if(uPop > 0.){                       /* the skin tears and runs back to nothing */
    float torn = wave(a + uSeed, 17.) * .55 + wave(a - uSeed, 31.) * .45, hole = .25 + uPop * .95;
    al *= smoothstep(hole - .16, hole + .10, l) * smoothstep(uPop - .25, uPop + .02, torn + .12) * (1. - uPop * .4);
    c = mix(c, vec3(1.), .30 + .45 * uPop);
  }
  o = vec4(c, al * uA);
}`.replace("void main(){", `float noiseless(vec3 n, float a){ return n.z * 1.6 + .13 * sin(a * 2. + uT * .6 + uSeed) + .09 * sin(n.y * 7. - uT * .8); }
void main(){`);

/* The fish. Smooth lumps melted together, looked at straight on, so it can turn
   right round in the water. Round, soft, no teeth. */
const FISH_F = HEAD + `
in vec2 vU; out vec4 o;
uniform vec4 uAt, uLook;     /* look x, look y, eyelid, pleased */
uniform vec3 uTurn;          /* round, tipped, tail speed's place in its swing */
uniform mat3 uDye;           /* what colour it is today. White and black stay as they are, so its eyes do too */
float ell(vec3 p, vec3 r){ float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
float melt(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec3 bend(vec3 p){ p.z += sin(uTurn.z - p.x * 2.1) * .20 * smoothstep(.35, -1.05, p.x); return p; }
const vec3 EYE = vec3(.47, .13, .225);
/* x: how far, y: 0 body, 1 fin, 2 eye */
vec2 map(vec3 w){
  vec3 p = bend(w), m = vec3(p.xy, abs(p.z));
  float body = ell(p - vec3(.14, 0., 0.), vec3(.70, .455, .36));
  body = melt(body, ell(p - vec3(-.52, 0., 0.), vec3(.34, .17, .10)), .20);
  vec3 q = p - vec3(-.90, .19, 0.); q.xy = rot(.72) * q.xy;
  float fin = ell(q, vec3(.31, .16, .05));
  q = p - vec3(-.90, -.19, 0.); q.xy = rot(-.72) * q.xy;
  fin = melt(fin, ell(q, vec3(.31, .16, .05)), .10);
  q = p - vec3(.0, .44, 0.); q.xy = rot(.22) * q.xy;
  fin = min(fin, ell(q, vec3(.33, .19, .05)));
  q = p - vec3(-.02, -.45, 0.); q.xy = rot(-.5) * q.xy;
  fin = min(fin, ell(q, vec3(.19, .12, .04)));
  q = m - vec3(.06, -.14, .36); q.xz = rot(-.55 - .28 * sin(uTurn.z * .8)) * q.xz; q.xy = rot(.35) * q.xy;
  fin = min(fin, ell(q + vec3(.12, 0., 0.), vec3(.21, .125, .04)));
  float eye = length(m - EYE) - .150;
  float skin = melt(body, fin, .07);
  return eye < skin ? vec2(eye, 2.) : vec2(skin, fin < body ? 1. : 0.);
}
void main(){
  vec2 u = vec2(vU.x, -vU.y) * 1.45;
  u = rot(-uTurn.y) * u;
  float c = cos(uTurn.x), s = sin(uTurn.x), px = 1.45 / (uAt.z * uPx);
  /* into the fish's own space: x to its nose, y up, z out of its side */
  vec3 ro = vec3(u.x * c + 2. * s, u.y, u.x * s - 2. * c), rd = vec3(-s, 0., c);
  float t = .7, near = 1., nearT = 2.; vec2 h; bool hit = false;
  for(int i = 0; i < 44; i++){
    h = map(ro + rd * t);
    if(h.x < near){ near = h.x; nearT = t; }
    if(h.x < .0025){ hit = true; break; }
    t += h.x * .88;
    if(t > 3.4) break;
  }
  if(!hit && near > px * 1.3) discard;
  if(!hit){ t = nearT; h = map(ro + rd * t); }           /* just past the edge: shade the place it nearly touched */
  vec3 p = ro + rd * t;
  const vec2 e = vec2(1., -1.) * .0035;
  vec3 n = normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
  /* light belongs to the water, not to the fish: turn the normal back */
  vec3 w = vec3(n.x * c + n.z * s, n.y, n.x * s - n.z * c);       /* z towards him */
  vec3 L = normalize(vec3(-.45, .78, .52));
  vec3 b = bend(p), m = vec3(b.xy, abs(b.z)), col;
  float gloss = .35;
  if(h.y > 1.5){
    vec3 k = normalize(m - EYE);
    vec3 at = normalize(vec3(.42 + .42 * uLook.x, .02 + .42 * uLook.y, .86));
    float d = dot(k, at);
    col = mix(vec3(1.), vec3(.13, .09, .08), smoothstep(.80, .835, d));
    col = mix(col, vec3(1.), smoothstep(.972, .982, dot(k, normalize(at + vec3(.10, .26, .0)))));
    float lid = smoothstep(-.03, .03, k.y - (1. - 2.1 * uLook.z));
    col = mix(col, vec3(.98, .60, .20), lid); gloss = 1.;
  } else {
    float up = smoothstep(-.36, .30, b.y);
    col = mix(vec3(1., .90, .68), vec3(1., .60, .17), up);
    col = mix(col, vec3(.96, .44, .12), smoothstep(.22, .50, b.y) * .75);
    vec2 g = vec2(b.x * 7. + mod(floor(b.y * 8.), 2.) * .5, b.y * 8.);
    float sc = length(fract(g) - vec2(.35, .5));
    col *= 1. + .10 * smoothstep(.62, .40, sc) * smoothstep(.36, .1, b.x) * smoothstep(-.6, -.2, b.x);
    if(h.y > .5){
      float r = atan(b.y, b.x + .55) * 16.;
      col = mix(vec3(1., .70, .28), vec3(1., .50, .14), .5 + .5 * sin(r)); gloss = .2;
    }
    col = mix(col, vec3(1., .50, .42), .55 * smoothstep(.16, .02, length(m - vec3(.55, -.10, .29))));      /* a cheek */
    /* One smile, bent round the front of him from cheek to cheek, so it is the same
       smile from the side, from the front and on the way round. */
    float s_ = atan(abs(b.z), b.x - .28), far_ = mix(.82, .95, uLook.w), up_ = s_ / far_;
    float mouth = abs(b.y + .165 - mix(.085, .115, uLook.w) * up_ * up_ * up_);
    col = mix(col, vec3(.55, .22, .10), step(h.y, .5) * smoothstep(.021, .009, mouth) * smoothstep(1.03, .97, up_));
  }
  col = clamp(uDye * col, 0., 1.);
  float sun = max(dot(w, L), 0.), wrap = max(dot(w, L) * .5 + .5, 0.);
  vec3 lit = col * (vec3(.36, .42, .48) * (.6 + .4 * w.y) + vec3(.80, .72, .60) * wrap * .75 + vec3(.34, .30, .22) * sun);
  lit += col * vec3(.30, .22, .10) * max(-w.y, 0.);
  lit += vec3(1.) * pow(max(dot(reflect(-L, w), vec3(0., 0., 1.)), 0.), 34.) * gloss;
  lit += vec3(.45, .75, .85) * pow(1. - max(w.z, 0.), 3.) * .38;
  o = vec4(lit, hit ? 1. : 1. - near / (px * 1.3));
}`;

const COPY_F = `#version 300 es
precision mediump float; uniform sampler2D uScene; uniform vec2 uDev; out vec4 o;
void main(){ o = vec4(texture(uScene, gl_FragCoord.xy / uDev).rgb, 1.); }`;

/* the time of day: laid over the sea like coloured glass, and nothing in front of it */
const DAY_F = `#version 300 es
precision mediump float; uniform vec3 uTop, uLow; uniform float uHigh; out vec4 o;
void main(){ o = vec4(mix(uLow, uTop, smoothstep(.15, .95, gl_FragCoord.y / uHigh)), 1.); }`;
const DAYS = [null, [[1.0, .80, .90], [1.0, .76, .84]], [[.56, .66, .96], [.42, .48, .80]]];      /* day, evening, night */
/* the fish: orange, blue, pink, green. The rows add up to one, so a grey stays the grey it was */
const DYES = [[1,0,0, 0,1,0, 0,0,1], [.05,.10,.85, .20,.75,.05, .75,.15,.10], [.95,.05,.0, .10,.15,.75, -.05,.80,.25], [.10,.85,.05, .55,.25,.20, .35,-.10,.75]];

/* ---------- shapes ---------- */

/* the same sea every time: he should know the place */
function dice(seed){ return () => ((seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296; }

function ball(){                                    /* a cube blown up round: even all over */
  const pts = [], tri = [], N = 14;
  const faces = [[0,1,2,1],[0,1,2,-1],[1,2,0,1],[1,2,0,-1],[2,0,1,1],[2,0,1,-1]];
  for(const [a, b, c, s] of faces){
    const at = pts.length;
    for(let j = 0; j <= N; j++) for(let i = 0; i <= N; i++){
      const p = []; p[a] = i / N * 2 - 1; p[b] = (j / N * 2 - 1) * s; p[c] = s;
      const l = Math.hypot(...p); pts.push(p.map(v => v / l));
    }
    for(let j = 0; j < N; j++) for(let i = 0; i < N; i++){
      const k = at + j * (N + 1) + i; tri.push([k, k + 1, k + N + 2], [k, k + N + 2, k + N + 1]);
    }
  }
  return { pts, tri };
}

function build(W, H, cam, F, floor, unit){
  const r = dice(7), out = [], B = ball();
  const place = (sx, d) => cam[0] + (sx * W - cam[0]) * (F + d) / F;      /* where on the bottom shows up at sx */
  const put = (p, n, c, up = 0, who = 0) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], up, who);

  function stone(sx, d, size, flat, col){
    feet.push([place(sx, d), d, size]);
    const cx = place(sx, d), cy = floor - size * flat * .42, off = [r() * 9, r() * 9, r() * 9];
    const P = B.pts.map(p => {
      const w = 1 + .16 * Math.sin(p[0] * 2.3 + off[0]) * Math.sin(p[1] * 2.7 + off[1]) + .12 * Math.sin(p[2] * 3.1 + off[2] + p[0] * 2)
                  + .035 * Math.sin(p[0] * 9 + off[1]) * Math.sin(p[1] * 8 + p[2] * 7);
      return [cx + p[0] * size * w * 1.15, cy + p[1] * size * flat * w, d + p[2] * size * w];
    });
    const N = P.map(() => [0, 0, 0]);
    for(const t of B.tri){
      const [a, b, c] = t.map(i => P[i]), u = b.map((v, i) => v - a[i]), v = c.map((x, i) => x - a[i]);
      const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], m = t[0];
      const s = n[0]*B.pts[m][0] + n[1]*B.pts[m][1] + n[2]*B.pts[m][2] < 0 ? -1 : 1;
      for(const i of t) for(let k = 0; k < 3; k++) N[i][k] += n[k] * s;
    }
    for(const t of B.tri) for(const i of t){
      const l = Math.hypot(...N[i]) || 1, n = N[i].map(v => v / l), moss = Math.max(0, -n[1] - .45) * .9;
      put(P[i], n, [col[0] * (1 - moss) + .46 * moss, col[1] * (1 - moss) + .66 * moss, col[2] * (1 - moss) + .34 * moss]);
    }
  }

  function weed(sx, d, tall, wide, col){
    const x = place(sx, d), who = r() * 6.28, lean = (r() - .5) * .5, turn = (r() - .5) * 1.4, S = 16;
    const at = (i, side) => {
      const k = i / S, w = wide * Math.pow(Math.sin(Math.PI * Math.min(1, .14 + k * .86)), .75) * (1 + .13 * Math.sin(i * 1.9 + who));
      const c = Math.cos(turn), s = Math.sin(turn);
      return { p: [x + lean * tall * k * k + side * w * c, floor + 4 - tall * k, d + side * w * s],
               n: (() => { const a = turn + side * .8; return [Math.sin(a) * (turn > 0 ? 1 : -1), -.25, -Math.cos(a)]; })(),
               c: col.map((v, j) => v * (.55 + .62 * k) + (side ? 0 : .10) + (j === 0 ? .10 * k : 0)), k };
    };
    for(let i = 0; i < S; i++) for(const side of [-1, 0]){
      const a = at(i, side), b = at(i, side + 1), c = at(i + 1, side), e = at(i + 1, side + 1);
      for(const v of [a, b, c, b, e, c]) put(v.p, v.n, v.c, v.k, who);
    }
  }

  const feet = [];
  const GREY = [.62, .60, .66], WARM = [.74, .62, .56], BLUE = [.50, .58, .68];
  /* far off, half lost in the blue */
  stone(.20, F * 2.5, unit * 4.6, .62, BLUE); stone(.44, F * 3.1, unit * 5.6, .46, BLUE); stone(.86, F * 2.3, unit * 5.2, .70, BLUE);
  /* the middle */
  stone(.30, F * 1.05, unit * 1.25, .66, GREY); stone(.375, F * 1.15, unit * .8, .7, WARM);
  stone(.74, F * .95, unit * 1.5, .62, WARM);
  /* near, and kept to the two sides, away from the letters */
  const side = Math.min(1, W / H);
  stone(.02, F * .30, unit * 1.45, .72, WARM); stone(.15, F * .26, unit * .62, .66, GREY); stone(.98, F * .34, unit * 1.75, .74, GREY);
  stone(.86, F * .22, unit * .50, .7, WARM); stone(.60, F * .20, unit * .24, .6, GREY); stone(.27, F * .16, unit * .20, .6, WARM);
  const GREEN = [.27, .62, .38], LIME = [.50, .74, .32], TEAL = [.18, .58, .52];
  const clump = (sx, d, n, tall, spread, cols) => {
    for(let i = 0; i < n; i++) weed(sx + (r() - .5) * spread, d + (r() - .5) * F * .10, tall * (.6 + r() * .55), unit * (.13 + r() * .09), cols[i % cols.length]);
  };
  clump(.065, F * .40, 9, unit * 4.6, .10 * (2 - side), [GREEN, LIME, TEAL]);
  clump(.94,  F * .46, 10, unit * 5.2, .11 * (2 - side), [TEAL, GREEN, LIME]);
  clump(.25,  F * .95, 5, unit * 2.5, .05, [GREEN, TEAL]); clump(.69, F * 1.10, 6, unit * 2.9, .06, [TEAL, GREEN]);
  clump(.52,  F * 1.7, 5, unit * 2.6, .06, [TEAL]);
  return { mesh: new Float32Array(out), feet };
}

/* ---------- letters, as the distance to their own edge ---------- */

const G = 128, BOX = 1.62;           /* texture size; the box, in letter heights */
function edgeOf(ch){
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d", { willReadFrequently: true });
  const em = S / BOX;
  x.font = `800 ${em}px "Baloo 2"`; x.textBaseline = "alphabetic"; x.fillStyle = "#000";
  const m = x.measureText(ch);
  /* middled by what is drawn, not by the font's own box: that is what the eye does */
  x.fillText(ch, S / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, S / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  const a = x.getImageData(0, 0, S, S).data, INF = 1e9;
  const far = want => {
    const d = new Float64Array(S * S), f = new Float64Array(S), v = new Int32Array(S), z = new Float64Array(S + 1);
    for(let i = 0; i < S * S; i++) d[i] = (a[i * 4 + 3] > 127) === want ? 0 : INF;
    const line = (o, st) => {
      for(let i = 0; i < S; i++) f[i] = d[o + i * st];
      let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for(let q = 1; q < S; q++){
        let s;
        do { s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); } while(s <= z[k] && --k > -1);
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      k = 0;
      for(let q = 0; q < S; q++){ while(z[k + 1] < q) k++; d[o + q * st] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
    };
    for(let i = 0; i < S; i++) line(i, S);
    for(let i = 0; i < S; i++) line(i * S, 1);
    return d;
  };
  const inside = far(false), outside = far(true), out = new Float32Array(G * G), n = S / G;
  for(let j = 0; j < G; j++) for(let i = 0; i < G; i++){
    let s = 0;
    for(let q = 0; q < n; q++) for(let p = 0; p < n; p++){ const k = (j * n + q) * S + i * n + p; s += Math.sqrt(inside[k]) - Math.sqrt(outside[k]); }
    out[j * G + i] = Math.max(-1, Math.min(1, s / (n * n) / 26));
  }
  return out;
}

/* ---------- the screen ---------- */

let only = null;                       /* one per visit: a phone allows few of these */

/* Resolves to the screen, or to null if this phone cannot. */
export function makeDeep(){
  if(!only) only = start().catch(e => { console.warn("3D is off:", e && e.message || e); return null; });
  return only;
}

async function start(){
  const canvas = document.createElement("canvas");
  canvas.className = "deep3d"; canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if(!gl) throw new Error("no WebGL 2");
  await document.fonts.load('800 100px "Baloo 2"', "A");

  const program = (vs, fs) => {
    const p = gl.createProgram();
    for(const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]){
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      if(!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    }
    ["aPos", "aNor", "aCol", "aBend"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.bindAttribLocation(p, 0, "aP");
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for(let i = 0; i < n; i++){ const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const P = { bed: program(FULL, SEABED), mesh: program(MESH_V, MESH_F), shadow: program(QUAD_V, SHADOW_F),
              bubble: program(QUAD_V, BUBBLE_F), fish: program(QUAD_V, FISH_F), copy: program(FULL, COPY_F), day: program(FULL, DAY_F) };

  const quad = gl.createVertexArray(), qb = gl.createBuffer();
  gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const sea = gl.createVertexArray(), sb = gl.createBuffer(); let seaN = 0;
  gl.bindVertexArray(sea); gl.bindBuffer(gl.ARRAY_BUFFER, sb);
  [[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, at); });

  /* The one he has found is the same solid friend he knows from the train, so it is drawn
     by the same hand. No sun reaches down here to throw its shadow; the seabed gets one instead. */
  const who = people(gl, program), noShade = new Float32Array([0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,5,1]), noShadow = gl.createTexture();
  gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, noShadow); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.activeTexture(gl.TEXTURE0);

  const scene = gl.createTexture(), soft = gl.createFramebuffer(), sharp = gl.createFramebuffer();
  const colour = gl.createRenderbuffer(), depth = gl.createRenderbuffer();
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));

  const glyphs = new Map();
  function glyph(ch){
    let t = glyphs.get(ch);
    if(!t){
      t = gl.createTexture(); glyphs.set(ch, t);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, G, G, 0, gl.RED, gl.FLOAT, ch ? edgeOf(ch) : new Float32Array(G * G).fill(-1));
      for(const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      for(const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    }
    return t;
  }

  let sw = 0, sh = 0, spx = 1, fine = 1;     /* the sea's own size, a little softer than the bubbles: far less work, and the letters stand out */
  let W = 0, H = 0, px = 0, F = 1, floor = 0, unit = 1, zed = [0, 0], cap = 2, lost = false;
  let t = 40, eye = 0, want = 0, yaw = .42, tail = 0, slow = 0, seen = 0;
  let pops = [], drops = [], feet = [], queue = [], wears = { fish: 0, light: 0, little: 0 };      /* wears: change.js */
  const r = dice(3), specks = Array.from({ length: 16 }, () => ({ x: r(), y: r(), d: .5 + r() * 1.9, s: .05 + r() * .09, v: .5 + r() * .5 }));
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; only = null; });

  function size(host){
    const w = host.clientWidth, h = host.clientHeight, p = Math.min(cap, window.devicePixelRatio || 1);
    if(w < 10 || h < 10) return false;
    if(w === W && h === H && p === px) return true;
    W = w; H = h; px = p;
    canvas.width = Math.round(W * px); canvas.height = Math.round(H * px);
    spx = Math.max(Math.min(1, px), px * .66); sw = Math.round(W * spx); sh = Math.round(H * spx);
    F = H * 1.05 + W * .22; floor = H * 1.045; unit = Math.min(W, H * 1.15) / 10;
    const a = (F - 300) / F, b = (F + F * 5) / F, k = 2 / (1 / b - 1 / a); zed = [-1 - k / a, k];
    gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for(const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sharp);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, soft);
    gl.bindRenderbuffer(gl.RENDERBUFFER, colour); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, sw, sh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, sw, sh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    let mesh; ({ mesh, feet } = build(W, H, [W / 2, H * .36], F, floor, unit)); seaN = mesh.length / 11;
    gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    return true;
  }

  let now = null;
  const cam = () => [W / 2 + eye, H * .36 + Math.sin(t * .21) * H * .012, F];
  function use(prog){
    now = prog; gl.useProgram(prog.p); const u = prog.u, c = cam();
    u.uRes && gl.uniform2f(u.uRes, W, H); u.uPx && gl.uniform1f(u.uPx, fine); u.uCam && gl.uniform3f(u.uCam, ...c);
    u.uT && gl.uniform1f(u.uT, t); u.uFloor && gl.uniform1f(u.uFloor, floor); u.uUnit && gl.uniform1f(u.uUnit, unit);
    u.uScene && gl.uniform1i(u.uScene, 0); u.uGlyph && gl.uniform1i(u.uGlyph, 1);
  }
  const f1 = (n, v) => now.u[n] && gl.uniform1f(now.u[n], v);
  const at = (x, y, rx, ry) => { gl.uniform4f(now.u.uAt, x, y, rx, ry); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

  /* how thick a letter looks from here: its back leans to the vanishing point,
     and always a little downwards so the ones in the middle are solid too */
  function lean(x, y){
    const c = cam(), k = 1.05 / F;
    gl.uniform2f(now.u.uLean, Math.max(-.075, Math.min(.075, (c[0] - x) * k * .24)), .070 + Math.max(-.025, Math.min(.025, (c[1] - y) * k * .12)));
  }
  function bubble(b){
    f1("uMini", 0); f1("uOnly", 0); f1("uA", 1); f1("uHue", b.hue); f1("uSeed", b.wob); f1("uPop", b.pop || 0);
    f1("uInk", b.ink); f1("uMilk", .35 + .65 * b.ink); f1("uSize", 1.16);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glyph(b.ink ? b.shown : ""));
    lean(b.x, b.y);
    at(b.x, b.y, b.r * b.sx * 1.12, b.r * b.sy * 1.12);
  }
  const mini = (x, y, s, a) => { f1("uMini", 1); f1("uOnly", 0); f1("uA", a); f1("uSeed", x); at(x, y, s, s); };

  /* where he has just been. The little ones swim there */
  let trail = [];
  function little(fish, dt){
    if(!wears.little) return; const [i, far] = [trail, .95];
    if(dt || !i.length) i.unshift({ x: fish.x, y: fish.y, tilt: fish.tilt, yaw, t }); while(i.length > 2 && i[i.length - 1].t < t - 3) i.pop();
    use(P.fish); gl.uniformMatrix3fv(P.fish.u.uDye, false, DYES[wears.fish]); gl.uniform4f(P.fish.u.uLook, 0, 0, 0, Math.min(1, fish.happy * 2));
    for(let n = wears.little; n > 0; n--){
      const p = i.find(q => q.t <= t - far * n) || i[i.length - 1], k = fish.k * (n === 1 ? .50 : .40), side = Math.cos(p.yaw) > 0 ? -1 : 1, off = Math.max(0, 1 - Math.abs(p.x - fish.x) / (104 * fish.k * (.3 + .7 * n)));      /* never on top of him: a bit behind, and a bit lower */
      gl.uniform3f(P.fish.u.uTurn, p.yaw, p.tilt, tail * 1.35 + n * 2); at(p.x + side * off * 104 * fish.k * (.3 + .7 * n), p.y + (14 + 8 * Math.sin(t * 1.7 + n * 2)) * fish.k, 62 * k * 1.45, 62 * k * 1.45);
    }
  }
  function swim(fish, dt){
    const turn = fish.dir > 0 ? .42 : Math.PI - .42;            /* half turned to him, always */
    yaw += (turn - yaw) * (dt ? Math.min(1, dt * 4.2) : 1);
    tail += dt * (fish.happy > 0 ? 15 : 6.5);
    little(fish, dt); use(P.fish); gl.uniformMatrix3fv(P.fish.u.uDye, false, DYES[wears.fish]);
    gl.uniform4f(P.fish.u.uLook, fish.look[0], -fish.look[1], fish.lid, Math.min(1, fish.happy * 2));
    gl.uniform3f(P.fish.u.uTurn, yaw, fish.tilt, tail);
    at(fish.x, fish.y, 62 * fish.k * 1.45, 62 * fish.k * 1.45);
  }

  function meetings(list, dt, calm){
    const c = cam(), see = { F, cx: c[0], cy: c[1], px }, clock = { t, dt, calm, touched: null };
    for(const { svg, r, pic, bub } of list){
      if(r.w < 4) continue;
      if(bub){ use(P.bubble); bubble({ x: bub.cx, y: bub.cy, r: bub.h / 2, sx: bub.w / bub.h, sy: 1, hue: bub.hue, wob: bub.wob, ink: 0 }); }      /* the big one it came in (pop.js) */
      const all = [who.pose(svg, r, r.x, r.y, 1, 0, clock, { free: 1, gaze: [0, .1] })];
      if(pic && pic.w > 4) all.push(who.pictured(pic.svg ? who.drawing("w" + pic.svg.length, pic.svg, "-30 -24 160 140") : who.emoji(pic.text), pic.cx, pic.cy, 0, pic.w / 100));
      use(who.P); who.ready(who.P); const f = (n, ...v) => who.P.u[n] && gl["uniform" + v.length + "f"](who.P.u[n], ...v);
      f("uCast", 0); f("uSun", -.42, -.76, -.50); f("uSunC", 1.0, 1.0, .94); f("uSkyC", .58, .70, .78); f("uGndC", .34, .46, .48); f("uFog", 1, 1, 1, 0); f("uFogAt", 0, 0); f("uSoft", 0);
      gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, noShadow); gl.uniform1i(who.P.u.uShadow, 8); gl.uniformMatrix4fv(who.P.u.uShade, false, noShade);
      for(const one of all) if(one) who.draw(one, f, false, see);
      /* and the shine on the glass goes in front of it */
      if(bub){ use(P.bubble); f1("uMini", 1); f1("uOnly", 0); f1("uA", .5); f1("uSeed", bub.wob); at(bub.cx, bub.cy, bub.w * .56, bub.h * .56); }
    }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glyph("")); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene);
  }

  /* items: pop.js's own bubbles. fish: where he is and what he is looking at. */
  function draw(host, items, fish, dt, shake, found = [], calm = false){
    if(lost) return false;
    if(!size(host)) return true;
    t += dt; seen += dt;
    eye += ((want + Math.sin(t * .17) * .055) * W - eye) * Math.min(1, dt * 1.6);
    want *= Math.exp(-dt * .5);
    if(queue.length) glyph(queue.pop());

    for(const b of items){                                     /* a letter fading off a bubble */
      if(b.ch){ b.shown = b.ch; b.ink = dt ? Math.min(1, (b.ink ?? 1) + dt * 3.4) : 1; }      /* and one coming up on an empty one */
      else b.ink = dt ? Math.max(0, (b.ink || 0) - dt * 3.4) : 0;
    }

    /* ---- the sea, off to one side, so the bubbles can bend it ---- */
    gl.bindFramebuffer(gl.FRAMEBUFFER, soft); gl.viewport(0, 0, sw, sh); fine = spx;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(quad); use(P.bed); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const c = cam();
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
    use(P.shadow);
    for(const [x, d, s] of feet){
      const k = F / (F + d);
      f1("uA", .62 * Math.exp(-d / F * .8)); at(c[0] + (x + s * .25 - c[0]) * k, c[1] + (floor - c[1]) * k + s * k * .04, s * k * 2.1, s * k * .5);
    }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(sea); use(P.mesh); gl.uniform2f(P.mesh.u.uZ, ...zed); gl.drawArrays(gl.TRIANGLES, 0, seaN);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    gl.bindVertexArray(quad); use(P.shadow);
    const onSand = (x, y, size, a) => {
      const d = F * .10, k = F / (F + d), low = Math.max(0, Math.min(1, y / H));
      f1("uA", a * low * low); at(c[0] + (x - c[0]) * k, c[1] + (floor - c[1]) * k, size * (1.5 - .4 * low), size * .26);
    };
    for(const b of items) onSand(b.x, b.y, b.r, .30);
    if(fish) onSand(fish.x, fish.y + H * .1, 80 * fish.k, .55);
    for(const { r } of found) onSand(r.cx, r.y + r.h, r.w * .62, .9);
    use(P.bubble);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glyph(""));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
    for(const s of specks){
      const k = 1 / (1 + s.d), y = 1 - ((s.y + t * .035 * s.v) % 1);
      mini(c[0] + (s.x * 2.4 - .7 - .5) * W * k + Math.sin(t * s.v + s.x * 9) * 5, c[1] + (y * 1.5 - .5) * H * k + H * .1, s.s * unit * k * 4, .55 * k + .12);
    }
    if(DAYS[wears.light]){ const [top, low] = DAYS[wears.light]; use(P.day); gl.uniform3f(P.day.u.uTop, ...top); gl.uniform3f(P.day.u.uLow, ...low); gl.uniform1f(P.day.u.uHigh, sh); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, soft); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sharp);
    gl.blitFramebuffer(0, 0, sw, sh, 0, 0, sw, sh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene); gl.generateMipmap(gl.TEXTURE_2D);

    /* ---- the glass ---- */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); fine = px; gl.disable(gl.BLEND);
    use(P.copy); gl.uniform2f(P.copy.u.uDev, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
    use(P.bubble);
    /* Clear bubbles, then the fish, then the letters. He may swim past behind a
       letter, but nothing in the sea ever covers one. */
    const shaken = b => ({ ...b, x: b.x + shake[0], y: b.y + shake[1] });
    for(const b of items) if(!b.ink) bubble(shaken(b));
    if(fish) swim(fish, dt);
    use(P.bubble);
    for(const b of items) if(b.ink) bubble(shaken(b));
    pops = pops.filter(b => (b.pop += dt / .24) < 1);
    for(const b of pops) bubble({ ...b, r: b.r * (1 + .22 * b.pop), ink: 0 });
    drops = drops.filter(d => (d.age += dt) < d.life);
    for(const d of drops){
      const slowed = Math.exp(-dt * 3.2);
      d.vx *= slowed; d.vy = d.vy * slowed - 60 * dt; d.vz *= slowed;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      const near = F / Math.max(F * .35, F - d.z);
      mini(c[0] + (d.x - c[0]) * near, c[1] + (d.y - c[1]) * near, d.s * near, Math.min(1, (d.life - d.age) * 4));
    }
    if(found.length) meetings(found, dt, calm);
    /* Too much for this phone: fewer pixels first, and after that the flat screen.
       Thirty a second is not too slow: that is all an iPhone gives anybody while it
       is saving its battery. */
    if(dt && seen > 1.5){
      slow = slow * .97 + (dt > .042 ? .03 : 0);
      if(slow > .5){
        if(cap <= 1) return false;
        cap = Math.max(1, Math.min(cap, window.devicePixelRatio || 1) - .5); slow = 0; seen = 0;
      }
    }
    return true;
  }

  return {
    canvas, draw,
    ready: letters => { queue = [...letters]; },           /* one a frame, so nothing stutters */
    look: x => { want = Math.max(-.07, Math.min(.07, (x / Math.max(1, W) - .5) * .16)); },
    burst(b, big){
      pops.push({ ...b, pop: .001 });
      for(let i = big ? 26 : 13; i--;){
        const a = Math.random() * 6.283, up = Math.random() * 2 - 1, v = b.r * (2.2 + Math.random() * (big ? 5 : 3)), q = Math.sqrt(1 - up * up);
        drops.push({ x: b.x + Math.cos(a) * b.r * .7, y: b.y + Math.sin(a) * b.r * .7, z: 0, vx: Math.cos(a) * q * v, vy: Math.sin(a) * q * v, vz: up * v * 1.6,
                     s: b.r * (.07 + Math.random() * .13), age: 0, life: .55 + Math.random() * .7 });
      }
    },
    wear(d){ wears = { fish: d.fish | 0, light: d.light | 0, little: d.little | 0 }; trail = []; },
    clear(){ pops = []; drops = []; slow = 0; seen = 0; },
    stats: () => ({ px, slow, w: canvas.width, h: canvas.height })
  };
}
