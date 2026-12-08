import { bindChoices } from './answer-feedback.mjs';

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function shuffle(values) {
  const shuffled = [...values];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function answerOptions(answer, min, max) {
  const options = new Set([answer]);
  while (options.size < 4) {
    const nearby = Math.max(min, Math.min(max, answer + (randomInt(-3, 3) || 1)));
    options.add(nearby);
    if (options.size < 4) options.add(randomInt(min, max));
  }
  return shuffle(options);
}

export function restoreOptions(options, answer, min, max) {
  return Array.isArray(options) && options.length === 4 && new Set(options).size === 4
    && options.includes(answer) && options.every((value) => Number.isInteger(value) && value >= min && value <= max);
}

export function restoreCounted(indices, size) {
  return new Set(Array.isArray(indices) ? indices.filter((i) => Number.isInteger(i) && i >= 0 && i < size) : []);
}

export function spriteButton(mascot, style, label) {
  const button = document.createElement('button');
  const image = document.createElement('img');
  button.type = 'button';
  button.className = style;
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-pressed', 'false');
  image.src = mascot.image;
  image.alt = '';
  button.append(image);
  return button;
}

export function markCounted(button) {
  if (button.getAttribute('aria-pressed') === 'true') return false;
  button.classList.add('counted');
  button.setAttribute('aria-pressed', 'true');
  return true;
}

export function showAnswers(container, options, rejected, select) {
  bindChoices(container, options, {
    makeChoice(option) {
      const button = document.createElement('button');
      button.className = 'number-choice';
      button.type = 'button';
      button.textContent = option;
      return button;
    },
    rejected: (option) => rejected.has(option),
    select
  });
}
