/* ==================== 愿望清单：慢慢实现就好 ==================== */
(function(){
const KEY='wish_workbench_v1';
let DATA=load(), container=null, ui={filter:'all',month:'all'}, opts={};
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function curMonth(){ return todayStr().slice(0,7); }
function shiftMonth(ym,n){ const [y,m]=ym.split('-').map(Number); const d=new Date(y,m-1+n,1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
function monthLabel(ym){ if(!ym||ym==='all') return '全部月份'; const [y,m]=ym.split('-').map(Number); return y+'年'+m+'月'; }
const CATS=[{k:'daily',n:'日常小事',icon:'📅'},{k:'study',n:'学习目标',icon:'🎯'},{k:'travel',n:'旅行计划',icon:'✈️'},{k:'wish',n:'种草清单',icon:'🎁'}];
function load(){ try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d&&Array.isArray(d.items)) return d; }catch(e){} const s={items:seedItems()}; localStorage.setItem(KEY,JSON.stringify(s)); return s; }
function save(){ localStorage.setItem(KEY,JSON.stringify(DATA)); }
function seedItems(){ return []; }
function catOf(k){ return CATS.find(c=>c.k===k)||CATS[0]; }

function renderInto(c,o){ container=c; opts=o||{}; render(); }
function render(){
  if(!container) return;
  const items=DATA.items;
  // 合并视图：月份由清单页统一传入；独立视图：沿用内部状态
  const ym=opts.embedded?(opts.month||'all'):ui.month;
  if(!opts.embedded) ui.month=ym;
  const monthItems=ym==='all'?items:items.filter(x=>(x.date||'').startsWith(ym));
  const total=monthItems.length, done=monthItems.filter(x=>x.done).length, doing=monthItems.filter(x=>!x.done).length;
  const rate=total?Math.round(done/total*100):0;
  const shown=monthItems.filter(x=>ui.filter==='all'||(ui.filter==='doing'?!x.done:x.done)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  container.innerHTML=`
    ${opts.embedded?'':`<div class="view-head"><div class="greeting">慢慢实现就好</div><div class="view-title">⭐ 愿望清单</div><div class="view-sub">一个一个来 · ${monthLabel(ym)}</div></div>
    <div class="wish-month-nav">
      <button class="hmn-arrow" data-wish-mprev aria-label="上个月"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
      <button class="hmn-label date-wheel-trigger" id="wsMonthPick" data-mode="ym" title="点击滚动选择年月">${monthLabel(ym)}</button>
      <input type="hidden" id="wsMonthPick_val" value="${ym==='all'?curMonth():ym}">
      <button class="hmn-arrow" data-wish-mnext aria-label="下个月"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
      <button class="chip ${ym==='all'?'active':''}" data-wish-mall title="显示全部月份">全部</button>
    </div>`}
    <div class="wish-card">
      <div class="wish-card-title"><span>🌟 我的小愿望${opts.embedded?' · '+monthLabel(ym):''}</span></div>
      <div class="wish-stats">
        <div class="ws"><b>${total}</b><span>总数</span></div>
        <div class="ws"><b>${done}</b><span>已完成</span></div>
        <div class="ws"><b>${doing}</b><span>进行中</span></div>
        <div class="ws hi"><b>${rate}%</b><span>完成率</span></div>
      </div>
      <div class="wish-cats">
        ${CATS.map(c=>{
          const arr=monthItems.filter(x=>x.cat===c.k), d=arr.filter(x=>x.done).length;
          const pct=arr.length?Math.round(d/arr.length*100):0;
          return `<div class="wc-row"><span class="wc-name">${c.icon} ${c.n}</span><span class="wc-track"><span class="wc-fill" style="width:${pct}%"></span></span><span class="wc-num">${d}/${arr.length}</span></div>`;
        }).join('')}
      </div>
    </div>
    <button class="wish-add" id="wishAdd">＋ 添加新愿望</button>
    <div class="wish-filters">
      <button class="chip ${ui.filter==='all'?'active':''}" data-wf="all">全部</button>
      <button class="chip ${ui.filter==='doing'?'active':''}" data-wf="doing">进行中</button>
      <button class="chip ${ui.filter==='done'?'active':''}" data-wf="done">已完成</button>
    </div>
    <div class="wish-list">
      ${shown.length?shown.map(x=>`
        <div class="wish-item">
          <span class="wi-icon">${catOf(x.cat).icon}</span>
          <span class="wi-main"><b class="${x.done?'done':''}">${esc(x.text)}</b><span class="wi-date">${esc(x.date||'')}</span></span>
          <span class="wi-status ${x.done?'done':''}" data-wish-toggle="${x.id}" title="点击切换完成状态">${x.done?'✓ 已完成':'⟳ 进行中'}</span>
          <button class="wi-more" data-wish-edit="${x.id}" aria-label="编辑或删除" title="编辑 / 删除">⋯</button>
        </div>`).join(''):'<div class="wish-empty">这里还空空的，添加一个愿望吧 ✨</div>'}
    </div>
  `;
  bind();
}
function bind(){
  if(!container) return;
  $('wishAdd')?.addEventListener('click',()=>openForm());
  container.querySelector('[data-wish-mprev]')?.addEventListener('click',()=>{ ui.month=shiftMonth(ui.month==='all'?curMonth():ui.month,-1); render(); });
  container.querySelector('[data-wish-mnext]')?.addEventListener('click',()=>{ ui.month=shiftMonth(ui.month==='all'?curMonth():ui.month,1); render(); });
  container.querySelector('[data-wish-mall]')?.addEventListener('click',()=>{ ui.month='all'; render(); });
  container.querySelectorAll('[data-wf]').forEach(b=>b.addEventListener('click',()=>{ ui.filter=b.dataset.wf; render(); }));
  container.querySelectorAll('[data-wish-toggle]').forEach(b=>b.addEventListener('click',()=>{
    const x=DATA.items.find(y=>y.id===b.dataset.wishToggle); if(!x) return;
    x.done=!x.done; save(); render(); toast(x.done?'愿望达成！🎉':'已移回进行中');
  }));
  container.querySelectorAll('[data-wish-edit]').forEach(b=>b.addEventListener('click',()=>openForm(b.dataset.wishEdit)));
}
/* 年月滚轮：仅在愿望页字段上响应，避免与其他模块串台 */
document.addEventListener('wbwheelchange',e=>{
  const d=e.detail||{};
  if(d.fieldId==='wsMonthPick' && d.mode==='ym' && d.value){ ui.month=d.value.slice(0,7); render(); }
});

function ensureOverlay(){
  if($('wishOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='wishOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="wishFormTitle">添加新愿望</h2><button class="icon-btn close" id="wishFClose">×</button></div>
      <div class="record-form">
        <div class="field"><label>愿望内容</label><input type="text" id="wishFText" placeholder="如：学会一首尤克里里"></div>
        <div class="field"><label>分类</label><select id="wishFCat">${CATS.map(c=>`<option value="${c.k}">${c.icon} ${c.n}</option>`).join('')}</select></div>
        <div class="field"><label>日期</label><input type="text" id="wishFDate" class="date-wheel-trigger" readonly placeholder="点击选择年月日"><input type="hidden" id="wishFDate_val"></div>
        <div class="form-actions">
          <button type="button" class="btn danger" id="wishFDel" hidden>删除</button>
          <button type="button" class="btn ghost" id="wishFCancel">取消</button>
          <button type="button" class="btn solid" id="wishFSave">保存</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('wishFClose').addEventListener('click',closeForm);
  $('wishFCancel').addEventListener('click',closeForm);
  div.addEventListener('click',e=>{ if(e.target===div) closeForm(); });
  $('wishFSave').addEventListener('click',saveForm);
  $('wishFDel').addEventListener('click',delForm);
}
let editing=null;
function openForm(id){
  ensureOverlay(); editing=id||null;
  const x=id?DATA.items.find(y=>y.id===id):null;
  const effMonth=opts.embedded?(opts.month||'all'):ui.month;
  const defaultDate=effMonth!=='all'?effMonth+'-'+String(new Date().getDate()).padStart(2,'0'):todayStr();
  $('wishFormTitle').textContent=x?'编辑愿望':'添加新愿望';
  $('wishFText').value=x?x.text:'';
  $('wishFCat').value=x?x.cat:'daily';
  $('wishFDate').value=x?(x.date||''):defaultDate;
  $('wishFDate_val').value=x?(x.date||''):defaultDate;
  $('wishFDel').hidden=!x;
  $('wishOverlay').hidden=false;
}
function closeForm(){ $('wishOverlay').hidden=true; editing=null; }
function saveForm(){
  const text=$('wishFText').value.trim(); if(!text){ toast('请输入愿望内容'); return; }
  const obj={text,cat:$('wishFCat').value,date:$('wishFDate').value||todayStr()};
  if(editing){ const x=DATA.items.find(y=>y.id===editing); if(x) Object.assign(x,obj); toast('已更新'); }
  else { DATA.items.push(Object.assign({id:bid(),done:false},obj)); toast('愿望已添加 ⭐'); }
  save(); closeForm(); render();
}
function delForm(){
  if(!editing) return; if(!confirm('删除这个愿望？')) return;
  DATA.items=DATA.items.filter(x=>x.id!==editing); save(); closeForm(); render(); toast('已删除');
}
function exportRows(){
  const head=['愿望','分类','日期','状态'];
  const rows=DATA.items.map(x=>[x.text,catOf(x.cat).n,x.date||'',x.done?'已完成':'进行中']);
  return [['愿望清单',head,rows,[30,14,14,12]]];
}
function importFromRows(wb){
  if(!wb.Sheets['愿望清单']) return false;
  const rows=XLSX.utils.sheet_to_json(wb.Sheets['愿望清单'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
  const S=r=>String(r==null?'':r).trim();
  DATA.items=rows.map(r=>{
    const cat=CATS.find(c=>c.n===S(r[1]))||CATS[0];
    return {id:bid(),text:S(r[0]),cat:cat.k,date:S(r[2]),done:/完成/.test(S(r[3]))&&!/进行中/.test(S(r[3]))};
  });
  save(); if(container) render(); return true;
}
function getSummary(){ return {total:DATA.items.length,done:DATA.items.filter(x=>x.done).length}; }
function clearAll(){ if(!confirm('确定清空愿望清单？')) return; DATA={items:[]}; save(); if(container) render(); toast('已清空'); }
window.WishModule={ renderInto,exportRows,importFromRows,getSummary,clearAll };
})();
