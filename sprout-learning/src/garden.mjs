export function renderRoundStars(container, inRound, roundSize) {
  const thresholds = [Math.ceil(roundSize / 3), Math.ceil(roundSize * 2 / 3), roundSize];
  const asset = container.closest('.rewards-strip, .garden-plot') ? 'star-sprout' : 'sunny';
  container.innerHTML = thresholds.map((threshold) => `<img src="./assets/stickers/${asset}.webp" class="${inRound >= threshold ? 'lit' : ''}" alt="">`).join('');
}

export function renderGarden(progress, celebrating = false) {
  const { total, rounds, inRound } = progress.summary();
  const roundText = `${inRound} of ${progress.roundSize} this round`;
  for (const stars of document.querySelectorAll('[data-stars]')) renderRoundStars(stars, celebrating ? progress.roundSize : inRound, progress.roundSize);
  document.querySelector('#practiceProgress').value = inRound;
  document.querySelector('#menuProgress').value = inRound;
  document.querySelector('#progressText').textContent = roundText;
  document.querySelector('#rewardProgress').value = inRound;
  document.querySelector('#rewardRound').textContent = roundText;
  document.querySelector('#rewardSummary').textContent = `${rounds} ${rounds === 1 ? 'round' : 'rounds'} completed`;
  document.querySelector('#grownSummary').textContent = `${total} correct across all activities. ${rounds} ${rounds === 1 ? 'round' : 'rounds'} completed.`;
}
