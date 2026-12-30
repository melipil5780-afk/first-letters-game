/* She tells him about a letter: its name, its sound, its word.
 *
 * He sees the plain letter for the name and the sound. On the word it turns into
 * the picture, if it has a costume, and afterwards it is the plain letter again.
 * That order matters: the last thing he sees is the shape he has to know.
 */
import * as V from "./voice.js";
import { wordFor } from "./art.js";

const HOLD = 1900;          /* long enough to see that it is a tree, and still a T */

/* `here` says whether he is still on this screen. Resolves true if she got to the
   end. If he pokes something meanwhile she lets that be heard, then carries on.
   `onWord` is called as she gets to the word, for anything else that shows it. */
export async function tell(svg, ch, { word = true, here = () => true, onWord = () => {} } = {}){
  const lines = word ? V.teach(ch, wordFor(ch)) : [V.letterClip(ch), V.soundClip(ch)];
  let shown = false;
  const dress = on => { svg.classList.toggle("dressed", on); if(on && !shown){ shown = true; onWord(); } };
  const quiet = async () => { while(here() && V.talking()) await V.wait(120); return here(); };

  /* one breath, one recording: the word is the last thing in it */
  const single = lines.length === 1, last = word && !single ? lines.pop() : null;
  const cue = single ? setTimeout(() => here() && dress(true), V.lastWord(lines[0]) ?? 2300) : 0;
  let whole = await V.say(...lines);
  if(!await quiet()){ clearTimeout(cue); return false; }
  if(word){
    dress(true);
    const held = single ? V.wait(700) : V.wait(HOLD);        /* in one breath, it has been showing since the word began */
    if(last) whole = await V.say(last) && whole;
    await held;
    if(!await quiet()) return false;
    dress(false);
    await V.wait(150);
  }
  return whole && here();
}

/* "Now you say it!", and then nothing for as long as it takes a small boy to say it. In the lessons that
   worked, children said each letter aloud again and again. The game can't hear him and doesn't pretend to:
   whoever it is leans in and listens, and it goes on whatever he does. Nothing at all until she has recorded it. */
export const LISTENS = 2300;
export async function yourTurn(el, here = () => true){
  const line = V.has("hunt-yourturn"); if(!line || !here()) return;
  await V.next(here, line); if(!here()) return;
  el?.classList.add("listens"); const t = performance.now(); while(here() && performance.now() - t < LISTENS){ V.keep(300); await V.wait(80); } el?.classList.remove("listens");
}

/* The same for a letter he has just been told about, and then she says its name once more: he hears whether he had it */
export async function sayIt(el, ch, here = () => true){
  if(!V.has("hunt-yourturn") || !here()) return; await yourTurn(el, here); if(here()) await V.say(V.letterClip(ch)); if(here()) await V.wait(250);
}

/* The same, where he can be off to the next one at any moment: feeding them, say. Its name
   first, whole, and then its sound and its word only while nobody else is waiting. In one
   breath it takes three seconds, and by then he was hearing "D" with his finger on the A. */
export async function tellWhile(waiting, svg, ch, { word = true, here = () => true, onWord = () => {} } = {}){
  const go = () => here() && !waiting();
  await V.say(V.letterClip(ch)); if(!go()) return;
  await V.say(V.soundClip(ch)); if(!go() || !word) return;
  svg.classList.add("dressed"); onWord();
  const t = performance.now();
  await V.say(V.wordClip(wordFor(ch)));
  while(go() && performance.now() - t < HOLD) await V.wait(80);
  svg.classList.remove("dressed");
}
