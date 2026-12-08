import { addPhonicsControl, alphabet, sayLetter, sayPhonics } from './phonics.mjs';
import { mountWriting } from './writing.mjs';

export function mountAlphabet(id, panel, { audio, feedback, win, loadLesson, saveLesson }) {
  const upper = panel.querySelector('.letter-upper');
  const lower = panel.querySelector('.letter-lower');
  const saved = loadLesson(id);
  let index = Number.isInteger(saved) && saved >= 0 && saved < alphabet.length ? saved : 0;
  const letter = () => alphabet[index];

  function update() {
    upper.textContent = letter();
    lower.textContent = letter().toLowerCase();
    for (const glyph of [upper, lower]) {
      const oldButton = glyph.closest('button');
      const button = oldButton ?? document.createElement('button');
      if (!oldButton) glyph.before(button);
      button.replaceChildren(glyph);
      addPhonicsControl(glyph, audio, letter(), button);
    }
    saveLesson(id, index);
  }

  const pad = mountWriting(panel, {
    prompt: () => `${letter()} ${letter().toLowerCase()}`,
    onCheck: () => feedback('Check the writing, then choose Correct or Try again.'),
    onIncorrect: () => feedback('Good try. Clear the pad and give it another go.', 'try-again'),
    onCorrect() {
      audio.stopVoice();
      win(id, `Nice writing! You practiced ${letter()}.`);
      index = (index + 1) % alphabet.length;
      update();
    }
  });
  panel.querySelector('[data-say-letter]').addEventListener('click', () => {
    sayLetter(audio, letter());
    feedback(`Sprout says ${letter()}.`, 'hype');
  });
  panel.querySelector('[data-say-phonics]').addEventListener('click', () => {
    sayPhonics(audio, letter(), { element: upper.closest('.letter-hero') });
    feedback(`Listen to the sound for ${letter()}.`, 'hype');
  });
  panel.querySelector('[data-new-letter]').addEventListener('click', () => {
    audio.stopVoice();
    index = (index + 1) % alphabet.length;
    update();
    pad.clear();
    feedback(`Try writing ${letter()} and ${letter().toLowerCase()}.`);
  });
  update();
  return pad;
}
