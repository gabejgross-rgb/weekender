// Recovery worker: stop intercepting requests, replace the earlier offline worker.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('radar-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
