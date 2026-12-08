import { createAudio } from './audio.mjs';
import { celebrations, cue } from './audio-manifest.mjs';
import { createProgress } from './progress.mjs';
import { routes, categories } from './routes.mjs';
import { setMascotMood } from './mascots.mjs';
import { renderGarden } from './garden.mjs';

const screenTitle = document.querySelector('#screenTitle');
const screenBar = document.querySelector('#screenBar');
const back = document.querySelector('#back');
const hearAgain = document.querySelector('#hearAgain');
const replayBottom = document.querySelector('#replayBottom');
const speaker = hearAgain.querySelector('use');
const coach = document.querySelector('.coach');
const message = document.querySelector('#coachMessage');
const notice = document.querySelector('#audioNotice');
const stage = document.querySelector('#gameStage');
const panels = new Map([...document.querySelectorAll('[data-screen]')].map((panel) => [panel.dataset.screen, panel]));
const progress = createProgress();
const audio = createAudio({ settings: progress.settings, onUnavailable: () => {
  notice.textContent = 'Voice is unavailable on this device.';
}});
const activities = new Map();
let current;
let playEntry;
let settingsReturn;
let attempts = 0;
let reaction = 0;
let heardWelcome = false;
let lastCelebration;
const lastResponse = { celebration: -Infinity, encouragement: -Infinity };

function coachFeedback(text, mood, correct = false) {
  reaction += 1;
  message.textContent = text;
  setMascotMood(coach, mood, correct);
}

function coachVoice(id, group, { milestone = false } = {}) {
  const now = performance.now();
  const interval = group === 'celebration' ? 5000 : 7000;
  if (!milestone && now - lastResponse[group] < interval) return false;
  const revision = reaction;
  const { mood } = coach.dataset;
  const correct = coach.hasAttribute('data-correct');
  if (milestone) audio.clearResponse();
  const accepted = audio.say(id, '', {
    enqueue: true,
    remember: false,
    background: group,
    onStart() {
      if (reaction === revision) setMascotMood(coach, mood, correct);
    }
  });
  if (accepted) lastResponse[group] = now;
  return accepted;
}

function celebrateWithVoice(roundComplete) {
  audio.clearResponse('encouragement');
  if (roundComplete) {
    coachVoice('celebration.round_complete', 'celebration', { milestone: true });
    return;
  }
  const choices = celebrations.filter((id) => id !== lastCelebration);
  const selected = choices[Math.floor(Math.random() * choices.length)];
  if (coachVoice(selected, 'celebration')) lastCelebration = selected;
}

function speakIntroduction(route) {
  const activity = activities.get(route);
  if (!activity) {
    if (!heardWelcome && ['home', 'play', 'learn'].includes(route)) {
      audio.say('navigation.welcome', '', { automatic: true, remember: false, onStart: () => { heardWelcome = true; } });
    }
    return;
  }
  audio.say(cue.instruction(route), routes[route].prompt || '', { automatic: true, remember: false });
  const question = activity.entryQuestion?.();
  if (question) audio.say(cue.question(route), question, { automatic: true, enqueue: true, remember: false });
}

function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const confetti = document.querySelector('#confetti');
  const colors = ['--blue', '--coral', '--yellow', '--green', '--purple'];
  const pieces = Array.from({ length: 30 }, (_, index) => {
    const piece = document.createElement('i');
    piece.style.setProperty('--x', `${Math.random() * 100}%`);
    piece.style.setProperty('--delay', `${Math.random() * 0.45}s`);
    piece.style.setProperty('--color', `var(${colors[index % colors.length]})`);
    return piece;
  });
  confetti.replaceChildren(...pieces);
  setTimeout(() => pieces.forEach((piece) => piece.remove()), 1800);
}

const activityContext = {
  audio,
  loadLesson: progress.loadLesson,
  saveLesson: progress.saveLesson,
  feedback(text, mood = 'ready') {
    renderGarden(progress);
    if (mood === 'try-again') {
      attempts += 1;
      coachFeedback(text, attempts > 1 ? 'curious' : 'encouraging');
      audio.effect('encourage');
      coachVoice(attempts > 1 ? 'encouragement.take_time' : 'encouragement.try_again', 'encouragement');
    } else {
      coachFeedback(text, mood === 'hype' ? 'happy' : 'thinking');
    }
  },
  win(activity, text) {
    const { roundComplete } = progress.record(activity);
    attempts = 0;
    renderGarden(progress, roundComplete);
    coachFeedback(roundComplete ? `${text} You finished a round!` : text,
      roundComplete ? 'celebrating' : 'excited', true);
    audio.effect('complete');
    celebrateWithVoice(roundComplete);
    if (roundComplete) celebrate();
  }
};

for (const category of Object.values(categories)) {
  for (const activity of category.activities) {
    activities.set(activity, category.mount(activity, panels.get(activity), activityContext));
  }
}

function renderGrownUpProgress() {
  const list = document.querySelector('#activityProgress');
  list.replaceChildren(...[...activities.keys()].flatMap((id) => {
    const term = document.createElement('dt');
    const value = document.createElement('dd');
    term.textContent = routes[id].progressTitle || routes[id].title;
    value.textContent = progress.totalFor(id);
    return [term, value];
  }));
}

function syncAudioSettings() {
  const muted = !progress.settings.voice || progress.settings.volume === 0;
  hearAgain.toggleAttribute('data-muted', muted);
  hearAgain.setAttribute('aria-label', muted ? 'Voice muted. Open sound settings' : 'Hear again');
  speaker.setAttribute('href', `./assets/icons/navigation.svg#${muted ? 'muted' : 'speaker'}`);
  replayBottom.querySelector('use').setAttribute('href', speaker.getAttribute('href'));
  replayBottom.querySelector('span').textContent = muted ? 'Sound Settings' : 'Hear Again';
  const volume = Math.round(progress.settings.volume * 100);
  document.querySelector('#volumeValue').textContent = `${volume}%`;
}

function showRoute({ focus = true } = {}) {
  const hash = location.hash.slice(1);
  const next = Object.hasOwn(routes, hash) ? hash : 'home';
  if (hash !== next) history.replaceState(null, '', '#home');
  if (current === next) return;
  if (next !== 'settings') settingsReturn = undefined;
  if (current === 'play' && activities.has(next)) playEntry = next;
  else if (!activities.has(next) && next !== 'settings') playEntry = undefined;
  activities.get(current)?.leave?.();
  audio.stopVoice();
  notice.textContent = '';
  attempts = 0;
  current = next;
  const route = routes[next];
  const practicing = activities.has(next);
  const nav = practicing || ['letters-menu', 'math-menu', 'reading-menu', 'play'].includes(next) ? 'learn'
    : next === 'grown-ups' ? 'settings' : next;
  document.body.dataset.route = next;
  document.body.toggleAttribute('data-practicing', practicing);
  screenBar.classList.toggle('scene-heading', next === 'learn');
  for (const [id, panel] of panels) panel.hidden = id !== next;
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === nav) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  screenBar.hidden = next === 'home';
  screenTitle.textContent = route.title;
  document.title = next === 'home' ? route.title : `${route.title} | Sprout Learning`;
  const parent = next === 'settings' && settingsReturn ? settingsReturn : route.parent;
  back.href = `#${practicing && playEntry === next ? 'play' : parent || 'home'}`;
  stage.hidden = hearAgain.hidden = document.querySelector('#gameProgress').hidden = !practicing;
  stage.dataset.theme = route.theme || '';
  coachFeedback(route.prompt || '', practicing ? 'waving' : 'idle');
  renderGarden(progress);
  if (next === 'grown-ups') renderGrownUpProgress();
  activities.get(next)?.enter?.();
  speakIntroduction(next);
  if (focus) {
    (next === 'home' ? panels.get('home').querySelector('h1') : screenTitle).focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

for (const setting of document.querySelectorAll('[data-setting]')) {
  const key = setting.dataset.setting;
  const slider = setting.type === 'range';
  if (slider) setting.value = Math.round(progress.settings[key] * 100);
  else setting.checked = progress.settings[key];
  setting.addEventListener(slider ? 'input' : 'change', () => {
    progress.setSetting(key, slider ? setting.valueAsNumber / 100 : setting.checked);
    audio.applySettings();
    syncAudioSettings();
    notice.textContent = '';
  });
}

function replayPrompt() {
  if (hearAgain.hasAttribute('data-muted')) {
    settingsReturn = current;
    location.hash = 'settings';
    return;
  }
  const activity = activities.get(current);
  notice.textContent = '';
  if (activity?.replay) {
    activity.replay();
    return;
  }
  if (current === 'alphabet' && audio.replay()) return;
  const question = activity?.instruction?.();
  audio.say(question ? cue.question(current) : cue.instruction(current), question || routes[current].prompt,
    { remember: false });
}
hearAgain.addEventListener('click', replayPrompt);
replayBottom.addEventListener('click', replayPrompt);

let hoveredButton;
document.addEventListener('pointerover', (event) => {
  if (event.pointerType !== 'mouse') return;
  const button = event.target.closest('button:not(:disabled), a[href]');
  if (!button || button === hoveredButton) return;
  hoveredButton = button;
  audio.effect('hover');
});
document.addEventListener('pointerout', (event) => {
  if (hoveredButton && !hoveredButton.contains(event.relatedTarget)) hoveredButton = null;
});
document.addEventListener('click', (event) => {
  const control = event.target.closest('button:not(:disabled), a[href^="#"]');
  if (control && !control.closest('.game-content') && control !== hearAgain) {
    audio.effect(control.matches('a') ? 'switch' : 'tap');
  }
}, true);

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (Object.hasOwn(routes, link.hash.slice(1)) && location.hash !== link.hash) {
    event.preventDefault();
    // Keep narration in the click gesture for browsers that restrict autoplay.
    history.pushState(null, '', link.hash);
    showRoute();
  }
});

window.addEventListener('hashchange', () => showRoute());
syncAudioSettings();
showRoute({ focus: false });
