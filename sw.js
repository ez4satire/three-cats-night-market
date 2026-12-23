'use strict';
// The release builder stamps the exact game digest. A failed deployment must
// never replace a usable offline edition with a truncated page or error page.
const digest = '78cc5af9d9322c250280aae054ae1c5aec0b90b2ed83605d6e26167bd88127c3';
const base = new URL(self.registration.scope);
const prefix = 'three-cats:' + base.pathname + ':';
const version = prefix + digest;
const game = new URL('index.html', base).href;
const extras = ['manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png']
  .map(name => new URL(name,base).href);

async function saveGame(cache) {
  const result = await fetch(game + '?build=' + digest.slice(0,12), {cache:'no-store', redirect:'error'});
  if (!result.ok || !(result.headers.get('Content-Type') || '').includes('text/html')) {
    throw new Error('Missing game');
  }
  const bytes = await result.clone().arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  const hex = Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
  if (hex !== digest) throw new Error('Incomplete release');
  await cache.put(game,result);
}

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache = await caches.open(version);
    // Icons are useful offline but their absence must not prevent play.
    const optional = extras.map(async url=>{
      const abort = new AbortController();
      const timer = setTimeout(()=>abort.abort(),8000);
      try {
        await cache.add(new Request(url,{cache:'reload',redirect:'error',signal:abort.signal}));
      } catch {} finally { clearTimeout(timer); }
    });
    await Promise.all([saveGame(cache),...optional]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await self.clients.claim();
    const names = await caches.keys();
    await Promise.all(names.filter(n=>n.startsWith(prefix) && n!==version).map(n=>caches.delete(n)));
  })());
});
self.addEventListener('fetch',event=>{
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== base.origin) return;
  const clean = url.origin + url.pathname;
  const entry = req.mode === 'navigate' && (clean === base.href || clean === game);
  if (!entry && !extras.includes(clean)) return;
  event.respondWith((async()=>{
    try {
      const cache = await caches.open(version);
      const saved = await cache.match(entry ? game : clean);
      if (saved) return saved;
      if (!entry) {
        const res = await fetch(clean);
        if (res.ok && !res.redirected) {
          try { await cache.put(clean,res.clone()); } catch {}
        }
        return res;
      }
    } catch {}
    return fetch(req);
  })());
});

self.addEventListener('message',event=>{
  if (event.data !== 'offline-check' || !event.ports[0]) return;
  event.waitUntil((async()=>{
    let ready = false;
    try {
      const cache = await caches.open(version);
      // Repair an evicted page only when missing, without fetching on every visit.
      if (!await cache.match(game)) await saveGame(cache);
      ready = !!await cache.match(game);
    } catch {}
    event.ports[0].postMessage(ready);
  })());
});
