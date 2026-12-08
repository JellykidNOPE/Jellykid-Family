import { mascots } from '../mascots.mjs';
import { randomInt, shuffle, answerOptions, spriteButton, markCounted, showAnswers, restoreOptions, restoreCounted } from './numbers.mjs';
import { createAnswerTransition, rejectChoice, restoreRejected } from './answer-feedback.mjs';

export function createFriendMix() {
  const target = mascots[randomInt(0, mascots.length - 1)];
  const count = randomInt(2, 5);
  const size = randomInt(Math.max(count + 3, 7), 10);
  const others = mascots.filter((mascot) => mascot !== target);
  const friends = [
    ...Array(count).fill(target),
    ...Array.from({ length: size - count }, (_, index) => index < others.length ? others[index] : others[randomInt(0, others.length - 1)])
  ];
  return { target, count, friends: shuffle(friends) };
}

export function mountCounting(id, panel, { audio, feedback, win, loadLesson, saveLesson }) {
  const simple = panel.querySelector('.counting-dots');
  const answers = panel.querySelector('.answer-grid');
  const mix = panel.querySelector('.mixed-counting');
  const board = panel.querySelector('.mixed-counting-board');
  const question = panel.querySelector('#mixedCountingQuestion');
  const heading = panel.querySelector('#counting-practice-title');
  const progress = panel.querySelector('#mixedCountingProgress');
  const transition = createAnswerTransition(panel);
  const newMix = panel.querySelector('[data-new-count-mix]');

  function next(mode = Math.random() > 0.5 ? 'mixed' : 'simple', saved) {
    newMix.disabled = false;
    simple.hidden = answers.hidden = mode !== 'simple';
    mix.hidden = mode !== 'mixed';
    heading.closest('.learning-card-head').hidden = mode !== 'simple';
    if (mode === 'mixed') showMix(saved);
    else showSimple(saved);
  }

  function finish(button, message, checkpoint) {
    transition.accept(button, () => {
      checkpoint();
      win(id, message);
    }, (focus) => {
      next();
      if (focus) (mix.hidden ? heading : question).focus({ preventScroll: true });
    });
  }

  function showSimple(saved) {
    const restored = Number.isInteger(saved?.answer) && saved.answer >= 1 && saved.answer <= 10
      && restoreOptions(saved.options, saved.answer, 1, 12);
    const answer = restored ? saved.answer : randomInt(1, 10);
    const options = restored ? saved.options : answerOptions(answer, 1, 12);
    const counted = restoreCounted(restored && saved.counted, answer);
    const rejected = restoreRejected(restored && saved.rejected, options, answer);
    const checkpoint = () => saveLesson(id, {
      mode: 'simple', answer, options, counted: [...counted], rejected: [...rejected], completed: transition.active
    });
    simple.replaceChildren(...Array.from({ length: answer }, (_, i) => {
      const mascot = mascots[i % mascots.length];
      const button = spriteButton(mascot, 'count-sprout', `Count ${mascot.name} in spot ${i + 1}`);
      if (counted.has(i)) markCounted(button);
      button.addEventListener('click', () => {
        if (button.disabled || !markCounted(button)) return;
        counted.add(i);
        audio.count(counted.size, button);
        checkpoint();
      });
      return button;
    }));
    showAnswers(answers, options, rejected, (value, button) => {
      if (value === answer) finish(button, 'Great counting!', checkpoint);
      else {
        rejectChoice(button, true);
        rejected.add(value);
        checkpoint();
        feedback('Almost. Count the friends and try again.', 'try-again');
      }
    });
    checkpoint();
  }

  function showMix(saved) {
    const previousTarget = mascots.find((mascot) => mascot.name === saved?.target);
    const previousFriends = Array.isArray(saved?.friends) && saved.friends.length >= 7 && saved.friends.length <= 10
      ? saved.friends.map((name) => mascots.find((mascot) => mascot.name === name)) : [];
    const previousCount = previousFriends.filter((mascot) => mascot === previousTarget).length;
    const restored = previousTarget && previousFriends.every(Boolean) && previousCount >= 2 && previousCount <= 5;
    const { target, count, friends } = restored
      ? { target: previousTarget, count: previousCount, friends: previousFriends } : createFriendMix();
    const counted = restoreCounted(restored && saved.counted, friends.length);
    const removed = restoreCounted(restored && saved.removed, friends.length);
    let found = friends.filter((mascot, index) => mascot === target && counted.has(index)).length;
    if (found === count) { counted.clear(); found = 0; }
    const checkpoint = () => saveLesson(id, {
      mode: 'mixed', target: target.name, friends: friends.map((mascot) => mascot.name), counted: [...counted],
      removed: [...removed], completed: transition.active
    });
    question.innerHTML = `How many ${target.name} <img src="${target.image}" alt=""> friends do we see?`;
    progress.textContent = `${found} of ${count} ${target.name} found`;
    board.replaceChildren(...friends.map((mascot, index) => {
      const button = spriteButton(mascot, 'mix-sprout', `${mascot.name} in spot ${index + 1}`);
      if (mascot !== target && removed.has(index)) rejectChoice(button);
      if (mascot === target && counted.has(index)) markCounted(button);
      button.addEventListener('click', () => {
        if (button.disabled || transition.active) return;
        if (mascot !== target) {
          rejectChoice(button, true);
          removed.add(index);
          checkpoint();
          question.focus({ preventScroll: true });
          feedback(`Keep looking for ${target.name}.`, 'try-again');
          return;
        }
        if (!markCounted(button)) return;
        counted.add(index);
        audio.count(++found, button);
        progress.textContent = `${found} of ${count} ${target.name} found`;
        if (found === count) finish(button, `You found all the ${target.name} friends!`, checkpoint);
        else checkpoint();
      });
      return button;
    }));
    checkpoint();
  }

  newMix.addEventListener('click', () => {
    if (transition.active) return;
    audio.stopVoice();
    next('mixed');
    feedback('Tap only the friend shown in the question.');
  });
  const previous = loadLesson(id);
  const saved = previous?.completed ? undefined : previous;
  next(['simple', 'mixed'].includes(saved?.mode) ? saved.mode : undefined, saved);
  return {
    leave: transition.leave,
    instruction: () => mix.hidden ? heading.textContent : question.textContent,
    entryQuestion: () => mix.hidden ? undefined : question.textContent
  };
}
