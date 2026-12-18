/* ==================== 自言自语：多个笔记 + 每个笔记独立聊天室 ==================== */
(function(){
'use strict';
const KEY='murmur_workbench_v1';

/* 所有常量必须在 DATA=load() 之前定义，避免 TDZ 导致读取用户数据报错被吞、误清空。 */
const BUBBLE_GREEN='#9BE7A0';
const COLORS=['#F26D6D','#F5A65B','#F2CE5B','#7FC98B','#5FC7CE','#3AA6A6','#5B9BE8','#4A90E2','#8E7CE8','#B08BE0','#E88FB5','#F0A0A0'];
const BG_PRESETS=[
  {k:'default',n:'默认',v:''},
  {k:'paper',n:'米纸',v:'linear-gradient(180deg,#fbf7ef,#f4eee1)'},
  {k:'mint',n:'薄荷',v:'linear-gradient(180deg,#eaf7f0,#dcf0e6)'},
  {k:'sky',n:'天空',v:'linear-gradient(180deg,#eaf3fb,#dbe9f7)'},
  {k:'sakura',n:'樱粉',v:'linear-gradient(180deg,#fdeef2,#f8dfe7)'},
  {k:'lilac',n:'丁香',v:'linear-gradient(180deg,#f1eefb,#e5e0f5)'},
  {k:'night',n:'夜色',v:'linear-gradient(180deg,#313a4d,#1c2231)'}
];
const ICON_GROUPS=[
  {name:'办公',icons:['📝','📋','📄','🗂️','📁','📊','📈','💼','📌','📎','✏️','🖨️']},
  {name:'媒体',icons:['🎬','🎵','🎞️','▶️','⏸️','📷','🎧','🎤','🎨','🖼️','📺','🎮']},
  {name:'生活',icons:['☀️','🌙','🍎','💧','🛒','🏠','💊','🧘','🚭','🧹','💪','🐶']},
  {name:'心情',icons:['😀','🥰','🤔','😴','😎','🥳','😭','⭐','❤️','💡','🔥','🌈']}
];
const SYMBOLS=['😀','😂','🥰','😍','🤔','😴','😎','🥳','😭','😤','👍','👏','🙏','💪','🤝','✍️','💬','💭','❤️','💔','⭐','🌟','✨','🔥','💡','🎯','✅','❌','❗','❓','☀️','🌙','🍀','🌈','☕','🍰','🐱','🐶','🚀','🎁'];

let DATA=load();
let container=null;
let ui={screen:'list',tab:'notes',noteId:null,filter:'all',group:'all',query:'',searchOpen:false,todoMode:false};
let openSwipe=null, swipeJustEnded=false;
let editingNote=null, pickIcon='', pickColor=COLORS[0], pickGroup='';
let pendingImg=null; // 待随文字一起发送的图片（选择后先暂存，点发送时才发出）

/* ---------- 工具 ---------- */
function bid(){ return 'n_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function mid(){ return 'm_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function p2(n){ return String(n).padStart(2,'0'); }
function nowISO(){ const d=new Date(); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'T'+p2(d.getHours())+':'+p2(d.getMinutes())+':'+p2(d.getSeconds()); }
function todayKey(){ const d=new Date(); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); }
function hhmm(t){ return String(t||'').slice(11,16); }
function dayLabel(day){
  const t=todayKey();
  const y=new Date(); y.setDate(y.getDate()-1);
  const ys=y.getFullYear()+'-'+p2(y.getMonth()+1)+'-'+p2(y.getDate());
  if(day===t) return day.slice(5).replace('-','/')+' 今天';
  if(day===ys) return day.slice(5).replace('-','/')+' 昨天';
  const parts=day.split('-');
  if(parts[0]===String(new Date().getFullYear())) return parts[1]+'/'+parts[2];
  return day;
}
function bgCss(bg){
  if(!bg) return '';
  if(bg.indexOf('data:image')===0) return 'url("'+bg+'") center/cover no-repeat';
  const pre=BG_PRESETS.find(p=>p.k===bg);
  if(pre) return pre.v;
  if(/^linear-gradient|^#|^rgb/.test(bg)) return bg;
  return '';
}
function curNote(){ return DATA.notes.find(n=>n.id===ui.noteId)||null; }

/* ---------- 持久化（安全读取 + 旧数据迁移） ---------- */
function normalize(d){
  const out={notes:[],groups:[]};
  out.groups=Array.isArray(d.groups)?d.groups.slice():[];
  // 旧结构：扁平 items -> 归入一个默认笔记，避免丢失
  const oldItems=Array.isArray(d.items)?d.items:[];
  const notes=Array.isArray(d.notes)?d.notes:[];
  if(oldItems.length && !notes.length){
    notes.push({id:bid(),name:'自言自语',desc:'',icon:'🐣',color:COLORS[0],group:'',bg:'',fav:false,unread:0,created:nowISO(),updated:nowISO(),
      msgs:oldItems.map(x=>({id:mid(),text:String(x.text||''),time:x.time||nowISO(),type:x.system?'sys':'me',todo:!!x.todo,done:!!x.done,icon:x.icon||'',img:String(x.img||''),color:x.color||BUBBLE_GREEN})).filter(m=>m.text||m.img)});
  }
  out.notes=notes.filter(n=>n&&typeof n==='object').map(n=>({
    id:n.id||bid(), name:String(n.name||'未命名笔记'), desc:String(n.desc||''),
    icon:String(n.icon||'📝'), color:n.color||COLORS[0], group:String(n.group||''),
    bg:String(n.bg||''), fav:!!n.fav, pinned:!!n.pinned, unread:+n.unread||0,
    created:n.created||nowISO(), updated:n.updated||nowISO(),
    msgs:(Array.isArray(n.msgs)?n.msgs:[]).filter(m=>m&&(m.text||m.img)).map(m=>({
      id:m.id||mid(), text:String(m.text||''), time:m.time||nowISO(),
      type:m.type==='sys'?'sys':'me', todo:!!m.todo, done:!!m.done,
      icon:String(m.icon||''), img:String(m.img||''), color:m.color||BUBBLE_GREEN
    }))
  }));
  return out;
}
function load(){
  const raw=localStorage.getItem(KEY);
  if(raw){
    try{
      const d=JSON.parse(raw);
      if(d && (Array.isArray(d.notes)||Array.isArray(d.items))){
        const n=normalize(d);
        try{ localStorage.setItem(KEY,JSON.stringify(n)); }catch(e){} // 回写规范化/迁移后的结构
        return n;
      }
    }catch(e){}
    try{ localStorage.setItem(KEY+'_backup_'+Date.now(),raw); }catch(e){}
  }
  const s={notes:[],groups:[]};
  try{ localStorage.setItem(KEY,JSON.stringify(s)); }catch(e){}
  return s;
}
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(DATA)); }catch(e){ toast('保存失败：存储空间不足'); } }

/* ==================== 渲染分发 ==================== */
function renderInto(c){ container=c; render(); }
/* 进入聊天时切到沉浸式：铺满内容区、输入栏贴底；返回列表/其他模块时清除 */
function setImmersive(on){
  const el=document.getElementById('stageContent');
  if(el) el.classList.toggle('mm-chat-mode',on);
}
function render(){
  if(!container) return;
  if(ui.screen==='chat' && curNote()) renderChat();
  else { ui.screen='list'; renderList(); }
}

/* ==================== 一级：笔记列表 ==================== */
function visibleNotes(){
  let list=DATA.notes.slice();
  if(ui.filter==='fav') list=list.filter(n=>n.fav);
  if(ui.group!=='all') list=list.filter(n=>n.group===ui.group);
  if(ui.query){ const q=ui.query.toLowerCase(); list=list.filter(n=>((n.name||'')+' '+(n.desc||'')+' '+n.msgs.map(m=>m.text).join(' ')).toLowerCase().indexOf(q)>=0); }
  // 置顶优先，其后按更新时间倒序
  return list.sort((a,b)=>((b.pinned?1:0)-(a.pinned?1:0))||(b.updated||'').localeCompare(a.updated||''));
}
function renderList(){
  setImmersive(false);
  const totalUnread=DATA.notes.reduce((s,n)=>s+(n.unread||0),0);
  container.innerHTML=`
    <div class="mm-top">
      <button class="mm-top-btn" data-mm-search title="搜索"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button>
      <button class="mm-top-btn ${ui.filter==='fav'?'on':''}" data-mm-fav title="只看收藏"><svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.8.9-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.2l5.8-.9z"/></svg></button>
      <div class="mm-top-title">自言自语${totalUnread?'<i class="mm-dot"></i>':''}</div>
      <button class="mm-top-btn" data-mm-add title="新建笔记"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
    </div>
    ${ui.searchOpen?`<div class="mm-search"><input type="text" id="mmSearchInput" placeholder="搜索笔记或内容…" maxlength="60"><button data-mm-search-close>✕</button></div>`:''}
    <div class="mm-tabbar">
      <button class="mm-tab ${ui.tab==='notes'?'active':''}" data-mm-tab="notes">笔记</button>
      <button class="mm-tab ${ui.tab==='review'?'active':''}" data-mm-tab="review">回忆</button>
      <button class="mm-tab ${ui.tab==='settings'?'active':''}" data-mm-tab="settings">设置</button>
    </div>
    <div class="mm-panel" id="mmPanel">${ui.tab==='notes'?listHTML():ui.tab==='review'?reviewHTML():settingsHTML()}</div>
    <button class="mm-feather" data-mm-add title="新建笔记">
      <svg viewBox="0 0 24 24"><path d="M20.2 3.8c-2-2-5.1-2-7.1 0L4 12.9V20h7.1l9.1-9.1c2-2 2-5.1 0-7.1zM14.5 6.5l3 3M4 20l5-1"/></svg>
    </button>
  `;
  bindList();
  bindPanel();
}
function listHTML(){
  const notes=visibleNotes();
  const chips=`<div class="mm-groupchips">
    <button class="mm-gchip ${ui.filter==='all'?'active':''}" data-mm-filter="all">全部</button>
    ${DATA.groups.map(g=>`<button class="mm-gchip ${ui.group===g.name?'active':''}" data-mm-group="${esc(g.name)}">${esc(g.icon||'📁')} ${esc(g.name)}</button>`).join('')}
  </div>`;
  if(!notes.length){
    return chips+`<div class="mm-empty">${ui.query||ui.filter==='fav'||ui.group!=='all'?'没有符合条件的笔记':'还没有笔记，点右上角 ＋ 或羽毛笔新建一本 ✒️'}</div>`;
  }
  return chips+`<div class="mm-notes">${notes.map(n=>{
    const last=n.msgs[n.msgs.length-1];
    const preview=last?((last.todo?(last.done?'✓ ':'○ '):'')+(last.type==='sys'?'[系统] ':'')+(last.text||(last.img?'[图片]':''))):'暂无内容';
    return `<div class="mm-swipe" data-swipe>
      <div class="mm-swipe-actions">
        <button class="mm-sw-act pin ${n.pinned?'on':''}" data-mm-pin="${n.id}" title="置顶/取消置顶">${n.pinned?'取消':'置顶'}</button>
        <button class="mm-sw-act edit" data-mm-editnote="${n.id}" title="编辑">编辑</button>
        <button class="mm-sw-act del" data-mm-delnote="${n.id}" title="删除">删除</button>
      </div>
      <div class="mm-note-card" data-mm-open="${n.id}">
        ${n.pinned?'<span class="mm-pinned-tag">📌</span>':''}
        <div class="mm-nc-icon" style="background:${n.color==='rainbow'?'linear-gradient(135deg,#f26d6d,#f2ce5b,#7fc98b,#5bc7ce,#8e7ce8)':esc(n.color)}">${esc(n.icon||'📝')}${n.unread?'<i class="mm-nc-badge">'+n.unread+'</i>':''}</div>
        <div class="mm-nc-main">
          <div class="mm-nc-name">${esc(n.name)}${n.msgs.length?' <span>('+n.msgs.length+')</span>':''}</div>
          <div class="mm-nc-preview">${esc(preview)}</div>
        </div>
        <div class="mm-nc-side"><span class="mm-nc-time">${hhmm(n.updated)}</span><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></div>
      </div>
    </div>`;
  }).join('')}</div>`;
}
function bindList(){
  const c=container;
  openSwipe=null;
  c.querySelectorAll('[data-mm-tab]').forEach(b=>b.addEventListener('click',()=>{ ui.tab=b.dataset.mmTab; renderList(); }));
  c.querySelector('[data-mm-search]')?.addEventListener('click',()=>{ ui.searchOpen=!ui.searchOpen; if(!ui.searchOpen)ui.query=''; renderList(); });
  c.querySelector('[data-mm-search-close]')?.addEventListener('click',()=>{ ui.searchOpen=false; ui.query=''; renderList(); });
  const si=$('mmSearchInput'); si?.addEventListener('input',()=>{ ui.query=si.value.trim(); const p=$('mmPanel'); if(p){ p.innerHTML=listHTML(); bindPanelFilters(); bindSwipes(); } });
  c.querySelector('[data-mm-fav]')?.addEventListener('click',()=>{ ui.filter=ui.filter==='fav'?'all':'fav'; ui.tab='notes'; renderList(); });
  c.querySelectorAll('[data-mm-add]').forEach(b=>b.addEventListener('click',()=>openNoteForm(null)));
  c.querySelectorAll('[data-mm-open]').forEach(b=>b.addEventListener('click',()=>{
    if(swipeJustEnded) return; // 刚结束左滑，吞掉这一次点击
    if(openSwipe){ closeAllSwipe(); return; } // 有卡片处于左滑状态，先收起
    ui.noteId=b.dataset.mmOpen; ui.screen='chat'; ui.todoMode=false; pendingImg=null;
    const n=curNote(); if(n){ n.unread=0; save(); }
    render();
  }));
  // 左滑操作区按钮
  c.querySelectorAll('[data-mm-pin]').forEach(b=>b.addEventListener('click',()=>{
    const n=DATA.notes.find(x=>x.id===b.dataset.mmPin); if(!n)return;
    // 不刷新 updated：置顶靠 pinned 字段排序，取消置顶后回到原时间顺序，更符合直觉
    n.pinned=!n.pinned; save(); renderList(); toast(n.pinned?'已置顶 📌':'已取消置顶');
  }));
  c.querySelectorAll('[data-mm-editnote]').forEach(b=>b.addEventListener('click',()=>{ closeAllSwipe(); openNoteForm(b.dataset.mmEditnote); }));
  c.querySelectorAll('[data-mm-delnote]').forEach(b=>b.addEventListener('click',()=>{
    const n=DATA.notes.find(x=>x.id===b.dataset.mmDelnote); if(!n)return;
    if(!confirm('删除《'+n.name+'》及其全部消息？'))return;
    DATA.notes=DATA.notes.filter(x=>x.id!==n.id); save(); renderList(); toast('笔记已删除');
  }));
  bindSwipes();
}
/* ---------- 笔记卡片左滑手势 ---------- */
function closeAllSwipe(){
  if(!container) return;
  container.querySelectorAll('.mm-swipe.open').forEach(s=>{
    s.classList.remove('open');
    const card=s.querySelector('.mm-note-card'); if(card) card.style.transform='';
  });
  openSwipe=null;
}
function bindSwipes(){
  if(!container) return;
  container.querySelectorAll('.mm-swipe').forEach(sw=>{
    const card=sw.querySelector('.mm-note-card'); if(!card) return;
    let sx=0, sy=0, dx=0, dragging=false, decided=false, horiz=false, startOpen=false;
    const openW=()=>{ const a=sw.querySelector('.mm-swipe-actions'); return a?a.offsetWidth:240; };
    card.addEventListener('touchstart',e=>{
      if(e.touches.length!==1) return;
      sx=e.touches[0].clientX; sy=e.touches[0].clientY;
      dx=0; dragging=true; decided=false; horiz=false;
      startOpen=sw.classList.contains('open');
    },{passive:true});
    card.addEventListener('touchmove',e=>{
      if(!dragging) return;
      const mx=e.touches[0].clientX-sx, my=e.touches[0].clientY-sy;
      if(!decided){
        if(Math.abs(mx)<6 && Math.abs(my)<6) return;
        decided=true; horiz=Math.abs(mx)>Math.abs(my);
        if(horiz && openSwipe && openSwipe!==sw){ // 打开别的卡片时先收起
          openSwipe.classList.remove('open'); const oc=openSwipe.querySelector('.mm-note-card'); if(oc) oc.style.transform='';
        }
      }
      if(!horiz) return;
      e.preventDefault();
      let base=startOpen?-openW():0;
      let x=base+mx; const lo=-openW();
      if(x>0) x=0; if(x<lo) x=lo;
      dx=x; card.style.transform='translateX('+x+'px)';
    },{passive:false});
    card.addEventListener('touchend',()=>{
      if(!dragging) return; dragging=false;
      if(!decided||!horiz) return;
      const lo=-openW();
      if(dx<lo/2){ sw.classList.add('open'); card.style.transform='translateX('+lo+'px)'; openSwipe=sw; }
      else { sw.classList.remove('open'); card.style.transform=''; if(openSwipe===sw) openSwipe=null; }
      swipeJustEnded=true; setTimeout(()=>{ swipeJustEnded=false; },80);
    });
  });
}
function bindPanelFilters(){
  const c=container;
  c.querySelectorAll('[data-mm-filter]').forEach(b=>b.addEventListener('click',()=>{ ui.filter=b.dataset.mmFilter; ui.group='all'; renderList(); }));
  c.querySelectorAll('[data-mm-group]').forEach(b=>b.addEventListener('click',()=>{ ui.group=b.dataset.mmGroup; ui.filter='all'; renderList(); }));
}

/* ==================== 二级：笔记内聊天室 ==================== */
function renderChat(){
  const n=curNote(); if(!n){ ui.screen='list'; renderList(); return; }
  setImmersive(true);
  const bgc=bgCss(n.bg);
  container.innerHTML=`
    <div class="mm-chat" ${bgc?'style="background:'+bgc+'"':''}>
      <div class="mm-chat-head">
        <button class="mm-ch-back" data-mm-back title="返回"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
        <button class="mm-ch-name" data-mm-menu-btn>${esc(n.icon||'')} ${esc(n.name)}</button>
        <button class="mm-ch-more" data-mm-menu-btn title="更多"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button>
      </div>
      <div class="mm-chat-menu" id="mmChatMenu" hidden>
        <button data-mm-bg>🖼️ 设置聊天背景</button>
        <button data-mm-editnote>✏️ 编辑笔记</button>
        <button data-mm-favnote>${n.fav?'★ 取消收藏':'☆ 收藏笔记'}</button>
        <button data-mm-clearmsg>🧹 清空消息</button>
        <button class="danger" data-mm-delnote>🗑 删除笔记</button>
      </div>
      <div class="mm-chat-body" id="mmChatBody">${chatHTML(n)}</div>
      <div class="mm-pending-wrap" id="mmPendingWrap" hidden></div>
      <div class="mm-inputbar">
        <button class="mm-in-circle ${ui.todoMode?'on':''}" data-mm-todomode title="待办模式"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg></button>
        <textarea id="mmChatInput" class="mm-in-input" rows="1" placeholder="今天有什么新想法？" maxlength="300" autocomplete="off"></textarea>
        <button class="mm-in-emoji" data-mm-image title="发送图片"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.4"/><path d="M4 17l5-5 4 4 2-2 5 5"/></svg></button>
        <button class="mm-in-send" data-mm-send title="发送"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-3-6-7-2z"/></svg></button>
      </div>
      <input type="file" id="mmChatImageFile" accept="image/*" hidden>
    </div>`;
  bindChat();
  scrollBottom();
}
function chatHTML(n){
  const msgs=n.msgs.slice().sort((a,b)=>(a.time||'').localeCompare(b.time||''));
  if(!msgs.length) return `<div class="mm-chat-empty">这本笔记还没说话<br>在下面写下第一句吧 💬</div>`;
  const groups=[]; let cur=null;
  msgs.forEach(m=>{
    const day=(m.time||'').slice(0,10)||'未知';
    if(!cur||cur.day!==day){ cur={day,items:[]}; groups.push(cur); }
    cur.items.push(m);
  });
  return groups.map(g=>`
    <div class="mm-daysep"><span>${dayLabel(g.day)}</span></div>
    ${g.items.map(m=>{
      if(m.type==='sys') return `<div class="mm-row sys"><div class="mm-sysbubble">${esc(m.text)}</div><div class="mm-time">${hhmm(m.time)}</div></div>`;
      return `<div class="mm-row">
        <div class="mm-time">${hhmm(m.time)}</div>
        <div class="mm-bwrap">
          ${m.todo?`<button class="mm-check ${m.done?'done':''}" data-mm-msg-toggle="${m.id}" title="完成">${m.done?'✓':''}</button>`:''}
          <div class="mm-bubble ${m.done?'done':''} ${m.img?'has-img':''}" style="--bubble:${esc(m.color||BUBBLE_GREEN)}" data-mm-msg-edit="${m.id}" title="点击编辑">
            ${m.img?`<img class="mm-msg-img" src="${esc(m.img)}" alt="图片" data-mm-imgview="${m.id}">`:''}
            ${m.text?`<span class="mm-btext">${m.icon?`<span class="mm-bicon">${esc(m.icon)}</span>`:''}${esc(m.text)}</span>`:''}
            ${m.img?`<span class="mm-img-edit" data-mm-imgedit="${m.id}" title="编辑/删除">✎</span>`:''}
          </div>
        </div>
      </div>`;
    }).join('')}
  `).join('');
}
function scrollBottom(){ const b=$('mmChatBody'); if(b) b.scrollTop=b.scrollHeight; }
/* 输入框随内容自动增高（最多约 5 行），发送后复位 */
function autoGrow(el){
  const min=40, max=112;
  el.style.height='0px';                 // 归零后 scrollHeight 即内容真实高度
  const need=Math.max(min, el.scrollHeight);
  el.style.height=Math.min(need,max)+'px';
  el.style.overflowY=need>max?'auto':'hidden';
}
function bindChat(){
  const c=container;
  c.querySelector('[data-mm-back]')?.addEventListener('click',()=>{ pendingImg=null; ui.screen='list'; renderList(); });
  c.querySelectorAll('[data-mm-menu-btn]').forEach(b=>b.addEventListener('click',()=>{ const m=$('mmChatMenu'); if(m) m.hidden=!m.hidden; }));
  const menu=$('mmChatMenu');
  menu?.addEventListener('click',e=>{ if(e.target===menu) menu.hidden=true; });
  c.querySelector('[data-mm-bg]')?.addEventListener('click',()=>{ $('mmChatMenu').hidden=true; openBgForm(); });
  c.querySelector('[data-mm-editnote]')?.addEventListener('click',()=>{ $('mmChatMenu').hidden=true; openNoteForm(ui.noteId); });
  c.querySelector('[data-mm-favnote]')?.addEventListener('click',()=>{ const n=curNote(); if(!n)return; n.fav=!n.fav; save(); $('mmChatMenu').hidden=true; renderChat(); toast(n.fav?'已收藏 ★':'已取消收藏'); });
  c.querySelector('[data-mm-clearmsg]')?.addEventListener('click',()=>{ const n=curNote(); if(!n)return; if(!confirm('清空这本笔记的全部消息？'))return; n.msgs=[]; n.updated=nowISO(); save(); $('mmChatMenu').hidden=true; renderChat(); toast('消息已清空'); });
  c.querySelector('[data-mm-delnote]')?.addEventListener('click',()=>{ if(!confirm('删除这本笔记及其全部消息？'))return; DATA.notes=DATA.notes.filter(n=>n.id!==ui.noteId); save(); ui.noteId=null; ui.screen='list'; renderList(); toast('笔记已删除'); });
  c.querySelector('[data-mm-todomode]')?.addEventListener('click',()=>{ ui.todoMode=!ui.todoMode; c.querySelector('[data-mm-todomode]').classList.toggle('on',ui.todoMode); toast(ui.todoMode?'待办模式：新消息带勾选圈':'普通模式'); });
  // 图片上传：选择后先暂存，可与文字一起发送，也可直接单独发送
  c.querySelector('[data-mm-image]')?.addEventListener('click',()=>$('mmChatImageFile')?.click());
  $('mmChatImageFile')?.addEventListener('change',e=>{
    const file=e.target.files&&e.target.files[0]; if(!file) return;
    if(!/^image\//.test(file.type)){ toast('请选择图片文件'); e.target.value=''; return; }
    toast('图片处理中…');
    compressImg(file,1000,.68).then(data=>{ pendingImg=data; renderPendingImg(); toast('图片已就绪：可加文字一起发送，或直接点发送'); }).catch(()=>toast('图片处理失败'));
    e.target.value='';
  });
  renderPendingImg();
  bindMsgList();
  const inp=$('mmChatInput');
  if(inp){
    autoGrow(inp);
    inp.addEventListener('input',()=>autoGrow(inp));
    let composing=false;
    inp.addEventListener('compositionstart',()=>composing=true);
    inp.addEventListener('compositionend',()=>composing=false);
    inp.addEventListener('keydown',e=>{
      if(e.key==='Enter' && !e.shiftKey && !composing){ e.preventDefault(); sendMsg(); }
    });
  }
  c.querySelector('[data-mm-send]')?.addEventListener('click',sendMsg);
}
/* 仅消息气泡的勾选/编辑：每次刷新消息列表后重绑，避免重复绑定输入栏按钮 */
function bindMsgList(){
  const c=container;
  c.querySelectorAll('[data-mm-msg-toggle]').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); const n=curNote(); if(!n)return; const m=n.msgs.find(x=>x.id===b.dataset.mmMsgToggle); if(!m)return; m.done=!m.done; n.updated=nowISO(); save(); const body=$('mmChatBody'); if(body) body.innerHTML=chatHTML(n); bindMsgList(); toast(m.done?'完成啦 ✓':'已取消完成'); }));
  c.querySelectorAll('[data-mm-msg-edit]').forEach(b=>b.addEventListener('click',()=>openMsgForm(b.dataset.mmMsgEdit)));
  // 图片气泡上的编辑角标：纯图片消息也能编辑/删除（阻止冒泡，避免与图片查看冲突）
  c.querySelectorAll('[data-mm-imgedit]').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); openMsgForm(b.dataset.mmImgedit); }));
  // 点击图片放大查看（阻止冒泡，避免触发编辑）
  c.querySelectorAll('[data-mm-imgview]').forEach(img=>img.addEventListener('click',e=>{ e.stopPropagation(); openImgViewer(img.src); }));
}
/* 待发送图片预览条：显示暂存图片，可移除；发送时随文字一起发出 */
function renderPendingImg(){
  const wrap=$('mmPendingWrap'); if(!wrap) return;
  if(!pendingImg){ wrap.hidden=true; wrap.innerHTML=''; return; }
  wrap.hidden=false;
  wrap.innerHTML=`<div class="mm-pending">
    <img class="mm-pending-thumb" src="${esc(pendingImg)}" alt="待发送图片">
    <div class="mm-pending-info"><span>图片已就绪</span><small>输入文字一起发送，或直接点发送</small></div>
    <button type="button" class="mm-pending-del" data-mm-pending-del title="移除图片">×</button>
  </div>`;
  wrap.querySelector('[data-mm-pending-del]')?.addEventListener('click',()=>{
    pendingImg=null; renderPendingImg();
  });
}
/* 图片放大查看 */
function openImgViewer(src){
  let v=$('mmImgViewer');
  if(!v){
    v=document.createElement('div'); v.id='mmImgViewer'; v.className='mm-img-viewer'; v.hidden=true;
    v.innerHTML='<img src="" alt="图片预览"><div class="mm-img-viewer-tip">点击任意处关闭</div>';
    document.body.appendChild(v);
    v.addEventListener('click',()=>v.hidden=true);
  }
  v.querySelector('img').src=src; v.hidden=false;
}
function sendMsg(){
  const n=curNote(); if(!n) return;
  const inp=$('mmChatInput'); const text=inp?inp.value.trim():'';
  if(!text && !pendingImg){ toast('先写点什么，或选一张图片'); return; }
  const msg={id:mid(),text,time:nowISO(),type:'me',todo:ui.todoMode,done:false,icon:'',color:BUBBLE_GREEN};
  if(pendingImg){ msg.img=pendingImg; pendingImg=null; }
  n.msgs.push(msg);
  n.updated=nowISO(); save();
  if(inp){ inp.value=''; autoGrow(inp); }
  renderPendingImg();
  const body=$('mmChatBody'); if(body) body.innerHTML=chatHTML(n);
  bindMsgList(); scrollBottom();
}

/* ==================== 回忆 ==================== */
function groupColor(name){ const g=DATA.groups.find(x=>x.name===name); return (g&&g.color)||COLORS[0]; }
function reviewHTML(){
  const notes=DATA.notes;
  const msgs=notes.reduce((s,n)=>s+n.msgs.length,0);
  const ym=nowISO().slice(0,7);
  const thisMonth=notes.reduce((s,n)=>s+n.msgs.filter(m=>(m.time||'').slice(0,7)===ym).length,0);
  const todos=notes.reduce((s,n)=>s+n.msgs.filter(m=>m.todo).length,0);
  const done=notes.reduce((s,n)=>s+n.msgs.filter(m=>m.todo&&m.done).length,0);
  const days=new Set(notes.reduce((a,n)=>a.concat(n.msgs.map(m=>(m.time||'').slice(0,10))),[]).filter(Boolean)).size;
  const gc={}; notes.forEach(n=>{ const g=n.group||'未分组'; gc[g]=(gc[g]||0)+1; });
  // 翻翻旧账只从「有文字」的消息里抽取：纯图片消息在气泡里显示为空，不参与回忆
  const all=notes.reduce((a,n)=>a.concat(n.msgs.filter(m=>m.text&&m.text.trim()).map(m=>({...m,note:n.name}))),[]);
  const rnd=all.length?all[Math.floor(Math.random()*all.length)]:null;
  return `
    <div class="mm-stats">
      <div class="mms"><b>${notes.length}</b><span>笔记本</span></div>
      <div class="mms"><b>${thisMonth}</b><span>本月</span></div>
      <div class="mms"><b>${done}/${todos}</b><span>待办完成</span></div>
      <div class="mms"><b>${days}</b><span>记录天数</span></div>
    </div>
    <div class="mm-section-title">📂 分组分布</div>
    <div class="mm-gcards">${Object.keys(gc).length?Object.keys(gc).map(g=>`<button class="mm-gcard" data-mm-group="${esc(g)}"><span class="mm-gdot" style="background:${groupColor(g)}"></span><b>${esc(g)}</b><small>${gc[g]} 本</small></button>`).join(''):'<div class="mm-empty">还没有分组</div>'}</div>
    <div class="mm-section-title">🎲 翻翻旧账</div>
    <div class="mm-memory">${rnd?`<div class="mm-mem-note">来自《${esc(rnd.note)}》</div><div class="mm-mem-bubble" style="--bubble:${esc(rnd.color||BUBBLE_GREEN)}">${rnd.icon?esc(rnd.icon)+' ':''}${esc(rnd.text)}</div><div class="mm-mem-meta">${esc((rnd.time||'').slice(0,16).replace('T',' '))}</div>`:'<div class="mm-empty">多写几句，回忆才精彩</div>'}</div>
    <button class="mm-shuffle" data-mm-shuffle>🔀 换一条</button>
    ${window.MoodAnalysis?window.MoodAnalysis.renderHTML(DATA.notes):''}
  `;
}

/* ==================== 设置 ==================== */
function settingsHTML(){
  return `
    <div class="mm-section-title">📁 我的分组</div>
    <div class="mm-glist">
      ${DATA.groups.length?DATA.groups.map(g=>`
        <div class="mm-gitem">
          <span class="mm-gico">${esc(g.icon||'📁')}</span>
          <span class="mm-gname">${esc(g.name)}</span>
          <button class="mm-gdel" data-mm-gdel="${esc(g.id)}" title="删除分组">🗑</button>
        </div>`).join(''):'<div class="mm-empty">还没有分组，添加一个吧</div>'}
    </div>
    <div class="mm-addgroup">
      <input type="text" id="mmNewGroup" placeholder="新分组名称" maxlength="12" autocomplete="off">
      <button data-mm-gadd>＋ 添加</button>
    </div>
    <div class="mm-section-title">ℹ️ 关于</div>
    <div class="mm-settings-note">每个笔记都有独立的聊天背景、图标和颜色。所有内容仅保存在本机浏览器，不会上传。建议在「设置 → 导出全部」里定期备份为 Excel。</div>
    <button class="mm-clear" data-mm-clearall>🗑 清空全部自言自语</button>
  `;
}
function addGroup(){
  const inp=$('mmNewGroup'); const name=inp?inp.value.trim():'';
  if(!name){ toast('请输入分组名称'); return; }
  if(DATA.groups.some(g=>g.name===name)){ toast('分组已存在'); return; }
  DATA.groups.push({id:bid(),name,icon:'📁',color:COLORS[DATA.groups.length%COLORS.length]});
  save(); const p=$('mmPanel'); if(p) p.innerHTML=settingsHTML(); bindSettings(); toast('分组已添加');
}
function bindSettings(){
  const p=$('mmPanel'); if(!p) return;
  p.querySelectorAll('[data-mm-group]').forEach(b=>b.addEventListener('click',()=>{ ui.group=b.dataset.mmGroup; ui.filter='all'; ui.tab='notes'; renderList(); }));
  p.querySelector('[data-mm-shuffle]')?.addEventListener('click',()=>{ const x=$('mmPanel'); if(x) x.innerHTML=reviewHTML(); bindSettings(); });
  p.querySelectorAll('[data-mm-gdel]').forEach(b=>b.addEventListener('click',()=>{
    const id=b.dataset.mmGdel; const g=DATA.groups.find(x=>x.id===id); if(!g) return;
    if(!confirm('删除分组「'+g.name+'」？笔记会变为未分组。')) return;
    DATA.groups=DATA.groups.filter(x=>x.id!==id);
    DATA.notes.forEach(n=>{ if(n.group===g.name) n.group=''; });
    save(); const x=$('mmPanel'); if(x) x.innerHTML=settingsHTML(); bindSettings(); toast('已删除分组');
  }));
  p.querySelector('[data-mm-gadd]')?.addEventListener('click',addGroup);
  $('mmNewGroup')?.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); addGroup(); } });
  p.querySelector('[data-mm-clearall]')?.addEventListener('click',clearAll);
}

/* 让面板里的筛选/回忆/设置在 renderList 后都能绑定 */
function bindPanel(){ bindPanelFilters(); bindSettings(); }

/* ==================== 笔记编辑面板（图2） ==================== */
function ensureNoteOverlay(){
  if($('mmNoteOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='mmNoteOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet mm-note-sheet" role="dialog" aria-modal="true">
      <div class="sheet-head">
        <button class="icon-btn close" id="mmnClose" aria-label="关闭">×</button>
        <h2 id="mmnTitle">新建笔记</h2>
        <button class="icon-btn ok" id="mmnSave" aria-label="保存">✓</button>
      </div>
      <div class="mm-note-form">
        <div class="mm-np-iconwrap"><div class="mm-np-icon" id="mmnIconPreview">📝</div></div>
        <div class="mm-np-row"><input type="text" id="mmnName" placeholder="未命名笔记" maxlength="24"><span>✎</span></div>
        <div class="mm-np-row"><input type="text" id="mmnDesc" placeholder="描述" maxlength="60"><span>☰</span></div>
        <div class="mm-np-row"><select id="mmnGroup"><option value="">分组</option></select><span>›</span></div>
        <div class="mm-np-tabs">
          <button type="button" class="mm-npt active" data-mmnp="symbol">符号</button>
          <button type="button" class="mm-npt" data-mmnp="icon">图标</button>
          <button type="button" class="mm-npt" data-mmnp="custom">自定义</button>
        </div>
        <div class="mm-np-color"><div class="mm-colors" id="mmnColors"></div></div>
        <div class="mm-np-icons" id="mmnIcons"></div>
        <button type="button" class="btn danger" id="mmnDel" hidden>删除这本笔记</button>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('mmnClose').addEventListener('click',closeNoteForm);
  div.addEventListener('click',e=>{ if(e.target===div) closeNoteForm(); });
  $('mmnSave').addEventListener('click',saveNoteForm);
  $('mmnDel').addEventListener('click',delNoteForm);
  div.querySelectorAll('[data-mmnp]').forEach(b=>b.addEventListener('click',()=>{
    div.querySelectorAll('[data-mmnp]').forEach(x=>x.classList.toggle('active',x===b));
    renderNoteIcons(b.dataset.mmnp);
  }));
}
function renderNoteColors(){
  const box=$('mmnColors'); if(!box) return;
  let html=COLORS.map(c=>`<button type="button" class="mm-color ${pickColor===c?'sel':''}" data-mmnc="${c}" style="background:${c}"></button>`).join('');
  html+=`<button type="button" class="mm-color rainbow ${pickColor==='rainbow'?'sel':''}" data-mmnc="rainbow"></button>`;
  box.innerHTML=html;
  box.querySelectorAll('[data-mmnc]').forEach(b=>b.addEventListener('click',()=>{
    pickColor=b.dataset.mmnc;
    box.querySelectorAll('[data-mmnc]').forEach(x=>x.classList.toggle('sel',x===b));
    updateIconPreview();
  }));
}
function renderNoteIcons(mode){
  const box=$('mmnIcons'); if(!box) return;
  if(mode==='symbol'){
    box.innerHTML=`<div class="mm-icon-grid">${SYMBOLS.map(s=>`<button type="button" class="mm-ipick ${pickIcon===s?'sel':''}" data-mmni="${esc(s)}">${s}</button>`).join('')}</div>`;
  }else if(mode==='icon'){
    box.innerHTML=ICON_GROUPS.map(g=>`<div class="mm-icat"><div class="mm-icat-name">${g.name}</div><div class="mm-icon-grid">${g.icons.map(s=>`<button type="button" class="mm-ipick ${pickIcon===s?'sel':''}" data-mmni="${esc(s)}">${s}</button>`).join('')}</div></div>`).join('');
  }else{
    box.innerHTML=`<div class="mm-custom-ico"><input type="text" id="mmnCustomIcon" maxlength="6" placeholder="输入任意 emoji 或字母" value="${esc(pickIcon)}"><button type="button" id="mmnCustomOk">确定</button></div>`;
    $('mmnCustomOk')?.addEventListener('click',()=>{ pickIcon=($('mmnCustomIcon')?.value||'').trim(); updateIconPreview(); toast(pickIcon?'已选择图标':'已清除图标'); });
  }
  box.querySelectorAll('[data-mmni]').forEach(b=>b.addEventListener('click',()=>{
    pickIcon=b.dataset.mmni;
    box.querySelectorAll('[data-mmni]').forEach(x=>x.classList.toggle('sel',x===b));
    updateIconPreview();
  }));
}
function updateIconPreview(){
  const el=$('mmnIconPreview'); if(!el) return;
  el.textContent=pickIcon||'📝';
  el.style.background=pickColor==='rainbow'?'linear-gradient(135deg,#f26d6d,#f2ce5b,#7fc98b,#5bc7ce,#8e7ce8)':pickColor;
}
function openNoteForm(id){
  ensureNoteOverlay(); editingNote=id||null;
  const n=id?DATA.notes.find(x=>x.id===id):null;
  pickIcon=n?(n.icon||'📝'):'📝';
  pickColor=n?(n.color||COLORS[0]):COLORS[0];
  $('mmnTitle').textContent=n?'编辑笔记':'新建笔记';
  $('mmnName').value=n?n.name:'';
  $('mmnDesc').value=n?n.desc:'';
  const sel=$('mmnGroup');
  sel.innerHTML='<option value="">分组</option>'+DATA.groups.map(g=>`<option value="${esc(g.name)}">${esc(g.icon||'📁')} ${esc(g.name)}</option>`).join('');
  sel.value=n?(n.group||''):'';
  $('mmnDel').hidden=!n;
  renderNoteColors();
  const tabs=$('mmNoteOverlay').querySelectorAll('[data-mmnp]');
  tabs.forEach((b,i)=>b.classList.toggle('active',i===0));
  renderNoteIcons('symbol');
  updateIconPreview();
  $('mmNoteOverlay').hidden=false;
}
function closeNoteForm(){ $('mmNoteOverlay').hidden=true; editingNote=null; }
function saveNoteForm(){
  const name=$('mmnName').value.trim()||'未命名笔记';
  const desc=$('mmnDesc').value.trim();
  const group=$('mmnGroup').value;
  if(editingNote){
    const n=DATA.notes.find(x=>x.id===editingNote);
    if(n){ n.name=name; n.desc=desc; n.group=group; n.icon=pickIcon; n.color=pickColor; n.updated=nowISO(); }
    toast('笔记已更新');
  }else{
    DATA.notes.push({id:bid(),name,desc,group,icon:pickIcon,color:pickColor,bg:'',fav:false,unread:0,created:nowISO(),updated:nowISO(),msgs:[]});
    toast('新笔记已创建 📓');
  }
  save(); closeNoteForm();
  if(ui.screen==='chat') renderChat(); else renderList();
}
function delNoteForm(){
  if(!editingNote) return; if(!confirm('删除这本笔记及其全部消息？')) return;
  DATA.notes=DATA.notes.filter(n=>n.id!==editingNote); save();
  const wasChat=ui.screen==='chat'&&ui.noteId===editingNote;
  closeNoteForm();
  if(wasChat){ ui.noteId=null; ui.screen='list'; renderList(); } else renderList();
  toast('笔记已删除');
}

/* ==================== 消息编辑面板 ==================== */
function openMsgForm(id){
  const n=curNote(); if(!n) return;
  const m=n.msgs.find(x=>x.id===id); if(!m) return;
  let div=$('mmMsgOverlay');
  if(!div){
    div=document.createElement('div'); div.className='overlay'; div.id='mmMsgOverlay'; div.hidden=true;
    div.innerHTML=`<div class="sheet sheet-sm" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2>编辑消息</h2><button class="icon-btn close" id="mmgClose">×</button></div>
      <div class="record-form">
        <div class="field" id="mmgImgField" hidden><label>图片</label>
          <div class="mmg-img-row"><img id="mmgImgPreview" src="" alt="图片"><button type="button" class="btn ghost" id="mmgImgDel">移除图片</button></div>
        </div>
        <div class="field"><label>内容</label><textarea id="mmgText" rows="4" maxlength="300"></textarea></div>
        <div class="form-actions">
          <button type="button" class="btn danger" id="mmgDel">删除</button>
          <button type="button" class="btn ghost" id="mmgCancel">取消</button>
          <button type="button" class="btn solid" id="mmgSave">保存</button>
        </div>
      </div>
    </div>`;
    document.body.appendChild(div);
    $('mmgClose').addEventListener('click',()=>div.hidden=true);
    $('mmgCancel').addEventListener('click',()=>div.hidden=true);
    div.addEventListener('click',e=>{ if(e.target===div) div.hidden=true; });
    $('mmgSave').addEventListener('click',()=>{
      const nn=curNote(); if(!nn) return;
      const mm=nn.msgs.find(x=>x.id===div._id); if(!mm) return;
      const v=$('mmgText').value.trim(); if(!v && !mm.img){ toast('内容不能为空'); return; }
      mm.text=v; nn.updated=nowISO(); save(); div.hidden=true;
      const body=$('mmChatBody'); if(body) body.innerHTML=chatHTML(nn);
      bindMsgList(); toast('已更新');
    });
    $('mmgDel').addEventListener('click',()=>{
      const nn=curNote(); if(!nn) return;
      if(!confirm('删除这条消息？')) return;
      nn.msgs=nn.msgs.filter(x=>x.id!==div._id); nn.updated=nowISO(); save(); div.hidden=true;
      const body=$('mmChatBody'); if(body) body.innerHTML=chatHTML(nn);
      bindMsgList(); toast('已删除');
    });
    $('mmgImgDel').addEventListener('click',()=>{
      const nn=curNote(); if(!nn) return;
      const mm=nn.msgs.find(x=>x.id===div._id); if(!mm||!mm.img) return;
      if(!mm.text.trim() && !confirm('这条消息只有图片，移除图片将删除这条消息，继续？')) return;
      if(mm.text.trim()){ mm.img=''; nn.updated=nowISO(); save(); div.hidden=true; }
      else { nn.msgs=nn.msgs.filter(x=>x.id!==div._id); nn.updated=nowISO(); save(); div.hidden=true; }
      const body=$('mmChatBody'); if(body) body.innerHTML=chatHTML(nn);
      bindMsgList(); toast('图片已移除');
    });
  }
  div._id=id;
  $('mmgText').value=m.text;
  const imgField=$('mmgImgField');
  if(imgField){ imgField.hidden=!m.img; if(m.img) $('mmgImgPreview').src=m.img; }
  div.hidden=false;
}

/* ==================== 聊天背景面板 ==================== */
function ensureBgOverlay(){
  if($('mmBgOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='mmBgOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2>设置聊天背景</h2><button class="icon-btn close" id="mmbgClose">×</button></div>
      <div class="record-form">
        <div class="field"><label>预设背景</label>
          <div class="mm-bg-grid" id="mmBgGrid"></div>
        </div>
        <div class="field"><label>或上传图片</label>
          <button type="button" class="btn ghost" id="mmBgUpload">🖼️ 从相册选择图片</button>
          <input type="file" id="mmBgFile" accept="image/*" hidden>
        </div>
        <button type="button" class="btn ghost" id="mmBgReset">恢复默认背景</button>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('mmbgClose').addEventListener('click',()=>div.hidden=true);
  div.addEventListener('click',e=>{ if(e.target===div) div.hidden=true; });
  $('mmBgUpload').addEventListener('click',()=>$('mmBgFile').click());
  $('mmBgFile').addEventListener('change',e=>{
    const file=e.target.files[0]; if(!file) return;
    compressImg(file,1000,.6).then(data=>{
      const n=curNote(); if(n){ n.bg=data; save(); $('mmBgOverlay').hidden=true; renderChat(); toast('聊天背景已更新 🖼️'); }
    }).catch(()=>toast('图片处理失败'));
    e.target.value='';
  });
  $('mmBgReset').addEventListener('click',()=>{
    const n=curNote(); if(n){ n.bg=''; save(); $('mmBgOverlay').hidden=true; renderChat(); toast('已恢复默认背景'); }
  });
}
function openBgForm(){
  ensureBgOverlay();
  const grid=$('mmBgGrid');
  grid.innerHTML=BG_PRESETS.map(p=>`<button type="button" class="mm-bg-item ${curNote()&&curNote().bg===p.k?'sel':''}" data-mmbg="${p.k}">
    <span class="mm-bg-swatch" style="${p.v?'background:'+p.v:'background:#fff'}"></span><span>${p.n}</span>
  </button>`).join('');
  grid.querySelectorAll('[data-mmbg]').forEach(b=>b.addEventListener('click',()=>{
    const n=curNote(); if(!n) return;
    n.bg=b.dataset.mmbg; save(); $('mmBgOverlay').hidden=true; renderChat(); toast('聊天背景已更新 🖼️');
  }));
  $('mmBgOverlay').hidden=false;
}
function compressImg(file,maxEdge,quality){
  return new Promise((resolve,reject)=>{
    const fr=new FileReader();
    fr.onerror=()=>reject(new Error('读取失败'));
    fr.onload=()=>{
      const img=new Image();
      img.onerror=()=>reject(new Error('解析失败'));
      img.onload=()=>{
        let w=img.width,h=img.height; const sc=Math.min(1,maxEdge/Math.max(w,h));
        w=Math.max(1,Math.round(w*sc)); h=Math.max(1,Math.round(h*sc));
        const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
        cv.getContext('2d').drawImage(img,0,0,w,h);
        try{ resolve(cv.toDataURL('image/jpeg',quality)); }catch(e){ reject(e); }
      };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* ==================== 对外接口 ==================== */
/* 图片以 base64 dataURL 存储，可能远超 Excel 单单元格 32767 字符上限，
   故导出时切成小片存入独立工作表，导入时按「笔记+目标ID」还原拼接。 */
const IMG_CHUNK=30000; // 每片字符数，留足余量避免被表格软件截断
const IMG_SPLIT='\u0000'; // 拼接 key 的内部分隔符
function exportRows(){
  const head=['笔记','图标','颜色','描述','分组','收藏','消息内容','时间','类型','待办','已完成','消息图标','消息ID','图片','置顶'];
  const imgHead=['笔记','目标ID','片段序号','图片数据'];
  const rows=[], imgRows=[];
  // 每片前面加 ~ 前缀，避免 base64 片段恰好以 =/+/-/@ 开头被表格当公式
  const pushImg=(name,target,data)=>{
    if(!data) return;
    const s=String(data);
    for(let i=0,p=1;i<s.length;i+=IMG_CHUNK,p++){
      imgRows.push([name,target,p,'~'+s.slice(i,i+IMG_CHUNK)]);
    }
  };
  DATA.notes.forEach(n=>{
    if(!n.msgs.length) rows.push([n.name,n.icon,n.color,n.desc,n.group,n.fav?'是':'','','','','','','','','',n.pinned?'是':'']);
    n.msgs.forEach(m=>{
      rows.push([n.name,n.icon,n.color,n.desc,n.group,n.fav?'是':'',
        m.text||(m.img?'[图片]':''),(m.time||'').replace('T',' '),
        m.type==='sys'?'系统':'我',m.todo?'是':'否',m.done?'是':'否',m.icon||'',
        m.id||'', m.img?'1':'', n.pinned?'是':'']);
      if(m.img) pushImg(n.name,m.id||'',m.img);
    });
    // 笔记聊天背景图（仅自定义上传的 data:image 需要备份）
    if(n.bg && n.bg.indexOf('data:image')===0) pushImg(n.name,'__bg__',n.bg);
  });
  return [
    ['自言自语',head,rows,[16,8,12,20,12,8,36,20,8,8,8,8,14,6,6]],
    ['自言自语图片',imgHead,imgRows,[16,16,10,60]]
  ];
}
function importFromRows(wb){
  if(!wb.Sheets['自言自语']) return false;
  const getRows=name=>wb.Sheets[name]?XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!=='')):[];
  const rows=getRows('自言自语'), imgRows=getRows('自言自语图片');
  const S=(r,i)=>String(r==null||r[i]==null?'':r[i]).trim();
  const map={};
  DATA.notes.forEach(n=>map[n.name]=n);
  const addedMsgs={}; // '笔记名|消息ID' -> 本次导入新增的消息对象，用于精确回填图片
  rows.forEach(r=>{
    const name=S(r,0); if(!name) return;
    let n=map[name];
    if(!n){ n={id:bid(),name,desc:S(r,3),group:S(r,4),icon:S(r,1)||'📝',color:S(r,2)||COLORS[0],bg:'',fav:/是/.test(S(r,5)),unread:0,pinned:/是/.test(S(r,14)),created:nowISO(),updated:nowISO(),msgs:[]}; DATA.notes.push(n); map[name]=n; }
    const text=S(r,6); if(!text) return;
    const id=S(r,12)||mid();
    const m={id,text,time:S(r,7).replace(' ','T')||nowISO(),type:/系统/.test(S(r,8))?'sys':'me',todo:/是/.test(S(r,9)),done:/是/.test(S(r,10)),icon:S(r,11),color:BUBBLE_GREEN};
    n.msgs.push(m);
    addedMsgs[name+'|'+id]=m;
  });
  // 还原分片图片：按 笔记\0目标ID 聚合并按片段序号排序拼接
  const imgMap={};
  imgRows.forEach(r=>{
    const name=S(r,0), target=S(r,1), idx=parseInt(S(r,2),10)||0;
    let chunk=String(r[3]==null?'':r[3]);
    if(!name||!target||!chunk) return;
    if(chunk.charAt(0)==='~') chunk=chunk.slice(1); // 去掉防公式前缀
    const k=name+IMG_SPLIT+target;
    (imgMap[k]=imgMap[k]||[]).push({idx,chunk});
  });
  Object.keys(imgMap).forEach(k=>{
    const parts=imgMap[k].sort((a,b)=>a.idx-b.idx).map(x=>x.chunk).join('');
    if(!parts) return;
    const sep=k.indexOf(IMG_SPLIT), name=k.slice(0,sep), target=k.slice(sep+1);
    if(target==='__bg__'){
      const n=map[name]; if(n) n.bg=parts;
    }else{
      const m=addedMsgs[name+'|'+target]; if(m) m.img=parts;
    }
  });
  save(); if(container) render(); return true;
}
function getSummary(){
  return {total:DATA.notes.length,msgs:DATA.notes.reduce((s,n)=>s+n.msgs.length,0),unread:DATA.notes.reduce((s,n)=>s+(n.unread||0),0)};
}
function clearAll(){
  if(!confirm('确定清空全部自言自语？建议先导出备份。')) return;
  DATA={notes:[],groups:[]}; save();
  ui={screen:'list',tab:'notes',noteId:null,filter:'all',group:'all',query:'',searchOpen:false,todoMode:false};
  if(container) renderList(); toast('已清空');
}
window.MurmurModule={renderInto,exportRows,importFromRows,getSummary,clearAll};
})();
