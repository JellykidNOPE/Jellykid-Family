const cachePrefix = `sprout-learning:${self.registration.scope}:`;
const cacheName = `${cachePrefix}v10`;
const stickers = [
  'berry', 'book', 'bug', 'cat', 'circle', 'dog', 'hat', 'home', 'learn', 'letter', 'logo',
  'lowercase-b', 'map', 'minus', 'number', 'plus', 'rainbow', 'seedling', 'settings', 'sprout',
  'square', 'star-sprout', 'sun', 'sunny', 'triangle', 'trophy'
];
const voice = Object.entries({
  'pip/navigation': ['welcome'],
  'pip/celebration': ['great-job', 'you-did-it', 'grow', 'round-complete'],
  'pip/encouragement': ['try-again', 'take-time'],
  'niki/instructions': ['alphabet', 'letter-match', 'words', 'shapes', 'colors'],
  'noah/instructions': ['counting', 'addition', 'subtraction']
}).flatMap(([folder, names]) => names.map((name) => `./assets/audio/voice/${folder}/${name}.mp3`));
const assets = [
  './index.html', './manifest.json', './src/styles.css', './src/app.mjs', './src/routes.mjs',
  './src/mascots.mjs', './src/progress.mjs', './src/audio.mjs', './src/audio-manifest.mjs', './src/garden.mjs',
  './src/activities/math.mjs', './src/activities/counting.mjs', './src/activities/numbers.mjs',
  './src/activities/alphabet.mjs', './src/activities/phonics.mjs', './src/activities/words.mjs',
  './src/activities/writing.mjs', './src/activities/match.mjs', './src/activities/answer-feedback.mjs',
  './assets/stickers/app-icon.png', './assets/icons/navigation.svg', './assets/illustrations/learning-meadow.png', './assets/illustrations/portrait-meadow.webp',
  './assets/fonts/Fredoka.ttf', './assets/fonts/OFL.txt',
  ...stickers.map((name) => `./assets/stickers/${name}.webp`), ...voice
];

async function cacheApp() {
  const cache = await caches.open(cacheName);
  await cache.addAll(assets);
}

async function restoreAppCache(response) {
  if (!response.ok) return;
  // Older same-origin workers may remove this app's cache during activation.
  const cache = await caches.open(cacheName);
  if (!(await cache.match('./index.html'))) await cacheApp();
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(cacheApp());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
    .map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

async function cachedAudioRange(request, response) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('range'));
  if (!match || (!match[1] && !match[2])) return response;
  const data = await response.arrayBuffer();
  const start = match[1] ? Number(match[1]) : Math.max(0, data.byteLength - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), data.byteLength - 1) : data.byteLength - 1;
  if (start > end || start >= data.byteLength) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${data.byteLength}` } });
  }
  return new Response(data.slice(start, end + 1), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${end}/${data.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Content-Type': 'audio/mpeg'
    }
  });
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  if (event.request.mode === 'navigate') {
    const network = fetch(event.request);
    event.waitUntil(network.then(restoreAppCache).catch(() => {}));
    event.respondWith(network.catch(async () => {
      const cache = await caches.open(cacheName);
      return await cache.match('./index.html') || Response.error();
    }));
    return;
  }
  event.respondWith(caches.open(cacheName).then(async (cache) => {
    const cached = await cache.match(event.request);
    if (!cached) return fetch(event.request);
    if (event.request.url.endsWith('.mp3') && event.request.headers.has('range')) return cachedAudioRange(event.request, cached);
    return cached;
  }));
});
