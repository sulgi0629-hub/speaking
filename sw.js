const CACHE = 'achim-english-v11';
const ASSETS = [
  './', './index.html', './css/style.css', './assets/icon.png',
  './data/sentences.js', './data/sentences_01_part2.js',
  './data/sentences_02.js', './data/sentences_02_part2.js',
  './data/sentences_03.js', './data/sentences_03_part2.js',
  './data/sentences_04.js', './data/sentences_04_part2.js',
  './data/sentences_05.js', './data/sentences_05_part2.js'
];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS))));
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(fetch(e.request).catch(() => caches.match(e.request))); });
