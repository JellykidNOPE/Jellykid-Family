import { shuffle } from './numbers.mjs';
import { sayPhonics } from './phonics.mjs';

const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const shapes = [
  { id: 'triangle', label: 'Triangle', image: 'triangle' },
  { id: 'circle', label: 'Circle', image: 'circle' },
  { id: 'square', label: 'Square', image: 'square' }
];
const colors = [
  { id: 'red', label: 'Red', color: '#ed3e4b' },
  { id: 'blue', label: 'Blue', color: '#1676d5' },
  { id: 'yellow', label: 'Yellow', color: '#ffd126' },
  { id: 'green', label: 'Green', color: '#68aa26' },
  { id: 'purple', label: 'Purple', color: '#8446c5' },
  { id: 'pink', label: 'Pink', color: '#f275a7' }
];

const topics = {
  'letter-match': {
    options: letters.map((letter) => ({ id: letter, label: letter })),
    prompt: (target) => `Tap the letter that matches ${target.label.toLowerCase()}.`,
    success: 'You matched the letter!'
  },
  shapes: { options: shapes, prompt: (target) => `Find the ${target.label.toLowerCase()}.`, success: 'You found the shape!' },
  colors: { options: colors, prompt: (target) => `Find the ${target.label.toLowerCase()} balloon.`, success: 'You found the color!' }
};

function choiceOrder(items, target) {
  return shuffle([target, ...shuffle(items.filter((item) => item !== target)).slice(0, 2)]);
}

function makeChoice(item) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'match-choice';
  button.setAttribute('aria-label', item.label);
  if (item.image) {
    const image = document.createElement('img');
    image.src = `./assets/stickers/${item.image}.webp`;
    image.alt = '';
    button.append(image);
  } else if (item.color) {
    const balloon = document.createElement('span');
    balloon.className = 'color-balloon';
    balloon.style.setProperty('--balloon', item.color);
    balloon.setAttribute('aria-hidden', 'true');
    button.append(balloon);
  } else {
    button.textContent = item.label;
  }
  return button;
}

export function mountMatch(id, panel, { audio, feedback, win, loadLesson, saveLesson }) {
  const topic = topics[id];
  const question = panel.querySelector('.match-question');
  const choices = panel.querySelector('.match-choices');
  let target;

  function render(saved) {
    const options = topic.options;
    const restored = options.find((item) => item.id === saved?.target);
    const candidates = options.filter((item) => item !== target);
    target = restored ?? shuffle(candidates)[0];
    const stored = Array.isArray(saved?.choices) ? saved.choices.map((key) => options.find((item) => item.id === key)) : [];
    const valid = stored.length === 3 && stored.includes(target) && stored.every(Boolean) && new Set(stored).size === 3;
    const order = valid ? stored : choiceOrder(options, target);
    saveLesson(id, { target: target.id, choices: order.map((item) => item.id) });

    question.replaceChildren();
    question.setAttribute('aria-label', topic.prompt(target));
    if (id === 'letter-match') {
      if (target.id === 'B') {
        const image = document.createElement('img');
        image.src = './assets/stickers/lowercase-b.webp';
        image.alt = 'b';
        question.append(image);
      } else {
        question.textContent = target.label.toLowerCase();
      }
    } else {
      question.textContent = topic.prompt(target);
    }

    choices.replaceChildren(...order.map((item) => {
      const button = makeChoice(item);
      button.addEventListener('click', () => {
        if (item !== target) {
          feedback('Almost! Try another one.', 'try-again');
          return;
        }
        audio.stopVoice();
        win(id, topic.success);
        render();
        question.focus({ preventScroll: true });
      });
      return button;
    }));
  }

  const saved = loadLesson(id);
  render(saved ?? (id === 'letter-match' ? { target: 'B', choices: shuffle(['B', 'M', 'S']) } : undefined));
  return {
    enter: () => feedback(id === 'letter-match' ? topic.prompt(target) : 'Tap your answer.'),
    instruction: () => topic.prompt(target),
    entryQuestion: () => id === 'letter-match' ? undefined : topic.prompt(target),
    replay: id === 'letter-match' ? () => sayPhonics(audio, target.id, { element: question }) : undefined
  };
}
