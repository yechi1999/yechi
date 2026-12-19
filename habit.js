/* ==================== 习惯打卡：把坚持画成看得见的样子（无分数版） ==================== */
(function(){
const KEY='habit_workbench_v1';
let DATA, container=null;
const COLORS=['#F26D6D','#F5A65B','#F2CE5B','#7FC98B','#5FC7CE','#5B9BE8','#7C8DE8','#E88FB5','#C9A9A0','#B08BE0','#8ED0E8','#F0A0A0'];
const EMOJIS=['🌅','🏃','📚','💧','🧘','🥗','🌙','✍️','🎧','🚭','🧹','💪','🎨','🐶','☀️','🍎'];
const WEEK=['日','一','二','三','四','五','六'];
/* 注意：必须在 COLORS 等常量初始化之后再 load()，否则 normalize() 访问 COLORS 会触发 TDZ，
   被 catch 吞掉后误判为空数据并覆盖已有习惯（曾导致习惯隔天消失） */
DATA=load();
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function curMonth(){ return todayStr().slice(0,7); }
/* 安全读取：无任何数据时才写入空种子；已有数据即使损坏也保留原文，绝不静默覆盖 */
function load(){
  let raw=null;
  try{ raw=localStorage.getItem(KEY); }catch(e){}
  if(raw){
    try{ const d=JSON.parse(raw); if(d&&Array.isArray(d.habits)) return normalize(d); }
    catch(e){
      // 数据异常时保留原始内容，供用户导出/人工恢复，不覆盖
      try{ localStorage.setItem(KEY,raw); }catch(e2){}
      return {habits:[],categories:[]};
    }
  }
  const s=seed();
  try{ localStorage.setItem(KEY,JSON.stringify(s)); }catch(e){}
  return s;
}
function save(d){ localStorage.setItem(KEY,JSON.stringify(d||DATA)); }
function normalize(d){ d.habits=(d.habits||[]).map(h=>Object.assign({color:COLORS[0],desc:'',category:'',freq:'daily',weekdays:[1,2,3,4,5,6,0],interval:1,everyNWeeks:2,times:1,reminder:'',start:curMonth()+'-01',carryOver:false,checks:[]},h)); d.categories=d.categories||[]; return d; }
function seed(){ return {habits:[],categories:[]}; }
function dateAdd(s,n){ const d=new Date(s+'T00:00:00'); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function daysInMonth(ym){ const [y,m]=ym.split('-').map(Number); return new Date(y,m,0).getDate(); }
function shiftMonth(ym,n){ const [y,m]=ym.split('-').map(Number); const d=new Date(y,m-1+n,1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
function monthLabel(ym){ const [y,m]=ym.split('-').map(Number); return y+'年'+m+'月'; }
function checked(h,d){ return (h.checks||[]).indexOf(d)>=0; }
function checkedCount(h,d){ return (h.checks||[]).filter(x=>x===d).length; }
/* 某日期所在周的周一（ISO 周起点），用于「每 N 周」判断 */
function weekMonday(d){
  const dt=new Date(d+'T00:00:00');
  const wd=(dt.getDay()+6)%7; // 周一=0 … 周日=6
  dt.setDate(dt.getDate()-wd);
  return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');
}

/* 判断某天是否是该习惯「应打卡日」（沿用频率规则）
   开始日期之前不安排打卡——格子与统计都从开始日期第一天起算 */
function activeOn(h,d){
  if(h.start && d<h.start) return false;
  const day=new Date(d+'T00:00:00').getDay();
  if(h.freq==='weekly'){ return (h.weekdays||[]).indexOf(day)>=0; }
  if(h.freq==='everyNWeeks'){
    // 每 N 周：指定星期几，且所在周相对开始周的周序号能被 N 整除
    if((h.weekdays||[]).indexOf(day)<0) return false;
    const n=Math.max(1,h.everyNWeeks||2);
    const base=weekMonday(h.start||d), cur=weekMonday(d);
    const diffDays=Math.round((new Date(cur+'T00:00:00')-new Date(base+'T00:00:00'))/86400000);
    const weekIdx=Math.round(diffDays/7);
    return weekIdx>=0 && weekIdx%n===0;
  }
  if(h.freq==='interval'){
    const diff=Math.round((new Date(d+'T00:00:00')-new Date((h.start||d)+'T00:00:00'))/86400000);
    return diff>=0 && diff%Math.max(1,h.interval||1)===0;
  }
  return true;
}
/* 生成某月该习惯应打卡的全部日期（格子来源） */
function monthDates(h,ym){
  const days=daysInMonth(ym), out=[];
  for(let i=1;i<=days;i++){
    const d=ym+'-'+String(i).padStart(2,'0');
    if(activeOn(h,d)) out.push(d);
  }
  return out;
}
/* 某月的打卡日期（去重）与次数 */
function monthChecks(h,ym){
  const uniq={}, dates=(h.checks||[]).filter(d=>d.startsWith(ym));
  dates.forEach(d=>uniq[d]=1);
  return {days:Object.keys(uniq).sort(), count:dates.length};
}
/* 某月完成率：实际去重打卡 / 应打卡（按月结算，不跨月累计） */
function monthRate(h,ym){
  const should=monthDates(h,ym).length;
  const actual=monthChecks(h,ym).days.length;
  const rate=should>0?actual/should:0;
  return {should,actual,rate,pct:Math.round(rate*100)};
}
/* 习惯在某月是否显示：默认按月结束，仅当「前一个月」完成率<80% 时延续到本月。
   规则逐月链式判断：从开始月起，每月若达标(>=80%)则在此月结束、其后不再显示；
   未达标则带到下月继续。开始月之前不显示。
   手动延续开关 carryOver：一旦开启，则该习惯无视达标(>=80%)规则，逐月一直延续显示。 */
function visibleInMonth(h,ym){
  const startYM=(h.start||'').slice(0,7);
  if(!startYM || ym<startYM) return false;
  if(ym===startYM) return true; // 开始月必显示
  // 手动延续：达标也继续显示，直接放行
  if(h.carryOver) return true;
  // 从开始月逐月推进到 ym-1：某月达标则习惯结束，其后月份都不显示
  let m=startYM, guard=0;
  while(m<ym && guard++<240){
    const should=monthDates(h,m).length;
    const actual=monthChecks(h,m).days.length;
    // 应打卡为 0 的月份视为「未结算」，直接延续（不算达标也不算未达标）
    if(should>0 && actual/should>=0.8) return false;
    m=shiftMonth(m,1);
  }
  return true;
}
/* 某月内的连续打卡天数（依据应打卡日往前数） */
function streakInMonth(h,ym){
  const should=monthDates(h,ym), set={};
  monthChecks(h,ym).days.forEach(d=>set[d]=1);
  let n=0;
  // 从本月最后一个应打卡日往前，遇到未打卡即停
  for(let i=should.length-1;i>=0;i--){ if(set[should[i]]) n++; else break; }
  return n;
}
function totalDays(h){ const set={}; (h.checks||[]).forEach(d=>set[d]=1); return Object.keys(set).length; }

/* 今日待打卡：列出「今天应打卡且次数未达标」的习惯，打完即自动消失 */
function todayPending(){
  const t=todayStr();
  return DATA.habits.filter(h=>visibleInMonth(h,curMonth()) && activeOn(h,t) && checkedCount(h,t)<Math.max(1,h.times||1));
}
function todayBoxHtml(){
  const t=todayStr(), d=new Date(t+'T00:00:00');
  const dateTxt=(d.getMonth()+1)+'月'+d.getDate()+'日';
  const pending=todayPending();
  let body;
  if(!DATA.habits.length){
    body='<div class="htb-empty">还没有习惯，点下方「新建习惯」添加吧 🌱</div>';
  }else if(!pending.length){
    body='<div class="htb-alldone">🎉 今天的打卡已全部完成，真棒！</div>';
  }else{
    body='<div class="htb-list">'+pending.map(h=>{
      const times=Math.max(1,h.times||1), cnt=checkedCount(h,t);
      const freqTxt={daily:'每天',weekly:'每周',everyNWeeks:'每 '+Math.max(1,h.everyNWeeks||2)+' 周',interval:'间隔 '+Math.max(1,h.interval||1)+' 天'}[h.freq]||'每天';
      return `<div class="htb-item">
        <span class="htb-emoji" style="background:${esc(h.color||COLORS[0])}22">${esc(h.emoji||'🌱')}</span>
        <div class="htb-info"><b>${esc(h.name)}</b><small>${freqTxt} · 今日 ${cnt}/${times} 次</small></div>
        <button class="htb-btn" data-hab-quick="${h.id}">打卡 ✓</button>
      </div>`;
    }).join('')+'</div>';
  }
  return `<div class="hab-today-box ${pending.length?'':'all-done'}">
    <div class="htb-head"><span class="htb-title">📌 今日待打卡</span><span class="htb-date">${dateTxt}${pending.length?' · 还有 '+pending.length+' 项':''}</span></div>
    ${body}
  </div>`;
}

/* 顶部汇总：每个习惯一行「本月完成进度条」，用本月应打卡/实际打卡算百分比 */
function summaryProgressHtml(hs,ym){
  if(!hs.length) return '';
  const rows=hs.map(h=>{
    const r=monthRate(h,ym);
    const pct=r.pct;
    return `<div class="hsp-row">
      <div class="hsp-line">
        <span class="hsp-name">${esc(h.emoji||'🌱')} ${esc(h.name)}</span>
        <span class="hsp-pct ${pct>=80?'good':''}">${pct}%</span>
      </div>
      <div class="hsp-track"><div class="hsp-fill ${pct>=80?'good':''}" style="width:${pct}%;background:${pct>=80?'#4a9d72':(h.color||COLORS[0])}"></div></div>
      <div class="hsp-sub">实际 ${r.actual} 天 / 应打卡 ${r.should} 天${pct>=80?' · 已达标':''}</div>
    </div>`;
  }).join('');
  return `<div class="hab-summary-progress"><div class="hsp-title">📊 本月完成进度 <span>${monthLabel(ym)}</span></div>${rows}</div>`;
}
function renderInto(c){ container=c; render(); }
function render(){
  if(!container) return;
  const ym=render.month||curMonth();
  const hs=DATA.habits;
  const cats=DATA.categories||[];
  const cur=render.cat||'__all__';
  // 按月结算：只显示本月仍在进行的习惯（完成率<80%延续、达标则结束）
  const visible=hs.filter(h=>visibleInMonth(h,ym));
  const shown=cur==='__all__'?visible:visible.filter(h=>h.category===cur);
  container.innerHTML=`
    <div class="view-head"><div class="greeting">每天一点点，习惯成自然</div><div class="view-title">✅ 习惯打卡</div><div class="view-sub">坚持的天数，都会留下来</div></div>
    ${todayBoxHtml()}
    <div class="hab-month-nav">
      <button class="hmn-arrow" data-hab-mprev aria-label="上个月"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
      <button class="hmn-label date-wheel-trigger" id="hbMonthPick" data-mode="ym" title="点击滚动选择年月">${monthLabel(ym)}</button>
      <input type="hidden" id="hbMonthPick_val" value="${ym}">
      <button class="hmn-arrow" data-hab-mnext aria-label="下个月"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
    </div>
    ${summaryProgressHtml(shown,ym)}
    <div class="hab-top">
      <div class="hab-cats">
        ${['__all__',...cats].map(cat=>`<button class="hab-cat ${cur===cat?'active':''}" data-hab-cat="${esc(cat)}">${cat==='__all__'?'全部':esc(cat)}</button>`).join('')}
        ${cats.length?'<button class="hab-cat-add" data-hab-cat-add>＋</button>':''}
      </div>
      <button class="hab-add" id="hbAdd">＋ 新建习惯</button>
    </div>
    <div class="hab-list">
      ${shown.length?shown.map(h=>habitHtml(h,ym)).join(''):'<div class="hab-empty">还没有习惯，点「新建习惯」添加吧 🌱</div>'}
    </div>
    <button class="hab-batch" id="hbBatch">📥 批量导入习惯</button>
  `;
  bind();
}

/* 生成某习惯某月的格子：每个格子对应一个「应打卡日」，可点击补打卡 */
function gridHtml(h,ym){
  const dates=monthDates(h,ym);
  if(!dates.length) return '<div class="hab-grid-empty">本月没有安排打卡日</div>';
  const cells=dates.map(d=>{
    const day=+d.slice(8), done=checked(h,d), cnt=checkedCount(h,d), isToday=d===todayStr();
    return `<button class="hab-cell ${done?'on':''} ${isToday?'today':''}" data-hab-day="${h.id}|${d}" style="${done?`--hc:${h.color||COLORS[0]}`:''}" title="${d}${done?' · '+cnt+'次':''}">${done?(cnt>1?cnt:'✓'):day}</button>`;
  });
  return `<div class="hab-grid">${cells.join('')}</div>`;
}
function habitHtml(h,ym){
  const should=monthDates(h,ym);
  const shouldCount=should.length, doneCount=should.filter(d=>checked(h,d)).length;
  const rs=monthRate(h,ym);
  const todayInMonth=todayStr().startsWith(ym);
  const cntToday=todayInMonth?checkedCount(h,todayStr()):0;
  const times=Math.max(1,h.times||1);
  const active=todayInMonth?activeOn(h,todayStr()):false;
  let btn;
  if(!todayInMonth) btn='<button class="hab-today rest" disabled>非本月 · 点格子补打卡</button>';
  else if(!active) btn='<button class="hab-today rest" disabled>今日无需打卡</button>';
  else if(cntToday>=times) btn=`<button class="hab-today done" data-hab-undo="${h.id}">✓ 今日已完成（${cntToday}/${times}）· 撤销</button>`;
  else btn=`<button class="hab-today" data-hab-check="${h.id}">打卡 ✓（${cntToday}/${times}）</button>`;
  const freqTxt={daily:'每天',weekly:'每周',everyNWeeks:'每 '+Math.max(1,h.everyNWeeks||2)+' 周',interval:'间隔 '+Math.max(1,h.interval||1)+' 天'}[h.freq]||'每天';
  const weekTxt=(h.freq==='weekly'||h.freq==='everyNWeeks')?' · '+(h.weekdays||[]).map(w=>WEEK[w]).join(''):'';
  return `
    <div class="hab-card">
      <div class="hab-card-head">
        <span class="hab-emoji" style="background:${h.color||COLORS[0]}22">${esc(h.emoji||'🌱')}</span>
        <span class="hab-name">${esc(h.name)}</span>
        <button class="hab-edit" data-hab-edit="${h.id}" aria-label="编辑">✎</button>
        <button class="hab-del" data-hab-del="${h.id}" aria-label="删除">×</button>
      </div>
      ${h.desc?`<div class="hab-desc">${esc(h.desc)}</div>`:''}
      <div class="hab-meta">实际打卡 <b>${rs.actual}</b> 天 / 应打卡 <b>${rs.should}</b> 天 · ${freqTxt}${weekTxt}</div>
      <div class="hab-sub">${h.reminder?'🔔 提醒 '+esc(h.reminder):'🔔 未设提醒'}${h.category?' · 📁 '+esc(h.category):''}${h.carryOver?' · 🔁 延续下月':''}</div>
      ${gridHtml(h,ym)}
      <div class="hab-card-foot">${btn}</div>
    </div>`;
}
function bind(){
  if(!container) return;
  // 翻月
  container.querySelector('[data-hab-mprev]')?.addEventListener('click',()=>{ render.month=shiftMonth(render.month||curMonth(),-1); render(); });
  container.querySelector('[data-hab-mnext]')?.addEventListener('click',()=>{ render.month=shiftMonth(render.month||curMonth(),1); render(); });
  // 今日打卡 / 撤销
  const doCheck=id=>{
    const h=DATA.habits.find(x=>x.id===id); if(!h) return;
    h.checks=h.checks||[]; h.checks.push(todayStr()); save(); render(); toast('打卡成功！又坚持了一天 🌱');
  };
  container.querySelectorAll('[data-hab-check]').forEach(b=>b.addEventListener('click',()=>doCheck(b.dataset.habCheck)));
  // 今日待打卡区快捷打卡
  container.querySelectorAll('[data-hab-quick]').forEach(b=>b.addEventListener('click',()=>doCheck(b.dataset.habQuick)));
  container.querySelectorAll('[data-hab-undo]').forEach(b=>b.addEventListener('click',()=>{
    const h=DATA.habits.find(x=>x.id===b.dataset.habUndo); if(!h) return;
    const i=(h.checks||[]).lastIndexOf(todayStr());
    if(i>=0){ h.checks.splice(i,1); save(); render(); toast('已撤销今天一次打卡'); }
  }));
  // 点格子补打卡 / 取消该日
  container.querySelectorAll('[data-hab-day]').forEach(b=>b.addEventListener('click',()=>{
    const [id,d]=b.dataset.habDay.split('|');
    const h=DATA.habits.find(x=>x.id===id); if(!h) return;
    h.checks=h.checks||[];
    const i=h.checks.indexOf(d);
    if(i>=0){ h.checks.splice(i,1); toast('已取消 '+d+' 的打卡'); }
    else { h.checks.push(d); toast('已补打卡 '+d+' ✅'); }
    save(); render();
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
// 滚轮选择年月：仅在习惯页的字段上响应，避免与体重模块串台
document.addEventListener('wbwheelchange',e=>{
  const d=e.detail||{};
  if(d.fieldId==='hbMonthPick' && d.mode==='ym' && d.value){ render.month=d.value; render(); }
});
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
          <button type="button" class="seg" data-v="everyNWeeks">每N周</button>
          <button type="button" class="seg" data-v="interval">间隔天数</button>
        </div><input type="hidden" id="hbFFreqVal" value="daily"></div>
        <div class="field" id="hbFWeekWrap" hidden><label>选择打卡日期</label><div class="hab-week-pick" id="hbFWeek">${WEEK.map((w,i)=>`<button type="button" class="hab-week-opt active" data-w="${i}">${w}</button>`).join('')}</div></div>
        <div class="field" id="hbFEveryNWeeksWrap" hidden><label>间隔周数 <span class="unit">如填 2 表示每两周打卡一次</span></label><input type="number" id="hbFEveryNWeeks" min="1" value="2" inputmode="numeric"></div>
        <div class="field" id="hbFIntervalWrap" hidden><label>间隔天数</label><input type="number" id="hbFInterval" min="1" value="2" inputmode="numeric"></div>
        <div class="field"><label>每天打卡次数</label><input type="number" id="hbFTimes" min="1" value="1" inputmode="numeric"></div>
        <div class="field"><label>提醒时间 <span class="unit">选填，仅作记录显示</span></label><input type="time" id="hbFReminder"></div>
        <div class="field"><label>开始日期</label><input type="text" id="hbFStart" class="date-wheel-trigger" readonly placeholder="点击选择年月日"><input type="hidden" id="hbFStart_val"></div>
        <div class="field"><label class="hb-carry-label"><input type="checkbox" id="hbFCarryOver"><span>延续到下个月 <span class="unit">开启后，即使本月完成度达到 80%，下月也会继续显示</span></span></label></div>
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
  $('hbFWeekWrap').hidden=!(f==='weekly'||f==='everyNWeeks');
  $('hbFEveryNWeeksWrap').hidden=f!=='everyNWeeks';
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
  $('hbFEveryNWeeks').value=h?(h.everyNWeeks||2):2;
  $('hbFInterval').value=h?(h.interval||2):2;
  $('hbFTimes').value=h?(h.times||1):1;
  $('hbFReminder').value=h?(h.reminder||''):'';
  $('hbFStart').value=h?(h.start||(render.month||curMonth())+'-01'):(render.month||curMonth())+'-01';
  $('hbFStart_val').value=$('hbFStart').value;
  $('hbFCarryOver').checked=!!(h&&h.carryOver);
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
    freq, weekdays,
    everyNWeeks:Math.max(1,parseInt($('hbFEveryNWeeks').value,10)||2),
    interval:Math.max(1,parseInt($('hbFInterval').value,10)||1),
    times:Math.max(1,parseInt($('hbFTimes').value,10)||1),
    reminder:$('hbFReminder').value||'', start:$('hbFStart').value||(render.month||curMonth())+'-01',
    carryOver:!!($('hbFCarryOver')&&$('hbFCarryOver').checked)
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
      DATA.habits.push({id:bid(),name,emoji,color:COLORS[DATA.habits.length%COLORS.length],desc:'',category:'',freq:'daily',weekdays:[1,2,3,4,5,6,0],interval:1,times:1,reminder:'',start:(render.month||curMonth())+'-01',carryOver:false,checks:[]});
    });
    save(); close(); render(); toast('已导入 '+lines.length+' 个习惯');
  });
}
/* ---------- 接口 ---------- */
function exportRows(){
  const head=['习惯','图标','颜色','描述','分类','频率','打卡日期','间隔天数','每天次数','提醒时间','开始日期','累计天数','累计次数','打卡明细','间隔周数','延续下月'];
  const rows=DATA.habits.map(h=>[h.name,h.emoji||'',h.color||'',h.desc||'',h.category||'',
    {daily:'每天',weekly:'每周',everyNWeeks:'每N周',interval:'间隔天数'}[h.freq]||'每天',
    (h.weekdays||[]).map(w=>WEEK[w]).join(''),h.interval||1,h.times||1,h.reminder||'',h.start||'',
    totalDays(h),(h.checks||[]).length,(h.checks||[]).join(' '),h.everyNWeeks||2,h.carryOver?'是':'否']);
  return [['习惯打卡',head,rows,[14,8,10,24,14,10,14,10,10,12,14,10,10,40,10,10]]];
}
function importFromRows(wb){
  if(!wb.Sheets['习惯打卡']) return false;
  const rows=XLSX.utils.sheet_to_json(wb.Sheets['习惯打卡'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
  const S=r=>String(r==null?'':r).trim();
  DATA.habits=rows.map(r=>{
    const fr=S(r[5]);
    const freq=fr.indexOf('每N周')>=0?'everyNWeeks':fr.indexOf('每周')>=0?'weekly':fr.indexOf('间隔')>=0?'interval':'daily';
    const weekdays=S(r[6]).split('').map(ch=>WEEK.indexOf(ch)).filter(w=>w>=0);
    return {id:bid(),name:S(r[0]),emoji:S(r[1])||'🌱',color:S(r[2])||COLORS[0],desc:S(r[3]),category:S(r[4]),freq,
      weekdays:weekdays.length?weekdays:[1,2,3,4,5,6,0],interval:parseInt(S(r[7]),10)||1,times:parseInt(S(r[8]),10)||1,
      everyNWeeks:parseInt(S(r[14]),10)||2,
      carryOver:S(r[15])==='是',
      reminder:S(r[9]),start:S(r[10])||curMonth()+'-01',checks:S(r[13]).split(/\s+/).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x))};
  });
  DATA.categories=[]; DATA.habits.forEach(h=>{ if(h.category&&DATA.categories.indexOf(h.category)<0) DATA.categories.push(h.category); });
  save(); if(container) render(); return true;
}
function getSummary(){ return {total:DATA.habits.reduce((s,h)=>s+(h.checks||[]).length,0),projects:DATA.habits.length}; }
/* 给总览用：今日待打卡的习惯清单（精简字段） */
function getTodayPending(){
  const t=todayStr();
  return todayPending().map(h=>({
    id:h.id, name:String(h.name||''), emoji:String(h.emoji||'🌱'),
    color:String(h.color||COLORS[0]), cnt:checkedCount(h,t), times:Math.max(1,h.times||1)
  }));
}
function clearAll(){ if(!confirm('确定清空全部习惯和打卡记录？建议先导出备份。')) return; DATA={habits:[],categories:[]}; save(); if(container) render(); toast('已清空'); }
window.HabitModule={renderInto,exportRows,importFromRows,getSummary,getTodayPending,clearAll};
})();
