/* ==================== 自言自语：把碎片念头，说给自己听 ==================== */
(function(){
'use strict';
const KEY='murmur_workbench_v1';

/* 注意：所有常量必须在 DATA=load() 之前定义完成，
   否则 load()/normalize 若引用尚未初始化的常量会抛错被 catch 吞掉，误把用户数据清空。 */
const COLORS=['#F26D6D','#F5A65B','#F2CE5B','#7FC98B','#5FC7CE','#3AA6A6','#5B9BE8','#4A90E2','#8E7CE8','#B08BE0','#E88FB5','#F0A0A0'];
const DEFAULT_BUBBLE='#9BE7A0'; /* 默认气泡绿，贴近参考 App 的浅绿对话气泡 */
const ICON_GROUPS=[
  {name:'办公',icons:['📝','📋','📄','📑','🗂️','📁','📊','📈','💼','📌','📎','✏️']},
  {name:'媒体',icons:['🎬','🎵','🎞️','⏸️','▶️','⏹️','📷','🎧','🎤','🎨','🖼️','🔊']},
  {name:'生活',icons:['☀️','🌙','🍎','💧','🛒','🏠','💊','🧘','🚭','🧹','💪','🐶']},
  {name:'常用',icons:['⭐','❤️','✅','❗','❓','💡','🔔','⏰','🎯','🌟','✨','🔥']}
];
const SYMBOLS=['😀','😂','🥰','😍','🤔','😴','😎','🥳','😭','😤','👍','👏','🙏','💪','🤝','✍️','💬','💭','❤️','💔','⭐','🌟','✨','🔥','💡','🎯','✅','❌','❗','❓','☀️','🌙','🍀','🌈','☕','🍰','🐱','🐶','🚀','🎁'];

let DATA=load();
let container=null;
let ui={tab:'notes',filter:'all',group:'all',query:'',searchOpen:false};
let editing=null, pickIcon='', pickColor=DEFAULT_BUBBLE;

/* ---------- 工具 ---------- */
function bid(){ return 'm_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function p2(n){ return String(n).padStart(2,'0'); }
function nowISO(){ const d=new Date(); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'T'+p2(d.getHours())+':'+p2(d.getMinutes())+':'+p2(d.getSeconds()); }
function todayKey(){ const d=new Date(); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); }
function dayLabel(day){
  const t=todayKey();
  const y=new Date(); y.setDate(y.getDate()-1);
  const ys=y.getFullYear()+'-'+p2(y.getMonth()+1)+'-'+p2(y.getDate());
  if(day===t) return day.slice(5).replace('-','/')+' 今天';
  if(day===ys) return day.slice(5).replace('-','/')+' 昨天';
  const [Y,M,D]=day.split('-');
  if(Y===String(new Date().getFullYear())) return M+'/'+D;
  return Y+'/'+M+'/'+D;
}

/* ---------- 持久化（安全读取，异常不静默覆盖用户数据） ---------- */
function load(){
  const raw=localStorage.getItem(KEY);
  if(raw){
    try{
      const d=JSON.parse(raw);
      if(d && Array.isArray(d.items)){
        d.groups=Array.isArray(d.groups)?d.groups:[];
        d.items.forEach(it=>{
          if(!it.id) it.id=bid();
          if(!it.color) it.color=DEFAULT_BUBBLE;
          if(it.icon==null) it.icon='';
          if(it.desc==null) it.desc='';
        });
        return d;
      }
    }catch(e){}
    // 存在原始数据但无法识别：先备份，再从空开始，绝不静默覆盖
    try{ localStorage.setItem(KEY+'_backup_'+Date.now(),raw); }catch(e){}
  }
  const s={items:[],groups:[]};
  try{ localStorage.setItem(KEY,JSON.stringify(s)); }catch(e){}
  return s;
}
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(DATA)); }catch(e){ toast('保存失败：存储空间不足'); } }

/* ---------- 主渲染 ---------- */
function renderInto(c,o){ container=c; if(o&&['notes','review','settings'].indexOf(o.tab)>=0) ui.tab=o.tab; render(); }
function summaryLine(){
  const n=DATA.items.length;
  const fav=DATA.items.filter(x=>x.fav).length;
  const todo=DATA.items.filter(x=>x.todo&&!x.done).length;
  return n?(n+' 条自语 · '+fav+' 收藏 · '+todo+' 待办'):'想到什么，就说什么';
}
function render(){
  if(!container) return;
  container.innerHTML=`
    <div class="view-head mm-head">
      <div class="greeting">把碎片念头，说给自己听</div>
      <div class="view-title">💬 自言自语</div>
      <div class="view-sub">${summaryLine()}</div>
    </div>
    <div class="mm-topbar">
      <button class="mm-tb-btn ${ui.searchOpen?'on':''}" data-mm-search title="搜索">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button>
      <button class="mm-tb-btn ${ui.filter==='fav'?'on':''}" data-mm-fav title="只看收藏">⭐</button>
      <button class="mm-tb-add" data-mm-add title="新建笔记">＋ 新建笔记</button>
    </div>
    ${ui.searchOpen?`<div class="mm-search"><input type="text" id="mmSearchInput" placeholder="搜索自言自语…" maxlength="60"><button data-mm-search-close title="关闭搜索">✕</button></div>`:''}
    <div class="mm-tabbar">
      <button class="mm-tab ${ui.tab==='notes'?'active':''}" data-mm-tab="notes">📝 笔记</button>
      <button class="mm-tab ${ui.tab==='review'?'active':''}" data-mm-tab="review">🕰️ 回忆</button>
      <button class="mm-tab ${ui.tab==='settings'?'active':''}" data-mm-tab="settings">⚙️ 设置</button>
    </div>
    <div class="mm-panel" id="mmPanel"></div>
  `;
  renderPanel();
  bind();
  if(ui.searchOpen){ const si=$('mmSearchInput'); if(si){ si.value=ui.query; si.focus(); } }
}
function renderPanel(){
  const panel=$('mmPanel'); if(!panel) return;
  if(ui.tab==='notes') panel.innerHTML=notesHTML();
  else if(ui.tab==='review') panel.innerHTML=reviewHTML();
  else panel.innerHTML=settingsHTML();
  bindPanel();
}

/* ---------- 笔记：聊天式时间线 ---------- */
function notesHTML(){
  let list=DATA.items.slice();
  if(ui.group!=='all') list=list.filter(x=>(x.group||'')===ui.group);
  if(ui.filter==='fav') list=list.filter(x=>x.fav);
  else if(ui.filter==='todo') list=list.filter(x=>x.todo);
  else if(ui.filter==='done') list=list.filter(x=>x.todo&&x.done);
  if(ui.query){ const q=ui.query.toLowerCase(); list=list.filter(x=>((x.text||'')+' '+(x.desc||'')+' '+(x.group||'')).toLowerCase().indexOf(q)>=0); }
  list.sort((a,b)=>(b.time||'').localeCompare(a.time||''));
  const groups=[]; let cur=null;
  list.forEach(x=>{
    const day=(x.time||'').slice(0,10)||'未知';
    if(!cur||cur.day!==day){ cur={day,items:[]}; groups.push(cur); }
    cur.items.push(x);
  });
  return `
    <div class="mm-filters">
      <button class="chip ${ui.filter==='all'?'active':''}" data-mm-filter="all">全部</button>
      <button class="chip ${ui.filter==='todo'?'active':''}" data-mm-filter="todo">待办</button>
      <button class="chip ${ui.filter==='done'?'active':''}" data-mm-filter="done">已完成</button>
      <button class="chip ${ui.filter==='fav'?'active':''}" data-mm-filter="fav">⭐ 收藏</button>
    </div>
    ${groupChipsHTML()}
    ${groups.length?groups.map(g=>`
      <div class="mm-daysep"><span>${dayLabel(g.day)}</span></div>
      <div class="mm-thread">${g.items.map(bubbleHTML).join('')}</div>
    `).join(''):`<div class="mm-empty">${ui.query||ui.filter!=='all'||ui.group!=='all'?'没有符合条件的自言自语':'还没有自言自语。<br>在下面写下第一句吧 💬'}</div>`}
    ${quickBarHTML()}
  `;
}
function groupChipsHTML(){
  if(!DATA.groups.length) return '';
  return `<div class="mm-groupchips">
    <button class="mm-gchip ${ui.group==='all'?'active':''}" data-mm-group="all">全部分组</button>
    ${DATA.groups.map(g=>`<button class="mm-gchip ${ui.group===g.name?'active':''}" data-mm-group="${esc(g.name)}">${esc(g.icon||'📁')} ${esc(g.name)}</button>`).join('')}
  </div>`;
}
function bubbleHTML(x){
  const t=(x.time||'').slice(11,16);
  if(x.system){
    return `<div class="mm-row sys"><div class="mm-sysbubble">${esc(x.text)}</div><div class="mm-time">${esc(t)}</div></div>`;
  }
  const color=x.color||DEFAULT_BUBBLE;
  return `<div class="mm-row">
    <div class="mm-time">${esc(t)}</div>
    <div class="mm-bwrap">
      ${x.todo?`<button class="mm-check ${x.done?'done':''}" data-mm-toggle="${x.id}" title="点击完成">${x.done?'✓':''}</button>`:''}
      <div class="mm-bubble ${x.done?'done':''}" style="--bubble:${color}" data-mm-edit="${x.id}" title="点击编辑">
        ${x.icon?`<span class="mm-bicon">${esc(x.icon)}</span>`:''}
        <span class="mm-btext">${esc(x.text)}${x.desc?`<span class="mm-bdesc">${esc(x.desc)}</span>`:''}</span>
      </div>
      ${x.fav?`<span class="mm-favmark">⭐</span>`:''}
    </div>
  </div>`;
}
function quickBarHTML(){
  return `<div class="mm-quick">
    <button class="mm-q-emoji" data-mm-emoji title="插入图标">🙂</button>
    <input type="text" id="mmQuickInput" class="mm-q-input" placeholder="今天有什么新想法？" maxlength="200" autocomplete="off">
    <button class="mm-q-send" data-mm-send title="发送">
      <svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-3-6-7-2z"/></svg></button>
  </div>
  <div class="mm-emoji-pop" hidden>
    <div class="mm-emoji-pop-title">点选图标插入输入框</div>
    <div class="mm-icon-grid">${SYMBOLS.map(s=>`<button type="button" class="mm-ipick" data-mm-emoji-pick="${esc(s)}">${s}</button>`).join('')}</div>
  </div>`;
}
function quickAdd(){
  const input=$('mmQuickInput'); const text=input?input.value.trim():'';
  if(!text){ toast('先写点什么吧'); return; }
  DATA.items.push({id:bid(),text,desc:'',icon:'',color:DEFAULT_BUBBLE,group:'',todo:false,done:false,fav:false,time:nowISO(),system:false});
  save(); renderPanel(); toast('已记下 💬');
}

/* ---------- 回忆 ---------- */
function groupColor(name){ const g=DATA.groups.find(x=>x.name===name); return (g&&g.color)||DEFAULT_BUBBLE; }
function reviewHTML(){
  const all=DATA.items;
  const total=all.length;
  const ym=nowISO().slice(0,7);
  const thisMonth=all.filter(x=>(x.time||'').slice(0,7)===ym).length;
  const todos=all.filter(x=>x.todo);
  const done=todos.filter(x=>x.done).length;
  const days=new Set(all.map(x=>(x.time||'').slice(0,10)).filter(Boolean)).size;
  const gc={}; all.forEach(x=>{ const g=x.group||'未分组'; gc[g]=(gc[g]||0)+1; });
  const gkeys=Object.keys(gc);
  const rnd=all.length?all[Math.floor(Math.random()*all.length)]:null;
  return `
    <div class="mm-stats">
      <div class="mms"><b>${total}</b><span>条自语</span></div>
      <div class="mms"><b>${thisMonth}</b><span>本月</span></div>
      <div class="mms"><b>${done}/${todos.length}</b><span>待办完成</span></div>
      <div class="mms"><b>${days}</b><span>记录天数</span></div>
    </div>
    <div class="mm-section-title">📂 分组分布</div>
    <div class="mm-gcards">${gkeys.length?gkeys.map(g=>`<button class="mm-gcard" data-mm-group="${esc(g)}"><span class="mm-gdot" style="background:${groupColor(g)}"></span><b>${esc(g)}</b><small>${gc[g]} 条</small></button>`).join(''):'<div class="mm-empty">还没有分组或笔记</div>'}</div>
    <div class="mm-section-title">🎲 翻翻旧账</div>
    <div class="mm-memory">${rnd?`<div class="mm-mem-bubble" style="--bubble:${rnd.color||DEFAULT_BUBBLE}">${rnd.icon?esc(rnd.icon)+' ':''}${esc(rnd.text)}</div><div class="mm-mem-meta">${esc((rnd.time||'').slice(0,16).replace('T',' '))}</div>`:'<div class="mm-empty">多记几条，回忆才精彩</div>'}</div>
    <button class="mm-shuffle" data-mm-shuffle>🔀 换一条</button>
  `;
}

/* ---------- 设置 ---------- */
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
    <div class="mm-section-title">🎨 可选颜色</div>
    <div class="mm-setcolor">${COLORS.map(c=>`<span class="mm-cdot" style="background:${c}"></span>`).join('')}</div>
    <div class="mm-settings-note">所有自言自语仅保存在本机浏览器，不会上传。建议在「设置 → 导出全部」里定期备份为 Excel。</div>
    <button class="mm-clear" data-mm-clear>🗑 清空全部自言自语</button>
  `;
}
function addGroup(){
  const inp=$('mmNewGroup'); const name=inp?inp.value.trim():'';
  if(!name){ toast('请输入分组名称'); return; }
  if(DATA.groups.some(g=>g.name===name)){ toast('分组已存在'); return; }
  DATA.groups.push({id:bid(),name,icon:'📁',color:COLORS[DATA.groups.length%COLORS.length]});
  save(); renderPanel(); toast('分组已添加');
}

/* ---------- 事件绑定 ---------- */
function bind(){
  if(!container) return;
  container.querySelectorAll('[data-mm-tab]').forEach(b=>b.addEventListener('click',()=>{ ui.tab=b.dataset.mmTab; render(); }));
  container.querySelector('[data-mm-search]')?.addEventListener('click',()=>{ ui.searchOpen=!ui.searchOpen; if(!ui.searchOpen) ui.query=''; render(); });
  container.querySelector('[data-mm-search-close]')?.addEventListener('click',()=>{ ui.searchOpen=false; ui.query=''; render(); });
  container.querySelector('[data-mm-fav]')?.addEventListener('click',()=>{ ui.filter=ui.filter==='fav'?'all':'fav'; ui.tab='notes'; render(); });
  container.querySelector('[data-mm-add]')?.addEventListener('click',()=>openForm(null));
  const si=$('mmSearchInput');
  si?.addEventListener('input',()=>{ ui.query=si.value.trim(); renderPanel(); });
}
function bindPanel(){
  const panel=$('mmPanel'); if(!panel) return;
  if(ui.tab==='notes'){
    panel.querySelectorAll('[data-mm-filter]').forEach(b=>b.addEventListener('click',()=>{ ui.filter=b.dataset.mmFilter; renderPanel(); }));
    panel.querySelectorAll('[data-mm-group]').forEach(b=>b.addEventListener('click',()=>{ ui.group=b.dataset.mmGroup; renderPanel(); }));
    panel.querySelectorAll('[data-mm-toggle]').forEach(b=>b.addEventListener('click',()=>{
      const x=DATA.items.find(y=>y.id===b.dataset.mmToggle); if(!x) return;
      x.done=!x.done; save(); renderPanel(); toast(x.done?'完成啦 ✓':'已取消完成');
    }));
    panel.querySelectorAll('[data-mm-edit]').forEach(b=>b.addEventListener('click',()=>openForm(b.dataset.mmEdit)));
    panel.querySelector('[data-mm-send]')?.addEventListener('click',quickAdd);
    const input=$('mmQuickInput');
    input?.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); quickAdd(); } });
    panel.querySelector('[data-mm-emoji]')?.addEventListener('click',()=>{ const pop=panel.querySelector('.mm-emoji-pop'); if(pop) pop.hidden=!pop.hidden; });
    panel.querySelectorAll('[data-mm-emoji-pick]').forEach(b=>b.addEventListener('click',()=>{
      if(input){ input.value+=(input.value?' ':'')+b.dataset.mmEmojiPick; input.focus(); }
      const pop=panel.querySelector('.mm-emoji-pop'); if(pop) pop.hidden=true;
    }));
  } else if(ui.tab==='review'){
    panel.querySelectorAll('[data-mm-group]').forEach(b=>b.addEventListener('click',()=>{ ui.group=b.dataset.mmGroup; ui.tab='notes'; render(); }));
    panel.querySelector('[data-mm-shuffle]')?.addEventListener('click',()=>renderPanel());
  } else {
    panel.querySelectorAll('[data-mm-gdel]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.mmGdel; const g=DATA.groups.find(x=>x.id===id); if(!g) return;
      if(!confirm('删除分组「'+g.name+'」？分组下的笔记会变为未分组。')) return;
      DATA.groups=DATA.groups.filter(x=>x.id!==id);
      DATA.items.forEach(x=>{ if(x.group===g.name) x.group=''; });
      save(); renderPanel(); toast('已删除分组');
    }));
    panel.querySelector('[data-mm-gadd]')?.addEventListener('click',addGroup);
    $('mmNewGroup')?.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); addGroup(); } });
    panel.querySelector('[data-mm-clear]')?.addEventListener('click',clearAll);
  }
}

/* ---------- 新建 / 编辑笔记面板 ---------- */
function ensureOverlay(){
  if($('murmurOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='murmurOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet mm-sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="mmFormTitle">新建笔记</h2><button class="icon-btn close" id="mmFClose" aria-label="关闭">×</button></div>
      <div class="record-form">
        <div class="field"><label>标题</label><input type="text" id="mmFTitle" placeholder="未命名笔记" maxlength="60"></div>
        <div class="field"><label>描述</label><textarea id="mmFDesc" rows="3" placeholder="写点描述…" maxlength="300"></textarea></div>
        <div class="field"><label>分组</label><select id="mmFGroup"><option value="">不分组</option></select></div>
        <div class="field"><label>图标</label>
          <div class="mm-iconbox">
            <div class="mm-icon-modes">
              <button type="button" class="mm-imode active" data-mm-imode="symbol">符号</button>
              <button type="button" class="mm-imode" data-mm-imode="icon">图标</button>
              <button type="button" class="mm-imode" data-mm-imode="custom">自定义</button>
            </div>
            <div class="mm-icon-body" id="mmIconBody"></div>
          </div>
        </div>
        <div class="field"><label>气泡颜色</label><div class="mm-colors" id="mmColors"></div></div>
        <div class="mm-opts">
          <label class="mm-opt"><input type="checkbox" id="mmFTodo"> 作为待办（显示勾选圈）</label>
          <label class="mm-opt"><input type="checkbox" id="mmFFav"> 加入收藏</label>
        </div>
        <div class="form-actions">
          <button type="button" class="btn danger" id="mmFDel" hidden>删除</button>
          <button type="button" class="btn ghost" id="mmFCancel">取消</button>
          <button type="button" class="btn solid" id="mmFSave">保存</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('mmFClose').addEventListener('click',closeForm);
  $('mmFCancel').addEventListener('click',closeForm);
  div.addEventListener('click',e=>{ if(e.target===div) closeForm(); });
  $('mmFSave').addEventListener('click',saveForm);
  $('mmFDel').addEventListener('click',delForm);
  div.querySelectorAll('[data-mm-imode]').forEach(b=>b.addEventListener('click',()=>{
    div.querySelectorAll('[data-mm-imode]').forEach(x=>x.classList.toggle('active',x===b));
    renderIconBody(b.dataset.mmImode);
  }));
}
function renderColors(){
  const box=$('mmColors'); if(!box) return;
  box.innerHTML=COLORS.map(c=>`<button type="button" class="mm-color ${pickColor===c?'sel':''}" data-mm-color="${c}" style="background:${c}" title="${c}"></button>`).join('');
  box.querySelectorAll('[data-mm-color]').forEach(b=>b.addEventListener('click',()=>{
    pickColor=b.dataset.mmColor;
    box.querySelectorAll('[data-mm-color]').forEach(x=>x.classList.toggle('sel',x===b));
  }));
}
function renderIconBody(mode){
  const body=$('mmIconBody'); if(!body) return;
  if(mode==='symbol'){
    body.innerHTML=`<div class="mm-icon-grid">${SYMBOLS.map(s=>`<button type="button" class="mm-ipick ${pickIcon===s?'sel':''}" data-mm-ipick="${esc(s)}">${s}</button>`).join('')}</div>`;
  }else if(mode==='icon'){
    body.innerHTML=ICON_GROUPS.map(g=>`<div class="mm-icat"><div class="mm-icat-name">${g.name}</div><div class="mm-icon-grid">${g.icons.map(s=>`<button type="button" class="mm-ipick ${pickIcon===s?'sel':''}" data-mm-ipick="${esc(s)}">${s}</button>`).join('')}</div></div>`).join('');
  }else{
    body.innerHTML=`<div class="mm-custom-ico"><input type="text" id="mmCustomIcon" maxlength="8" placeholder="输入任意 emoji 或符号" value="${esc(pickIcon)}"><button type="button" data-mm-custom-ok>确定</button></div>`;
  }
  body.querySelectorAll('[data-mm-ipick]').forEach(b=>b.addEventListener('click',()=>{
    pickIcon=b.dataset.mmIpick;
    body.querySelectorAll('[data-mm-ipick]').forEach(x=>x.classList.toggle('sel',x===b));
  }));
  body.querySelector('[data-mm-custom-ok]')?.addEventListener('click',()=>{ pickIcon=($('mmCustomIcon')?.value||'').trim(); toast(pickIcon?'已选择图标':'已清除图标'); });
  $('mmCustomIcon')?.addEventListener('input',e=>{ pickIcon=e.target.value.trim(); });
}
function openForm(id){
  ensureOverlay(); editing=id||null;
  const x=id?DATA.items.find(y=>y.id===id):null;
  pickIcon=x?(x.icon||''):'';
  pickColor=x?(x.color||DEFAULT_BUBBLE):DEFAULT_BUBBLE;
  $('mmFormTitle').textContent=x?'编辑笔记':'新建笔记';
  $('mmFTitle').value=x?(x.text||''):'';
  $('mmFDesc').value=x?(x.desc||''):'';
  const sel=$('mmFGroup');
  sel.innerHTML='<option value="">不分组</option>'+DATA.groups.map(g=>`<option value="${esc(g.name)}">${esc(g.icon||'📁')} ${esc(g.name)}</option>`).join('');
  sel.value=x?(x.group||''):'';
  $('mmFTodo').checked=x?!!x.todo:false;
  $('mmFFav').checked=x?!!x.fav:false;
  $('mmFDel').hidden=!x;
  renderColors();
  const modes=$('murmurOverlay').querySelectorAll('[data-mm-imode]');
  modes.forEach((b,i)=>b.classList.toggle('active',i===0));
  renderIconBody('symbol');
  $('murmurOverlay').hidden=false;
}
function closeForm(){ $('murmurOverlay').hidden=true; editing=null; }
function saveForm(){
  const text=$('mmFTitle').value.trim();
  if(!text){ toast('给这条笔记起个标题吧'); return; }
  const obj={text,desc:$('mmFDesc').value.trim(),icon:pickIcon,color:pickColor,group:$('mmFGroup').value,todo:$('mmFTodo').checked,fav:$('mmFFav').checked};
  if(editing){
    const x=DATA.items.find(y=>y.id===editing); if(x) Object.assign(x,obj);
    toast('已更新');
  }else{
    DATA.items.push(Object.assign({id:bid(),done:false,time:nowISO(),system:false},obj));
    toast('笔记已添加 💬');
  }
  save(); closeForm(); ui.tab='notes'; render();
}
function delForm(){
  if(!editing) return; if(!confirm('删除这条笔记？')) return;
  DATA.items=DATA.items.filter(x=>x.id!==editing); save(); closeForm(); render(); toast('已删除');
}

/* ---------- 对外接口 ---------- */
function exportRows(){
  const head=['时间','内容','描述','图标','颜色','分组','类型','待办','已完成','收藏'];
  const rows=DATA.items.map(x=>[
    (x.time||'').replace('T',' '),x.text||'',x.desc||'',x.icon||'',x.color||'',x.group||'',
    x.system?'系统':'笔记',x.todo?'是':'否',x.done?'是':'否',x.fav?'是':'否'
  ]);
  return [['自言自语',head,rows,[20,34,34,8,12,14,10,8,8,8]]];
}
function importFromRows(wb){
  if(!wb.Sheets['自言自语']) return false;
  const rows=XLSX.utils.sheet_to_json(wb.Sheets['自言自语'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
  const S=(r,i)=>String(r==null||r[i]==null?'':r[i]).trim();
  DATA.items=rows.map(r=>({
    id:bid(), time:S(r,0).replace(' ','T')||nowISO(), text:S(r,1), desc:S(r,2), icon:S(r,3),
    color:S(r,4)||DEFAULT_BUBBLE, group:S(r,5), system:/系统/.test(S(r,6)), todo:/是/.test(S(r,7)),
    done:/是/.test(S(r,8)), fav:/是/.test(S(r,9))
  })).filter(x=>x.text);
  const gs=[];
  DATA.items.forEach(x=>{ if(x.group && gs.indexOf(x.group)<0) gs.push(x.group); });
  gs.forEach((name,i)=>{ if(!DATA.groups.some(g=>g.name===name)) DATA.groups.push({id:bid(),name,icon:'📁',color:COLORS[i%COLORS.length]}); });
  save(); if(container) render(); return true;
}
function getSummary(){ return {total:DATA.items.length,fav:DATA.items.filter(x=>x.fav).length,todo:DATA.items.filter(x=>x.todo&&!x.done).length}; }
function clearAll(){
  if(!confirm('确定清空全部自言自语？建议先在设置里导出备份。')) return;
  DATA={items:[],groups:[]}; save();
  ui={tab:'notes',filter:'all',group:'all',query:'',searchOpen:false};
  if(container) render(); toast('已清空');
}
window.MurmurModule={renderInto,exportRows,importFromRows,getSummary,clearAll};
})();
