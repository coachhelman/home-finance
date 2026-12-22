const V='hf-v4',SHELL=['./','index.html','app.js','logic.js','vendor/fonts/plex-hebrew-400.woff2','vendor/fonts/plex-hebrew-500.woff2','vendor/fonts/plex-hebrew-600.woff2','vendor/fonts/plex-latin-400.woff2','vendor/fonts/plex-latin-500.woff2','vendor/fonts/plex-latin-600.woff2','styles.css','config.js','vendor/supabase.js','vendor/xlsx.full.min.js','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
self.addEventListener('push',e=>{let d={title:"Helman's Finance",body:''};try{d=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(d.title,{body:d.body,icon:'icons/icon-192.png',badge:'icons/icon-192.png',lang:'he',dir:'rtl',tag:d.tag||undefined,data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow(e.notification.data.url||'./')))});
