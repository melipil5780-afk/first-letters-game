/* Wait for her fonts, so a letter is never drawn in the wrong shape first. */
export async function ready(){
  try {
    await Promise.all([document.fonts.load('800 100px "Baloo 2"'), document.fonts.ready]);
  } catch {}
}
