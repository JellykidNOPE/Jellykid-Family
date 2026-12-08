import { shuffle } from './numbers.mjs';
import { addPhonicsControl, addSpeakerIcon, sayPhonics } from './phonics.mjs';
import { wiggle } from './answer-feedback.mjs';
import { mountWriting } from './writing.mjs';
import { cue } from '../audio-manifest.mjs';

export const words = ['CAT', 'SUN', 'BUG', 'HAT', 'DOG', 'MAP'];
const tileType = 'text/x-sprout-learning-letter';

export function mountWords(id, panel, { audio, feedback, win, loadLesson, saveLesson }) {
  const picture = panel.querySelector('#wordPicture');
  const slots = panel.querySelector('#wordSlots');
  const bank = panel.querySelector('#wordLetterBank');
  const writingPrompt = panel.querySelector('#wordWritingPrompt');
  const newWord = panel.querySelector('[data-new-word]');
  const saved = loadLesson(id);
  let index = Number.isInteger(saved?.index) && saved.index >= 0 && saved.index < words.length ? saved.index : 0;
  let selected;
  let dragging;
  const word = () => words[index];
  const pad = mountWriting(panel, {
    prompt: word,
    onCheck: () => feedback('Check the word writing, then choose Correct or Try again.'),
    onIncorrect: () => feedback('Good try. Clear the pad and give it another go.', 'try-again'),
    onCorrect: () => win(id, `Nice writing! You practiced ${word()}.`)
  });

  function select(tile) {
    selected?.classList.remove('selected');
    selected?.setAttribute('aria-pressed', 'false');
    selected = tile;
    if (!tile) return;
    tile.classList.add('selected');
    tile.setAttribute('aria-pressed', 'true');
    sayPhonics(audio, tile.textContent, { element: tile, enqueue: true });
  }

  function place(tile, slot) {
    if (!tile || !bank.contains(tile) || slot.classList.contains('filled')) return;
    const letter = tile.textContent;
    if (letter !== slot.dataset.letter) {
      wiggle(slot);
      wiggle(tile);
      feedback('That letter wants a different spot. Try again.', 'try-again');
      tile.focus({ preventScroll: true });
      return;
    }
    fill(slot, letter);
    tile.remove();
    select();
    checkpoint();
    if (bank.childElementCount) {
      feedback('Nice match. Keep building the word.', 'hype');
      bank.firstElementChild.focus({ preventScroll: true });
      return;
    }
    audio.say(cue.word(word()), word().toLowerCase(), { pitch: 1.42, rate: 0.86, enqueue: true });
    win(id, `You built ${word()}!`);
    newWord.focus({ preventScroll: true });
  }

  function fill(slot, letter) {
    slot.querySelector('.slot-letter').textContent = letter;
    slot.classList.add('filled');
    slot.setAttribute('aria-label', `${slot.getAttribute('aria-label')}, filled. Hear the sound`);
  }

  function checkpoint() {
    saveLesson(id, {
      index,
      filled: [...slots.children].map((slot) => slot.classList.contains('filled')),
      tiles: [...bank.children].map((tile) => tile.textContent)
    });
  }

  function renderWord(restored) {
    const letters = [...word()];
    const label = word()[0] + word().slice(1).toLowerCase();
    picture.innerHTML = `<img src="./assets/stickers/${word().toLowerCase()}.webp" alt=""><strong>${label}</strong>`;
    writingPrompt.replaceChildren(...letters.map((letter) => {
      const glyph = document.createElement('span');
      glyph.textContent = letter;
      return addPhonicsControl(glyph, audio, letter);
    }));
    slots.innerHTML = letters.map((letter, i) => `<button type="button" class="word-slot" data-letter="${letter}" aria-label="Letter spot ${i + 1}, ${letter}"><span class="slot-guide" aria-hidden="true">${letter}</span><span class="slot-letter" aria-hidden="true"></span></button>`).join('');
    for (const slot of slots.children) addSpeakerIcon(slot);
    const tiles = shuffle(letters);
    if (tiles.join('') === word()) [tiles[0], tiles[1]] = [tiles[1], tiles[0]];
    const filled = restored?.filled;
    const remaining = restored?.tiles;
    const valid = Array.isArray(filled) && filled.length === letters.length && filled.every((item) => typeof item === 'boolean')
      && Array.isArray(remaining) && remaining.every((item) => typeof item === 'string' && item.length === 1)
      && [...remaining].sort().join('') === letters.filter((_, i) => !filled[i]).sort().join('');
    if (valid) filled.forEach((placed, i) => { if (placed) fill(slots.children[i], letters[i]); });
    bank.innerHTML = (valid ? remaining : tiles).map((letter, i) => `<button type="button" class="word-letter" data-tile="${i}" draggable="true" aria-label="Letter ${letter}" aria-pressed="false">${letter}</button>`).join('');
    for (const tile of bank.children) addSpeakerIcon(tile);
    checkpoint();
  }

  bank.addEventListener('click', (event) => {
    const tile = event.target.closest('.word-letter');
    if (tile) select(tile);
  });
  bank.addEventListener('dragstart', (event) => {
    const tile = event.target.closest('.word-letter');
    if (!tile) return;
    dragging = tile;
    event.dataTransfer.setData(tileType, tile.dataset.tile);
    event.dataTransfer.effectAllowed = 'move';
    select(tile);
  });
  bank.addEventListener('dragend', () => { dragging = undefined; });
  slots.addEventListener('dragover', (event) => {
    if (!dragging || !event.target.closest('.word-slot:not(.filled)')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  });
  slots.addEventListener('drop', (event) => {
    const slot = event.target.closest('.word-slot:not(.filled)');
    if (!slot || !dragging || event.dataTransfer.getData(tileType) !== dragging.dataset.tile) return;
    event.preventDefault();
    place(dragging, slot);
    dragging = undefined;
  });
  slots.addEventListener('click', (event) => {
    const slot = event.target.closest('.word-slot');
    if (!slot) return;
    if (selected && !slot.classList.contains('filled')) place(selected, slot);
    else sayPhonics(audio, slot.dataset.letter, { element: slot });
  });
  newWord.addEventListener('click', () => {
    audio.stopVoice();
    index = (index + 1) % words.length;
    select();
    dragging = undefined;
    renderWord();
    pad.clear();
    feedback(`New word: ${word()}. Match the letters to the spots.`);
  });
  renderWord(saved);
  return pad;
}
