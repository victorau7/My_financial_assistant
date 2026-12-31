const CACHE='mf-v10',DATA='mf-data',SHELL=['./','./index.html','./extras.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!==DATA).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  e.respondWith(fetch(r).then(res=>{if(res.ok&&(res.type==='basic'||res.type==='cors')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}return res;}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));
});
const dayDiff=iso=>{const [y,m,d]=iso.split('-').map(Number),n=new Date();return Math.round((Date.UTC(y,m-1,d)-Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))/864e5);};
async function checkDue(){
  const c=await caches.open(DATA),r=await c.match('./alerts.json');if(!r)return;
  const l=(await r.json()).filter(x=>dayDiff(x.due)<=x.r);if(!l.length)return;
  const body=l.length===1?`${l[0].t==='expense'?'Pagar':'Receber'} ${l[0].d} · ${l[0].v}`:`${l.length} lembretes: ${l.slice(0,3).map(x=>x.d).join(', ')}${l.length>3?'…':''}`;
  return self.registration.showNotification('Meu Financeiro',{body,icon:'icon-192.png',badge:'icon-192.png',tag:'mf-due',data:{url:'./'}});
}
self.addEventListener('periodicsync',e=>{if(e.tag==='mf-due')e.waitUntil(checkDue());});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():clients.openWindow('./')));});
