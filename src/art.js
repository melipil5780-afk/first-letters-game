/* Pictures, and letters that are somebody.
 *
 * He cannot read "apple", so the word written under a letter was never doing
 * anything for him. A picture is.
 *
 * The rule for this game is no non-kosher animals. Three of the recorded words
 * break it as pictures (cat, lion, zebra), so those get no picture at all, and
 * the moment cup, leaf or zip is recorded the game uses that word instead.
 */
import { WORDS } from "./clips.js";
import { WORD } from "./learn.js";
import { COSTUME } from "./costume.js";

const INSTEAD = { C: "cup", L: "leaf", Z: "zip" };

/* The word that goes with a letter, right now, given what she has recorded. */
export function wordFor(c){
  c = c.toUpperCase();                /* a has the same word as A */
  const w = INSTEAD[c];
  return w && (WORDS[c] || []).includes(w) ? w : WORD[c];
}

const svg = body => `<svg viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;

const DRAWN = {
  igloo: svg(`<path d="M8 80a42 46 0 0 1 84 0z" fill="#eaf6fd" stroke="#8fb9d2" stroke-width="3"/>
    <g fill="none" stroke="#a9cce0" stroke-width="2.6"><path d="M13 62h74M23 46h54M50 34v12M36 46v16M64 46v16M24 62v18M76 62v18"/></g>
    <path d="M33 80a17 21 0 0 1 34 0z" fill="#d5eaf5" stroke="#8fb9d2" stroke-width="3"/>
    <path d="M39 80a11 14 0 0 1 22 0z" fill="#3f6f8c"/>`),
  /* his own mug. The picture everybody's phone has for a cup is hot coffee, with smoke */
  cup: svg(`<path d="M70 38h8a15 16 0 0 1 0 33h-10" fill="none" stroke="#2b6f9e" stroke-width="13"/><path d="M70 38h8a15 16 0 0 1 0 33h-10" fill="none" stroke="#5db4e8" stroke-width="7.5"/>
    <path d="M14 24h58l-3 58q-1 10-11 10H28q-10 0-11-10z" fill="#4aa3df"/>
    <path d="M56 24h16l-3 58q-1 10-11 10h-6q6-30 4-68z" fill="#2f86c1"/><path d="M20 32h7l2 46h-6z" fill="#fff" opacity=".45"/>
    <ellipse cx="43" cy="24" rx="29" ry="9" fill="#d9f0fc"/><ellipse cx="43" cy="25.500" rx="24" ry="6.200" fill="#fffaf0"/>
    <path d="M43 46l4.700 9.600 10.500 1.500-7.600 7.400 1.800 10.500-9.400-5-9.400 5 1.800-10.500-7.600-7.400 10.500-1.500z" fill="#ffd84d"/>`),
  jam: svg(`<rect x="22" y="30" width="56" height="58" rx="12" fill="#d8344a"/>
    <rect x="22" y="30" width="56" height="58" rx="12" fill="none" stroke="#9c1f33" stroke-width="3"/>
    <rect x="28" y="38" width="8" height="40" rx="4" fill="#fff" opacity=".45"/>
    <rect x="18" y="14" width="64" height="19" rx="6" fill="#f6c94f" stroke="#c99a25" stroke-width="3"/>
    <rect x="40" y="48" width="32" height="26" rx="5" fill="#fffdf6"/>
    <path d="M56 70c-9-6-10-10-8-14 3-4 7-2 8 0 1-2 5-4 8 0 2 4 1 8-8 14z" fill="#d8344a"/>`),
  nest: svg(`<g fill="#bfe3ee" stroke="#7fb4c6" stroke-width="2.5"><ellipse cx="34" cy="46" rx="13" ry="17"/><ellipse cx="66" cy="46" rx="13" ry="17"/><ellipse cx="50" cy="42" rx="13" ry="18"/></g>
    <path d="M8 50c8 48 76 48 84 0-20 13-64 13-84 0z" fill="#a9763d"/>
    <g stroke="#6f4a22" stroke-width="3" fill="none" stroke-linecap="round"><path d="M14 60c22 14 50 14 72 0M20 70c18 11 42 11 60 0M8 50l-5-7M92 50l5-8M30 80l-7 7M70 80l8 6"/></g>`),
  zip: svg(`<path d="M50 6v52" stroke="#3b352e" stroke-width="12" stroke-dasharray="4 4"/>
    <path d="M44 4L44 52 16 96V4zM56 4v48l28 44V4z" fill="#3d7fa8"/>
    <rect x="40" y="46" width="20" height="18" rx="5" fill="#f6c94f" stroke="#c99a25" stroke-width="3"/>
    <rect x="44" y="62" width="12" height="28" rx="6" fill="#f6c94f" stroke="#c99a25" stroke-width="3"/>`)
};
const EMOJI = {
  apple:"🍎", ball:"⚽", duck:"🦆", egg:"🥚", fish:"🐟", goat:"🐐", hat:"🎩", kite:"🪁",
  moon:"🌙", orange:"🍊", pencil:"✏️", queen:"👸", rain:"🌧️", sun:"☀️", tree:"🌳",
  umbrella:"☂️", van:"🚐", web:"🕸️", box:"📦", "yo-yo":"🪀", leaf:"🍃"
};

/* A picture of a word, or "" when there isn't one he should be shown. */
export function picture(word){
  if(DRAWN[word]) return `<span class="pic">${DRAWN[word]}</span>`;
  if(EMOJI[word]) return `<span class="pic" aria-hidden="true">${EMOJI[word]}</span>`;
  return "";
}

/* The costume for a letter, or null. It goes by the word she will say, so if she
   records a different word for a letter the old picture can't turn up under it. */
export const suitFor = c => { const s = COSTUME[wordFor(c)]; return s && s.letter === c ? s : null; };

/* ---------- a letter with eyes ----------
 * The eyes sit on top of the letter, never inside it, so the shape he is
 * learning stays exactly the shape he will see on a cereal box. */
export const HUES = [4, 28, 145, 205, 268, 328];
export const anyHue = () => HUES[Math.floor(Math.random() * HUES.length)];

/* where the top of the letter actually is, for the lopsided ones */
const EYES_AT = { L: 33, J: 60, F: 48, E: 48, P: 47, B: 47, D: 46, K: 48, R: 47, b: 34, d: 64, h: 34, k: 36, f: 53, i: 49, j: 49, l: 49, t: 43 };
/* and how high they sit: on the top of the letter, which on a little one is lower down */
const EYES_UP = { b: 35, d: 35, f: 33, h: 35, k: 35, l: 35, i: 30, j: 10, t: 40 };
/* g, j, p, q and y hang below the line. They are drawn that much higher, so that they end
   where the others stand, and what hangs down is what they stand on: they have no feet */
const HANGS = "gjpqy", DROP = 20;
export const lineOf = ch => GLYPH.y - HANGS.includes(ch) * DROP;
const eyesUp = ch => EYES_UP[ch] || (ch === ch.toUpperCase() ? 40 : 51 - HANGS.includes(ch) * DROP);

/* The same numbers are used in wash.js, to find where a letter is under the foam. */
export const GLYPH = { w: 100, h: 130, x: 50, y: 112, size: 100 };

let made = 0;
export function friend(ch, hue = anyHue(), suit = null){
  const e = EYES_AT[ch] || 50, up = eyesUp(ch);
  const eye = x => `<g class="eye"><circle cx="${x}" cy="${up}" r="11.5" fill="#fff" stroke="#332e27" stroke-width="2"/>
    <g class="pupil"><circle cx="${x}" cy="${up + 1}" r="5.6" fill="#332e27"/><circle cx="${x + 2}" cy="${up - 1.2}" r="1.9" fill="#fff"/></g></g>`;
  /* its costume, if this one is to have one: see costume.js and dress() */
  const id = "cut" + (suit ? ++made : ""), letter = `x="${GLYPH.x}" y="${lineOf(ch)}" font-size="${GLYPH.size}" text-anchor="middle"`;
  return `<svg class="friend${suit?.face ? " faced" : ""}${suit?.feet === false ? " barefoot" : ""}" viewBox="0 0 ${GLYPH.w} ${GLYPH.h}" aria-hidden="true">
    ${HANGS.includes(ch) ? "" : `<g class="feet"><ellipse cx="37" cy="120" rx="12" ry="6.5" fill="hsl(${hue} 60% 32%)"/>
    <ellipse cx="65" cy="120" rx="12" ry="6.5" fill="hsl(${hue} 60% 32%)"/></g>`}
    ${suit ? `<g class="suit">${suit.under}</g>` : ""}
    <text ${letter}
      fill="hsl(${hue} 74% 47%)" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${ch}</text>
    ${suit ? `<clipPath id="${id}"><text ${letter}>${ch}</text></clipPath><g class="suit"><g clip-path="url(#${id})">${suit.paint}</g>${suit.over}</g>` : ""}
    <g class="eyes">${eye(e - 12.5)}${eye(e + 12.5)}</g>
    <path class="shut" d="M${e - 21} ${up}q8.500 8 17 0M${e + 4} ${up}q8.500 8 17 0" fill="none" stroke="#332e27" stroke-width="4" stroke-linecap="round"/></svg>`;
}

/* ---------- small motions shared by the games ---------- */
export function jiggle(el, reduced){
  if(reduced || !el || !el.animate) return;
  el.animate([
    { transform: "translateY(0) scale(1,1)" },
    { transform: "translateY(0) scale(1.14,.84)", offset: .2 },
    { transform: "translateY(-24%) scale(.93,1.1)", offset: .5 },
    { transform: "translateY(0) scale(1.1,.88)", offset: .78 },
    { transform: "translateY(0) scale(1,1)" }
  ], { duration: 520, easing: "ease-out" });
}

/* What she is asking for, at the top of the screen. The letter itself while he is
   meeting it, or when he needs help. After that an ear: this one is for listening. */
const EAR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Listen"><path d="M6 9.500a6 6 0 0 1 12 0c0 4-3.500 4.500-3.500 7.500a3.500 3.500 0 0 1-6.500 1.500"/><path d="M9 9.500a3 3 0 0 1 6 0c0 1.800-2 2-2 3.700"/></svg>`;
export const listening = el => ({
  show(ch, listen){ if(ch && listen) el.innerHTML = EAR; else el.textContent = ch || ""; el.className = ch ? "ask chip" : "ask"; }
});
