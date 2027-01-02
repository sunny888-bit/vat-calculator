// Service worker: кэширует файлы, чтобы приложение работало без интернета.
// Если вы меняете код сайта, увеличьте номер версии (v2 -> v3).
const CACHE_NAME = 'vat-calculator-v2';

const FILES = [
    './',
    'index.html',
    'style.css',
    'script.js',
    'invoice.html',
    'invoice.css',
    'invoice.js',
    'manifest.json',
    'icon-192.png',
    'icon-512.png'
];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function (cache) {
            return cache.addAll(FILES);
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (names) {
            return Promise.all(
                names
                    .filter(function (name) { return name !== CACHE_NAME; })
                    .map(function (name) { return caches.delete(name); })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', function (event) {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        caches.match(event.request).then(function (cached) {
            return cached || fetch(event.request);
        })
    );
});
