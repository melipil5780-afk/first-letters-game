/* Her voice, as fast as his finger. Only sums in here: voice.js plays it.
 *
 * On the slide she says a word slowly, "sssuuunnn", and it goes along with him: he goes slower
 * and she does too, he stops and she holds the sound, and it never breaks into pieces. That
 * matters: joining sounds without a gap is what worked better in the trial there is.
 *
 *   joints   where one sound becomes the next. Read off the recording itself, so she can say it any
 *            way she likes: the word is cut into as many stretches as it has letters, so that every
 *            stretch sounds as much as possible like itself all the way through.
 *   grain    slower without getting deeper. The recording is laid down in short overlapping pieces, each
 *            taken from near where he is, and moved by a hair so that its waves carry on where the
 *            last one's were. (WSOLA, Verhelst and Hemgesberg, 1993.)
 *   pieces   the quiet in the middle of "sss ... un".
 */
const FRAME = .01, BANDS = [250, 700, 1500, 3200];

/* how loud it is in each of five bands, a hundred times a second */
function bands(d, rate, from, to){
  const a = Math.floor(from * rate), b = Math.min(d.length, Math.floor(to * rate)), n = Math.round(rate * FRAME), k = BANDS.map(f => 1 - Math.exp(-2 * Math.PI * f / rate)), low = BANDS.map(() => [0, 0]), out = [];
  for(let i = a; i + n <= b; i += n){
    const e = new Float64Array(BANDS.length + 1);
    for(let j = i; j < i + n; j++){ let was = 0; for(let q = 0; q < k.length; q++){ const l = low[q]; l[0] += k[q] * (d[j] - l[0]); l[1] += k[q] * (l[0] - l[1]); const v = l[1] - was; was = l[1]; e[q] += v * v; } const v = d[j] - was; e[k.length] += v * v; }
    out.push(e.map(v => v / n));
  }
  return out;
}

/* The times, in seconds, where each of the n sounds begins, and where the last one ends: n + 1 of them */
export function joints(d, rate, from, to, n){
  const all = bands(d, rate, from, to), T = all.length, least = Math.max(4, Math.floor(T * .07)), even = Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
  if(T < least * n + 2) return even;
  const loud = all.map(e => e.reduce((a, b) => a + b)), top = Math.max(...loud) || 1;
  /* what it sounds like, more than how loud it is */
  const raw = all.map((e, i) => { const t = loud[i] + top * 1e-5, l = [...e].map(v => Math.log(v / t + 1e-3)); l.push(Math.log(t / top) * .55); return l; });
  const x = raw.map((_, i) => raw[0].map((_, q) => { let s = 0, c = 0; for(let j = Math.max(0, i - 2); j <= Math.min(T - 1, i + 2); j++){ s += raw[j][q]; c++; } return s / c; })), D = x[0].length;
  const S1 = [new Float64Array(D)], S2 = [0]; for(let i = 0; i < T; i++){ S1.push(S1[i].map((v, q) => v + x[i][q])); S2.push(S2[i] + x[i].reduce((a, v) => a + v * v, 0)); }
  const cost = (i, j) => { let m = 0; for(let q = 0; q < D; q++){ const v = S1[j][q] - S1[i][q]; m += v * v; } return S2[j] - S2[i] - m / (j - i); };
  const best = Array.from({ length: n + 1 }, () => new Float64Array(T + 1).fill(Infinity)), back = Array.from({ length: n + 1 }, () => new Int32Array(T + 1)); best[0][0] = 0;
  for(let k = 1; k <= n; k++) for(let j = k * least; j <= T - (n - k) * least; j++) for(let i = (k - 1) * least; i <= j - least; i++){ const c = best[k - 1][i] + cost(i, j); if(c < best[k][j]){ best[k][j] = c; back[k][j] = i; } }
  const at = [T]; for(let k = n, j = T; k > 0; k--) at.unshift(j = back[k][j]);
  return at.map((f, i) => i === n ? to : from + f * FRAME);
}

/* Where the next piece is taken from, in samples. `last`: where the one before was taken from, `want`: where he is,
   `hop`: how far apart they are laid down; each is two hops long */
export function grain(d, rate, last, want, hop, reach = Math.round(rate * .012)){
  want = Math.max(0, Math.min(d.length - 2 * hop - 1, want)); if(last == null) return want;
  const on = last + hop; if(Math.abs(on - want) < 32 || on + hop >= d.length) return on + hop * 2 >= d.length ? want : Math.abs(on - want) < 32 ? on : want;
  let best = want, most = -Infinity;
  const fit = (at, by) => { let s = 0, e = 1e-9; for(let i = 0; i < hop; i += by){ const v = d[at + i]; s += v * d[on + i]; e += v * v; } return s / Math.sqrt(e); };
  const lo = Math.max(0, want - reach), hi = Math.min(d.length - 2 * hop - 1, want + reach);
  for(let at = lo; at <= hi; at += 12){ const f = fit(at, 6); if(f > most){ most = f; best = at; } }
  for(let at = Math.max(lo, best - 11), end = Math.min(hi, best + 11); at <= end; at++){ const f = fit(at, 3); if(f > most){ most = f; best = at; } }
  return best;
}

/* where he is along the word (0 to n, a letter each) as a time in the recording, and how long it is from here to the end */
export const timeAt = (at, p) => { const n = at.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(p))); return at[i] + (at[i + 1] - at[i]) * Math.max(0, Math.min(1, p - i)); };

/* The longest quiet in the middle: [where the first piece ends, where the second begins] */
export function pieces(d, rate, from, to){
  const n = Math.round(rate * FRAME), a = Math.floor(from * rate), loud = []; for(let i = a; i + n <= to * rate; i += n){ let s = 0; for(let j = i; j < i + n; j++) s += d[j] * d[j]; loud.push(Math.sqrt(s / n)); }
  const top = [...loud].sort((x, y) => y - x)[Math.floor(loud.length * .05)] || 1; let best = [0, 0], run = -1;
  for(let i = 0; i <= loud.length; i++){ const quiet = i < loud.length && loud[i] < top * .08; if(quiet && run < 0) run = i; if(!quiet && run >= 0){ if(run > 3 && i < loud.length - 3 && i - run > best[1] - best[0]) best = [run, i]; run = -1; } }
  return best[1] ? best.map(i => from + i * FRAME) : [from + (to - from) * .45, from + (to - from) * .55];
}
