const CACHE = 'savings-workbench-v22';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './xlsx.full.min.js',
  './manifest.json',
  './body.js',
  './fortune.js',
  './checkin.js',
  './wish.js',
  './coach.js',
  './monthly.js',
  './tesseract.min.js',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS).catch(()=>{})));
});

self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(
    keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))
  )));
  self.clients.claim();
});

self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(
    caches.match(e.request).then(hit=>{
      return hit || fetch(e.request).then(res=>{
        const copy = res.clone();
        caches.open(CACHE).then(c=>c.put(e.request,copy).catch(()=>{}));
        return res;
      }).catch(()=>hit);
    })
  );
});
