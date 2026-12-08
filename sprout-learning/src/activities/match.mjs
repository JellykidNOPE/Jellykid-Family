import { shuffle } from './numbers.mjs';
import { addPhonicsControl, sayPhonics } from './phonics.mjs';
import { bindChoices, createAnswerTransition, rejectChoice, restoreRejected } from './answer-feedback.mjs';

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
  const transition = createAnswerTransition(panel);
  let target;
  const playSound = () => sayPhonics(audio, target.id, { element: question });

  function render(saved) {
    const options = topic.options;
    const restored = options.find((item) => item.id === saved?.target);
    const candidates = options.filter((item) => item !== target);
    target = !saved?.completed && restored ? restored : shuffle(candidates.filter((item) => item !== restored))[0];
    const stored = Array.isArray(saved?.choices) ? saved.choices.map((key) => options.find((item) => item.id === key)) : [];
    const valid = stored.length === 3 && stored.includes(target) && stored.every(Boolean) && new Set(stored).size === 3;
    const order = valid && !saved?.completed ? stored : choiceOrder(options, target);
    const keys = order.map((item) => item.id);
    const rejected = restoreRejected(valid && !saved?.completed && saved.rejected, keys, target.id);
    const checkpoint = () => saveLesson(id, { target: target.id, choices: keys, rejected: [...rejected], completed: transition.active });
    checkpoint();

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
      addPhonicsControl(question, audio, target.id, question);
    } else {
      question.textContent = topic.prompt(target);
    }

    bindChoices(choices, order, {
      makeChoice,
      rejected: (item) => rejected.has(item.id),
      select(item, button) {
        if (item !== target) {
          rejectChoice(button, true);
          rejected.add(item.id);
          checkpoint();
          feedback('Almost! Try another one.', 'try-again');
          return;
        }
        transition.accept(button, () => {
          checkpoint();
          win(id, topic.success);
        }, (focus) => {
          render();
          if (focus) question.focus({ preventScroll: true });
        });
      }
    });
  }

  const saved = loadLesson(id);
  render(saved ?? (id === 'letter-match' ? { target: 'B', choices: shuffle(['B', 'M', 'S']) } : undefined));
  return {
    leave: transition.leave,
    enter: () => feedback(id === 'letter-match' ? topic.prompt(target) : 'Tap your answer.'),
    instruction: () => topic.prompt(target),
    entryQuestion: () => id === 'letter-match' ? undefined : topic.prompt(target),
    replay: id === 'letter-match' ? playSound : undefined
  };
}
