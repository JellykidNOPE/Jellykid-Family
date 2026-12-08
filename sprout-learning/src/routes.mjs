import { mountMath } from './activities/math.mjs';
import { mountCounting } from './activities/counting.mjs';
import { mountAlphabet } from './activities/alphabet.mjs';
import { mountWords } from './activities/words.mjs';
import { mountMatch } from './activities/match.mjs';

export const categories = {
  mathematics: { activities: ['addition', 'subtraction'], mount: mountMath },
  numbers: { activities: ['counting'], mount: mountCounting },
  phonics: { activities: ['alphabet'], mount: mountAlphabet },
  reading: { activities: ['words'], mount: mountWords },
  matching: { activities: ['letter-match', 'shapes', 'colors'], mount: mountMatch }
};

export const routes = {
  home: { title: 'Sprout Learning' },
  play: { title: 'Pick a Game', parent: 'home' },
  learn: { title: 'Choose a Lesson', parent: 'home' },
  'math-menu': { title: 'Math', parent: 'learn' },
  'letters-menu': { title: 'Phonics', parent: 'learn' },
  'reading-menu': { title: 'Reading', parent: 'learn' },
  'grown-ups': { title: 'Grown-Ups', parent: 'home' },
  rewards: { title: 'My Garden', parent: 'home' },
  settings: { title: 'Settings', parent: 'grown-ups' },
  addition: { title: 'Addition', parent: 'math-menu', theme: 'math', prompt: 'Add the groups. Tap the answer.' },
  subtraction: { title: 'Subtraction', parent: 'math-menu', theme: 'math', prompt: 'Take away the second group. Tap what is left.' },
  counting: { title: 'Counting', parent: 'learn', theme: 'counting', prompt: 'Tap the friends to count them.' },
  alphabet: { title: 'Phonics Fun', parent: 'letters-menu', theme: 'phonics', prompt: 'Hear the letter. Trace it on the pad.' },
  'letter-match': { title: 'Phonics Fun', progressTitle: 'Letter Matching', parent: 'letters-menu', theme: 'phonics' },
  shapes: { title: 'Shapes', parent: 'learn', theme: 'shapes' },
  colors: { title: 'Colors', parent: 'learn', theme: 'colors' },
  words: { title: 'Word Builder', parent: 'reading-menu', theme: 'reading', prompt: 'Tap or drag each letter into its spot.' }
};
