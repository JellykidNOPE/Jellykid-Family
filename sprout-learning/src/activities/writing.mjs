export function mountWriting(panel, { prompt, onCorrect, onIncorrect, onCheck }) {
  const canvas = panel.querySelector('.writing-pad');
  const review = panel.querySelector('.writing-check');
  const check = panel.querySelector('[data-check-writing], [data-check-word-writing]');
  const correct = review.querySelector('[data-writing-correct], [data-word-writing-correct]');
  const retry = review.querySelector('[data-writing-incorrect], [data-word-writing-incorrect]');
  const context = canvas.getContext('2d');
  let strokes = [];
  let active;

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height || !context) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.scale(ratio, ratio);
    context.strokeStyle = '#d1d7df';
    context.setLineDash([12, 12]);
    context.beginPath();
    for (const line of [0.32, 0.68]) {
      context.moveTo(16, height * line);
      context.lineTo(width - 16, height * line);
    }
    context.stroke();
    context.setLineDash([]);
    context.font = `900 ${Math.min(height * 0.58, 190)}px Inter, sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = 'rgba(31, 166, 160, 0.15)';
    context.fillText(prompt(), width / 2, height / 2 + 6, width - 24);
    for (const stroke of strokes) {
      stroke.forEach((point, i) => drawSegment(stroke[i - 1] || point, point));
    }
  }

  function drawSegment(from, to) {
    if (!context) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    context.strokeStyle = '#8f63d8';
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 10;
    context.beginPath();
    context.moveTo(from.x * width, from.y * height);
    context.lineTo(to.x * width + 0.01, to.y * height);
    context.stroke();
  }

  function addPoint(event) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const point = { x: (event.clientX - left) / width, y: (event.clientY - top) / height };
    const stroke = strokes.at(-1);
    drawSegment(stroke.at(-1) || point, point);
    stroke.push(point);
  }

  function closeReview() {
    review.hidden = true;
    check.setAttribute('aria-expanded', 'false');
  }

  function clear() {
    closeReview();
    strokes = [];
    active = undefined;
    check.disabled = true;
    draw();
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (active !== undefined || event.button !== 0) return;
    closeReview();
    active = event.pointerId;
    canvas.setPointerCapture(active);
    strokes.push([]);
    addPoint(event);
    check.disabled = false;
  });
  canvas.addEventListener('pointermove', (event) => { if (active === event.pointerId) addPoint(event); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (event) => { if (active === event.pointerId) active = undefined; });
  }
  panel.querySelector('[data-clear-writing]').addEventListener('click', clear);
  check.addEventListener('click', () => {
    if (!strokes.length) return;
    review.hidden = false;
    check.setAttribute('aria-expanded', 'true');
    onCheck();
    correct.focus();
  });
  correct.addEventListener('click', () => {
    if (review.hidden || !strokes.length) return;
    onCorrect();
    clear();
    canvas.focus();
  });
  retry.addEventListener('click', () => {
    closeReview();
    onIncorrect();
    check.focus();
  });
  new ResizeObserver(draw).observe(canvas);
  clear();
  return { clear, enter: draw, leave: closeReview };
}
