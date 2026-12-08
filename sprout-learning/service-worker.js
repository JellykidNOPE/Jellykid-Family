const cachePrefix = `sprout-learning:${self.registration.scope}:`;
const cacheName = `${cachePrefix}v8`;
const stickers = [
  'berry', 'book', 'bug', 'cat', 'circle', 'dog', 'hat', 'home', 'learn', 'letter', 'logo',
  'lowercase-b', 'map', 'minus', 'number', 'plus', 'rainbow', 'seedling', 'settings', 'sprout',
  'square', 'star-sprout', 'sun', 'sunny', 'triangle', 'trophy'
];
const assets = [
  './index.html', './manifest.json', './src/styles.css', './src/app.mjs', './src/routes.mjs',
  './src/mascots.mjs', './src/progress.mjs', './src/audio.mjs', './src/audio-manifest.mjs', './src/garden.mjs',
  './src/activities/math.mjs', './src/activities/counting.mjs', './src/activities/numbers.mjs',
  './src/activities/alphabet.mjs', './src/activities/phonics.mjs', './src/activities/words.mjs',
  './src/activities/writing.mjs', './src/activities/match.mjs',
  './assets/stickers/app-icon.png', './assets/icons/navigation.svg', './assets/illustrations/learning-meadow.png', './assets/illustrations/portrait-meadow.webp',
  './assets/fonts/Fredoka.ttf', './assets/fonts/OFL.txt',
  ...stickers.map((name) => `./assets/stickers/${name}.webp`)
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
  event.respondWith(caches.open(cacheName).then(async (cache) => await cache.match(event.request) || fetch(event.request)));
});
