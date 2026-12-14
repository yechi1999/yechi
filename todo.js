/* ==================== 待办：清单 + 已完成待办日历（无分数版） ==================== */
(function(){
const KEY='todo_workbench_v1';
let DATA=load(), container=null, opts={};
const EMOJIS=['✍️','📝','🛒','📞','🧹','💼','📚','🏃','💊','🎁','✈️','💡'];
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function pad(n){ return String(n).padStart(2,'0'); }
function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function monthLabel(ym){ if(!ym||ym==='all') return '全部月份'; const [y,m]=ym.split('-').map(Number); return y+'年'+m+'月'; }
function nowTime(){ const d=new Date(); return pad(d.getHours())+':'+pad(d.getMinutes()); }
function load(){ try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d&&Array.isArray(d.items)) return normalize(d); }catch(e){} const s=seed(); save(s); return s; }
function save(d){ localStorage.setItem(KEY,JSON.stringify(d||DATA)); }
function normalize(d){ d.items=(d.items||[]).map(t=>Object.assign({done:false,doneTime:'',category:'',emoji:'✍️',created:''},t)); d.categories=d.categories||[]; return d; }
function seed(){ return {items:[],categories:[]}; }

/* 待办归属月份：按创建日归属，切换完成状态不会跨月跳动 */
function itemMonth(t){ return (t.created||'').slice(0,7); }
function renderInto(c,o){ container=c; opts=o||{}; render(); }
function render(){
  if(!container) return;
  const cats=DATA.categories||[];
  const cur=render.cat||'__all__';
  const ym=opts.embedded?(opts.month||'all'):'all'; // 待办仅存在于合并视图
  const all=DATA.items||[];
  const monthItems=ym==='all'?all:all.filter(t=>itemMonth(t)===ym);
  const pending=monthItems.filter(t=>!t.done);
  const doneCount=monthItems.filter(t=>t.done).length;
  const shown=cur==='__all__'?pending:pending.filter(t=>t.category===cur);
  container.innerHTML=`
    ${opts.embedded?'':`<div class="view-head"><div class="greeting">把要做的事，一件件划掉</div><div class="view-title">📝 待办</div><div class="view-sub">已完成 ${doneCount} 件 · 待办 ${pending.length} 件</div></div>`}
    <div class="td-top">
      <div class="td-cats">
        ${['__all__',...cats].map(cat=>`<button class="td-cat ${cur===cat?'active':''}" data-td-cat="${esc(cat)}">${cat==='__all__'?'全部':esc(cat)}</button>`).join('')}
        <button class="td-cat-add" data-td-cat-add>＋</button>
      </div>
      <button class="td-cal" id="tdCal" title="查看已完成的待办">
        <svg viewBox="0 0 24 24"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14l2 2 4-4"/></svg>
      </button>
    </div>
    <div class="td-subline">${monthLabel(ym)} · 已完成 ${doneCount} 件 · 待办 ${pending.length} 件</div>
    <div class="td-list">
      ${shown.length?shown.map(itemHtml).join(''):'<div class="td-empty">这里没有待办啦，享受当下 ✨</div>'}
    </div>
    <div class="td-addbar">
      <input type="text" id="tdInput" placeholder="请输入待办内容" maxlength="120">
      <input type="text" id="tdEmoji" class="td-emoji-in" value="✍️" maxlength="8" title="图标">
      <button id="tdAddBtn" class="td-add-btn">＋</button>
    </div>
  `;
  bind();
}
function itemHtml(t){
  return `
    <div class="td-item" data-td-item="${t.id}">
      <button class="td-check" data-td-toggle="${t.id}" aria-label="完成"></button>
      <span class="td-item-emoji">${esc(t.emoji||'✍️')}</span>
      <span class="td-item-text" data-td-edit="${t.id}">${esc(t.text)}</span>
      ${t.category?`<span class="td-item-cat">${esc(t.category)}</span>`:''}
      <button class="td-item-del" data-td-del="${t.id}" aria-label="删除">×</button>
    </div>`;
}
function bind(){
  if(!container) return;
  container.querySelectorAll('[data-td-toggle]').forEach(b=>b.addEventListener('click',()=>{
    const t=DATA.items.find(x=>x.id===b.dataset.tdToggle); if(!t) return;
    t.done=true; t.doneTime=todayStr()+' '+nowTime(); save(); render(); toast('完成一件，真棒 👍');
  }));
  container.querySelectorAll('[data-td-edit]').forEach(b=>b.addEventListener('click',()=>openEdit(b.dataset.tdEdit)));
  container.querySelectorAll('[data-td-del]').forEach(b=>b.addEventListener('click',()=>{
    if(!confirm('删除这条待办？')) return;
    DATA.items=DATA.items.filter(x=>x.id!==b.dataset.tdDel); save(); render(); toast('已删除');
  }));
  container.querySelectorAll('[data-td-cat]').forEach(b=>b.addEventListener('click',()=>{ render.cat=b.dataset.tdCat; render(); }));
  container.querySelector('[data-td-cat-add]')?.addEventListener('click',addCategory);
  $('tdCal')?.addEventListener('click',openDone);
  const inp=$('tdInput');
  const add=()=>{
    const text=inp.value.trim(); if(!text){ toast('请输入待办内容'); return; }
    const emo=$('tdEmoji').value.trim()||'✍️';
    const cat=render.cat&&render.cat!=='__all__'?render.cat:'';
    const ym=opts.embedded?(opts.month||'all'):'all';
    const createdDay=ym!=='all'?ym+'-'+String(new Date().getDate()).padStart(2,'0'):todayStr();
    DATA.items.push({id:bid(),text,emoji:emo,category:cat,done:false,doneTime:'',created:createdDay+' '+nowTime()});
    save(); render(); toast('已添加待办');
    setTimeout(()=>{ const el=$('tdInput'); if(el) el.focus(); },50);
  };
  $('tdAddBtn')?.addEventListener('click',add);
  inp?.addEventListener('keydown',e=>{ if(e.key==='Enter') add(); });
}
function addCategory(){
  const name=prompt('输入新分类名称'); if(!name||!name.trim()) return;
  const n=name.trim();
  if((DATA.categories||[]).indexOf(n)<0) DATA.categories.push(n);
  save(); render.cat=n; render();
}
function openEdit(id){
  const t=DATA.items.find(x=>x.id===id); if(!t) return;
  const box=container.querySelector(`[data-td-item="${id}"] .td-item-text`);
  if(!box) return;
  const val=prompt('编辑待办内容',t.text);
  if(val==null) return;
  if(!val.trim()){ toast('内容不能为空'); return; }
  t.text=val.trim(); save(); render(); toast('已更新');
}
/* ---------- 已完成的待办（按日期分组） ---------- */
function openDone(){
  const ym=opts.embedded?(opts.month||'all'):'all';
  const done=DATA.items.filter(t=>t.done && (ym==='all'||itemMonth(t)===ym));
  const groups={};
  done.forEach(t=>{
    const d=(t.doneTime||'').slice(0,10)||'未记录结束时间';
    (groups[d]=groups[d]||[]).push(t);
  });
  const dates=Object.keys(groups).sort((a,b)=>b.localeCompare(a));
  const box=document.createElement('div'); box.className='overlay'; box.id='tdDoneOverlay'; box.hidden=true;
  const content=dates.length?dates.map(d=>{
    const list=groups[d];
    const titled=/^\d{4}-\d{2}-\d{2}$/.test(d)?d.replace(/-/g,'/'):'未记录结束时间';
    return `<div class="tdd-group">
      <div class="tdd-date">${esc(titled)}<span class="tdd-count">${list.length} 件</span></div>
      ${list.map(t=>`<div class="tdd-item">
        <span class="tdd-check">✓</span>
        <div class="tdd-main"><div class="tdd-text">${esc(t.emoji||'✍️')} ${esc(t.text)}</div><div class="tdd-time">${t.doneTime&&t.doneTime.indexOf(' ')>=0?'结束 '+esc(t.doneTime.slice(11)):'未记录结束时间'}</div></div>
        <button class="tdd-undo" data-tdd-undo="${t.id}" title="取消完成">↩</button>
        <button class="tdd-del" data-tdd-del="${t.id}" title="删除">×</button>
      </div>`).join('')}
    </div>`;
  }).join(''):'<div class="tdd-empty">还没有已完成的待办</div>';
  box.innerHTML=`<div class="sheet" role="dialog" aria-modal="true">
    <div class="sheet-handle"></div>
    <div class="sheet-head"><h2>已完成的待办</h2><button class="icon-btn close" id="tddClose">×</button></div>
    <div class="tdd-body">${content}</div>
  </div>`;
  document.body.appendChild(box); box.hidden=false;
  const close=()=>{ box.hidden=true; setTimeout(()=>box.remove(),100); };
  $('tddClose').addEventListener('click',close); box.addEventListener('click',e=>{ if(e.target===box) close(); });
  box.querySelectorAll('[data-tdd-undo]').forEach(b=>b.addEventListener('click',()=>{
    const t=DATA.items.find(x=>x.id===b.dataset.tddUndo); if(!t) return;
    t.done=false; t.doneTime=''; save(); close(); render(); toast('已恢复为待办');
  }));
  box.querySelectorAll('[data-tdd-del]').forEach(b=>b.addEventListener('click',()=>{
    if(!confirm('删除这条已完成的待办？')) return;
    DATA.items=DATA.items.filter(x=>x.id!==b.dataset.tddDel); save(); close(); render(); toast('已删除');
  }));
}
/* ---------- 接口 ---------- */
function exportRows(){
  const head=['待办','图标','分类','状态','完成时间','创建时间'];
  const rows=DATA.items.map(t=>[t.text,t.emoji||'',t.category||'',t.done?'已完成':'待办',t.doneTime||'',t.created||'']);
  return [['待办',head,rows,[40,8,14,10,18,18]]];
}
function importFromRows(wb){
  if(!wb.Sheets['待办']) return false;
  const rows=XLSX.utils.sheet_to_json(wb.Sheets['待办'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
  const S=r=>String(r==null?'':r).trim();
  DATA.items=rows.map(r=>({id:bid(),text:S(r[0]),emoji:S(r[1])||'✍️',category:S(r[2]),done:S(r[3]).indexOf('完成')>=0,doneTime:S(r[4]),created:S(r[5])}));
  DATA.categories=[]; DATA.items.forEach(t=>{ if(t.category&&DATA.categories.indexOf(t.category)<0) DATA.categories.push(t.category); });
  save(); if(container) render(); return true;
}
function getSummary(){ return {total:DATA.items.filter(t=>t.done).length,projects:DATA.items.filter(t=>!t.done).length}; }
function dateAddLocal(s,n){ const d=new Date(s+'T00:00:00'); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function clearAll(){ if(!confirm('确定清空全部待办？建议先导出备份。')) return; DATA={items:[],categories:[]}; save(); if(container) render(); toast('已清空'); }
window.TodoModule={renderInto,exportRows,importFromRows,getSummary,clearAll};
})();
