const V='nihongo-v121',F=['./','index.html','css/style.css','js/data.js','js/n5b.js','js/n5c.js','js/n5d.js','js/n4.js','js/n4b.js','js/n4c.js','js/n4d.js','js/n4e.js','js/n4f.js','js/n4g.js','js/n4h.js','js/basics.js','js/practice.js','js/n3.js','js/n3b.js','js/n2.js','js/n1.js','js/grammar.js','js/app.js','manifest.json','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('nihongo-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
e.respondWith(caches.open(V).then(c=>c.match(e.request).then(hit=>{
const net=fetch(e.request).then(n=>{if(n.ok&&new URL(e.request.url).origin===location.origin)c.put(e.request,n.clone());return n}).catch(()=>null);
return hit||net.then(n=>n||(e.request.mode==='navigate'?c.match('index.html'):Response.error()))})))});
