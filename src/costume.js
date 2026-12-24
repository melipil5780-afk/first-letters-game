/* The picture inside the letter.
 *
 * T is a tree: the stem is the trunk and the bar is the leaves. A picture that IS
 * the shape gives him something to hang the shape and the sound on, where a picture
 * standing next to it doesn't. It is only for the moment she says the word, and
 * then the plain letter is back, because the plain one is what is on the cereal box.
 *
 * Two rules. The letter's own outline never changes: `paint` is clipped to it, and
 * the rest only adds behind or on top. And a letter gets one only if the picture
 * really is that shape. I drew B as two balls, W with a web and A on an apple, and
 * threw them out: the holes spoiled the balls, the W hid the web, and an A lying on
 * an apple is not an apple. Those letters keep their ordinary picture.
 *
 *   under   behind the letter
 *   paint   inside its outline
 *   over    in front
 *   face    the picture has its own face or needs the space: put his eyes away
 *
 * Same coordinates as friend() in art.js: capitals sit between y 50 and y 113.
 */

export const COSTUME = {
  tree: { letter: "T",
    under: `<g fill="#8fd07c"><circle cx="24" cy="54" r="13"/><circle cx="36" cy="44" r="14"/><circle cx="52" cy="39" r="16"/><circle cx="67" cy="45" r="14"/><circle cx="77" cy="55" r="13"/></g>
      <path d="M12 126q38-30 76 0z" fill="#8fd07c"/>`,
    paint: `<path d="M0 40h100v80H0z" fill="#9a6236"/><path d="M0 40h100v26.500H0z" fill="#3f9a45"/>
      <g fill="none" stroke="#7b4a26" stroke-width="2.200" stroke-linecap="round"><path d="M45 74v14M52 84v18M46 98v9M54 70v7"/></g>
      <g fill="#64ba5c"><circle cx="32" cy="57" r="4"/><circle cx="45" cy="60" r="3.500"/><circle cx="58" cy="56" r="4"/><circle cx="69" cy="60" r="3.500"/></g>`,
    over: "", feet: false },

  orange: { letter: "O",
    under: `<ellipse cx="50" cy="82" rx="16" ry="20" fill="#fff1d2"/>
      <g fill="#ffb347">${[0, 60, 120, 180, 240, 300].map(a => `<path transform="translate(50 81.500) scale(1 1.300) rotate(${a + 30})" d="M0-2.500L5.200-9.500Q0-14.500-5.200-9.500z"/>`).join("")}</g>`,
    paint: `<path d="M0 40h100v80H0z" fill="#f58a1f"/><path d="M23 74q3-14 14-18" fill="none" stroke="#ffc069" stroke-width="4.500" stroke-linecap="round"/>
      <g fill="#d96f0c"><circle cx="27" cy="92" r="1.300"/><circle cx="33" cy="101" r="1.300"/><circle cx="72" cy="72" r="1.300"/><circle cx="74" cy="90" r="1.300"/><circle cx="66" cy="104" r="1.300"/><circle cx="50" cy="107" r="1.300"/></g>`,
    over: `<path d="M75 50q-2-17 19-19 2 18-19 19z" fill="#4f9d4b"/><path d="M76 49q7-10 14-14" stroke="#2f7034" stroke-width="1.800" fill="none"/>` },

  duck: { letter: "D",
    under: `<path d="M26 104q-18-2-20-19 10 6 20 3z" fill="#ffd23f" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><ellipse cx="50" cy="82" rx="14" ry="19" fill="#fff0ad"/>`,
    paint: `<path d="M0 40h100v80H0z" fill="#ffcf33"/><path d="M20 113q30 3 60-26v30H20z" fill="#f0b41c"/>`,
    over: `<path d="M42 78q14-7 17 5-1 12-12 13-8-7-5-18z" fill="#f0b41c"/>
      <path d="M31 55q15-9 30 0-3 9-15 9t-15-9z" fill="#f0862b" stroke="#c9640f" stroke-width="1.500"/><path d="M33 56q13 3 26 0" stroke="#c9640f" stroke-width="1.500" fill="none"/>
      <g fill="#f0862b"><path d="M37 113l-11 12 8-2 3 4 3-4 7 1z"/><path d="M63 111l-6 13 7-2 4 3 2-4 8-1z"/></g>`, feet: false },

  pencil: { letter: "P",
    under: "",
    paint: `<path d="M0 40h100v80H0z" fill="#3f8fd2"/><path d="M0 62h45.500v60H0z" fill="#ffc93c"/><path d="M0 40h45.500v16H0z" fill="#f48aa0"/><path d="M0 56h45.500v7H0z" fill="#c3ccd2"/>
      <path d="M33 63v50M40 63v50" stroke="#e0a216" stroke-width="2"/>`,
    over: `<path d="M27.500 110h17.500L36.200 129z" fill="#f3d3a2"/><path d="M33.200 122.500h6L36.200 129z" fill="#332e27"/><path d="M27.500 108.500q4.500 4 8.700 0 4.400 4 8.800 0v3H27.500z" fill="#ffc93c"/>`, feet: false },

  box: { letter: "X",
    under: `<rect x="13" y="46" width="74" height="79" rx="5" fill="#d9a566"/><path d="M13 58h74" stroke="#b98243" stroke-width="2.500"/><rect x="13" y="46" width="74" height="79" rx="5" fill="none" stroke="#b98243" stroke-width="3"/>`,
    paint: `<path d="M0 40h100v80H0z" fill="#dd4b5a"/><path d="M28 52L73 112M72 52L27 112" stroke="#ee7f8a" stroke-width="5"/>`,
    over: "", feet: false },

  queen: { letter: "Q", face: true, feet: false,
    under: `<ellipse cx="50" cy="82" rx="17" ry="21" fill="#f6cfa8"/>`,
    paint: `<path d="M0 40h100v95H0z" fill="#7a4a2a"/><path d="M26 70q6-14 18-17M74 72q-5-13-15-17M27 96q4 9 12 13" stroke="#99653f" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    over: `<path d="M26 54l-4-27 15 12L50 20l13 19 15-12-4 27q-24-9-48 0z" fill="#ffc93c" stroke="#d99f16" stroke-width="2" stroke-linejoin="round"/><g><circle cx="50" cy="41" r="3.800" fill="#dd4b5a"/><circle cx="35" cy="45" r="2.800" fill="#3f8fd2"/><circle cx="65" cy="45" r="2.800" fill="#3f8fd2"/></g>
      <g fill="#332e27"><circle cx="44" cy="79" r="2.600"/><circle cx="56" cy="79" r="2.600"/></g><g fill="#f0a08c"><circle cx="40.500" cy="86" r="2.600"/><circle cx="59.500" cy="86" r="2.600"/></g><path d="M44.500 88q5.500 5.500 11 0" stroke="#c0413a" stroke-width="2.200" fill="none" stroke-linecap="round"/>` },

  /* waiting: Z says "zebra" until zip is recorded, and then this turns up by itself */
  zip: { letter: "Z",
    under: "",
    paint: `<path d="M0 40h100v80H0z" fill="#3d7fa8"/><path d="M22 58.500H66L31 105H80" fill="none" stroke="#24536f" stroke-width="9"/><path d="M22 58.500H66L31 105H80" fill="none" stroke="#f3f0e6" stroke-width="7" stroke-dasharray="2.600 2.600"/>`,
    over: `<rect x="60" y="98" width="15" height="14" rx="3.500" fill="#f6c94f" stroke="#c99a25" stroke-width="2"/><rect x="73" y="101" width="21" height="8" rx="4" fill="#f6c94f" stroke="#c99a25" stroke-width="2"/>` }
};
