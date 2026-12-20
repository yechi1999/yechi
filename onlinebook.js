/* ==================== 联网读书台：在线书城 + 阅读器 + 我的书架 ==================== */
(function(){
'use strict';
const KEY='onlinebook_shelf_v1';      // 我的书架：收藏/进度/书签/设置
const CACHE_KEY='onlinebook_cache_v2';// 在线书目缓存（离线可浏览目录）；v2：书库清空后作废旧缓存
const CATALOG_URL='./library/catalog.json';
const BOOK_URL=id=>'./library/books/'+id+'.json';

let container=null;
let catalog=[];            // 书目数组
let shelf=loadShelf();     // {books:{id:{fav,progress:{ch,scroll},bookmarks:[],lastRead,added}}, settings}
let ui={screen:'store',tab:'all',cat:'全部',query:'',sort:'hot',readingId:null,loading:false};

/* ---------- 工具 ---------- */
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function fmtNum(n){ n=+n||0; return n>=10000?(n/10000).toFixed(1)+'万':String(n); }
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function nowTs(){ return Date.now(); }
function dateLabel(ts){ if(!ts) return ''; const d=new Date(ts); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }

function loadShelf(){
  let d={}; try{ d=JSON.parse(localStorage.getItem(KEY))||{}; }catch(e){}
  d.books=d.books||{};
  d.settings=d.settings||{font:19,line:1.9,theme:'paper'};
  return d;
}
function saveShelf(){ try{ localStorage.setItem(KEY,JSON.stringify(shelf)); }catch(e){ toast('存储空间不足'); } }
function loadCacheCatalog(){ try{ return JSON.parse(localStorage.getItem(CACHE_KEY))||null; }catch(e){ return null; } }
function saveCacheCatalog(data){ try{ localStorage.setItem(CACHE_KEY,JSON.stringify(data)); }catch(e){} }

/* ---------- 联网加载 ---------- */
async function fetchJSON(url,timeoutMs){
  const ctl=new AbortController();
  const t=setTimeout(()=>ctl.abort(),timeoutMs||12000);
  try{
    const res=await fetch(url,{signal:ctl.signal,cache:'no-store'});
    if(!res.ok) throw new Error('HTTP '+res.status);
    return await res.json();
  }finally{ clearTimeout(t); }
}
async function loadCatalog(force){
  // 先显示缓存，保证秒开
  const cache=loadCacheCatalog();
  if(cache && Array.isArray(cache.books)) catalog=cache.books;
  if(force || !catalog.length){
    ui.loading=true; if(container) render();
    try{
      const data=await fetchJSON(CATALOG_URL+'?t='+Date.now());
      if(data && Array.isArray(data.books)){
        catalog=data.books; saveCacheCatalog(data);
      }
    }catch(e){ /* 离线：用缓存 */ }
    ui.loading=false;
  } else {
    // 有缓存时也应联网核对版本，确保书库清空/更新能即时生效（尤其清空后 catalog 为空）
    try{
      const data=await fetchJSON(CATALOG_URL+'?t='+Date.now());
      if(data && Array.isArray(data.books)){
        // 线上版本比缓存新则采用（含空书库），避免旧缓存长期残留
        if(!cache || (data.version||0)>=(cache.version||0)){
          catalog=data.books; saveCacheCatalog(data); if(container) render();
        }
      }
    }catch(e){ /* 离线：保留缓存 */ }
  }
  if(container) render();
}
async function loadBook(id){
  // 书架里可能缓存过正文
  const b=shelf.books[id];
  if(b && b.fullText) return b.fullText;
  const data=await fetchJSON(BOOK_URL(id)+'?t='+Date.now(),20000);
  // 轻量缓存正文到书架（若太大则只留进度）
  try{
    const size=JSON.stringify(data).length;
    if(b && size<1500000){ b.fullText=data; saveShelf(); }
  }catch(e){}
  return data;
}

/* ---------- 分类 ---------- */
function categories(){
  const set=['全部'];
  catalog.forEach(b=>{ if(b.category && set.indexOf(b.category)<0) set.push(b.category); });
  return set;
}
function filteredBooks(){
  let list=catalog.slice();
  if(ui.cat!=='全部') list=list.filter(b=>b.category===ui.cat);
  if(ui.query){
    const q=ui.query.toLowerCase();
    list=list.filter(b=>(b.name+' '+(b.author||'')+' '+(b.intro||'')).toLowerCase().indexOf(q)>=0);
  }
  if(ui.sort==='name') list.sort((a,b)=>a.name.localeCompare(b.name,'zh'));
  else if(ui.sort==='len') list.sort((a,b)=>(b.chars||0)-(a.chars||0));
  else if(ui.sort==='recent'){
    list.sort((a,b)=>(shelf.books[b.id]?.lastRead||0)-(shelf.books[a.id]?.lastRead||0));
  } else { // hot：默认顺序（精选排序）
    list.sort((a,b)=>(+b.chars||0)-(+a.chars||0));
  }
  return list;
}

/* ---------- 渲染入口 ---------- */
function render(){
  if(!container) return;
  if(ui.screen==='reader'){ renderReader(); return; }
  let html='<div class="ob-wrap">';
  html+=header();
  if(ui.screen==='store') html+=storeView();
  else if(ui.screen==='shelf') html+=shelfView();
  else if(ui.screen==='detail') html+=detailView();
  html+='</div>';
  container.innerHTML=html;
  bind();
}
function header(){
  const inStore=ui.screen==='store', inShelf=ui.screen==='shelf';
  return `<div class="ob-head">
    <div class="ob-title-row"><div><div class="ob-eyebrow">📚 在线书城</div><div class="ob-title">读书台</div></div>
      <button class="ob-refresh ${ui.loading?'spin':''}" data-ob="refresh" title="更新书库">🔄</button></div>
    <div class="ob-tabs">
      <button class="${inStore?'active':''}" data-ob="tab-store">书城</button>
      <button class="${inShelf?'active':''}" data-ob="tab-shelf">我的书架${favCount()?' <i>'+favCount()+'</i>':''}</button>
    </div>
    ${inStore?searchBar():''}
  </div>`;
}
function favCount(){ return Object.values(shelf.books).filter(b=>b.fav).length; }
function searchBar(){
  return `<div class="ob-search">
    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
    <input id="obQuery" placeholder="搜书名、作者、内容…" value="${esc(ui.query)}">
    ${ui.query?'<button data-ob="clearq">✕</button>':''}
  </div>`;
}

/* ---------- 书城 ---------- */
function storeView(){
  const cats=categories();
  let html='<div class="ob-cats">';
  cats.forEach(c=>{ html+=`<button class="${ui.cat===c?'active':''}" data-ob="cat" data-cat="${esc(c)}">${esc(c)}</button>`; });
  html+='</div>';
  const list=filteredBooks();
  html+=`<div class="ob-bar"><span>共 <b>${list.length}</b> 本</span><select id="obSort">
    <option value="hot" ${ui.sort==='hot'?'selected':''}>热度</option>
    <option value="len" ${ui.sort==='len'?'selected':''}>篇幅</option>
    <option value="name" ${ui.sort==='name'?'selected':''}>书名</option>
    <option value="recent" ${ui.sort==='recent'?'selected':''}>最近读</option>
  </select></div>`;
  if(ui.loading && !catalog.length){ html+=emptyState('⏳','正在连接书库…'); }
  else if(!catalog.length){ html+=emptyState('📚','书库暂时是空的','书单里的书多为版权书，暂无可收录的公版资源'); }
  else if(!list.length){ html+=emptyState('🔍','没找到相关书籍','换个关键词试试'); }
  else{
    html+='<div class="ob-grid">';
    list.forEach(b=>{ html+=bookCard(b); });
    html+='</div>';
  }
  html+=`<div class="ob-foot">书源：Project Gutenberg 公版书 · ${catalog.length} 本 · 联网更新于 ${loadCacheCatalog()?dateLabel(loadCacheCatalog().version):'—'}</div>`;
  return html;
}
function bookCard(b){
  const s=shelf.books[b.id];
  const pct=s&&s.progress&&s.progress.ch>0?Math.round((s.progress.ch+1)/(b.chapterCount||1)*100):0;
  return `<div class="ob-book" data-ob="detail" data-id="${b.id}">
    <div class="ob-cover" style="background:${b.color||'#7A8A6A'}">
      <div class="ob-cv-emoji">${b.emoji||'📖'}</div>
      <div class="ob-cv-title">${esc(b.name)}</div>
      <div class="ob-cv-author">${esc(b.author||'佚名')}</div>
      ${s&&s.fav?'<div class="ob-cv-fav">♥</div>':''}
    </div>
    <div class="ob-bk-name">${esc(b.name)}</div>
    <div class="ob-bk-meta">${esc(b.category||'')} · ${b.chapterCount||0}章</div>
    ${pct?`<div class="ob-bk-prog"><span style="width:${pct}%"></span></div>`:''}
  </div>`;
}

/* ---------- 我的书架 ---------- */
function shelfView(){
  const ids=Object.keys(shelf.books).filter(id=>shelf.books[id].fav||shelf.books[id].lastRead);
  if(!ids.length) return emptyState('📚','书架还是空的','去书城挑几本喜欢的书吧','去书城','tab-store');
  let html='<div class="ob-shelf-note">收藏和阅读进度保存在本机，读过的书会离线缓存</div><div class="ob-grid">';
  ids.forEach(id=>{
    const b=catalog.find(x=>x.id===id);
    if(!b) return;
    const s=shelf.books[id];
    const pct=s.progress&&s.progress.ch>0?Math.round((s.progress.ch+1)/(b.chapterCount||1)*100):0;
    html+=`<div class="ob-book" data-ob="detail" data-id="${b.id}">
      <div class="ob-cover" style="background:${b.color||'#7A8A6A'}">
        <div class="ob-cv-emoji">${b.emoji||'📖'}</div>
        <div class="ob-cv-title">${esc(b.name)}</div>
        <div class="ob-cv-author">${esc(b.author||'佚名')}</div>
      </div>
      <div class="ob-bk-name">${esc(b.name)}</div>
      <div class="ob-bk-meta">${pct?`读到第${s.progress.ch+1}章`:'未开始'}</div>
      <div class="ob-bk-prog"><span style="width:${pct}%"></span></div>
      <button class="ob-bk-del" data-ob="unfav" data-id="${b.id}" title="移出书架">✕</button>
    </div>`;
  });
  html+='</div>';
  return html;
}

/* ---------- 书籍详情 ---------- */
function detailView(){
  const b=catalog.find(x=>x.id===ui.readingId);
  if(!b) return emptyState('📖','书籍不存在');
  const s=shelf.books[b.id]||{};
  const pct=s.progress&&s.progress.ch>0?Math.round((s.progress.ch+1)/(b.chapterCount||1)*100):0;
  let html=`<div class="ob-back-row"><button data-ob="back">‹ 返回</button></div>`;
  html+=`<div class="ob-detail">
    <div class="ob-d-hero">
      <div class="ob-cover ob-cover-lg" style="background:${b.color||'#7A8A6A'}">
        <div class="ob-cv-emoji">${b.emoji||'📖'}</div>
        <div class="ob-cv-title">${esc(b.name)}</div>
        <div class="ob-cv-author">${esc(b.author||'佚名')}</div>
      </div>
      <div class="ob-d-info">
        <div class="ob-d-name">${esc(b.name)}</div>
        <div class="ob-d-author">${esc(b.author||'佚名')}</div>
        <div class="ob-d-tags"><span>${esc(b.category||'公版书')}</span><span>${b.chapterCount||0} 章</span><span>${fmtNum(b.chars)} 字</span></div>
      </div>
    </div>
    <div class="ob-d-intro">${esc(b.intro||'一本值得细细品读的经典。')}</div>
    <div class="ob-d-actions">
      <button class="ob-read-btn" data-ob="read" data-id="${b.id}">${pct>0?'继续阅读':'开始阅读'}</button>
      <button class="ob-fav-btn ${s.fav?'on':''}" data-ob="fav" data-id="${b.id}">${s.fav?'♥ 已收藏':'♡ 收藏'}</button>
    </div>`;
  if(pct>0) html+=`<div class="ob-d-prog"><div>已读 ${pct}%</div><div class="ob-bk-prog"><span style="width:${pct}%"></span></div></div>`;
  // 书签
  const bms=s.bookmarks||[];
  if(bms.length){
    html+=`<div class="ob-sec-title">🔖 我的书签</div>`;
    bms.forEach((bm,i)=>{ html+=`<button class="ob-bm" data-ob="jumpbm" data-id="${b.id}" data-ch="${bm.ch}" data-i="${i}">第${bm.ch+1}章 · ${esc(bm.text||'')}<span>✕</span></button>`; });
  }
  html+=`<div class="ob-sec-title">📑 目录 <span>${b.chapterCount||0} 章</span></div>`;
  html+=`<div class="ob-toc">`;
  // 目录按需从缓存正文取章节标题
  const cached=s.fullText;
  if(cached && cached.chapters){
    cached.chapters.forEach((c,i)=>{ html+=`<button class="ob-toc-item ${s.progress&&s.progress.ch===i?'active':''}" data-ob="readch" data-id="${b.id}" data-ch="${i}"><span>第${i+1}章</span> ${esc(c.title||'')}</button>`; });
  }else{
    for(let i=0;i<(b.chapterCount||0);i++){ html+=`<button class="ob-toc-item" data-ob="readch" data-id="${b.id}" data-ch="${i}">第${i+1}章</button>`; }
  }
  html+=`</div></div>`;
  return html;
}

/* ---------- 阅读器 ---------- */
let reader={book:null,chapters:[],ch:0,scroll:0,bookId:null};
async function openReader(id,ch){
  ui.loading=true;
  try{
    const book=await loadBook(id);
    if(!book || !book.chapters){ toast('书籍加载失败'); ui.loading=false; return; }
    reader.book=book; reader.bookId=id; reader.chapters=book.chapters;
    const s=shelf.books[id];
    reader.ch=clamp(ch!=null?ch:((s&&s.progress&&s.progress.ch)||0),0,book.chapters.length-1);
    reader.scroll=(s&&s.progress&&s.progress.ch===reader.ch)?(s.progress.scroll||0):0;
    // 标记已读
    if(!shelf.books[id]) shelf.books[id]={fav:false,bookmarks:[]};
    shelf.books[id].lastRead=nowTs();
    shelf.books[id].progress=shelf.books[id].progress||{};
    shelf.books[id].progress.ch=reader.ch;
    saveShelf();
    ui.screen='reader'; renderReader();
  }catch(e){ toast('加载失败：'+e.message); }
  ui.loading=false;
}
function renderReader(){
  if(!container || !reader.book){ container.innerHTML=emptyState('📖','加载中…'); return; }
  const t=shelf.settings.theme||'paper';
  const body=reader.chapters[reader.ch]||{text:''};
  const paras=String(body.text||'').split('\n').filter(p=>p.trim());
  let html=`<div class="obReader" data-theme="${t}">
    <div class="obr-top">
      <button data-ob="r-back">‹</button>
      <div class="obr-name">${esc(reader.book.name)}</div>
      <button data-ob="r-toc">☰</button>
      <button data-ob="r-set">Aa</button>
    </div>
    <div class="obr-body" id="obrBody">
      <div class="obr-chtitle">${esc(body.title||('第'+(reader.ch+1)+'章'))}</div>
      ${paras.map(p=>`<p>${esc(p)}</p>`).join('')}
      <div class="obr-end">
        <button data-ob="r-prev" ${reader.ch<=0?'disabled':''}>‹ 上一章</button>
        <span>${reader.ch+1} / ${reader.chapters.length}</span>
        <button data-ob="r-next" ${reader.ch>=reader.chapters.length-1?'disabled':''}>下一章 ›</button>
      </div>
    </div>
    <div class="obr-selbar" id="obrSelbar" hidden>
      <button data-ob="r-copy">复制</button>
      <button data-ob="r-mark">划线</button>
      <button data-ob="r-note">写想法</button>
    </div>
    <div class="obr-bottom">
      <button data-ob="r-prev" ${reader.ch<=0?'disabled':''}>上一章</button>
      <input type="range" id="obrRange" min="0" max="${reader.chapters.length-1}" value="${reader.ch}">
      <button data-ob="r-next" ${reader.ch>=reader.chapters.length-1?'disabled':''}>下一章</button>
      <button data-ob="r-bm">🔖</button>
    </div>
    <div class="obr-panel" id="obrPanel" hidden></div>
  </div>`;
  container.innerHTML=html;
  applyReaderStyle();
  const rbody=$('obrBody');
  if(rbody){ rbody.scrollTop=reader.scroll||0; rbody.addEventListener('scroll',()=>{ reader.scroll=rbody.scrollTop; saveProgressScroll(); },{passive:true}); }
  bindReader();
}
function applyReaderStyle(){
  const themes={paper:{bg:'#f6f0e2',fg:'#3a3226'},white:{bg:'#ffffff',fg:'#2b2b2b'},green:{bg:'#dcebdd',fg:'#2c3a2c'},night:{bg:'#1c2028',fg:'#a8aab0'}};
  const t=themes[shelf.settings.theme]||themes.paper;
  const r=document.querySelector('.obReader'); if(!r) return;
  r.style.background=t.bg; r.style.color=t.fg;
  document.documentElement.style.setProperty('--obr-font',(shelf.settings.font||19)+'px');
  document.documentElement.style.setProperty('--obr-line',shelf.settings.line||1.9);
}
function saveProgressScroll(){
  const s=shelf.books[reader.bookId]; if(!s) return;
  s.progress=s.progress||{}; s.progress.ch=reader.ch; s.progress.scroll=reader.scroll;
  clearTimeout(saveProgressScroll._t);
  saveProgressScroll._t=setTimeout(saveShelf,400);
}
function gotoChapter(ch){
  if(ch<0||ch>=reader.chapters.length) return;
  reader.ch=ch; reader.scroll=0;
  const s=shelf.books[reader.bookId]; if(s){ s.progress=s.progress||{}; s.progress.ch=ch; s.progress.scroll=0; saveShelf(); }
  renderReader();
}

/* ---------- 事件绑定 ---------- */
function bind(){
  container.querySelectorAll('[data-ob]').forEach(el=>{
    el.addEventListener('click',e=>{
      const act=el.dataset.ob, id=el.dataset.id;
      if(act==='refresh'){ loadCatalog(true).then(()=>toast(catalog.length?'书库已更新 ('+catalog.length+'本)':'更新失败，使用离线书库')); }
      else if(act==='tab-store'){ ui.screen='store'; render(); }
      else if(act==='tab-shelf'){ ui.screen='shelf'; render(); }
      else if(act==='clearq'){ ui.query=''; render(); }
      else if(act==='cat'){ ui.cat=el.dataset.cat; render(); }
      else if(act==='detail'){ ui.readingId=id; ui.screen='detail'; render(); }
      else if(act==='back'){ ui.screen='store'; render(); }
      else if(act==='fav'){
        const s=shelf.books[id]||(shelf.books[id]={fav:false,bookmarks:[]});
        s.fav=!s.fav; if(!s.fav && !s.lastRead) delete shelf.books[id];
        saveShelf(); toast(s.fav?'已加入书架':'已取消收藏'); render();
      }
      else if(act==='unfav'){
        e.stopPropagation();
        if(shelf.books[id]){ shelf.books[id].fav=false; if(!shelf.books[id].lastRead) delete shelf.books[id]; }
        saveShelf(); render(); toast('已移出书架');
      }
      else if(act==='read'){ openReader(id); }
      else if(act==='readch'){ openReader(id,+el.dataset.ch); }
      else if(act==='jumpbm'){
        const ch=+el.dataset.ch, i=+el.dataset.i;
        const s=shelf.books[id];
        if(s&&s.bookmarks[i]){ openReader(id,ch); }
      }
    });
  });
  const q=$('obQuery');
  if(q){
    let t; q.addEventListener('input',()=>{ clearTimeout(t); t=setTimeout(()=>{ ui.query=q.value.trim(); render(); const n=$('obQuery'); if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length);} },260); });
  }
  const sort=$('obSort');
  if(sort) sort.addEventListener('change',()=>{ ui.sort=sort.value; render(); });
}
function bindReader(){
  const r=document.querySelector('.obReader'); if(!r) return;
  r.querySelectorAll('[data-ob]').forEach(el=>{
    el.addEventListener('click',e=>{
      const act=el.dataset.ob;
      if(act==='r-back'){ closeReader(); }
      else if(act==='r-prev'){ gotoChapter(reader.ch-1); }
      else if(act==='r-next'){ gotoChapter(reader.ch+1); }
      else if(act==='r-toc'){ showPanel('toc'); }
      else if(act==='r-set'){ showPanel('set'); }
      else if(act==='r-bm'){ addBookmark(); }
      else if(act==='r-copy'){ copySelection(); }
      else if(act==='r-mark'){ markSelection(); }
      else if(act==='r-note'){ noteSelection(); }
    });
  });
  const range=$('obrRange');
  if(range) range.addEventListener('change',()=>gotoChapter(+range.value));
  // 文字选择
  const body=$('obrBody');
  if(body) body.addEventListener('selectionchange',()=>{},false);
  document.addEventListener('selectionchange',onSelectionChange);
}
function onSelectionChange(){
  if(ui.screen!=='reader') return;
  const sel=window.getSelection();
  const bar=$('obrSelbar');
  if(!bar) return;
  if(sel && sel.toString().trim().length>0 && String(sel.toString()).trim().length<300){
    const r=sel.getRangeAt(0);
    const rect=r.getBoundingClientRect();
    bar.hidden=false;
    bar.style.left=clamp(rect.left+rect.width/2-90,8,window.innerWidth-190)+'px';
    bar.style.top=Math.max(60,rect.top-52)+'px';
  }else{ bar.hidden=true; }
}
function closeReader(){
  document.removeEventListener('selectionchange',onSelectionChange);
  const s=shelf.books[reader.bookId];
  if(s){ s.progress=s.progress||{}; s.progress.ch=reader.ch; s.progress.scroll=reader.scroll; saveShelf(); }
  ui.screen='detail'; reader.book=null; render();
}
function getSelectedText(){ const s=window.getSelection(); return s?s.toString().trim():''; }
function clearSel(){ const s=window.getSelection(); if(s) s.removeAllRanges(); }
function copySelection(){
  const t=getSelectedText(); if(!t) return;
  if(navigator.clipboard) navigator.clipboard.writeText(t).then(()=>toast('已复制')).catch(()=>toast('复制失败'));
  else toast('当前浏览器不支持复制');
  clearSel(); const bar=$('obrSelbar'); if(bar) bar.hidden=true;
}
function markSelection(){
  const t=getSelectedText(); if(!t) return;
  const s=shelf.books[reader.bookId]; s.bookmarks=s.bookmarks||[];
  s.bookmarks.push({ch:reader.ch,text:t.slice(0,40),ts:nowTs()}); saveShelf();
  toast('已划线并加入书签'); clearSel(); const bar=$('obrSelbar'); if(bar) bar.hidden=true;
}
function noteSelection(){
  const t=getSelectedText(); if(!t) return;
  clearSel(); const bar=$('obrSelbar'); if(bar) bar.hidden=true;
  const note=prompt('写下你的想法：','');
  if(note&&note.trim()){
    const s=shelf.books[reader.bookId]; s.bookmarks=s.bookmarks||[];
    s.bookmarks.push({ch:reader.ch,text:'💭 '+note.trim().slice(0,30),ts:nowTs()}); saveShelf(); toast('想法已保存');
  }
}
function addBookmark(){
  const s=shelf.books[reader.bookId]; s.bookmarks=s.bookmarks||[];
  s.bookmarks.push({ch:reader.ch,text:'第'+(reader.ch+1)+'章',ts:nowTs()}); saveShelf(); toast('已添加书签');
}

/* ---------- 设置/目录面板 ---------- */
function showPanel(type){
  const p=$('obrPanel'); if(!p) return;
  if(type==='toc'){
    let h='<div class="obr-p-head">目录 <button data-ob="p-close">✕</button></div><div class="obr-toc-list">';
    reader.chapters.forEach((c,i)=>{ h+=`<button class="${i===reader.ch?'active':''}" data-ob="p-ch" data-ch="${i}">第${i+1}章 ${esc(c.title||'')}</button>`; });
    h+='</div>'; p.innerHTML=h; p.hidden=false;
  }else{
    let h=`<div class="obr-p-head">阅读设置 <button data-ob="p-close">✕</button></div>
      <div class="obr-set-row"><span>字号</span><div class="obr-step"><button data-ob="p-font" data-d="-1">A−</button><b>${shelf.settings.font}</b><button data-ob="p-font" data-d="1">A＋</button></div></div>
      <div class="obr-set-row"><span>行距</span><div class="obr-step"><button data-ob="p-line" data-d="-0.1">−</button><b>${shelf.settings.line}</b><button data-ob="p-line" data-d="0.1">＋</button></div></div>
      <div class="obr-set-row obr-themes"><span>主题</span><div>
        <button data-ob="p-theme" data-t="paper" class="${shelf.settings.theme==='paper'?'active':''}">米黄</button>
        <button data-ob="p-theme" data-t="white" class="${shelf.settings.theme==='white'?'active':''}">纯白</button>
        <button data-ob="p-theme" data-t="green" class="${shelf.settings.theme==='green'?'active':''}">护眼</button>
        <button data-ob="p-theme" data-t="night" class="${shelf.settings.theme==='night'?'active':''}">夜间</button>
      </div></div>`;
    p.innerHTML=h; p.hidden=false;
  }
  p.querySelectorAll('[data-ob]').forEach(el=>el.addEventListener('click',()=>{
    const a=el.dataset.ob;
    if(a==='p-close'){ p.hidden=true; }
    else if(a==='p-ch'){ p.hidden=true; gotoChapter(+el.dataset.ch); }
    else if(a==='p-font'){ shelf.settings.font=clamp((+shelf.settings.font||19)+(+el.dataset.d),14,32); saveShelf(); applyReaderStyle(); showPanel('set'); }
    else if(a==='p-line'){ shelf.settings.line=Math.round((clamp((+shelf.settings.line||1.9)+(+el.dataset.d),1.3,2.6))*10)/10; saveShelf(); applyReaderStyle(); showPanel('set'); }
    else if(a==='p-theme'){ shelf.settings.theme=el.dataset.t; saveShelf(); applyReaderStyle(); showPanel('set'); }
  }));
}
function emptyState(emoji,title,sub,btn,act){
  return `<div class="ob-empty"><div class="ob-empty-e">${emoji}</div><div class="ob-empty-t">${esc(title)}</div>${sub?`<div class="ob-empty-s">${esc(sub)}</div>`:''}${btn?`<button data-ob="${act}">${esc(btn)}</button>`:''}</div>`;
}

/* ---------- 对外 API ---------- */
function renderInto(c){ container=c; loadCatalog(false); }
function exportRows(){
  // 书架信息导出（不含在线正文，正文可随时重新联网获取）
  const head=['书名','作者','分类','收藏','最近阅读','进度章','书签'];
  const rows=[];
  Object.keys(shelf.books).forEach(id=>{
    const b=catalog.find(x=>x.id===id)||{}; const s=shelf.books[id];
    rows.push([b.name||id,b.author||'',b.category||'',s.fav?'是':'否',dateLabel(s.lastRead),
      (s.progress&&s.progress.ch!=null?s.progress.ch+1:''),
      (s.bookmarks||[]).map(x=>'第'+(x.ch+1)+'章:'+x.text).join(' | ')]);
  });
  return [['在线书架',head,rows,[16,12,12,8,12,10,40]]];
}
function importFromRows(wb){
  if(!wb.Sheets['在线书架']) return false;
  const rows=XLSX.utils.sheet_to_json(wb.Sheets['在线书架'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
  rows.forEach(r=>{
    const name=String(r[0]||'').trim(); if(!name) return;
    const b=catalog.find(x=>x.name===name); if(!b) return;
    const s=shelf.books[b.id]||(shelf.books[b.id]={fav:false,bookmarks:[]});
    s.fav=/是/.test(String(r[3]||''));
    const ch=parseInt(String(r[5]||''),10);
    if(!isNaN(ch)&&ch>0) s.progress={ch:ch-1,scroll:0};
    const bms=String(r[6]||'');
    if(bms) s.bookmarks=bms.split('|').map(x=>x.trim()).filter(Boolean).map(x=>({ch:0,text:x.slice(0,40),ts:nowTs()}));
  });
  saveShelf(); if(container) render(); return true;
}
function getSummary(){ return {total:catalog.length,fav:favCount(),read:Object.values(shelf.books).filter(b=>b.lastRead).length}; }
function clearAll(){ if(!confirm('确定清空我的书架和阅读进度？建议先导出备份。')) return; shelf={books:{},settings:shelf.settings}; saveShelf(); if(container) render(); toast('已清空书架'); }
window.OnlineBookModule={renderInto,exportRows,importFromRows,getSummary,clearAll,loadCatalog};
})();
