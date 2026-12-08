export const sprout = { name: 'Sprout', image: './assets/stickers/sprout.webp' };
export const sunny = { name: 'Sunny', image: './assets/stickers/sunny.webp' };
export const berry = { name: 'Berry', image: './assets/stickers/berry.webp' };
export const mascots = [sprout, sunny, berry];

export function setMascotMood(coach, mood, correct = false) {
  // Reset the motion so successive answers each get a reaction.
  delete coach.dataset.mood;
  void coach.offsetWidth;
  coach.dataset.mood = mood;
  coach.toggleAttribute('data-correct', correct);
}
