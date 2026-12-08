const root = './assets/audio/voice';

export const recordings = Object.freeze({
  'navigation.welcome': `${root}/pip/navigation/welcome.mp3`,
  'celebration.great_job': `${root}/pip/celebration/great-job.mp3`,
  'celebration.you_did_it': `${root}/pip/celebration/you-did-it.mp3`,
  'celebration.grow': `${root}/pip/celebration/grow.mp3`,
  'celebration.round_complete': `${root}/pip/celebration/round-complete.mp3`,
  'encouragement.try_again': `${root}/pip/encouragement/try-again.mp3`,
  'encouragement.take_time': `${root}/pip/encouragement/take-time.mp3`,
  'instructions.alphabet': `${root}/niki/instructions/alphabet.mp3`,
  'instructions.letter-match': `${root}/niki/instructions/letter-match.mp3`,
  'instructions.words': `${root}/niki/instructions/words.mp3`,
  'instructions.shapes': `${root}/niki/instructions/shapes.mp3`,
  'instructions.colors': `${root}/niki/instructions/colors.mp3`,
  'instructions.counting': `${root}/noah/instructions/counting.mp3`,
  'instructions.addition': `${root}/noah/instructions/addition.mp3`,
  'instructions.subtraction': `${root}/noah/instructions/subtraction.mp3`
});

export const celebrations = ['celebration.great_job', 'celebration.you_did_it', 'celebration.grow'];

export const cue = {
  instruction: (route) => `instructions.${route}`,
  question: (route) => `question.${route}`,
  letter: (letter) => `phonics.letter.${letter.toLowerCase()}`,
  phonic: (letter) => `phonics.sound.${letter.toLowerCase()}`,
  number: (number) => `counting.number.${number}`,
  word: (word) => `reading.word.${word.toLowerCase()}`
};
