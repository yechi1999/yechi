const CACHE = 'savings-workbench-v68';
const ASSETS = [
  './','./index.html','./style.css','./app.js','./xlsx.full.min.js','./manifest.json',
  './body.js','./fortune.js','./habit.js','./todo.js','./wish.js','./murmur.js','./coach.js','./monthly.js','./speech.js','./moodanalysis.js',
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
    // 新版接管后的刷新由页面侧 controllerchange 统一处理，避免此处再导航造成二次白屏
    void hadOld;
  })());
});

self.addEventListener('message', e=>{
  if(e.data && e.data.type==='SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET') return;
  const url=new URL(e.request.url);
  // 代码/页面文件：缓存优先 + 后台静默更新（stale-while-revalidate）
  // 打开时立即用本地缓存秒开、消除白屏；同时后台联网更新缓存，下次打开即为新版。
  // 只缓存成功响应，避免把 502 等错误页写入缓存导致白屏。
  if(/\.(js|css|html)$/.test(url.pathname) || url.pathname.endsWith('/')){
    e.respondWith((async()=>{
      const cached = await caches.match(e.request)
        || (e.request.mode==='navigate' ? ((await caches.match('./index.html'))||(await caches.match('./'))) : null);
      const update = fetch(e.request).then(res=>{
        if(res && res.ok){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy).catch(()=>{})); }
        return res;
      }).catch(()=>null);
      if(cached){ update; return cached; } // 有缓存：秒开，后台静默刷新缓存
      const fresh = await update;
      if(fresh) return fresh;
      // 无缓存且断网：导航请求回退到已缓存首页
      if(e.request.mode==='navigate') return (await caches.match('./index.html'))||(await caches.match('./'));
      return new Response('',{status:504});
    })());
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
