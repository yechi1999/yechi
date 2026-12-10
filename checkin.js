/* ==================== 可视化打卡：把坚持画成看得见的样子 ==================== */
(function(){
const KEY='checkin_workbench_v1';
let DATA=load(), container=null, ui={};
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function load(){ try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d&&Array.isArray(d.projects)) return d; }catch(e){} const s=seed(); localStorage.setItem(KEY,JSON.stringify(s)); return s; }
function save(){ localStorage.setItem(KEY,JSON.stringify(DATA)); }
function seed(){
  const t=todayStr();
  return {projects:[
    {id:bid(),name:'早起',emoji:'🌅',style:'dot',start:t,checks:[],rewards:[{day:7,text:'一杯奶茶'},{day:21,text:'一本新书'}]},
    {id:bid(),name:'运动',emoji:'🏃',style:'rainbow',start:t,checks:[],rewards:[{day:10,text:'新运动袜'}]},
    {id:bid(),name:'阅读',emoji:'📚',style:'cut',start:t,checks:[],rewards:[]}
  ]};
}
function dateAdd(s,n){ const d=new Date(s+'T00:00:00'); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function dayDiff(a,b){ return Math.round((new Date(a+'T00:00:00')-new Date(b+'T00:00:00'))/86400000); }
function checked(p,d){ return (p.checks||[]).indexOf(d)>=0; }
function streak(p){
  let n=0,d=todayStr();
  if(!checked(p,d)) d=dateAdd(d,-1);
  while(checked(p,d)){ n++; d=dateAdd(d,-1); }
  return n;
}
function totalDays(p){ let n=1+(p.checks||[]).length; return n; }

function renderInto(c){ container=c; render(); }
function render(){
  if(!container) return;
  const ps=DATA.projects;
  const totalCheck=ps.reduce((s,p)=>s+(p.checks||[]).length,0);
  container.innerHTML=`
    <div class="view-head"><div class="greeting">把坚持画成看得见的样子</div><div class="view-title">🌱 打卡</div><div class="view-sub">一格一格填满，成就感拉满</div></div>
    <div class="ck-hero">
      <div class="ck-hero-l"><span class="ck-hero-big">${totalCheck}</span><span class="ck-hero-unit">次打卡</span></div>
      <div class="ck-hero-r"><b>${ps.length}</b> 个项目 · 今天也要加油鸭 ✨</div>
    </div>
    <button class="ck-add-inline" id="ckAdd">＋ 新建打卡项目</button>
    <div class="ck-list">
      ${ps.length?ps.map(p=>projectHtml(p)).join(''):'<div class="ck-empty">还没有打卡项目，点上方按钮添加</div>'}
    </div>
    <button class="ck-print" id="ckPrint">🖨️ 打印打卡表</button>
  `;
  bind();
}
function gridHtml(p){
  // 显示最近 30 天格子，按风格渲染
  const cells=[];
  const start=dateAdd(todayStr(),-29);
  for(let i=0;i<30;i++){
    const d=dateAdd(start,i), done=checked(p,d), isToday=d===todayStr();
    if(p.style==='dot') cells.push(`<span class="ck-cell dot ${done?'on':''} ${isToday?'today':''}" title="${d}">${done?'✓':''}</span>`);
    else if(p.style==='rainbow') cells.push(`<span class="ck-cell rainbow ${done?'on':''} ${isToday?'today':''}" style="--i:${i}" title="${d}">${done?'✓':''}</span>`);
    else cells.push(`<span class="ck-cell cut ${done?'on':''} ${isToday?'today':''}" title="${d}">${done?'✂':''}</span>`);
  }
  return `<div class="ck-grid ${p.style}">${cells.join('')}</div>`;
}
function rewardHtml(p){
  if(!(p.rewards||[]).length) return '';
  const done=totalDays(p);
  return `<div class="ck-rewards">${p.rewards.map(r=>`<span class="ck-reward ${done>=r.day?'got':''}">🎁 第${r.day}天 · ${esc(r.text||'奖励')}</span>`).join('')}</div>`;
}
function projectHtml(p){
  const done=checked(p,todayStr()), total=(p.checks||[]).length, st=streak(p);
  return `
    <div class="ck-card">
      <div class="ck-card-head">
        <span class="ck-emoji">${esc(p.emoji||'🌱')}</span>
        <span class="ck-name">${esc(p.name)}</span>
        <span class="ck-meta">连续 ${st} 天 · 累计 ${total} 次</span>
        <button class="ck-edit" data-ck-edit="${p.id}" aria-label="编辑">✎</button>
        <button class="ck-del" data-ck-del="${p.id}" aria-label="删除">×</button>
      </div>
      ${gridHtml(p)}
      ${rewardHtml(p)}
      <div class="ck-card-foot">
        <span class="ck-style-tag">${{dot:'圆点打勾',rainbow:'彩虹涂色',cut:'裁剪进度'}[p.style]||''}</span>
        <button class="ck-today ${done?'done':''}" data-ck-toggle="${p.id}">${done?'✓ 今天已打卡 · 点击取消':'今天打卡 ✓'}</button>
      </div>
    </div>`;
}
function bind(){
  if(!container) return;
  container.querySelectorAll('[data-ck-toggle]').forEach(b=>b.addEventListener('click',()=>{
    const p=DATA.projects.find(x=>x.id===b.dataset.ckToggle); if(!p) return;
    p.checks=p.checks||[]; const d=todayStr(), i=p.checks.indexOf(d);
    if(i>=0){ p.checks.splice(i,1); toast('已取消今天打卡'); }
    else{ p.checks.push(d); toast('打卡成功！又坚持了一天 🌱'); }
    save(); render();
  }));
  container.querySelectorAll('[data-ck-edit]').forEach(b=>b.addEventListener('click',()=>openForm(b.dataset.ckEdit)));
  container.querySelectorAll('[data-ck-del]').forEach(b=>b.addEventListener('click',()=>{
    if(!confirm('删除这个打卡项目？记录也会一起删除。')) return;
    DATA.projects=DATA.projects.filter(x=>x.id!==b.dataset.ckDel); save(); render(); toast('已删除');
  }));
  $('ckAdd')?.addEventListener('click',()=>openForm());
  $('ckPrint')?.addEventListener('click',()=>window.print());
}

/* ---------- 表单 ---------- */
function ensureOverlay(){
  if($('ckOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='ckOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="ckFormTitle">添加打卡项目</h2><button class="icon-btn close" id="ckFClose">×</button></div>
      <div class="record-form">
        <div class="field"><label>项目名称</label><input type="text" id="ckFName" placeholder="如：早起、运动、阅读"></div>
        <div class="field"><label>图标</label><input type="text" id="ckFEmoji" placeholder="一个 emoji，如 🌅" maxlength="4"></div>
        <div class="field"><label>打卡风格</label><select id="ckFStyle">
          <option value="dot">圆点打勾（经典手帐风）</option>
          <option value="rainbow">彩虹涂色（慢慢铺满彩虹）</option>
          <option value="cut">裁剪进度（沿虚线剪一格）</option>
        </select></div>
        <div class="field"><label>开始日期</label><input type="text" id="ckFStart" class="date-wheel-trigger" readonly placeholder="点击选择年月日"><input type="hidden" id="ckFStart_val"></div>
        <div class="field"><label>奖励节点 <span class="unit">选填，每行一个：天数 空格 奖励</span></label>
          <textarea id="ckFRewards" rows="2" placeholder="7 一杯奶茶&#10;21 一本新书"></textarea></div>
        <div class="form-actions">
          <button type="button" class="btn ghost" id="ckFCancel">取消</button>
          <button type="button" class="btn solid" id="ckFSave">保存</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('ckFClose').addEventListener('click',closeForm);
  $('ckFCancel').addEventListener('click',closeForm);
  div.addEventListener('click',e=>{ if(e.target===div) closeForm(); });
  $('ckFSave').addEventListener('click',saveForm);
}
let editing=null;
function openForm(id){
  ensureOverlay(); editing=id||null;
  const p=id?DATA.projects.find(x=>x.id===id):null;
  $('ckFormTitle').textContent=p?'编辑打卡项目':'添加打卡项目';
  $('ckFName').value=p?p.name:'';
  $('ckFEmoji').value=p?(p.emoji||''):'';
  $('ckFStyle').value=p?p.style:'dot';
  $('ckFStart').value=p?p.start:todayStr();
  $('ckFStart_val').value=p?p.start:todayStr();
  $('ckFRewards').value=p?(p.rewards||[]).map(r=>r.day+' '+(r.text||'')).join('\n'):'';
  $('ckOverlay').hidden=false;
}
function closeForm(){ $('ckOverlay').hidden=true; editing=null; }
function saveForm(){
  const name=$('ckFName').value.trim();
  if(!name){ toast('请输入项目名称'); return; }
  const rewards=$('ckFRewards').value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{
    const m=l.match(/^(\d+)\s+(.+)$/); if(!m) return null; return {day:parseInt(m[1],10),text:m[2].trim()};
  }).filter(Boolean);
  const obj={name,emoji:$('ckFEmoji').value.trim()||'🌱',style:$('ckFStyle').value,start:$('ckFStart').value||todayStr(),rewards};
  if(editing){ const p=DATA.projects.find(x=>x.id===editing); if(p) Object.assign(p,obj); toast('已更新'); }
  else { DATA.projects.push(Object.assign({id:bid(),checks:[]},obj)); toast('已添加打卡项目'); }
  save(); closeForm(); render();
}

/* ---------- 接口 ---------- */
function exportRows(){
  const head=['项目','图标','风格','开始日期','累计天数','奖励节点'];
  const rows=DATA.projects.map(p=>[p.name,p.emoji||'',{dot:'圆点打勾',rainbow:'彩虹涂色',cut:'裁剪进度'}[p.style]||p.style,p.start,(p.checks||[]).length,(p.rewards||[]).map(r=>'第'+r.day+'天:'+r.text).join('；')]);
  return [['打卡',head,rows,[16,8,14,14,12,40]]];
}
function importFromRows(wb){
  if(!wb.Sheets['打卡']) return false;
  const rows=XLSX.utils.sheet_to_json(wb.Sheets['打卡'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
  const S=r=>String(r==null?'':r).trim();
  DATA.projects=rows.map(r=>{
    const style=S(r[2]).includes('彩虹')?'rainbow':S(r[2]).includes('裁剪')?'cut':'dot';
    const rewards=S(r[5]).split('；').map(x=>{const m=x.match(/第(\d+)天[:：](.+)/);return m?{day:parseInt(m[1],10),text:m[2]}:null;}).filter(Boolean);
    return {id:bid(),name:S(r[0]),emoji:S(r[1])||'🌱',style,start:S(r[3])||todayStr(),checks:[],rewards};
  });
  save(); if(container) render(); return true;
}
function getSummary(){ return {total:(DATA.projects||[]).reduce((s,p)=>s+(p.checks||[]).length,0),projects:(DATA.projects||[]).length}; }
function demo(){ DATA=seed(); save(); if(container) render(); toast('打卡示例已加载'); }
function clearAll(){ if(!confirm('确定清空全部打卡数据？建议先导出备份。')) return; DATA={projects:[]}; save(); if(container) render(); toast('已清空'); }
window.CheckinModule={ renderInto,exportRows,importFromRows,getSummary,demo,clearAll };
})();
