// Map a cue ID to a local recording URL when its pronunciation has been reviewed.
export const recordings = Object.freeze({});

export const cue = {
  instruction: (route) => `instructions.${route}`,
  letter: (letter) => `phonics.letter.${letter.toLowerCase()}`,
  phonic: (letter) => `phonics.sound.${letter.toLowerCase()}`,
  number: (number) => `counting.number.${number}`,
  word: (word) => `reading.word.${word.toLowerCase()}`
};
