const CACHE = 'savings-workbench-v62';
const ASSETS = [
  './','./index.html','./style.css','./app.js','./xlsx.full.min.js','./manifest.json',
  './body.js','./fortune.js','./habit.js','./todo.js','./wish.js','./murmur.js','./coach.js','./monthly.js','./speech.js','./moodanalysis.js','./onlinebook.js','./wardrobe.js',
  './lunar.js','./countdown.js','./tesseract.min.js','./icon-192.png','./icon-512.png'
];

self.addEventListener('install', e=>{
  self.skipWaiting();
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    // 逐个缓存并单独重试，避免单个资源超时导致整批预缓存全部失败（白屏主因之一）
    await Promise.all(ASSETS.map(async u=>{
      try{ await c.add(u); }
      catch(err){ try{ await c.add(u); }catch(err2){} }
    }));
  })());
});

self.addEventListener('activate', e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    // 是否存在旧版本缓存（判断是否升级）
    const hadOld=keys.some(k=>k!==CACHE && k.indexOf('savings-workbench')===0);
    await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
    // 升级场景：强制刷新已打开的页面，让旧缓存的页面拿到最新代码
    if(hadOld){
      try{
        const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});
        list.forEach(c=>c.navigate && c.navigate(c.url));
      }catch(err){}
    }
  })());
});

self.addEventListener('message', e=>{
  if(e.data && e.data.type==='SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET') return;
  const url=new URL(e.request.url);
  // 在线书库数据：网络优先且不计入缓存（带时间戳参数，前端另有 localStorage 离线缓存）
  if(url.pathname.indexOf('/library/')>=0){
    e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
    return;
  }
  // 代码/页面文件：网络优先，保证更新即时生效；只缓存成功响应，避免把 502 等错误页缓存导致白屏
  if(/\.(js|css|html)$/.test(url.pathname) || url.pathname.endsWith('/')){
    e.respondWith(
      fetch(e.request).then(res=>{
        if(res && res.ok){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy).catch(()=>{})); }
        return res;
      }).catch(async()=>{
        return (await caches.match(e.request))
          || (e.request.mode==='navigate' ? ((await caches.match('./index.html'))||(await caches.match('./'))) : undefined);
      })
    );
    return;
  }
  // 图片等资源：缓存优先
  e.respondWith(
    caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{
      if(res && res.ok){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy).catch(()=>{})); }
      return res;
    }).catch(()=>hit))
  );
});
