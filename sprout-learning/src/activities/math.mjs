import { mascots } from '../mascots.mjs';
import { randomInt, answerOptions, spriteButton, markCounted, showAnswers, restoreOptions, restoreCounted } from './numbers.mjs';
import { createAnswerTransition, rejectChoice, restoreRejected } from './answer-feedback.mjs';

export function createMathProblem(kind) {
  const subtract = kind === 'subtraction';
  const left = randomInt(1, subtract ? 10 : 9);
  const right = randomInt(1, subtract ? left : 10 - left);
  const answer = subtract ? left - right : left + right;
  return { left, right, answer, operator: subtract ? '-' : '+', options: answerOptions(answer, 0, 10) };
}

function restoreProblem(saved, kind) {
  const subtract = kind === 'subtraction';
  const { left, right, options } = saved ?? {};
  if (saved?.completed || !Number.isInteger(left) || !Number.isInteger(right) || left < 1 || left > 10 || right < 1 || right > 10) return;
  const answer = subtract ? left - right : left + right;
  if (answer < 0 || answer > 10 || !restoreOptions(options, answer, 0, 10)) return;
  return { left, right, answer, options, operator: subtract ? '-' : '+' };
}

export function mountMath(kind, panel, { audio, feedback, win, loadLesson, saveLesson }) {
  const equation = panel.querySelector('.problem-display');
  const visuals = panel.querySelector('.math-visuals');
  const answers = panel.querySelector('.answer-grid');
  const transition = createAnswerTransition(panel);
  let problem;
  let counted;
  let rejected;

  function checkpoint() {
    saveLesson(kind, { ...problem, counted: [...counted], rejected: [...rejected], completed: transition.active });
  }

  function group(amount, offset) {
    const group = document.createElement('div');
    group.className = 'sprout-count-group';
    group.innerHTML = `<span class="sprout-count-label">${amount}</span><div class="sprout-count-icons"></div>`;
    const icons = group.lastElementChild;
    for (let i = 0; i < amount; i += 1) {
      const button = spriteButton(mascots[(offset + i) % mascots.length], 'sprout-count-button', `Count helper ${offset + i + 1}`);
      if (counted.has(offset + i)) markCounted(button);
      button.addEventListener('click', () => {
        if (button.disabled || !markCounted(button)) return;
        counted.add(offset + i);
        audio.count(counted.size, button);
        checkpoint();
      });
      icons.append(button);
    }
    return group;
  }

  function nextProblem(saved) {
    const restored = restoreProblem(saved, kind);
    problem = restored || createMathProblem(kind);
    counted = restoreCounted(restored && saved.counted, problem.left + problem.right);
    rejected = restoreRejected(restored && saved.rejected, problem.options, problem.answer);
    equation.textContent = `${problem.left} ${problem.operator} ${problem.right} = ?`;
    const operator = document.createElement('span');
    operator.className = 'math-operator';
    operator.textContent = problem.operator;
    visuals.replaceChildren(group(problem.left, 0), operator, group(problem.right, problem.left));
    showAnswers(answers, problem.options, rejected, (option, button) => {
      if (option !== problem.answer) {
        rejectChoice(button, true);
        rejected.add(option);
        checkpoint();
        feedback('Good try. Pick another answer.', 'try-again');
        return;
      }
      transition.accept(button, () => {
        checkpoint();
        win(kind, kind === 'addition' ? 'Yes! You added the groups.' : 'Yes! You found what was left.');
      }, (focus) => {
        nextProblem();
        if (focus) equation.focus({ preventScroll: true });
      });
    });
    checkpoint();
  }

  nextProblem(loadLesson(kind));
  return {
    leave: transition.leave,
    instruction: () => `What is ${problem.left} ${problem.operator === '+' ? 'plus' : 'minus'} ${problem.right}?`
  };
}
