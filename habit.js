/* ==================== 习惯打卡：把坚持画成看得见的样子（无分数版） ==================== */
(function(){
const KEY='habit_workbench_v1';
let DATA=load(), container=null;
const COLORS=['#F26D6D','#F5A65B','#F2CE5B','#7FC98B','#5FC7CE','#5B9BE8','#7C8DE8','#E88FB5','#C9A9A0','#B08BE0','#8ED0E8','#F0A0A0'];
const EMOJIS=['🌅','🏃','📚','💧','🧘','🥗','🌙','✍️','🎧','🚭','🧹','💪','🎨','🐶','☀️','🍎'];
const WEEK=['日','一','二','三','四','五','六'];
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function load(){ try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d&&Array.isArray(d.habits)) return normalize(d); }catch(e){} const s=seed(); save(s); return s; }
function save(d){ localStorage.setItem(KEY,JSON.stringify(d||DATA)); }
function normalize(d){ d.habits=(d.habits||[]).map(h=>Object.assign({color:COLORS[0],desc:'',category:'',freq:'daily',weekdays:[1,2,3,4,5,6,0],interval:1,times:1,reminder:'',start:todayStr(),checks:[]},h)); d.categories=d.categories||[]; return d; }
function seed(){ return {habits:[],categories:[]}; }
function dateAdd(s,n){ const d=new Date(s+'T00:00:00'); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function checked(h,d){ return (h.checks||[]).indexOf(d)>=0; }
function checkedCount(h,d){ return (h.checks||[]).filter(x=>x===d).length; }
function streak(h){
  let n=0,d=todayStr();
  if(!checked(h,d)) d=dateAdd(d,-1);
  while(checked(h,d)){ n++; d=dateAdd(d,-1); }
  return n;
}
function activeOn(h,d){
  const day=new Date(d+'T00:00:00').getDay();
  if(h.freq==='weekly'){ return (h.weekdays||[]).indexOf(day)>=0; }
  if(h.freq==='interval'){
    const diff=Math.round((new Date(d+'T00:00:00')-new Date((h.start||d)+'T00:00:00'))/86400000);
    return diff>=0 && diff%Math.max(1,h.interval||1)===0;
  }
  return true;
}
function totalDays(h){ const set={}; (h.checks||[]).forEach(d=>set[d]=1); return Object.keys(set).length; }

function renderInto(c){ container=c; render(); }
function render(){
  if(!container) return;
  const hs=DATA.habits;
  const cats=DATA.categories||[];
  const cur=render.cat||'__all__';
  const shown=cur==='__all__'?hs:hs.filter(h=>h.category===cur);
  const totalCheck=hs.reduce((s,h)=>s+(h.checks||[]).length,0);
  container.innerHTML=`
    <div class="view-head"><div class="greeting">每天一点点，习惯成自然</div><div class="view-title">✅ 习惯打卡</div><div class="view-sub">坚持的天数，都会留下来</div></div>
    <div class="hab-hero">
      <div class="hab-hero-l"><span class="hab-hero-big">${totalCheck}</span><span class="hab-hero-unit">次打卡</span></div>
      <div class="hab-hero-r"><div class="hab-hero-r1"><b>${hs.length}</b> 个习惯</div><div class="hab-hero-r2">今天也要加油鸭 ✨</div></div>
    </div>
    <div class="hab-top">
      <div class="hab-cats">
        ${['__all__',...cats].map(cat=>`<button class="hab-cat ${cur===cat?'active':''}" data-hab-cat="${esc(cat)}">${cat==='__all__'?'全部':esc(cat)}</button>`).join('')}
        ${cats.length?'<button class="hab-cat-add" data-hab-cat-add>＋</button>':''}
      </div>
      <button class="hab-add" id="hbAdd">＋ 新建习惯</button>
    </div>
    <div class="hab-list">
      ${shown.length?shown.map(habitHtml).join(''):'<div class="hab-empty">还没有习惯，点「新建习惯」添加吧 🌱</div>'}
    </div>
    <button class="hab-batch" id="hbBatch">📥 批量导入习惯</button>
  `;
  bind();
}
function gridHtml(h){
  const cells=[];
  const start=dateAdd(todayStr(),-34);
  for(let i=0;i<35;i++){
    const d=dateAdd(start,i), done=checked(h,d), isToday=d===todayStr();
    const cnt=checkedCount(h,d);
    cells.push(`<span class="hab-cell ${done?'on':''} ${isToday?'today':''}" style="${done?`--hc:${h.color||COLORS[0]}`:''}" title="${d}${done?' · '+cnt+'次':''}">${done?(cnt>1?cnt:'✓'):''}</span>`);
  }
  return `<div class="hab-grid">${cells.join('')}</div>`;
}
function habitHtml(h){
  const done=checked(h,todayStr()), cnt=checkedCount(h,todayStr()), times=Math.max(1,h.times||1);
  const active=activeOn(h,todayStr());
  const canCheck=cnt<times;
  let btn;
  if(!active) btn='<button class="hab-today rest" disabled>今日无需打卡</button>';
  else if(done&&!canCheck) btn=`<button class="hab-today done" data-hab-undo="${h.id}">✓ 今日已完成（${cnt}/${times}）· 撤销</button>`;
  else btn=`<button class="hab-today" data-hab-check="${h.id}">打卡 ✓（${cnt}/${times}）</button>`;
  const freqTxt={daily:'每天',weekly:'每周',interval:'间隔 '+Math.max(1,h.interval||1)+' 天'}[h.freq]||'每天';
  const weekTxt=h.freq==='weekly'?' · '+(h.weekdays||[]).map(w=>WEEK[w]).join(''):'';
  return `
    <div class="hab-card">
      <div class="hab-card-head">
        <span class="hab-emoji" style="background:${h.color||COLORS[0]}22">${esc(h.emoji||'🌱')}</span>
        <span class="hab-name">${esc(h.name)}</span>
        <button class="hab-edit" data-hab-edit="${h.id}" aria-label="编辑">✎</button>
        <button class="hab-del" data-hab-del="${h.id}" aria-label="删除">×</button>
      </div>
      ${h.desc?`<div class="hab-desc">${esc(h.desc)}</div>`:''}
      <div class="hab-meta">连续 <b>${streak(h)}</b> 天 · 累计 <b>${totalDays(h)}</b> 天 / <b>${(h.checks||[]).length}</b> 次 · ${freqTxt}${weekTxt}</div>
      <div class="hab-sub">${h.reminder?'🔔 提醒 '+esc(h.reminder):'🔔 未设提醒'}${h.category?' · 📁 '+esc(h.category):''}</div>
      ${gridHtml(h)}
      <div class="hab-card-foot">${btn}</div>
    </div>`;
}
function bind(){
  if(!container) return;
  container.querySelectorAll('[data-hab-check]').forEach(b=>b.addEventListener('click',()=>{
    const h=DATA.habits.find(x=>x.id===b.dataset.habCheck); if(!h) return;
    h.checks=h.checks||[]; h.checks.push(todayStr()); save(); render(); toast('打卡成功！又坚持了一天 🌱');
  }));
  container.querySelectorAll('[data-hab-undo]').forEach(b=>b.addEventListener('click',()=>{
    const h=DATA.habits.find(x=>x.id===b.dataset.habUndo); if(!h) return;
    const i=(h.checks||[]).lastIndexOf(todayStr());
    if(i>=0){ h.checks.splice(i,1); save(); render(); toast('已撤销今天一次打卡'); }
  }));
  container.querySelectorAll('[data-hab-edit]').forEach(b=>b.addEventListener('click',()=>openForm(b.dataset.habEdit)));
  container.querySelectorAll('[data-hab-del]').forEach(b=>b.addEventListener('click',()=>{
    if(!confirm('删除这个习惯？打卡记录也会一起删除。')) return;
    DATA.habits=DATA.habits.filter(x=>x.id!==b.dataset.habDel); save(); render(); toast('已删除');
  }));
  container.querySelectorAll('[data-hab-cat]').forEach(b=>b.addEventListener('click',()=>{ render.cat=b.dataset.habCat; render(); }));
  container.querySelector('[data-hab-cat-add]')?.addEventListener('click',addCategory);
  $('hbAdd')?.addEventListener('click',()=>openForm());
  $('hbBatch')?.addEventListener('click',openBatch);
}
function addCategory(){
  const name=prompt('输入新分类名称'); if(!name||!name.trim()) return;
  const n=name.trim();
  if((DATA.categories||[]).indexOf(n)<0) DATA.categories.push(n);
  save(); render.cat=n; render();
}
/* ---------- 表单 ---------- */
function ensureOverlay(){
  if($('hbOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='hbOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="hbFormTitle">添加习惯</h2><button class="icon-btn close" id="hbFClose">×</button></div>
      <div class="record-form">
        <div class="hab-icon-row"><span class="hab-icon-preview" id="hbFPreview">🌱</span><div class="hab-emoji-pick">${EMOJIS.map(e=>`<button type="button" class="hab-emoji-opt" data-emoji="${e}">${e}</button>`).join('')}</div></div>
        <div class="field"><label>习惯名称</label><input type="text" id="hbFName" placeholder="如：早起、喝水、阅读"></div>
        <div class="field"><label>图标（可点上方选择，也可直接输入 emoji）</label><input type="text" id="hbFEmoji" placeholder="一个 emoji" maxlength="8"></div>
        <div class="field"><label>颜色</label><div class="hab-color-pick" id="hbFColors">${COLORS.map((c,i)=>`<button type="button" class="hab-color-opt" data-color="${c}" style="background:${c}"></button>`).join('')}</div></div>
        <div class="field"><label>描述 <span class="unit">选填</span></label><input type="text" id="hbFDesc" placeholder="为什么想坚持这个习惯"></div>
        <div class="field"><label>分类</label><input type="text" id="hbFCategory" list="hbCatList" placeholder="选填，如：健康"><datalist id="hbCatList"></datalist></div>
        <div class="field"><label>打卡频率</label><div class="segmented" id="hbFFreq">
          <button type="button" class="seg active" data-v="daily">每天</button>
          <button type="button" class="seg" data-v="weekly">每周</button>
          <button type="button" class="seg" data-v="interval">间隔天数</button>
        </div><input type="hidden" id="hbFFreqVal" value="daily"></div>
        <div class="field" id="hbFWeekWrap" hidden><label>选择打卡日期</label><div class="hab-week-pick" id="hbFWeek">${WEEK.map((w,i)=>`<button type="button" class="hab-week-opt active" data-w="${i}">${w}</button>`).join('')}</div></div>
        <div class="field" id="hbFIntervalWrap" hidden><label>间隔天数</label><input type="number" id="hbFInterval" min="1" value="2" inputmode="numeric"></div>
        <div class="field"><label>每天打卡次数</label><input type="number" id="hbFTimes" min="1" value="1" inputmode="numeric"></div>
        <div class="field"><label>提醒时间 <span class="unit">选填，仅作记录显示</span></label><input type="time" id="hbFReminder"></div>
        <div class="field"><label>开始日期</label><input type="text" id="hbFStart" class="date-wheel-trigger" readonly placeholder="点击选择年月日"><input type="hidden" id="hbFStart_val"></div>
        <div class="form-actions">
          <button type="button" class="btn ghost" id="hbFCancel">取消</button>
          <button type="button" class="btn solid" id="hbFSave">保存</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('hbFClose').addEventListener('click',closeForm);
  $('hbFCancel').addEventListener('click',closeForm);
  div.addEventListener('click',e=>{ if(e.target===div) closeForm(); });
  $('hbFSave').addEventListener('click',saveForm);
  div.querySelectorAll('.hab-emoji-opt').forEach(b=>b.addEventListener('click',()=>{ $('hbFEmoji').value=b.dataset.emoji; $('hbFPreview').textContent=b.dataset.emoji; }));
  div.querySelectorAll('.hab-color-opt').forEach(b=>b.addEventListener('click',()=>{
    div.querySelectorAll('.hab-color-opt').forEach(x=>x.classList.remove('sel')); b.classList.add('sel');
  }));
  div.querySelectorAll('#hbFFreq .seg').forEach(b=>b.addEventListener('click',()=>{
    div.querySelectorAll('#hbFFreq .seg').forEach(x=>x.classList.remove('active')); b.classList.add('active');
    $('hbFFreqVal').value=b.dataset.v; syncFreq();
  }));
  div.querySelectorAll('.hab-week-opt').forEach(b=>b.addEventListener('click',()=>b.classList.toggle('active')));
  $('hbFEmoji').addEventListener('input',()=>{ $('hbFPreview').textContent=$('hbFEmoji').value||'🌱'; });
}
function syncFreq(){
  const f=$('hbFFreqVal').value;
  $('hbFWeekWrap').hidden=f!=='weekly';
  $('hbFIntervalWrap').hidden=f!=='interval';
}
let editing=null;
function openForm(id){
  ensureOverlay(); editing=id||null;
  const h=id?DATA.habits.find(x=>x.id===id):null;
  $('hbFormTitle').textContent=h?'编辑习惯':'添加习惯';
  const emoji=h?(h.emoji||'🌱'):'🌱';
  $('hbFName').value=h?h.name:'';
  $('hbFEmoji').value=emoji; $('hbFPreview').textContent=emoji;
  $('hbFDesc').value=h?(h.desc||''):'';
  $('hbFCategory').value=h?(h.category||''):'';
  $('hbCatList').innerHTML=(DATA.categories||[]).map(c=>`<option value="${esc(c)}">`).join('');
  const color=h?(h.color||COLORS[0]):COLORS[0];
  $('hbFColors').querySelectorAll('.hab-color-opt').forEach(b=>b.classList.toggle('sel',b.dataset.color===color));
  const freq=h?(h.freq||'daily'):'daily';
  $('hbFFreqVal').value=freq;
  $('hbFFreq').querySelectorAll('.seg').forEach(b=>b.classList.toggle('active',b.dataset.v===freq));
  const wd=h?(h.weekdays||[1,2,3,4,5,6,0]):[1,2,3,4,5,6,0];
  $('hbFWeek').querySelectorAll('.hab-week-opt').forEach(b=>b.classList.toggle('active',wd.indexOf(+b.dataset.w)>=0));
  $('hbFInterval').value=h?(h.interval||2):2;
  $('hbFTimes').value=h?(h.times||1):1;
  $('hbFReminder').value=h?(h.reminder||''):'';
  $('hbFStart').value=h?(h.start||todayStr()):todayStr();
  $('hbFStart_val').value=h?(h.start||todayStr()):todayStr();
  syncFreq();
  $('hbOverlay').hidden=false;
}
function closeForm(){ $('hbOverlay').hidden=true; editing=null; }
function saveForm(){
  const name=$('hbFName').value.trim();
  if(!name){ toast('请输入习惯名称'); return; }
  const freq=$('hbFFreqVal').value;
  const weekdays=[...$('hbFWeek').querySelectorAll('.hab-week-opt.active')].map(b=>+b.dataset.w);
  let selColor=$('hbFColors').querySelector('.hab-color-opt.sel');
  const obj={
    name, emoji:$('hbFEmoji').value.trim()||'🌱',
    color:selColor?selColor.dataset.color:COLORS[0],
    desc:$('hbFDesc').value.trim(), category:$('hbFCategory').value.trim(),
    freq, weekdays, interval:Math.max(1,parseInt($('hbFInterval').value,10)||1),
    times:Math.max(1,parseInt($('hbFTimes').value,10)||1),
    reminder:$('hbFReminder').value||'', start:$('hbFStart').value||todayStr()
  };
  if(obj.category && (DATA.categories||[]).indexOf(obj.category)<0) DATA.categories.push(obj.category);
  if(editing){ const h=DATA.habits.find(x=>x.id===editing); if(h) Object.assign(h,obj); toast('已更新'); }
  else { DATA.habits.push(Object.assign({id:bid(),checks:[]},obj)); toast('已添加习惯'); }
  save(); closeForm(); render();
}
/* ---------- 批量导入 ---------- */
function openBatch(){
  const div=document.createElement('div'); div.className='overlay'; div.id='hbBatchOverlay'; div.hidden=true;
  div.innerHTML=`<div class="sheet" role="dialog" aria-modal="true">
    <div class="sheet-handle"></div>
    <div class="sheet-head"><h2>批量导入习惯</h2><button class="icon-btn close" id="hbBClose">×</button></div>
    <div class="record-form">
      <div class="field"><label>每行一个习惯名称，可用「,」分隔图标</label><textarea id="hbBText" rows="8" placeholder="早起,🌅&#10;喝水,💧&#10;阅读,📚"></textarea></div>
      <div class="form-actions"><button type="button" class="btn ghost" id="hbBCancel">取消</button><button type="button" class="btn solid" id="hbBSave">导入</button></div>
    </div></div>`;
  document.body.appendChild(div); div.hidden=false;
  const close=()=>{ div.hidden=true; setTimeout(()=>div.remove(),100); };
  $('hbBClose').addEventListener('click',close); $('hbBCancel').addEventListener('click',close);
  div.addEventListener('click',e=>{ if(e.target===div) close(); });
  $('hbBSave').addEventListener('click',()=>{
    const lines=$('hbBText').value.split('\n').map(s=>s.trim()).filter(Boolean);
    if(!lines.length){ toast('请先输入习惯'); return; }
    lines.forEach(l=>{
      const parts=l.split(/[,，\s]+/);
      const name=parts[0], emoji=parts[1]||'🌱';
      DATA.habits.push({id:bid(),name,emoji,color:COLORS[DATA.habits.length%COLORS.length],desc:'',category:'',freq:'daily',weekdays:[1,2,3,4,5,6,0],interval:1,times:1,reminder:'',start:todayStr(),checks:[]});
    });
    save(); close(); render(); toast('已导入 '+lines.length+' 个习惯');
  });
}
/* ---------- 接口 ---------- */
function exportRows(){
  const head=['习惯','图标','颜色','描述','分类','频率','打卡日期','间隔天数','每天次数','提醒时间','开始日期','累计天数','累计次数','打卡明细'];
  const rows=DATA.habits.map(h=>[h.name,h.emoji||'',h.color||'',h.desc||'',h.category||'',
    {daily:'每天',weekly:'每周',interval:'间隔天数'}[h.freq]||'每天',
    (h.weekdays||[]).map(w=>WEEK[w]).join(''),h.interval||1,h.times||1,h.reminder||'',h.start||'',
    totalDays(h),(h.checks||[]).length,(h.checks||[]).join(' ')]);
  return [['习惯打卡',head,rows,[14,8,10,24,14,10,14,10,10,12,14,10,10,40]]];
}
function importFromRows(wb){
  if(!wb.Sheets['习惯打卡']) return false;
  const rows=XLSX.utils.sheet_to_json(wb.Sheets['习惯打卡'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
  const S=r=>String(r==null?'':r).trim();
  DATA.habits=rows.map(r=>{
    const fr=S(r[5]);
    const freq=fr.indexOf('每周')>=0?'weekly':fr.indexOf('间隔')>=0?'interval':'daily';
    const weekdays=S(r[6]).split('').map(ch=>WEEK.indexOf(ch)).filter(w=>w>=0);
    return {id:bid(),name:S(r[0]),emoji:S(r[1])||'🌱',color:S(r[2])||COLORS[0],desc:S(r[3]),category:S(r[4]),freq,
      weekdays:weekdays.length?weekdays:[1,2,3,4,5,6,0],interval:parseInt(S(r[7]),10)||1,times:parseInt(S(r[8]),10)||1,
      reminder:S(r[9]),start:S(r[10])||todayStr(),checks:S(r[13]).split(/\s+/).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x))};
  });
  DATA.categories=[]; DATA.habits.forEach(h=>{ if(h.category&&DATA.categories.indexOf(h.category)<0) DATA.categories.push(h.category); });
  save(); if(container) render(); return true;
}
function getSummary(){ return {total:DATA.habits.reduce((s,h)=>s+(h.checks||[]).length,0),projects:DATA.habits.length}; }
function demo(){
  const t=todayStr();
  DATA={habits:[
    {id:bid(),name:'早起',emoji:'🌅',color:COLORS[5],desc:'早睡早起精神好',category:'健康',freq:'daily',weekdays:[1,2,3,4,5,6,0],interval:1,times:1,reminder:'07:00',start:dateAdd(t,-6),checks:[dateAdd(t,-6),dateAdd(t,-5),dateAdd(t,-4),dateAdd(t,-3),dateAdd(t,-2),dateAdd(t,-1)]},
    {id:bid(),name:'喝水',emoji:'💧',color:COLORS[4],desc:'每天喝够 8 杯水',category:'健康',freq:'daily',weekdays:[1,2,3,4,5,6,0],interval:1,times:1,reminder:'',start:dateAdd(t,-3),checks:[dateAdd(t,-3),dateAdd(t,-2),dateAdd(t,-1)]},
    {id:bid(),name:'阅读',emoji:'📚',color:COLORS[3],desc:'每天读 20 分钟',category:'',freq:'daily',weekdays:[1,2,3,4,5,6,0],interval:1,times:1,reminder:'21:00',start:dateAdd(t,-2),checks:[dateAdd(t,-2),dateAdd(t,-1)]}
  ],categories:['健康']};
  save(); if(container) render(); toast('习惯示例已加载');
}
function clearAll(){ if(!confirm('确定清空全部习惯和打卡记录？建议先导出备份。')) return; DATA={habits:[],categories:[]}; save(); if(container) render(); toast('已清空'); }
window.HabitModule={renderInto,exportRows,importFromRows,getSummary,demo,clearAll};
})();
