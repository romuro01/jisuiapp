// アプリの部品を端末に置き、電波がなくても開けるようにする。新しい版は裏で取り込み、次に開いたときに切り替わる
const V='jisui-202701021154',FILES=["./", "index.html", "manifest.webmanifest", "views.js", "titles.js", "panels.js", "sharp.js", "pdf.js", "pdf.worker.js", "jbig2_nowasm_fallback.js", "openjpeg_nowasm_fallback.js", "icon-192.png", "icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('jisui-')&&k!==V&&k!=='jisui-font'&&k!=='jisui-conf')await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return e.respondWith((async()=>{const c=await caches.open('jisui-font'),h=await c.match(r);if(h)return h;const n=await fetch(r);c.put(r,n.clone()).catch(()=>{});return n})());
 if(u.origin!==location.origin)return;
 if(u.pathname.endsWith('/manifest.webmanifest'))return e.respondWith((async()=>{const c=await caches.open(V),h=await c.match(r,{ignoreSearch:true})||await fetch(r);try{const a=await(await(await caches.open('jisui-conf')).match('./accent'))?.text();if(!/^#[0-9a-f]{6}$/i.test(a||''))return h;const m=await h.clone().json();m.theme_color=a;return new Response(JSON.stringify(m),{headers:{'Content-Type':'application/manifest+json'}})}catch{return h}})());
 e.respondWith((async()=>{const c=await caches.open(V),h=await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true});return h||fetch(r)})())});
