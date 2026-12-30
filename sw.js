// アプリの部品を端末に置き、電波がなくても開けるようにする。新しい版は裏で取り込み、次に開いたときに切り替わる
const V='jisui-202612301639',FILES=["./", "index.html", "manifest.webmanifest", "views.js", "titles.js", "panels.js", "sharp.js", "pdf.js", "pdf.worker.js", "jbig2_nowasm_fallback.js", "openjpeg_nowasm_fallback.js", "icon-192.png", "icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('jisui-')&&k!==V&&k!=='jisui-font')await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return e.respondWith((async()=>{const c=await caches.open('jisui-font'),h=await c.match(r);if(h)return h;const n=await fetch(r);c.put(r,n.clone()).catch(()=>{});return n})());
 if(u.origin!==location.origin)return;e.respondWith((async()=>{const c=await caches.open(V),h=await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true});return h||fetch(r)})())});
