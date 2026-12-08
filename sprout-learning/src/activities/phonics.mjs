import { cue } from '../audio-manifest.mjs';

export const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const sounds = {
  A: 'ah', B: 'buh', C: 'kuh', D: 'duh', E: 'eh', F: 'fff', G: 'guh',
  H: 'huh', I: 'ih', J: 'juh', K: 'kuh', L: 'lll', M: 'mmm', N: 'nnn',
  O: 'oh', P: 'puh', Q: 'kwuh', R: 'rrr', S: 'sss', T: 'tuh', U: 'uh',
  V: 'vvv', W: 'wuh', X: 'ks', Y: 'yuh', Z: 'zzz'
};

export function sayLetter(audio, letter) {
  audio.say(cue.letter(letter), letter, { pitch: 1.55, rate: 0.86 });
}

export function sayPhonics(audio, letter, { element, enqueue = false } = {}) {
  audio.say(cue.phonic(letter), sounds[letter] || letter, {
    pitch: 1.6, rate: 0.82, enqueue,
    onStart: () => element?.classList.add('audio-highlight'),
    onEnd: () => element?.classList.remove('audio-highlight')
  });
}

export function addSpeakerIcon(button) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.classList.add('phonics-speaker');
  icon.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', './assets/icons/navigation.svg#speaker');
  icon.append(use);
  button.append(icon);
}

export function addPhonicsControl(element, audio, letter, button = document.createElement('button')) {
  button.type = 'button';
  button.classList.add('phonics-control');
  button.setAttribute('aria-label', `Hear the sound for ${letter}`);
  if (button !== element) button.append(element);
  addSpeakerIcon(button);
  button.onclick = () => sayPhonics(audio, letter, { element: button });
  button.ondragstart = (event) => event.preventDefault();
  return button;
}
