self.addEventListener('install', e=>self.skipWaiting());
self.addEventListener('activate', e=>e.waitUntil(clients.claim()));
self.addEventListener('notificationclick', e=>{
  e.notification.close();
  e.waitUntil(
    clients.matchAll({type:'window'}).then(l=>{
      for(const c of l){
        if(c.url === self.location.origin && c.focus) return c.focus();
      }
      return clients.openWindow('/');
    })
  )
})
