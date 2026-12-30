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
    <rect x="44" y="62" width="12" height="28" rx="6" fill="#f6c94f" stroke="#c99a25" stroke-width="3"/>`),

  /* ---- the words he reads in level two. Drawn, so that they are the same on every phone. None has a letter in it:
     what he reads is the word, and the picture is what it means ---- */
  fan: svg(`<path d="M30 94h40l-6-9H36z" fill="#2f86c1"/><path d="M46 66h8v20h-8z" fill="#5db4e8"/><circle cx="50" cy="40" r="35" fill="#e8f5fc"/>
    <g fill="#ffb52e"><path d="M50 40C38 34 34 16 46 10c12-4 18 12 4 30z"/><path d="M50 40C38 34 34 16 46 10c12-4 18 12 4 30z" transform="rotate(120 50 40)"/><path d="M50 40C38 34 34 16 46 10c12-4 18 12 4 30z" transform="rotate(240 50 40)"/></g>
    <g fill="none" stroke="#2f86c1"><circle cx="50" cy="40" r="35" stroke-width="5"/><circle cx="50" cy="40" r="22" stroke-width="1.600" opacity=".5"/></g><circle cx="50" cy="40" r="7" fill="#2f86c1"/>`),
  man: svg(`<path d="M12 98q2-30 26-32h24q24 2 26 32z" fill="#3d7fa8"/><path d="M40 60h20v10q-10 9-20 0z" fill="#e3ac86"/><path d="M36 67l14 13 14-13 5 3-13 20-6-8-6 8-13-20z" fill="#fff"/>
    <circle cx="24" cy="40" r="6" fill="#e3ac86"/><circle cx="76" cy="40" r="6" fill="#e3ac86"/><path d="M26 34q0-24 24-24t24 24v10q0 24-24 24T26 44z" fill="#f2c19c"/>
    <path d="M26 42q4 4 6 4 18-6 36 0 2 0 6-4v6q-2 23-24 23T26 48z" fill="#6b4326"/><path d="M39 51q11-5 22 0-3 9-11 9t-11-9z" fill="#fff"/><path d="M24 36Q20 8 50 6t26 30q-4-12-10-15-18 4-32 0-6 3-10 15z" fill="#6b4326"/>
    <circle cx="40" cy="36" r="3.400" fill="#332e27"/><circle cx="60" cy="36" r="3.400" fill="#332e27"/>`),
  mom: svg(`<path d="M18 56Q8 10 44 8t34 44q4 14-4 22H22q-8-8-4-18z" fill="#7a4a2a"/><path d="M4 98q2-26 24-29h30q20 3 24 29z" fill="#ef6f8a"/><path d="M36 60h16v10q-8 8-16 0z" fill="#e3ac86"/>
    <path d="M24 34q2-16 20-16t20 16v8q0 22-20 22T24 42z" fill="#f2c19c"/><path d="M22 38q-2-22 22-24 24 2 22 24-6-12-16-16-12 12-28 16z" fill="#7a4a2a"/>
    <circle cx="36" cy="41" r="3" fill="#332e27"/><circle cx="52" cy="41" r="3" fill="#332e27"/><path d="M36 51q8 8 16 0" fill="none" stroke="#c2465c" stroke-width="3.400" stroke-linecap="round"/>
    <path d="M56 98q-2-16 12-20h12q16 4 16 20z" fill="#ffd44d"/><circle cx="74" cy="66" r="16" fill="#f2c19c"/><path d="M58 66q-2-19 16-19t16 19q-6-9-14-10-8 8-18 10z" fill="#7a4a2a"/><circle cx="68" cy="67" r="2.300" fill="#332e27"/><circle cx="80" cy="67" r="2.300" fill="#332e27"/><path d="M69 73q5 5 10 0" fill="none" stroke="#c2465c" stroke-width="2.600" stroke-linecap="round"/>
    <path d="M30 92q26-2 34-12" fill="none" stroke="#ef6f8a" stroke-width="11" stroke-linecap="round"/><circle cx="66" cy="79" r="5.500" fill="#f2c19c"/>`),
  map: svg(`<path d="M6 24l28-10 32 10 28-10v64L66 88 34 78 6 88z" fill="#fff6dc" stroke="#c99a25" stroke-width="3" stroke-linejoin="round"/><path d="M34 14v64l32 10V24z" fill="#f3e2b4"/><path d="M8 58q14-10 26-4v22L8 85z" fill="#8ccbea"/><path d="M66 26l26-9v22q-14 8-26 2z" fill="#9ad17f"/><path d="M34 16l22 7q-4 14-22 10z" fill="#9ad17f"/>
    <path d="M16 46q12-14 24 0t22 6 18 4" fill="none" stroke="#d8344a" stroke-width="4" stroke-dasharray="6 6" stroke-linecap="round"/><path d="M82 48c-7 0-10 5-10 9 0 6 10 15 10 15s10-9 10-15c0-4-3-9-10-9z" fill="#d8344a"/><circle cx="82" cy="57" r="3.600" fill="#fff"/><path d="M34 14v64M66 24v64" stroke="#c99a25" stroke-width="1.800" opacity=".6"/>`),
  mop: svg(`<path d="M74 6L42 62" stroke="#c98f4e" stroke-width="7" stroke-linecap="round"/><path d="M30 56l22 13-4 8-23-13z" fill="#d8344a"/>
    <g fill="none" stroke="#f3ecdc" stroke-width="8" stroke-linecap="round"><path d="M28 66Q14 74 10 90M33 69Q24 78 24 93M39 73q-4 10 0 21M44 75q4 8 12 17"/></g><g fill="none" stroke="#c9bda2" stroke-width="1.600" stroke-linecap="round"><path d="M24 70Q16 78 14 91M34 72Q28 80 29 93M42 76q0 8 6 16"/></g>
    <path d="M64 62h30l-4 32H68z" fill="#5db4e8"/><ellipse cx="79" cy="62" rx="15" ry="5" fill="#d9f0fc"/><path d="M64 62q15-26 30 0" fill="none" stroke="#8b8f96" stroke-width="3"/>`),
  net: svg(`<path d="M58 56l34 38" stroke="#c98f4e" stroke-width="8" stroke-linecap="round"/><path d="M12 28q-2 46 18 56 26-8 32-34z" fill="#eaf6fd"/>
    <g fill="none" stroke="#8fb9d2" stroke-width="2.200"><path d="M20 24q-2 40 12 58M32 20q2 34 2 62M46 26q0 32-10 54M12 40q20 10 48 14M14 56q18 8 40 8M20 70q10 4 24 4"/></g>
    <ellipse cx="38" cy="36" rx="30" ry="17" transform="rotate(32 38 36)" fill="none" stroke="#2f86c1" stroke-width="6"/>`),
  nut: svg(`<path d="M34 8c18-6 34 6 32 22-1 8-4 12-1 20 6 16 0 42-20 44-22 1-30-22-22-40 4-9 0-12-2-20-2-12 4-22 13-26z" fill="#dba55c" stroke="#a9763d" stroke-width="3"/>
    <g fill="none" stroke="#a9763d" stroke-width="2.600" stroke-linecap="round"><path d="M38 14q-6 14 0 26M50 12q6 14-2 30M34 58q-6 14 4 28M46 54q-2 16 2 32M57 58q4 12-3 26M28 30q10 5 32 2M26 70q16 6 36 0"/></g><path d="M30 18q3-6 8-7" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6" fill="none"/>`),
  /* a boy, and the one leg he is showing: by itself it looked as if somebody had lost it */
  leg: svg(`<path d="M56 60q30-12 40 8-8 26-40 10z" fill="#ffe487"/><circle cx="38" cy="18" r="14" fill="#f2c19c"/><path d="M23 18Q22 2 38 2t16 14q-8-5-16-5T23 18z" fill="#6b4326"/><circle cx="34" cy="19" r="2.200" fill="#332e27"/><circle cx="44" cy="19" r="2.200" fill="#332e27"/><path d="M34 25q5 4 10 0" fill="none" stroke="#c2465c" stroke-width="2.200" stroke-linecap="round"/>
    <path d="M26 32h24l3 26H24z" fill="#5dbb63"/><path d="M27 36L12 50M50 36l14 10" stroke="#f2c19c" stroke-width="7" stroke-linecap="round"/><path d="M31 62v26" stroke="#dcc4b2" stroke-width="10"/><path d="M23 88h13v8H18q0-7 5-8z" fill="#b9b1a2"/>
    <path d="M24 56h29l2 12H40l-2-2v8H24z" fill="#2f86c1"/><path d="M50 62l28 6" stroke="#f2c19c" stroke-width="12"/><path d="M66 65l14 3" stroke="#fff" stroke-width="12"/><path d="M78 58l8-6q7 2 6 12l-4 14-12-3z" fill="#d8344a"/>`),
  /* a smiling face, and the finger on the lip */
  lip: svg(`<circle cx="50" cy="46" r="42" fill="#f2c19c"/><path d="M8 44Q6 2 50 2t42 42Q82 22 60 20 34 30 8 44z" fill="#6b4326"/><circle cx="33" cy="42" r="5" fill="#332e27"/><circle cx="67" cy="42" r="5" fill="#332e27"/><circle cx="24" cy="58" r="7" fill="#f0a08c" opacity=".6"/><circle cx="76" cy="58" r="7" fill="#f0a08c" opacity=".6"/>
    <path d="M34 61q8-4 16 0 8-4 16 0-6 15-16 15T34 61z" fill="#dd8279"/><path d="M37 62.500q13 3 26 0-5 5.500-13 5.500t-13-5.500z" fill="#fff"/><path d="M58 100l-6-24q0-6 5-6t7 5l3 9 12 3q7 2 7 13z" fill="#e3ac86" stroke="#b97f58" stroke-width="2.400" stroke-linejoin="round"/>`),
  rug: svg(`<g stroke="#f3e2b4" stroke-width="3.400" stroke-linecap="round"><path d="M9 82l-3 10M20 82l-2 11M31 82l-1 11M42 82v11M53 82v11M64 82v11M75 82l1 11M86 82l2 11M92 82l4 10"/></g><path d="M20 28h60l14 56H6z" fill="#d8344a"/><path d="M26 34h48l11 44H15z" fill="#fff0c2"/><path d="M31 40h38l8 32H23z" fill="#3d7fa8"/>
    <path d="M50 42l14 14-14 14-14-14z" fill="#ffc93a"/><path d="M50 49l7 7-7 7-7-7z" fill="#d8344a"/><g stroke="#f3e2b4" stroke-width="2.600" stroke-linecap="round"><path d="M23 27l-1-7M32 27v-7M41 27v-7M50 27v-7M59 27v-7M68 27v-7M77 27l1-7"/></g>`),
  /* the same ball and the same box three times: in, on and up are where the ball is */
  in: svg(`<path d="M10 44h80v8H10z" fill="#a9763d"/><path d="M14 50h72v14H14z" fill="#7d5428"/><circle cx="50" cy="44" r="26" fill="#e8303e"/><path d="M27 32a26 26 0 0 1 22-14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>
    <path d="M10 52h80l-6 42H16z" fill="#dba55c"/><path d="M10 52h80l-1.200 9H11.200z" fill="#f0cf9b"/><path d="M34 62l2 32M66 62l-2 32" stroke="#a9763d" stroke-width="2.600" opacity=".6"/>`),
  on: svg(`<circle cx="50" cy="29" r="26" fill="#e8303e"/><path d="M29 19a26 26 0 0 1 18-14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/><path d="M8 54h84v14H8z" fill="#f0cf9b"/><path d="M12 68h76l-4 27H16z" fill="#dba55c"/><path d="M12 68h76l-1 6H13z" fill="#a9763d" opacity=".5"/><path d="M43 54h14v20H43z" fill="#a9763d" opacity=".55"/>`),
  up: svg(`<circle cx="50" cy="25" r="22" fill="#e8303e"/><path d="M32 17a22 22 0 0 1 14-11" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/><g stroke="#4aa3df" stroke-width="5" stroke-linecap="round"><path d="M34 52v11M50 55v15M66 52v11"/></g><path d="M12 76h76v6H12z" fill="#7d5428"/><path d="M12 80h76l-5 17H17z" fill="#dba55c"/><path d="M10 74l-7 8M90 74l7 8" stroke="#f0cf9b" stroke-width="7" stroke-linecap="round"/>`),
  mud: svg(`<path d="M4 76q-2-14 18-15 6-10 24-7 14-7 26 2 24-2 24 14 4 18-28 20-20 8-38 0Q6 92 4 76z" fill="#6b4326"/><path d="M16 74q6-8 20-7 12-6 24 0 18 0 22 8-10 10-28 8-26 4-38-9z" fill="#8a5a34"/><path d="M26 72q8-4 16-2" stroke="#c98f4e" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M40 10h20v36q14 2 16 14 1 8-8 8H42q-4 0-4-5z" fill="#ffc93a"/><path d="M40 10h20v8H40z" fill="#e39a12"/><path d="M38 60h38q1 9-8 9H42q-5 0-4-9z" fill="#c98f4e"/><g fill="#6b4326"><circle cx="18" cy="44" r="5"/><circle cx="28" cy="32" r="3.400"/><circle cx="84" cy="40" r="4.600"/><circle cx="90" cy="54" r="3"/><circle cx="50" cy="52" r="4"/><circle cx="57" cy="42" r="2.600"/></g>`),
  /* the pot is only there to say what it is a lid of */
  lid: svg(`<path d="M10 70h10v8H10zM80 70h10v8H80z" fill="#a9b1ba"/><path d="M20 66h60v20q0 10-10 10H30q-10 0-10-10z" fill="#ccd3da"/><path d="M20 66h60v5H20z" fill="#b4bcc5"/><g transform="rotate(-9 50 34)"><path d="M10 48q4-28 40-28t40 28z" fill="#e8303e"/><path d="M10 48q4-28 40-28 8 0 15 1.500-30 2-40 26.500z" fill="#ff7a80" opacity=".7"/><rect x="6" y="46" width="88" height="9" rx="4.500" fill="#a81522"/><rect x="44" y="12" width="12" height="9" fill="#3b352e"/><rect x="37" y="4" width="26" height="11" rx="5.500" fill="#3b352e"/></g>`),
  bag: svg(`<path d="M34 34V22q0-14 16-14t16 14v12" fill="none" stroke="#a9763d" stroke-width="6"/><path d="M16 30h68l5 64H11z" fill="#dba55c"/><path d="M70 30h14l5 64H74z" fill="#c08740"/><path d="M16 30h68l.8 9H15.200z" fill="#f0cf9b"/><path d="M40 34V24q0-10 10-10" fill="none" stroke="#c98f4e" stroke-width="5"/><path d="M42 76c-13-8-14-14-11-19s9-3 11 1c2-4 8-6 11-1s2 11-11 19z" fill="#d8344a"/>`),
  bed: svg(`<path d="M6 22h9v70H6z" fill="#a9763d"/><path d="M85 44h9v48h-9z" fill="#a9763d"/><path d="M12 64h76v18H12z" fill="#c98f4e"/><path d="M15 52q0-6 8-6h16q8 0 8 8v10H15z" fill="#fff" stroke="#d5dde3" stroke-width="2"/><path d="M40 52q24-6 47 4v18H40z" fill="#3f97d6"/><path d="M40 52q24-6 47 4v6q-24-9-47-3z" fill="#fff"/><g fill="#ffd44d"><circle cx="50" cy="69" r="3"/><circle cx="64" cy="68" r="3"/><circle cx="78" cy="70" r="3"/></g>`),
  bus: svg(`<rect x="4" y="22" width="92" height="56" rx="10" fill="#ffc22e"/><path d="M4 56h92v7H4z" fill="#3b352e"/><path d="M80 46h16v30H84q-4 0-4-4z" fill="#ffc22e"/><g fill="#cfeaf7" stroke="#3b352e" stroke-width="2.400"><rect x="11" y="31" width="15" height="17" rx="3"/><rect x="30" y="31" width="15" height="17" rx="3"/><rect x="49" y="31" width="15" height="17" rx="3"/><path d="M69 31h16q6 0 7 6l1.500 11H69z"/></g><circle cx="93" cy="68" r="3.600" fill="#fff3bf"/>
    <circle cx="26" cy="79" r="11.500" fill="#3b352e"/><circle cx="74" cy="79" r="11.500" fill="#3b352e"/><circle cx="26" cy="79" r="5" fill="#cfc6b4"/><circle cx="74" cy="79" r="5" fill="#cfc6b4"/>`),
  pot: svg(`<g fill="none" stroke="#c4d2da" stroke-width="5" stroke-linecap="round"><path d="M36 26q-6-7 0-13t0-12M54 26q-6-7 0-13t0-12M70 26q-6-7 0-13t0-12"/></g><path d="M2 50h14v11H8q-6 0-6-6zM98 50H84v11h8q6 0 6-6z" fill="#3b352e"/><path d="M14 40h72v38q0 16-16 16H30q-16 0-16-16z" fill="#2f86c1"/><path d="M70 40h16v38q0 16-16 16h-6q8-20 6-54z" fill="#23699b"/><path d="M22 46h8v30q0 6 3 10-11-2-11-12z" fill="#fff" opacity=".35"/><ellipse cx="50" cy="40" rx="38" ry="9" fill="#1d5a86"/><ellipse cx="50" cy="41" rx="32" ry="6.500" fill="#f0862b"/><circle cx="40" cy="41" r="3.600" fill="#ffd44d"/><circle cx="58" cy="42" r="3.600" fill="#5dbb63"/>`),
  /* the toy that spins */
  top: svg(`<ellipse cx="50" cy="94" rx="26" ry="4.500" fill="#cfc6b4"/><path d="M46 4h8v26h-8z" fill="#a9763d"/><circle cx="50" cy="7" r="7" fill="#e8303e"/><path d="M12 44q0-18 38-18t38 18q-2 18-32 38l-6 12-6-12Q14 62 12 44z" fill="#ffc93a"/><path d="M12 44q0-18 38-18t38 18q-38 14-76 0z" fill="#ff7f50"/><path d="M15 53q35 15 70 0-3 7-9 13-26 9-52 0-6-6-9-13z" fill="#3f97d6"/><path d="M26 36q8-5 18-6" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".6"/><g fill="none" stroke="#b9c4cc" stroke-width="3" stroke-linecap="round"><path d="M4 62q2 10 12 16M96 62q-2 10-12 16"/></g>`),
  /* two fives */
  ten: svg(`<rect x="2" y="26" width="96" height="48" rx="9" fill="#fff6de" stroke="#c99a25" stroke-width="3"/>${[0, 1].map(r => [0, 1, 2, 3, 4].map(c => `<circle cx="${14 + c * 18}" cy="${39.500 + r * 21}" r="7.200" fill="${r ? "#3f97d6" : "#e8303e"}"/><path d="M${10 + c * 18} ${37 + r * 21}q1.500-3 4-3.400" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round" opacity=".7"/>`).join("")).join("")}`),
  dad: svg(`<path d="M10 99q2-24 24-27h32q22 3 24 27z" fill="#4a9d6a"/><path d="M42 62h16v12q-8 7-16 0z" fill="#d99a70"/><path d="M30 40q0-20 20-20t20 20v9q0 20-20 20T30 49z" fill="#e8b28c"/><path d="M30 46q4 6 9 7 11-5 22 0 5-1 9-7v5q-1 20-20 20T30 51z" fill="#3b2a1e"/><path d="M42 57q8 6 16 0-2 6-8 6t-8-6z" fill="#fff"/><path d="M28 40q-2-22 22-22t22 22q-5-11-12-12-12 3-20 0-8 3-12 12z" fill="#3b2a1e"/><circle cx="42" cy="43" r="3" fill="#332e27"/><circle cx="58" cy="43" r="3" fill="#332e27"/>
    <circle cx="82" cy="58" r="13" fill="#f2c19c"/><path d="M68 57q0-15 14-15t14 14q-7-8-14-8-6 2-14 9z" fill="#6b4326"/><circle cx="78" cy="59" r="2" fill="#332e27"/><circle cx="87" cy="59" r="2" fill="#332e27"/><path d="M78 64q4.500 4 9 0" fill="none" stroke="#c2465c" stroke-width="2.200" stroke-linecap="round"/><path d="M66 99q0-22 16-25 14 3 16 25z" fill="#ffc93a"/><path d="M22 84q20 14 52 4" fill="none" stroke="#3f8a5b" stroke-width="11" stroke-linecap="round"/><circle cx="75" cy="87" r="5.500" fill="#e8b28c"/>`),
  hen: svg(`<path d="M40 82v12M56 82v12M34 95h12M50 95h12" stroke="#e39a12" stroke-width="4" stroke-linecap="round"/><path d="M12 40q-10-14 0-22 4 14 14 20 24 6 36-8 4-14 16-14 14 2 12 18 0 50-42 52Q14 84 12 40z" fill="#c9793a"/><path d="M12 40q-6-16 2-24M18 40q-4-14 4-24" stroke="#8a4a1c" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M28 54q18-8 30 4-4 18-22 16-10-6-8-20z" fill="#a85c26"/><path d="M34 60q8 6 18 2M36 68q6 3 12 1" stroke="#7d4218" stroke-width="2.600" fill="none" stroke-linecap="round"/>
    <path d="M66 18q-2-8 5-8 2-6 7-2 7-2 7 6 4 4-2 7z" fill="#e0202f"/><path d="M90 28l9 5-10 5z" fill="#f0a22b"/><path d="M84 40q6 4 2 11-6 0-6-8z" fill="#e0202f"/><circle cx="80" cy="28" r="3.400" fill="#332e27"/>`),
  kid: svg(`<path d="M40 74v20M60 74v20" stroke="#3f6fb0" stroke-width="11"/><path d="M32 94h14M54 94h14" stroke="#d8344a" stroke-width="8" stroke-linecap="round"/><path d="M34 46h32l4 34H30z" fill="#ffc93a"/><path d="M36 50L18 66M64 50l17-20" stroke="#ffc93a" stroke-width="10" stroke-linecap="round"/><circle cx="16" cy="68" r="5.500" fill="#e3ac86"/><circle cx="83" cy="27" r="5.500" fill="#e3ac86"/><circle cx="50" cy="27" r="20" fill="#f2c19c"/><path d="M29 28Q26 4 50 4t21 24q-6-10-16-13-14 0-26 13z" fill="#a8602c"/><circle cx="43" cy="28" r="2.800" fill="#332e27"/><circle cx="58" cy="28" r="2.800" fill="#332e27"/><path d="M42 35q8 8 16 0z" fill="#c2465c"/>`),
  hug: svg(`<path d="M8 98q0-38 28-41 22 0 26 22v19z" fill="#ef6f8a"/><path d="M92 98q2-26-18-28-16 1-20 16v12z" fill="#ffc93a"/><circle cx="37" cy="31" r="21" fill="#f2c19c"/><path d="M15 38Q8 4 38 6q20 0 21 18-14 0-22-6-6 14-22 36-2-8 0-16z" fill="#7a4a2a"/><circle cx="69" cy="52" r="17" fill="#f6cda9"/><path d="M53 48q0-16 17-16 17 2 17 20-6-9-14-11-10 1-20 7z" fill="#a8602c"/><g fill="none" stroke="#332e27" stroke-width="2.600" stroke-linecap="round"><path d="M35 33q4 4 8 0M64 54q3.500 4 7 0M75 54q3 4 6 0"/></g><path d="M38 42q5 5 10 1M68 61q4 4 8 0" fill="none" stroke="#c2465c" stroke-width="2.600" stroke-linecap="round"/>
    <path d="M18 72q20 22 56 10" fill="none" stroke="#f58ba2" stroke-width="13" stroke-linecap="round"/><circle cx="77" cy="81" r="6.500" fill="#f2c19c"/><path d="M58 76Q42 74 30 64" fill="none" stroke="#ffdb70" stroke-width="10" stroke-linecap="round"/><circle cx="28" cy="62" r="5" fill="#f6cda9"/>`),
  jet: svg(`<path d="M6 56l-4-28h13l15 24z" fill="#e8303e"/><path d="M38 52L30 18h11l25 33z" fill="#9fb4c4"/><path d="M6 56q0-9 14-9h52q22 1 26 12-4 11-26 11H24Q6 70 6 56z" fill="#f4f7f9" stroke="#b3c2cd" stroke-width="2.600"/><path d="M8 61h89q-5 9-25 9H24Q11 70 8 61z" fill="#e8303e"/><path d="M78 49q12 1 17 8H80z" fill="#4aa3df"/><g fill="#4aa3df"><circle cx="34" cy="55" r="3"/><circle cx="45" cy="55" r="3"/><circle cx="56" cy="55" r="3"/><circle cx="67" cy="55" r="3"/></g><path d="M44 62h24L34 92H22z" fill="#b9cbd8" stroke="#8fa6b6" stroke-width="2"/><rect x="42" y="74" width="16" height="9" rx="4.500" fill="#5d6f7d"/>`),
  dig: svg(`<path d="M2 96q4-26 24-28 12-16 30-4 12-4 18 8 20 2 24 24z" fill="#8a5a34"/><path d="M12 90q10-12 22-10M44 76q12-4 20 4M66 88q10-4 18 0" stroke="#6b4326" stroke-width="3" fill="none" stroke-linecap="round"/><g transform="rotate(24 60 50)"><path d="M57 10h7v44h-7z" fill="#c98f4e"/><path d="M50 4h21q4 0 4 4t-4 4H50q-4 0-4-4t4-4z" fill="#e8303e"/><path d="M48 50h25v16q0 12-12.500 18Q48 78 48 66z" fill="#9fb4c4"/><path d="M48 50h9v30q-9-5-9-14z" fill="#d5e0e8"/></g><g fill="#6b4326"><circle cx="16" cy="54" r="4"/><circle cx="26" cy="44" r="3"/><circle cx="12" cy="40" r="2.600"/></g>`),
  /* a crayon, and what he has just scribbled with it */
  red: svg(`<path d="M8 78q10-22 14-6t12-4 12 4 12-6 12 4 12-8 8 8" fill="none" stroke="#e0202f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 92q30-8 74-3" fill="none" stroke="#e0202f" stroke-width="8" stroke-linecap="round"/>
    <g transform="rotate(38 60 40)"><path d="M48 6q0-4 4-4h16q4 0 4 4v50H48z" fill="#e8303e"/><path d="M48 56h24l-7 15q-1 3-5 3t-5-3z" fill="#c1121f"/><path d="M48 14h24v5H48zM48 44h24v5H48z" fill="#8f0d18"/><path d="M48 19h24v25H48z" fill="#ff5a66"/><path d="M52 4h4v50h-4z" fill="#fff" opacity=".35"/></g>`),
  nap: svg(`<path d="M6 34h8v56H6zM86 50h8v40h-8z" fill="#a9763d"/><path d="M10 66h80v16H10z" fill="#c98f4e"/><path d="M14 50q0-8 10-8h18q8 0 8 10v14H14z" fill="#fff"/><circle cx="36" cy="46" r="15" fill="#f2c19c"/><path d="M21 46Q18 28 37 29t14 17q-6-8-14-8-8 6-16 8z" fill="#6b4326"/>
    <path d="M27 48q4 4 8 0M40 48q4 4 8 0" fill="none" stroke="#332e27" stroke-width="2.400" stroke-linecap="round"/><path d="M34 55q3 2 6 0" fill="none" stroke="#c2465c" stroke-width="2.200" stroke-linecap="round"/><path d="M34 60q24-8 54 4v18H30q-2-14 4-22z" fill="#5aa9e6"/><path d="M33 62q24-8 55 4v5q-30-10-56-3z" fill="#fff"/>
    <g fill="#ffd44d"><path d="M46 78l1.500 3.200 3.500.4-2.600 2.400.7 3.500-3.100-1.700z" opacity="0"/><circle cx="50" cy="77" r="2.600"/><circle cx="64" cy="75" r="2.600"/><circle cx="78" cy="78" r="2.600"/></g><path d="M74 8a13 13 0 1 0 14 18A15 15 0 0 1 74 8z" fill="#ffd44d"/>`)
};
const EMOJI = {
  apple:"🍎", ball:"⚽", duck:"🦆", egg:"🥚", fish:"🐟", goat:"🐐", hat:"🎩", kite:"🪁",
  moon:"🌙", orange:"🍊", pencil:"✏️", queen:"👸", rain:"🌧️", sun:"☀️", tree:"🌳",
  umbrella:"☂️", van:"🚐", web:"🕸️", box:"📦", "yo-yo":"🪀", leaf:"🍃", run:"🏃"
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
  const jump = up => [
    { transform: "translateY(0) scale(1,1)" },
    { transform: "translateY(0) scale(1.14,.84)", offset: .2 },
    { transform: `translateY(${up}%) scale(.93,1.1)`, offset: .5 },
    { transform: "translateY(0) scale(1.1,.88)", offset: .78 },
    { transform: "translateY(0) scale(1,1)" }
  ], time = { duration: 520, easing: "ease-out" };
  el.animate(jump(-24), time);
  /* and its hat, which in the plain drawings is not part of the letter: it stayed where it was, across the eyes. (27: how tall it is, in hundredths of the letter) */
  if(el.parentNode?.classList?.contains("guest")) el.parentNode.animate(jump(-24 / .27), { ...time, pseudoElement: "::before" });
}

/* What she is asking for, at the top of the screen. The letter itself while he is
   meeting it, or when he needs help. After that an ear: this one is for listening. */
const EAR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Listen"><path d="M6 9.500a6 6 0 0 1 12 0c0 4-3.500 4.500-3.500 7.500a3.500 3.500 0 0 1-6.500 1.500"/><path d="M9 9.500a3 3 0 0 1 6 0c0 1.800-2 2-2 3.700"/></svg>`;
export const listening = el => ({
  show(ch, listen){ if(ch && listen) el.innerHTML = EAR; else el.textContent = ch || ""; el.className = ch ? "ask chip" : "ask"; }
});
