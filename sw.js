/* Lưu sẵn giao diện để app mở nhanh; danh sách bài chỉ lấy sau khi đăng nhập. */
var KHO='vangua-v17';
var VO=['./','index.html','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(KHO).then(function(c){return c.addAll(VO)}));self.skipWaiting()});
// Cùng địa chỉ github.io với các app khác nên chỉ xóa kho của riêng app này.
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x.search(/^(hitit|vangua)-/)===0&&x!==KHO}).map(function(x){return caches.delete(x)}))}));self.clients.claim()});
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  var sach=u.origin+u.pathname;
  e.respondWith(fetch(sach,{cache:'no-store'}).then(function(r){if(r.ok){var b=r.clone();caches.open(KHO).then(function(c){c.put(sach,b)})}return r}).catch(function(){return caches.open(KHO).then(function(c){return c.match(sach)})}));
});
