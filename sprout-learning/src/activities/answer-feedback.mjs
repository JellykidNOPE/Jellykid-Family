export function showAnswerState(button, state) {
  button.dataset.answerState = state;
  const label = button.getAttribute('aria-label') ?? button.textContent.trim();
  button.setAttribute('aria-label', `${label}, ${state === 'incorrect' ? 'incorrect' : 'correct'}`);
}

export function rejectChoice(button, animate = false) {
  const hadKeyboardFocus = button.matches(':focus-visible');
  showAnswerState(button, 'incorrect');
  button.disabled = true;
  if (animate) wiggle(button);
  if (hadKeyboardFocus) {
    const available = button.parentElement?.querySelector('button:enabled');
    available?.focus({ preventScroll: true });
  }
}

export function wiggle(element) {
  element.classList.remove('answer-wiggle');
  void element.offsetWidth;
  element.classList.add('answer-wiggle');
}

export function restoreRejected(saved, options, answer) {
  return new Set(Array.isArray(saved) ? saved.filter((value) => value !== answer && options.includes(value)) : []);
}

export function bindChoices(container, options, { makeChoice, rejected, select }) {
  container.replaceChildren(...options.map((option) => {
    const button = makeChoice(option);
    if (rejected(option)) rejectChoice(button);
    button.addEventListener('click', () => {
      if (!button.disabled) select(option, button);
    });
    return button;
  }));
}

export function createAnswerTransition(panel) {
  let pending;

  function advance(focus) {
    if (!pending) return;
    clearTimeout(pending.timer);
    const { next } = pending;
    pending = undefined;
    delete panel.dataset.transitioning;
    next(focus);
  }

  return {
    get active() { return Boolean(pending); },
    accept(button, award, next) {
      if (pending) return;
      showAnswerState(button, 'correct');
      panel.dataset.transitioning = '';
      for (const control of panel.querySelectorAll('[data-question-control], .number-choice, .match-choice, .mix-sprout, .count-sprout, .sprout-count-button')) {
        control.disabled = true;
      }
      pending = { next, timer: setTimeout(() => advance(!panel.hidden), 550) };
      award();
    },
    leave() { advance(false); }
  };
}
