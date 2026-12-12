/* ==================== 倒计时（模仿 Days Matter） ==================== */
(function(){
const KEY='countdown_workbench_v1';
const COLORS=['#4A90D9','#E8913A','#5CAA7D','#D96B8C','#8B7BD8','#3FA7A0','#E06C5A','#6B8FB5'];
const CATS_DEFAULT=['生活','节日','工作'];
const REPEAT_TXT={none:'不重复',year:'每年重复',month:'每月重复'};
const WEEK=['日','一','二','三','四','五','六'];
let DATA=load(), container=null, ui={query:'',cat:'__all__'};

function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function pad(n){ return String(n).padStart(2,'0'); }
function todayObj(){ const d=new Date(); return {y:d.getFullYear(),m:d.getMonth()+1,d:d.getDate()}; }
function ymd(y,m,d){ return y+'-'+pad(m)+'-'+pad(d); }
function parseYmd(s){ const p=String(s||'').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); return p?{y:+p[1],m:+p[2],d:+p[3]}:null; }
function dayDiff(a,b){ return Math.round((new Date(b.y,b.m-1,b.d)-new Date(a.y,a.m-1,a.d))/86400000); }
function weekday(y,m,d){ return WEEK[new Date(y,m-1,d).getDay()]; }
function hasLunar(){ return typeof window.Lunar!=='undefined' && typeof window.Solar!=='undefined'; }

function load(){
  try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d&&Array.isArray(d.events)) return normalize(d); }catch(e){}
  const s=seed(); save(s); return s;
}
function save(d){ localStorage.setItem(KEY,JSON.stringify(d||DATA)); }
function normalize(d){
  d.events=(d.events||[]).map(e=>Object.assign({calendar:'solar',solarDate:'',lunarYear:0,lunarMonth:0,lunarDay:0,repeat:'none',remindDays:0,pinned:false,category:'',color:'#4A90D9',created:''},e));
  d.categories=(d.categories&&d.categories.length)?d.categories:CATS_DEFAULT.slice();
  return d;
}
function seed(){ return {events:[],categories:CATS_DEFAULT.slice()}; }

/* ---------- 核心：算某个事件距离今天的目标日期与天数 ---------- */
function targetOf(ev,t){
  if(ev.repeat==='none'){
    return parseYmd(ev.solarDate);
  }
  if(ev.repeat==='month'){
    const base=parseYmd(ev.solarDate), baseD=base?base.d:1;
    let y=t.y,m=t.m;
    for(let i=0;i<3;i++){
      const dim=new Date(y,m,0).getDate();
      const cand={y:y,m:m,d:Math.min(baseD,dim)};
      if(dayDiff(t,cand)>=0) return cand;
      m++; if(m>12){ m=1; y++; }
    }
    return null;
  }
  // 每年重复
  if(ev.calendar==='lunar' && hasLunar() && ev.lunarMonth>0){
    for(let k=0;k<3;k++){
      const yy=t.y+k;
      try{
        const so=window.Lunar.fromYmd(yy,ev.lunarMonth,ev.lunarDay).getSolar();
        const cand={y:so.getYear(),m:so.getMonth(),d:so.getDay()};
        if(dayDiff(t,cand)>=0) return cand;
      }catch(e){}
    }
    return null;
  } else {
    const base=parseYmd(ev.solarDate); if(!base) return null;
    for(let k=0;k<3;k++){
      const yy=t.y+k;
      const dim=new Date(yy,base.m,0).getDate();
      const cand={y:yy,m:base.m,d:Math.min(base.d,dim)};
      if(dayDiff(t,cand)>=0) return cand;
    }
    return null;
  }
}
function daysOf(ev,t){
  const tgt=targetOf(ev,t);
  if(!tgt) return {days:null,target:null};
  const diff=dayDiff(t,tgt); // target - today
  return {days:diff,target:tgt};
}
function sortedEvents(list,t){
  return list.slice().sort((a,b)=>{
    if(!!a.pinned!==!!b.pinned) return a.pinned?-1:1;
    const da=daysOf(a,t).days, db=daysOf(b,t).days;
    const ga=(da==null||da<0)?1:0, gb=(db==null||db<0)?1:0;
    if(ga!==gb) return ga-gb;
    const aa=da==null?99999:Math.abs(da), bb=db==null?99999:Math.abs(db);
    return aa-bb;
  });
}
function labelOf(ev,t){
  const r=daysOf(ev,t);
  if(r.days==null) return {txt:'日期无效',cls:'na',num:'—'};
  if(r.days>0) return {txt:'还有 '+r.days+' 天',cls:'future',num:r.days};
  if(r.days===0) return {txt:'就是今天',cls:'today',num:0};
  return {txt:'已经 '+(-r.days)+' 天',cls:'past',num:-r.days};
}
function targetText(ev){
  const p=targetOf(ev,todayObj());
  if(!p) return '日期无效';
  let s=ymd(p.y,p.m,p.d)+' 星期'+weekday(p.y,p.m,p.d);
  if(ev.calendar==='lunar' && ev.lunarMonth>0){
    s='农历'+ev.lunarMonth+'月'+ev.lunarDay+'日 · '+s;
  }
  return s;
}

/* ---------- 渲染 ---------- */
function renderInto(c){ container=c; render(); }
function render(){
  if(!container) return;
  const t=todayObj();
  let list=DATA.events.slice();
  if(ui.cat!=='__all__') list=list.filter(e=>(e.category||'生活')===ui.cat);
  if(ui.query) list=list.filter(e=>String(e.name||'').toLowerCase().indexOf(ui.query.toLowerCase())>=0);
  const sorted=sortedEvents(list,t);
  const nearest=sorted[0]||null;
  const cats=DATA.categories||[];

  container.innerHTML=`
    <div class="view-head"><div class="greeting">记住每一个重要的日子</div><div class="view-title">📅 倒计时</div><div class="view-sub">共 ${DATA.events.length} 个日子 · 未来与过往都值得铭记</div></div>
    ${nearest?heroHtml(nearest,t):'<div class="cd-hero-empty"><span>📆</span><div>还没有日子，点下面「＋ 添加日子」开始吧</div></div>'}
    <div class="cd-tools">
      <div class="cd-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="text" id="cdSearch" placeholder="搜索日子" value="${esc(ui.query)}"></div>
      <button class="cd-add" id="cdAdd">＋ 添加日子</button>
    </div>
    <div class="cd-cats">
      ${['__all__',...cats].map(c=>`<button class="cd-cat ${ui.cat===c?'active':''}" data-cd-cat="${esc(c)}">${c==='__all__'?'全部':esc(c)}</button>`).join('')}
      <button class="cd-cat-add" id="cdCatAdd" title="新增倒数本">＋</button>
    </div>
    <div class="cd-list">
      ${sorted.length?sorted.map(e=>itemHtml(e,t)).join(''):'<div class="cd-empty">这里还空空的，添加一个重要的日子吧 ✨</div>'}
    </div>
    <div class="cd-footnote">网页版提醒：仅在打开本工作台时检查；无法像原生 App 那样后台常驻推送，请勿完全依赖。</div>
  `;
  bind();
}
function heroHtml(ev,t){
  const r=labelOf(ev,t);
  return `<div class="cd-hero" style="--cdc:${esc(ev.color||'#4A90D9')}">
    <div class="cd-hero-left">
      <div class="cd-hero-name">${esc(ev.name)} ${r.txt}</div>
      <div class="cd-hero-target">目标日：${esc(targetText(ev))}</div>
      ${ev.pinned?'<span class="cd-hero-pin">📌 置顶</span>':''}
    </div>
    <div class="cd-hero-right"><div class="cd-hero-big">${r.num}</div><div class="cd-hero-unit">${r.cls==='past'?'Days 已过':'Days'}</div></div>
  </div>`;
}
function itemHtml(ev,t){
  const r=labelOf(ev,t);
  return `<div class="cd-item" data-cd-item="${ev.id}" style="--cdc:${esc(ev.color||'#4A90D9')}">
    <span class="cdi-dot"></span>
    <div class="cdi-main">
      <div class="cdi-name">${ev.pinned?'📌 ':''}${esc(ev.name)}</div>
      <div class="cdi-target">${esc(targetText(ev))}${ev.repeat!=='none'?' · '+REPEAT_TXT[ev.repeat]:''}</div>
    </div>
    <div class="cdi-num ${r.cls}"><b>${r.num}</b><span>天${r.cls==='past'?'已过':''}</span></div>
    <button class="cdi-edit" data-cd-edit="${ev.id}" title="编辑/删除">⋯</button>
  </div>`;
}

function bind(){
  if(!container) return;
  $('cdAdd')?.addEventListener('click',()=>openForm());
  const search=$('cdSearch');
  search?.addEventListener('input',()=>{
    ui.query=search.value.trim();
    const pos=search.selectionStart;
    render();
    const ns=$('cdSearch'); if(ns){ ns.focus(); try{ ns.setSelectionRange(pos,pos); }catch(e){} }
  });
  container.querySelectorAll('[data-cd-cat]').forEach(b=>b.addEventListener('click',()=>{ ui.cat=b.dataset.cdCat; render(); }));
  $('cdCatAdd')?.addEventListener('click',addCategory);
  container.querySelectorAll('[data-cd-edit]').forEach(b=>b.addEventListener('click',()=>openForm(b.dataset.cdEdit)));
}

function addCategory(){
  const name=prompt('输入新倒数本名称');
  if(!name||!name.trim()) return;
  const n=name.trim();
  if(DATA.categories.indexOf(n)<0){ DATA.categories.push(n); save(); }
  ui.cat=n; render();
}

/* ---------- 表单弹层 ---------- */
let editing=null, formCal='solar';
function ensureOverlay(){
  if($('cdOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='cdOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="cdFormTitle">添加新日子</h2><button class="icon-btn close" id="cdFClose">×</button></div>
      <div class="record-form">
        <div class="field"><label>事件名称 <span class="req">*</span></label><input type="text" id="cdFName" placeholder="如：新年、生日、考试" maxlength="40"></div>
        <div class="field">
          <label>日历类型</label>
          <div class="segmented" id="cdFCalSeg">
            <button type="button" class="seg active" data-cal="solar">公历</button>
            <button type="button" class="seg" data-cal="lunar">农历</button>
          </div>
        </div>
        <div class="field" id="cdSolarField">
          <label>目标日（公历）</label>
          <input type="text" id="cdFDate" class="date-wheel-trigger" readonly placeholder="点击选择年月日">
          <input type="hidden" id="cdFDate_val">
        </div>
        <div class="field" id="cdLunarField" hidden>
          <label>目标日（农历，闰月暂不支持）</label>
          <input type="text" id="cdFLDate" class="date-wheel-trigger" readonly placeholder="点击选择农历年月日">
          <input type="hidden" id="cdFLDate_val">
          <div class="cd-lunar-hint" id="cdLunarHint"></div>
        </div>
        <div class="field"><label>倒数本</label><select id="cdFCat"></select></div>
        <div class="field"><label>重复</label>
          <select id="cdFRepeat">
            <option value="none">不重复（过了显示"已经X天"）</option>
            <option value="year">每年重复</option>
            <option value="month">每月重复</option>
          </select>
        </div>
        <div class="field"><label>颜色</label><div class="cd-colors" id="cdFColors"></div></div>
        <div class="field cd-toggle-row"><label>置顶</label><button type="button" class="cd-toggle" id="cdFPin"><span></span></button></div>
        <div class="field"><label>提前提醒</label>
          <select id="cdFRemind">
            <option value="0">不提醒</option>
            <option value="1">提前 1 天</option>
            <option value="3">提前 3 天</option>
            <option value="7">提前 7 天</option>
            <option value="0" disabled>—— 若需通知请开启权限 ——</option>
          </select>
          <button type="button" class="cd-perm-btn" id="cdPermBtn">开启通知权限</button>
        </div>
        <div class="form-actions">
          <button type="button" class="btn danger" id="cdFDel" hidden>删除</button>
          <button type="button" class="btn ghost" id="cdFCancel">取消</button>
          <button type="button" class="btn solid" id="cdFSave">保存</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('cdFClose').addEventListener('click',closeForm);
  $('cdFCancel').addEventListener('click',closeForm);
  div.addEventListener('click',e=>{ if(e.target===div) closeForm(); });
  $('cdFSave').addEventListener('click',saveForm);
  $('cdFDel').addEventListener('click',delForm);
  $('cdFCalSeg').querySelectorAll('[data-cal]').forEach(b=>b.addEventListener('click',()=>{
    formCal=b.dataset.cal;
    $('cdFCalSeg').querySelectorAll('.seg').forEach(s=>s.classList.toggle('active',s===b));
    $('cdSolarField').hidden=formCal!=='solar';
    $('cdLunarField').hidden=formCal!=='lunar';
    updateLunarHint();
  }));
  $('cdFLDate')?.addEventListener('wbwheelchange',updateLunarHint);
  $('cdFPin').addEventListener('click',()=>{ $('cdFPin').classList.toggle('on'); });
  $('cdPermBtn').addEventListener('click',requestNotify);
}

let selColor=COLORS[0];
function renderColors(){
  const box=$('cdFColors'); if(!box) return;
  box.innerHTML=COLORS.map(c=>`<button type="button" class="cd-color ${c===selColor?'sel':''}" style="background:${c}" data-color="${c}"></button>`).join('');
  box.querySelectorAll('[data-color]').forEach(b=>b.addEventListener('click',()=>{ selColor=b.dataset.color; renderColors(); }));
}
function updateLunarHint(){
  if(!hasLunar()){ $('cdLunarHint').textContent='农历组件未加载，请改用公历。'; return; }
  const v=$('cdFLDate_val')?.value||'';
  const p=parseYmd(v);
  if(!p){ $('cdLunarHint').textContent='选择农历日期后，这里会显示对应的公历。'; return; }
  try{
    const so=window.Lunar.fromYmd(p.y,p.m,p.d).getSolar();
    $('cdLunarHint').textContent='对应公历：'+so.toYmd()+' 星期'+weekday(so.getYear(),so.getMonth(),so.getDay());
  }catch(e){ $('cdLunarHint').textContent='该农历日期无效，请重新选择（如闰月或大小月不存在）。'; }
}
function openForm(id){
  ensureOverlay(); editing=id||null;
  const ev=id?DATA.events.find(x=>x.id===id):null;
  $('cdFormTitle').textContent=ev?'编辑日子':'添加新日子';
  const cats=DATA.categories||[];
  $('cdFCat').innerHTML=cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
  if(ev){
    formCal=ev.calendar==='lunar'?'lunar':'solar';
    $('cdFName').value=ev.name||'';
    $('cdFDate').value=ev.solarDate||''; $('cdFDate_val').value=ev.solarDate||'';
    const lv=ymd(ev.lunarYear||new Date().getFullYear(),ev.lunarMonth||1,ev.lunarDay||1);
    $('cdFLDate').value=ev.lunarMonth?lv:''; $('cdFLDate_val').value=ev.lunarMonth?lv:'';
    $('cdFCat').value=ev.category||cats[0]||'生活';
    $('cdFRepeat').value=ev.repeat||'none';
    $('cdFRemind').value=String(ev.remindDays||0);
    selColor=ev.color||COLORS[0];
    $('cdFPin').classList.toggle('on',!!ev.pinned);
    $('cdFDel').hidden=false;
  }else{
    formCal='solar';
    $('cdFName').value='';
    const t=todayObj(), def=ymd(t.y+1,t.m,t.d);
    $('cdFDate').value=def; $('cdFDate_val').value=def;
    $('cdFLDate').value=''; $('cdFLDate_val').value='';
    $('cdFCat').value=ui.cat!=='__all__'?ui.cat:(cats[0]||'生活');
    $('cdFRepeat').value='none';
    $('cdFRemind').value='0';
    selColor=COLORS[0];
    $('cdFPin').classList.remove('on');
    $('cdFDel').hidden=true;
  }
  $('cdFCalSeg').querySelectorAll('.seg').forEach(s=>s.classList.toggle('active',s.dataset.cal===formCal));
  $('cdSolarField').hidden=formCal!=='solar';
  $('cdLunarField').hidden=formCal!=='lunar';
  renderColors(); updateLunarHint();
  $('cdOverlay').hidden=false;
  setTimeout(()=>$('cdFName')?.focus(),80);
}
function closeForm(){ if($('cdOverlay')) $('cdOverlay').hidden=true; editing=null; }
function saveForm(){
  const name=$('cdFName').value.trim();
  if(!name){ toast('请输入事件名称'); return; }
  const obj={name,category:$('cdFCat').value||'生活',repeat:$('cdFRepeat').value,remindDays:parseInt($('cdFRemind').value,10)||0,pinned:$('cdFPin').classList.contains('on'),color:selColor,calendar:formCal};
  if(formCal==='solar'){
    const v=$('cdFDate_val').value; if(!v){ toast('请选择公历目标日'); return; }
    obj.solarDate=v; obj.lunarYear=0; obj.lunarMonth=0; obj.lunarDay=0;
  }else{
    if(!hasLunar()){ toast('农历组件未加载，请改用公历'); return; }
    const v=$('cdFLDate_val').value; const p=parseYmd(v);
    if(!p){ toast('请选择农历目标日'); return; }
    try{
      const so=window.Lunar.fromYmd(p.y,p.m,p.d).getSolar();
      obj.lunarYear=p.y; obj.lunarMonth=p.m; obj.lunarDay=p.d;
      obj.solarDate=so.toYmd();
    }catch(e){ toast('该农历日期无效，请重选'); return; }
  }
  if(editing){
    const ev=DATA.events.find(x=>x.id===editing); if(ev) Object.assign(ev,obj);
    toast('已更新');
  }else{
    DATA.events.push(Object.assign({id:bid(),created:Date.now()},obj));
    toast('日子已添加 📅');
  }
  save(); closeForm(); render();
}
function delForm(){
  if(!editing) return;
  if(!confirm('删除这个日子？')) return;
  DATA.events=DATA.events.filter(x=>x.id!==editing);
  save(); closeForm(); render(); toast('已删除');
}

/* ---------- 通知提醒（打开页面时检查） ---------- */
function requestNotify(){
  if(!('Notification' in window)){ toast('当前浏览器不支持通知'); return; }
  Notification.requestPermission().then(p=>{ toast(p==='granted'?'通知权限已开启':'未开启通知权限'); });
}
function checkReminders(){
  try{
    if(!('Notification' in window)||Notification.permission!=='granted') return;
    const t=todayObj(), key=ymd(t.y,t.m,t.d);
    DATA.events.forEach(ev=>{
      if(!ev.remindDays||ev.remindDays<0) return;
      const d=daysOf(ev,t).days;
      if(d===null||d!==ev.remindDays) return;
      const flag='cd_remind_'+ev.id+'_'+key;
      try{ if(sessionStorage.getItem(flag)) return; sessionStorage.setItem(flag,'1'); }catch(e){}
      try{ new Notification('倒计时提醒',{body:ev.name+(d===0?' 就是今天啦！':' 还有 '+d+' 天')}); }catch(e){}
    });
  }catch(e){}
}
try{ checkReminders(); }catch(e){}

/* ---------- 接口 ---------- */
function getNearest(){
  const t=todayObj(), ev=sortedEvents(DATA.events,t)[0];
  if(!ev) return null;
  const r=labelOf(ev,t);
  return {name:ev.name,text:r.txt,cls:r.cls,num:r.num};
}
function getSummary(){ const n=getNearest(); return {total:DATA.events.length,nearest:n?n.text:'',nearestCls:n?n.cls:''}; }
function exportRows(){
  const head=['事件','倒数本','日历类型','公历目标日','农历年','农历月','农历日','重复','提前提醒天数','置顶','颜色'];
  const rows=DATA.events.map(e=>[e.name,e.category||'',e.calendar==='lunar'?'农历':'公历',e.solarDate||'',e.lunarYear||'',e.lunarMonth||'',e.lunarDay||'',REPEAT_TXT[e.repeat]||'不重复',e.remindDays||0,e.pinned?'是':'否',e.color||'']);
  return [['倒计时',head,rows,[24,12,10,14,10,8,8,14,12,8,10]]];
}
function importFromRows(wb){
  if(!wb.Sheets['倒计时']) return false;
  const rows=XLSX.utils.sheet_to_json(wb.Sheets['倒计时'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
  const S=(r,i)=>String(r[i]==null?'':r[i]).trim();
  DATA.events=rows.map(r=>{
    const cal=/农历/.test(S(r,2))?'lunar':'solar';
    const rep=/每年/.test(S(r,7))?'year':/每月/.test(S(r,7))?'month':'none';
    return {id:bid(),name:S(r,0),category:S(r,1)||'生活',calendar:cal,solarDate:S(r,3),lunarYear:parseInt(S(r,4),10)||0,lunarMonth:parseInt(S(r,5),10)||0,lunarDay:parseInt(S(r,6),10)||0,repeat:rep,remindDays:parseInt(S(r,8),10)||0,pinned:/是/.test(S(r,9)),color:S(r,10)||COLORS[0],created:Date.now()};
  });
  DATA.categories=[]; DATA.events.forEach(e=>{ if(e.category&&DATA.categories.indexOf(e.category)<0) DATA.categories.push(e.category); });
  if(!DATA.categories.length) DATA.categories=CATS_DEFAULT.slice();
  save(); if(container) render(); return true;
}
function clearAll(){ if(!confirm('确定清空全部倒计时？建议先导出备份。')) return; DATA=seed(); save(); if(container) render(); toast('已清空'); }
window.CountdownModule={renderInto,exportRows,importFromRows,getSummary,getNearest,clearAll};
})();
