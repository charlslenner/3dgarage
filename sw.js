/* Each Pages repository has its own cache namespace, even on a shared username.github.io origin. */
const ROOT = self.registration.scope;
const PREFIX = 'garage-3d:' + new URL(ROOT).pathname + ':';
const CACHE = PREFIX + 'v1';
const APP = [
  'index.html', 'style.css', 'manifest.webmanifest',
  'app/main.js', 'app/view.js', 'app/geometry.js', 'app/vehicle.js', 'app/mechanics.js', 'app/workshop.js',
  'vendor/three.module.min.js', 'vendor/BufferGeometryUtils.js', 'vendor/RoundedBoxGeometry.js', 'fonts/display.woff2', 'fonts/label.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch.png'
];
const INDEX = new URL('index.html',ROOT).href;
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(APP.map(path=>new Request(new URL(path,ROOT),{cache:'reload'})));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(ROOT))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE),url=new URL(req.url);
    const isHome=req.mode==='navigate'&&(url.pathname===new URL(ROOT).pathname||url.pathname===new URL(INDEX).pathname);
    const cached=await cache.match(isHome?INDEX:req,{ignoreSearch:true});
    return cached||fetch(req);
  })());
});
