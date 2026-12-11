/* ==================== 身材管理：运动日历 / 体重月历 / 围度曲线（竖向整合） ==================== */
(function(){
const BK = 'body_workbench_v1';
let D = loadBody();
let state = { month:curMonth(), weightMonth:curMonth(), selDay:new Date().getDate(), slot:'morning', exView:'month', measureView:'chart', chartType:'waist' };
let currentContainer = null;

function loadBody(){
  const empty = { weights:[], exercise:[], measure:[], periodStarts:[], profile:{height:'',gender:''} };
  try{ const d = JSON.parse(localStorage.getItem(BK)); const r = d ? Object.assign(empty,d) : empty; if(!r.profile) r.profile={height:'',gender:''}; return r; }
  catch(e){ return Object.assign({},empty); }
}
function saveBody(){ localStorage.setItem(BK, JSON.stringify(D)); }
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function curMonth(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function monthLabel(ym){ const [y,m]=ym.split('-'); return y+'年'+(+m)+'月'; }
function shiftMonth(ym,n){ let [y,m]=ym.split('-').map(Number); m+=n; if(m<1){m=12;y--;} if(m>12){m=1;y++;} return y+'-'+String(m).padStart(2,'0'); }
function daysInMonth(ym){ const [y,m]=ym.split('-').map(Number); return new Date(y,m,0).getDate(); }
function addDays(s,n){ const d=new Date(s+'T00:00:00'); d.setDate(d.getDate()+n); return fmtDate(d); }
function fmtDate(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function parseDate(s){ return new Date(String(s||'')+'T00:00:00'); }
function dayDiff(a,b){ return Math.round((parseDate(a)-parseDate(b))/86400000); }
function md(s){ return s&&s.length>=10? (+s.slice(5,7))+'月'+(+s.slice(8,10))+'日':''; }
function wdLabel(s){ return ['周日','周一','周二','周三','周四','周五','周六'][new Date(s+'T00:00:00').getDay()]; }
function num(n){ return Number(n||0).toLocaleString('zh-CN'); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
const $ = id => document.getElementById(id);

const MEASURES = [
  {k:'waist',n:'腰围'},{k:'thigh',n:'大腿围'},{k:'calf',n:'小腿围'},{k:'hip',n:'臀围'},
  {k:'chest',n:'胸围'},{k:'upperArm',n:'手臂围'},{k:'foreArm',n:'小臂围'},{k:'head',n:'头围'}
];
function measureName(k){ const m=MEASURES.find(x=>x.k===k); return m?m.n:'围度'; }

/* ==================== 经期科学预测 ==================== */
function periodStartList(){
  // 优先使用显式记录的经期首日；若无则根据体重表里的经期标记推断每段连续经期的第一天
  let starts=(D.periodStarts||[]).slice().filter(Boolean);
  if(!starts.length){
    const pdates=D.weights.filter(w=>w.period).map(w=>w.date).sort();
    pdates.forEach(d=>{ const prev=addDays(d,-1); if(!D.weights.some(w=>w.date===prev&&w.period)) starts.push(d); });
  }
  return starts.sort();
}
function periodInfo(){
  const starts=periodStartList();
  if(!starts.length) return null;
  const last=starts[starts.length-1];
  const cycles=[];
  for(let i=1;i<starts.length;i++){ const gap=dayDiff(starts[i],starts[i-1]); if(gap>=15&&gap<=60) cycles.push(gap); }
  const cycle=cycles.length?Math.round(cycles.reduce((a,b)=>a+b,0)/cycles.length):28;
  const next=addDays(last,cycle);
  const left=dayDiff(next,todayStr());
  const ovulation=addDays(next,-14);                 // 排卵日：下次经期前14天
  const fertileStart=addDays(ovulation,-5), fertileEnd=addDays(ovulation,1);
  let status, level;
  if(left<0){ status='已推迟 '+(-left)+' 天'; level='late'; }
  else if(left===0){ status='预计今天到来'; level='soon'; }
  else if(left<=3){ status='即将到来'; level='soon'; }
  else { status='还有 '+left+' 天'; level='normal'; }
  return { starts, last, cycles, cycle, next, left, ovulation, fertileStart, fertileEnd, status, level };
}
function periodCardHtml(){
  const info=periodInfo();
  if(!info) return `<div class="period-card empty">
    <div class="pc-head"><span class="pc-emoji">🌸</span><b>经期预测</b></div>
    <div class="pc-empty">记录「经期第一天」后，这里会根据你的周期自动预测下次经期并提醒。</div>
    <button class="pc-btn" data-act="periodToday">🌸 今天是经期第一天</button>
  </div>`;
  return `<div class="period-card ${info.level}">
    <div class="pc-head"><span class="pc-emoji">🌸</span><b>经期预测</b><span class="pc-status ${info.level}">${info.status}</span></div>
    <div class="pc-grid">
      <div class="pc-cell"><span>上次经期</span><b>${md(info.last)}</b></div>
      <div class="pc-cell"><span>平均周期</span><b>${info.cycle} 天</b></div>
      <div class="pc-cell"><span>预测下次</span><b class="hl">${md(info.next)}</b></div>
      <div class="pc-cell"><span>倒计时</span><b class="hl">${info.left<0?'推迟'+(-info.left)+'天':info.left+'天'}</b></div>
    </div>
    <div class="pc-sub">预测排卵日 ${md(info.ovulation)} · 易孕期 ${md(info.fertileStart)}–${md(info.fertileEnd)}</div>
    <div class="pc-note">依据 ${info.starts.length} 次经期记录${info.cycles.length?'（历史周期 '+info.cycles.join('、')+' 天）':'（默认 28 天周期）'}科学估算，仅供参考</div>
    <button class="pc-btn" data-act="periodToday">🌸 今天又是经期第一天</button>
  </div>`;
}
function markPeriodStart(date){
  if(!/^\d{4}-\d{2}-\d{2}/.test(date||'')) return;
  D.periodStarts=D.periodStarts||[];
  if(!D.periodStarts.includes(date)) D.periodStarts.push(date);
  for(let i=0;i<6;i++){ const d=addDays(date,i); let r=D.weights.find(x=>x.date===d); if(!r){ r={id:bid(),date:d}; D.weights.push(r); } r.period=true; }
  saveBody(); refresh(); toast('已记录经期第一天，预测已更新 🌸');
}

/* ==================== 总渲染（三段合一，竖向滚动） ==================== */
function renderFitness(container){
  currentContainer = container;
  if(!container) return;
  const coachHtml = window.CoachModule ? window.CoachModule.coachCard(D) : '';
  container.innerHTML = coachHtml + viewExerciseBoard() + viewWeight() + viewMeasure();
  bindFitness(container);
  bindUpload(container);
}
function refresh(){ if(currentContainer) renderFitness(currentContainer); }

/* ============ 模块一：运动日历卡片 ============ */
function viewExerciseBoard(){
  const ym = state.month, days = daysInMonth(ym);
  const ex = D.exercise.filter(e=>e.date.startsWith(ym));
  const byDay = {}; ex.forEach(e=>{ const k=+e.date.slice(8); (byDay[k]=byDay[k]||[]).push(e); });
  const activeDays = Object.keys(byDay).length;
  const totalMin = ex.reduce((s,e)=>s+(parseInt(e.duration)||0),0);
  const totalKcal = ex.reduce((s,e)=>s+(parseInt(e.kcal)||0),0);

  let grid;
  if(state.exView==='month'){
    const firstDow = (new Date(ym+'-01T00:00:00').getDay()+6)%7; // 周一=0
    let cells='';
    for(let i=0;i<firstDow;i++) cells += '<div class="ex-cell blank"></div>';
    const today = todayStr();
    for(let d=1;d<=days;d++){
      const list = byDay[d]||[];
      const date = ym+'-'+String(d).padStart(2,'0');
      cells += exCell(d, date, list, date===today);
    }
    grid = `<div class="ex-weekhead"><span>周一</span><span>周二</span><span>周三</span><span>周四</span><span>周五</span><span>周六</span><span>周日</span></div><div class="ex-grid">${cells}</div>`;
  } else {
    const today = todayStr();
    const dow = (new Date(today+'T00:00:00').getDay()+6)%7;
    const monday = addDays(today,-dow);
    let cells='';
    for(let i=0;i<7;i++){
      const date = addDays(monday,i);
      const d = +date.slice(8);
      const list = date.startsWith(ym)?(byDay[d]||[]):[];
      cells += exCell(d, date, list, date===today);
    }
    grid = `<div class="ex-weekhead"><span>周一</span><span>周二</span><span>周三</span><span>周四</span><span>周五</span><span>周六</span><span>周日</span></div><div class="ex-grid week">${cells}</div>`;
  }

  return `
  <section class="fit-block" id="blockExercise">
    <div class="fit-head">
      <div class="fit-title"><span class="fit-emoji">🔥</span> 运动日历</div>
      <div class="month-nav">
        <button data-act="mPrev"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
        <span class="m-label">${monthLabel(ym)}</span>
        <button data-act="mNext"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
      </div>
    </div>
    <div class="ex-view-tabs">
      <button data-exview="week" class="${state.exView==='week'?'active':''}">周</button>
      <button data-exview="month" class="${state.exView==='month'?'active':''}">月</button>
    </div>
    <div class="ex-banner"><span>燃起来了！</span><span class="ex-banner-emoji">🏃‍♀️</span></div>
    <div class="ex-tools">
      <button class="ex-tool" data-act="profile"><span>📐</span> 身高性别</button>
      <button class="ex-tool" data-act="batchOcr"><span>📥</span> 批量识别</button>
    </div>
    <div class="ex-stats">
      <div class="ex-stat"><span class="ex-stat-ico days">↻</span><b>${activeDays}</b> 天</div>
      <div class="ex-stat"><span class="ex-stat-ico mins">◷</span><b>${num(totalMin)}</b> 分钟</div>
      <div class="ex-stat"><span class="ex-stat-ico kcal">🔥</span><b>${num(totalKcal)}</b> 千卡</div>
    </div>
    <div class="ex-cal-card">${grid}</div>
    <div style="font-size:11px;color:var(--ink-3);margin:8px 2px 0">点日期查看/添加当天运动 · 统计为该月汇总</div>
  </section>`;
}

function exCell(d, date, list, isToday){
  const has = list.length>0;
  const kcal = list.reduce((s,e)=>s+(parseInt(e.kcal)||0),0);
  const mins = list.reduce((s,e)=>s+(parseInt(e.duration)||0),0);
  const items = list.slice(0,2).map(e=>`<span class="ex-tag">${esc(e.item||'运动')}</span>`).join('');
  const more = list.length>2?`<span class="ex-more">+${list.length-2}</span>`:'';
  return `<button class="ex-cell ${has?'has':''} ${isToday?'today':''}" data-exday="${date}">
    <span class="ex-dnum">${d}</span>
    ${has?`<span class="ex-kcal">🔥${kcal?num(kcal):'—'}</span>
    <span class="ex-min">${mins||'—'}分</span>
    <span class="ex-tags">${items}${more}</span>`:''}
  </button>`;
}

/* ============ 模块二：体重月历 ============ */
function viewWeight(){
  const ym = state.weightMonth, days = daysInMonth(ym), slot = state.slot;
  const wmap = {}; D.weights.filter(w=>w.date.startsWith(ym)).forEach(w=>wmap[w.date]=w);
  const allDates = Object.keys(wmap).sort();
  const diffMap = {};
  let prev = null;
  allDates.forEach(d=>{
    const v = parseFloat(wmap[d][slot]);
    if(!isNaN(v)){ diffMap[d] = prev===null ? null : +(v-prev).toFixed(1); prev = v; }
  });
  const firstDow = (new Date(ym+'-01T00:00:00').getDay()+6)%7;
  let cells = '';
  for(let i=0;i<firstDow;i++) cells += '<div class="wcell blank"></div>';
  for(let d=1;d<=days;d++){
    const date = ym+'-'+String(d).padStart(2,'0');
    const w = wmap[date]||{};
    const val = w[slot]!==''&&w[slot]!=null ? w[slot] : '';
    const dif = diffMap[date];
    const period = !!w.period;
    let difHtml = '';
    if(val!=='' && dif!==null && !isNaN(dif)){
      const cls = dif>0?'up':dif<0?'down':'flat';
      difHtml = `<span class="wc-diff ${cls}">${dif>0?'+':''}${dif.toFixed(1)}</span>`;
    }
    cells += `<button class="wcell ${date===todayStr()?'today':''} ${period?'period':''} ${val!==''?'has':''}" data-wday="${date}">
      <span class="wc-num">${d}</span>
      <span class="wc-val">${val!==''?esc(val):''}</span>
      ${difHtml}
    </button>`;
  }
  const vals = allDates.map(d=>parseFloat(wmap[d][slot])).filter(v=>!isNaN(v));
  const diffs = allDates.map(d=>diffMap[d]).filter(v=>v!==null&&v!==undefined&&!isNaN(v));
  const upDays = diffs.filter(v=>v>0).length, downDays = diffs.filter(v=>v<0).length;
  const max = vals.length?Math.max(...vals).toFixed(1):'—', min = vals.length?Math.min(...vals).toFixed(1):'—';
  const change = vals.length>=2 ? (vals[vals.length-1]-vals[0]) : null;
  const changeHtml = change===null?'—':`<span class="${change>0?'up':change<0?'down':''}">${change>0?'+':''}${change.toFixed(1)}</span>`;
  const slotName = slot==='morning'?'早上':'晚上';
  return `
  <section class="fit-block" id="blockWeight">
    <div class="fit-head">
      <div class="fit-title"><span class="fit-emoji">⚖️</span> 体重打卡</div>
      <div class="month-nav">
        <button data-act="wPrev" aria-label="上个月"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
        <button class="m-label wmonth-pick date-wheel-trigger" id="wMonthPick" data-mode="ym" title="点击滚动选择年月">${monthLabel(ym)}</button>
        <input type="hidden" id="wMonthPick_val" value="${ym}">
        <button data-act="wNext" aria-label="下个月"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
      </div>
    </div>
    ${periodCardHtml()}
    <div class="wslot-bar">
      <div class="segmented" id="wSlotSeg">
        <button type="button" class="seg ${slot==='morning'?'active':''}" data-slot="morning">早上</button>
        <button type="button" class="seg ${slot==='evening'?'active':''}" data-slot="evening">晚上</button>
      </div>
      <span class="wslot-hint">当前：${slotName}体重</span>
    </div>
    <div class="wcal-wrap">
      <div class="wcal-head"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
      <div class="wcal">${cells}</div>
    </div>
    <div class="wlegend"><span><i class="lg-period"></i>经期</span><span><i class="lg-up"></i>增重</span><span><i class="lg-down"></i>减重</span></div>
    <div class="stat-strip stat-6">
      <div class="stat-box"><div class="s-label">打卡天数</div><div class="s-val">${vals.length}<small> 天</small></div></div>
      <div class="stat-box"><div class="s-label">增重天数</div><div class="s-val up">${upDays}<small> 天</small></div></div>
      <div class="stat-box"><div class="s-label">减重天数</div><div class="s-val down">${downDays}<small> 天</small></div></div>
      <div class="stat-box"><div class="s-label">最大体重</div><div class="s-val">${max}<small> kg</small></div></div>
      <div class="stat-box"><div class="s-label">最小体重</div><div class="s-val">${min}<small> kg</small></div></div>
      <div class="stat-box"><div class="s-label">体重变化</div><div class="s-val">${changeHtml}<small> kg</small></div></div>
    </div>
    <div style="font-size:11px;color:var(--ink-3);margin:10px 2px 0">点日期记录早晚体重 · 点「设为经期第一天」自动标记后5天</div>
  </section>`;
}

/* ============ 模块三：围度曲线 ============ */
function viewMeasure(){
  const recs = D.measure.slice().sort((a,b)=>a.month.localeCompare(b.month));
  const type = state.chartType;
  const chips = MEASURES.map(m=>`<button class="mchip ${type===m.k?'active':''}" data-mtype="${m.k}"><span>${m.n}</span><i class="mchip-plus" data-addtype="${m.k}">+</i></button>`).join('');
  let bodyHtml;
  if(state.measureView==='chart'){
    bodyHtml = lineChart(type, recs);
  } else {
    let head = '<th class="rowhead">月份</th>' + MEASURES.map(m=>`<th>${m.n}</th>`).join('');
    let rows = recs.length ? recs.slice().reverse().map(r=>`<tr>
      <td class="rowhead">${r.month.slice(0,4)}.${r.month.slice(5)}</td>
      ${MEASURES.map(m=>`<td><input class="cell-input" type="number" step="0.1" inputmode="decimal" data-mfield="${m.k}" data-mmonth="${r.month}" value="${r[m.k]||''}" placeholder="·"></td>`).join('')}
    </tr>`).join('') : `<tr><td colspan="${MEASURES.length+1}" style="padding:22px;color:var(--ink-3)">还没有围度记录，点右上角 + 新增</td></tr>`;
    bodyHtml = `<div class="table-scroll"><table class="grid-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  return `
  <section class="fit-block" id="blockMeasure">
    <div class="fit-head">
      <div class="fit-title"><span class="fit-emoji">📏</span> 身体围度</div>
      <div class="mtop-nav">
        <button class="mtab ${state.measureView==='chart'?'active':''}" data-mview="chart">曲线</button>
        <button class="mtab ${state.measureView==='date'?'active':''}" data-mview="date">日期</button>
      </div>
    </div>
    <div class="mchips">${chips}</div>
    <div class="mchart-card">${bodyHtml}</div>
    <button class="solid-wide" data-act="addMeasure">记录${measureName(type)}</button>
    <div style="font-size:11px;color:var(--ink-3);margin:10px 2px 0">单位：厘米（cm）· 点标签切换类型 · 点 + 快速录入</div>
  </section>`;
}

function lineChart(type, recs){
  const pts = recs.map(r=>({month:r.month, val:parseFloat(r[type])})).filter(p=>!isNaN(p.val));
  if(!pts.length) return `<div class="empty-mini" style="padding:40px 10px">还没有「${measureName(type)}」记录<br>点下方按钮添加一条</div>`;
  const W=620, H=230, padL=40, padR=24, padT=28, padB=44;
  const iw = W-padL-padR, ih = H-padT-padB;
  const vals = pts.map(p=>p.val);
  let vmin=Math.min(...vals), vmax=Math.max(...vals);
  if(vmax===vmin){ vmin-=1; vmax+=1; }
  const pad=(vmax-vmin)*0.15; vmin-=pad; vmax+=pad;
  const x = i => pts.length===1 ? padL+iw/2 : padL + i*iw/(pts.length-1);
  const y = v => padT + ih - (v-vmin)/(vmax-vmin)*ih;
  const coords = pts.map((p,i)=>[x(i),y(p.val)]);
  const line = coords.map((c,i)=>(i?'L':'M')+c[0].toFixed(1)+','+c[1].toFixed(1)).join(' ');
  const area = line+` L${coords[coords.length-1][0].toFixed(1)},${padT+ih} L${coords[0][0].toFixed(1)},${padT+ih} Z`;
  const dots = coords.map((c,i)=>`
    <circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="4.5" class="lc-dot ${i===coords.length-1?'last':''}"/>
    <text x="${c[0].toFixed(1)}" y="${(c[1]-12).toFixed(1)}" class="lc-val" text-anchor="middle">${pts[i].val.toFixed(2)}</text>
    <text x="${c[0].toFixed(1)}" y="${(padT+ih+22).toFixed(1)}" class="lc-date" text-anchor="middle">${pts[i].month.slice(5)}月</text>
    <text x="${c[0].toFixed(1)}" y="${(padT+ih+38).toFixed(1)}" class="lc-year" text-anchor="middle">${pts[i].month.slice(0,4)}</text>
  `).join('');
  let grid='';
  for(let i=0;i<=3;i++){
    const gy = padT + i*ih/3;
    const gv = (vmax - i*(vmax-vmin)/3).toFixed(0);
    grid += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W-padR}" y2="${gy.toFixed(1)}" class="lc-grid"/><text x="${padL-8}" y="${(gy+4).toFixed(1)}" class="lc-axis" text-anchor="end">${gv}</text>`;
  }
  return `<div class="lc-scroll"><svg class="lc-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
    <defs><linearGradient id="lcGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(47,125,100,.28)"/><stop offset="100%" stop-color="rgba(47,125,100,0)"/></linearGradient></defs>
    ${grid}
    <path d="${area}" fill="url(#lcGrad)"/>
    <path d="${line}" class="lc-line"/>
    ${dots}
  </svg></div>`;
}

/* ==================== 事件 ==================== */
function bindFitness(root){
  root.querySelectorAll('[data-act]').forEach(el=>el.addEventListener('click',()=>handleAct(el.dataset.act)));
  root.querySelectorAll('[data-exday]').forEach(el=>el.addEventListener('click',()=>openDayEx(el.dataset.exday)));
  root.querySelectorAll('[data-exview]').forEach(el=>el.addEventListener('click',()=>{ state.exView=el.dataset.exview; refresh(); }));
  root.querySelectorAll('[data-wday]').forEach(el=>el.addEventListener('click',()=>openWeightForm(el.dataset.wday)));
  root.querySelectorAll('#wSlotSeg [data-slot]').forEach(el=>el.addEventListener('click',()=>{ state.slot=el.dataset.slot; refresh(); }));
  root.querySelectorAll('[data-mtype]').forEach(el=>el.addEventListener('click',e=>{ if(e.target.dataset.addtype) return; state.chartType=el.dataset.mtype; refresh(); }));
  root.querySelectorAll('[data-addtype]').forEach(el=>el.addEventListener('click',e=>{ e.stopPropagation(); openMeasureForm(el.dataset.addtype); }));
  root.querySelectorAll('[data-mview]').forEach(el=>el.addEventListener('click',()=>{ state.measureView=el.dataset.mview; refresh(); }));
  root.querySelectorAll('[data-mfield]').forEach(el=>el.addEventListener('change',()=>{
    const {mfield,mmonth}=el.dataset; let r=D.measure.find(x=>x.month===mmonth);
    if(r){ r[mfield]=el.value; saveBody(); }
  }));
}

function handleAct(act){
  switch(act){
    case 'mPrev': state.month=shiftMonth(state.month,-1); refresh(); break;
    case 'mNext': state.month=shiftMonth(state.month,1); refresh(); break;
    case 'wPrev': state.weightMonth=shiftMonth(state.weightMonth,-1); refresh(); break;
    case 'wNext': state.weightMonth=shiftMonth(state.weightMonth,1); refresh(); break;
    case 'addMeasure': openMeasureForm(state.chartType); break;
    case 'addEx': openExForm(null, state.month+'-'+String(state.selDay).padStart(2,'0')); break;
    case 'periodToday': markPeriodStart(todayStr()); break;
    case 'profile': openProfileForm(); break;
    case 'batchOcr': openBatchOcr(); break;
  }
}

/* ==================== 表单 ==================== */
function openSheet(title, html){
  $('bodyFormTitle').textContent = title;
  $('bodyFormContent').innerHTML = html;
  $('bodyFormOverlay').hidden = false;
}
function closeSheet(){ $('bodyFormOverlay').hidden = true; }
function v(id){ return $(id)?$(id).value.trim():''; }
function bindFormClose(){ $('bodyFormContent').querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeSheet)); }

/* ---------- 本地 OCR：识别运动截图并自动填写（双区域识别） ---------- */
let ocrWorker=null;
/* 白底黑字增强：用于整图抓时长/数字 */
function ocrEnhanceBright(ctx,w,h){
  try{
    const id=ctx.getImageData(0,0,w,h),d=id.data;
    for(let i=0;i<d.length;i+=4){
      const g=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
      const v=g<170?0:255;
      d[i]=d[i+1]=d[i+2]=v;
    }
    ctx.putImageData(id,0,0);
  }catch(e){}
}
/* 橙底白字反色增强：用于顶部抓日期/项目名 */
function ocrEnhanceInvert(ctx,w,h){
  try{
    const id=ctx.getImageData(0,0,w,h),d=id.data;
    for(let i=0;i<d.length;i+=4){
      const g=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
      const v=g>190?0:255;
      d[i]=d[i+1]=d[i+2]=v;
    }
    ctx.putImageData(id,0,0);
  }catch(e){}
}
/* 预处理：返回整图(增强)与顶部(反色放大)两张 dataURL */
function prepareOcrImages(imgUrl){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const W=img.naturalWidth||img.width, H=img.naturalHeight||img.height;
        const cv1=document.createElement('canvas'); cv1.width=W; cv1.height=H;
        const c1=cv1.getContext('2d'); c1.drawImage(img,0,0); ocrEnhanceBright(c1,W,H);
        const topH=Math.max(1,Math.round(H*0.30));
        const cv2=document.createElement('canvas'); cv2.width=Math.round(W*2.5); cv2.height=Math.round(topH*2.5);
        const c2=cv2.getContext('2d'); c2.drawImage(img,0,0,W,topH,0,0,cv2.width,cv2.height); ocrEnhanceInvert(c2,cv2.width,cv2.height);
        resolve({full:cv1.toDataURL('image/png'),top:cv2.toDataURL('image/png')});
      }catch(e){ reject(e); }
    };
    img.onerror=()=>reject(new Error('图片加载失败'));
    img.src=imgUrl;
  });
}
async function runOCR(imgUrl){
  const st=$('ocrStatus'); st.hidden=false; st.textContent='🔍 正在处理图片…（首次需加载识别引擎，请稍候）';
  try{
    if(typeof Tesseract==='undefined'){ st.textContent='识别引擎未加载，请检查网络后重试（可手动填写）'; return; }
    if(!ocrWorker){
      ocrWorker=Tesseract.createWorker('chi_sim+eng',1,{
        logger:m=>{ if(m.status==='recognizing text'&&$('ocrStatus')) $('ocrStatus').textContent='🔍 识别中 '+Math.round(m.progress*100)+'%…'; }
      });
      await ocrWorker;
    }
    const worker=await ocrWorker;
    st.textContent='🔍 正在增强图片…';
    const imgs=await prepareOcrImages(imgUrl);
    let text1='',text2='';
    try{
      await worker.setParameters({tessedit_pageseg_mode:'6'});
      const {data:d1}=await worker.recognize(imgs.full); text1=(d1&&d1.text)||'';
    }catch(e){}
    try{
      st.textContent='🔍 正在识别日期与项目…';
      await worker.setParameters({tessedit_pageseg_mode:'11'});
      const {data:d2}=await worker.recognize(imgs.top); text2=(d2&&d2.text)||'';
    }catch(e){}
    const parsed=parseExerciseText(text1,text2);
    if(parsed.item!=null) $('bfItem').value=parsed.item;
    if(parsed.duration!=null) $('bfDur').value=parsed.duration;
    if(parsed.kcal!=null) $('bfKcal').value=parsed.kcal;
    if(parsed.date!=null){ $('bfDate').value=parsed.date; if($('bfDate_val')) $('bfDate_val').value=parsed.date; }
    if(parsed.done!=null){ $('bfDoneVal').value=parsed.done?'1':'0'; document.querySelectorAll('#bfDone .seg').forEach(x=>x.classList.toggle('active',x.dataset.v===(parsed.done?'1':'0'))); }
    const got=[];
    if(parsed.item!=null) got.push('运动方式');
    if(parsed.date!=null) got.push('日期');
    if(parsed.duration!=null) got.push('时长');
    if(parsed.kcal!=null) got.push('卡路里');
    st.textContent = got.length>=4 ? '✅ 四项均已自动填入，请核对后保存'
      : (got.length ? '✅ 已识别：'+got.join('、')+'；未识别到的请手动填写' : '⚠️ 未能自动识别，请手动填写');
    st.dataset.raw=(text1+' || '+text2).slice(0,300);
  }catch(err){
    st.textContent='识别失败，请手动填写（'+String(err.message||err).slice(0,40)+'）';
  }
}
/* text:整图文字；topText:顶部区域文字（日期/项目名更清晰） */
function parseExerciseText(text,topText){
  const out={};
  const t=String(text||'').replace(/\s+/g,' ');
  const tt=String(topText||'').replace(/\s+/g,' ');
  const all=t+' '+tt;
  // 时长：先剥离"日期+时钟时间"（如 2026/12/07 18:14:49），避免时钟点被误判为运动时长
  const durText=all.replace(/(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\s*\d{1,2}:\d{2}(?::\d{2})?/g,'$1-$2-$3');
  let pick=null, pickKind='';
  // 优先"运动时长/时长"标签后紧跟的时间串（最可靠）
  const labeled=durText.match(/(?:运动时长|时长|duration)\D{0,8}(\d{1,2}:\d{2}(?::\d{2})?)/i);
  if(labeled){ pick=labeled[1]; pickKind='labeled'; }
  else{
    // 否则只认三段式 H:M:S（如 00:21:26），小时需<13 以排除 18:14:49 这类时钟点
    // 两段式 M:S 极易与状态栏时钟(15:47)混淆，无标签时不做时长认定
    const cands=durText.match(/\b\d{1,2}:\d{2}:\d{2}\b/g)||[];
    const hit=cands.find(x=>Number(x.split(':')[0])<13);
    if(hit){ pick=hit; pickKind='hms'; }
  }
  let m=null;
  if(pick){
    const ps=pick.split(':');
    if(ps.length===2) out.duration=Math.max(1,Math.round(+ps[0] + +ps[1]/60)); // M:S
    else out.duration=Math.max(1,Math.round(+ps[0]*60 + +ps[1] + +ps[2]/60)); // H:M:S
  } else { m=durText.match(/(\d{1,3})\s*(分钟|min|分)/i); if(m) out.duration=+m[1]; }
  // 卡路里：① 带单位；② 大字常被读成"1 2 8:+"（数字被空格拆开）优先拼接；③ 时长后第一个合理数字
  m=all.match(/(\d{2,5})\s*(kcal|千卡|大卡|卡路里)/i);
  if(m) out.kcal=+m[1];
  else{
    const big=t.match(/\b(\d)\s+(\d)\s+(\d)\s*[:+]/);
    if(big && +big[1]>0) out.kcal=+(''+big[1]+big[2]+big[3]);
    else{
      const clean=all.replace(/(\d{1,2}:\d{2}:?\d{0,2})/g,' ');
      const nums=(clean.match(/\b\d{2,4}\b/g)||[]).map(Number).filter(n=>n>=50&&n<=3000);
      if(nums.length) out.kcal=nums[0];
    }
  }
  // 项目：关键词表 + 容错字符重合（顶部文字优先，避免"运动健康"等干扰）
  const kw=['混合有氧','有氧运动','椭圆机','跳绳','骑行','跑步','快走','爬楼梯','瑜伽','力量训练','游泳','动感单车','拉伸','无氧','热身','燃脂','高强度间歇','HIIT','徒步','爬山','划船机'];
  let hit=kw.find(k=>all.indexOf(k)>=0);
  if(!hit){
    for(const src of [tt,t]){
      const chars=src.replace(/[^一-龥a-zA-Z]/g,'');
      if(!chars) continue;
      let best=null,bestScore=0;
      for(const k of kw){
        let s=0; for(const ch of k){ if(chars.indexOf(ch)>=0) s++; }
        s=s/k.length;
        if(s>bestScore){ bestScore=s; best=k; }
      }
      if(bestScore>=0.5){ hit=best; break; }
    }
  }
  if(hit) out.item=hit;
  // 日期：2026/12/07 或 2026-12-07（顶部文字优先）
  m=tt.match(/(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/) || all.match(/(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if(m) out.date=m[1]+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[3]).padStart(2,'0');
  // 完成情况
  if(/已完成|完成/.test(all)) out.done=true;
  else if(out.duration!=null&&out.kcal!=null) out.done=true;
  return out;
}
/* ---------- 身高/性别 基础资料（供 AI 教练分析） ---------- */
function openProfileForm(){
  const p = D.profile || {height:'',gender:''};
  openSheet('身体基础资料', `
    <div class="field"><label>身高（cm）</label><input type="number" inputmode="decimal" id="pfHeight" value="${esc(p.height||'')}" placeholder="如：160"></div>
    <div class="field"><label>性别</label><div class="segmented" id="pfGender">
      <button type="button" class="seg ${p.gender==='female'?'active':''}" data-v="female">女</button>
      <button type="button" class="seg ${p.gender==='male'?'active':''}" data-v="male">男</button>
    </div><input type="hidden" id="pfGenderVal" value="${esc(p.gender||'')}"></div>
    <div class="profile-note">💡 身高和性别只用于本地 AI 教练分析（估算基础代谢、BMI 等），不会上传。</div>
    <div class="form-actions"><button type="button" class="btn ghost" data-close>取消</button><button type="button" class="btn solid" id="pfSave">保存</button></div>
  `);
  document.querySelectorAll('#pfGender .seg').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('#pfGender .seg').forEach(x=>x.classList.toggle('active',x===b));
    $('pfGenderVal').value=b.dataset.v;
  }));
  bindFormClose();
  $('pfSave').addEventListener('click',()=>{
    D.profile = { height: v('pfHeight'), gender: $('pfGenderVal').value };
    saveBody(); closeSheet(); refresh(); toast('基础资料已保存');
  });
}

/* ---------- 批量识别：一次上传多天运动列表截图 ---------- */
let batchWorkerPromise = null;
async function getOcrWorker(setStatus){
  if(typeof Tesseract==='undefined') throw new Error('识别引擎未加载');
  if(!batchWorkerPromise){
    batchWorkerPromise = Tesseract.createWorker('chi_sim+eng', 1, {
      logger:m=>{ if(m.status==='recognizing text' && setStatus) setStatus('🔍 识别中 '+Math.round(m.progress*100)+'%…'); }
    }).then(w=>w);
  }
  return batchWorkerPromise;
}
/* 运动列表截图增强：放大 + 灰度二值化（白底黑字） */
function prepareListImage(imgUrl){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const W=img.naturalWidth||img.width, H=img.naturalHeight||img.height;
        const scale=Math.min(2.5, 2000/W);
        const cv=document.createElement('canvas'); cv.width=Math.round(W*scale); cv.height=Math.round(H*scale);
        const c=cv.getContext('2d'); c.drawImage(img,0,0,cv.width,cv.height);
        ocrEnhanceBright(c,cv.width,cv.height);
        resolve(cv.toDataURL('image/png'));
      }catch(e){ reject(e); }
    };
    img.onerror=()=>reject(new Error('图片加载失败'));
    img.src=imgUrl;
  });
}
function openBatchOcr(){
  openSheet('📥 批量识别运动', `
    <div class="batch-tip">上传运动列表截图（如「所有运动」月视图），自动识别每一条的运动方式、卡路里、时长和日期，一次性导入多天。</div>
    <div class="ocr-box">
      <button type="button" class="ocr-btn" id="boBtn">📷 上传运动列表截图</button>
      <div class="ocr-status" id="boStatus" hidden></div>
      <img id="boPreview" class="ocr-preview" hidden>
    </div>
    <input type="file" id="boFile" accept="image/*" hidden>
    <div id="boPreviewList" class="bo-list" hidden></div>
    <div class="form-actions"><button type="button" class="btn ghost" data-close>取消</button><button type="button" class="btn solid" id="boImport" hidden>确认导入</button></div>
  `);
  bindFormClose();
  $('boBtn').addEventListener('click',()=>$('boFile').click());
  $('boFile').addEventListener('change',e=>{
    const file=e.target.files[0]; if(!file) return;
    const reader=new FileReader();
    reader.onload=async ev=>{
      const url=ev.target.result;
      const img=$('boPreview'); img.src=url; img.hidden=false;
      await runBatchOcr(url);
    };
    reader.readAsDataURL(file);
  });
}

async function runBatchOcr(imgUrl){
  const st=$('boStatus'); st.hidden=false;
  try{
    st.textContent='🔍 正在处理图片…（首次需加载识别引擎）';
    const worker=await getOcrWorker(msg=>{ if($('boStatus')) $('boStatus').textContent=msg; });
    st.textContent='🔍 正在增强图片…';
    const enhanced=await prepareListImage(imgUrl);
    let text='', rawText='';
    try{
      await worker.setParameters({tessedit_pageseg_mode:'6'});
      const {data:d}=await worker.recognize(enhanced); text=(d&&d.text)||'';
    }catch(e){}
    if(!text.trim()){
      try{
        await worker.setParameters({tessedit_pageseg_mode:'11'});
        const {data:d}=await worker.recognize(enhanced); text=(d&&d.text)||'';
      }catch(e){}
    }
    // 再识别一次原图：日期往往比增强图更完整（如 11/26 不被读成 1/26）
    try{
      await worker.setParameters({tessedit_pageseg_mode:'6'});
      const {data:d}=await worker.recognize(imgUrl); rawText=(d&&d.text)||'';
    }catch(e){}
    const rows=parseBatchRows(text, rawText);
    st.dataset.raw=(text+'\n---原图---\n'+rawText).slice(0,800);
    if(!rows.length){ st.textContent='⚠️ 未能识别出运动记录，请换一张更清晰的截图'; $('boImport').hidden=true; return; }
    renderBatchRows(rows);
    st.textContent='✅ 识别到 '+rows.length+' 条，请核对后导入（可修改/删除）';
    $('boImport').hidden=false;
  }catch(err){
    st.textContent='识别失败，请重试（'+String(err.message||err).slice(0,40)+'）';
  }
}

/* 解析运动列表文本 -> 多条记录。
   兼容两种 OCR 排版：
   A) 同一行含 日期+卡路里+时长（如 "混合有氧 319千卡 49分12秒 11/30"）
   B) 项目/日期一行、卡路里+时长在下一行（如 "…11/30" 换行 "319F#, 49512)"）
   真实 OCR 常把"千卡"读成 F# / +，"49分12秒"连写成 49512。 */
function parseBatchRows(text, text2){
  const rows=[];
  const kw=['混合有氧','有氧运动','椭圆机','跳绳','骑行','跑步','快走','爬楼梯','瑜伽','力量训练','游泳','动感单车','拉伸','无氧','热身','燃脂','高强度间歇','HIIT','徒步','爬山','划船机'];
  const pad=n=>String(n).padStart(2,'0');
  const compact=s=>String(s||'').replace(/\s+/g,'');

  // 汇总两段文本（增强图 + 原图），提高识别覆盖率；原文优先提供更完整日期
  const sources=[String(text||'')];
  if(text2 && String(text2).trim() && String(text2).trim()!==String(text||'').trim()) sources.push(String(text2));
  const allText=sources.join('\n');

  // 年份与页面月份
  let year=new Date().getFullYear();
  const ymFull=allText.match(/(20\d{2})\s*[年\/\-]\s*(\d{1,2})/);
  if(ymFull) year=+ymFull[1];
  let pageMonth=null;
  const pmFull=allText.match(/20\d{2}\s*年\s*(\d{1,2})\s*月/);
  if(pmFull) pageMonth=+pmFull[1]>=1&&+pmFull[1]<=12?+pmFull[1]:null;
  if(pageMonth==null){
    const pmAny=allText.match(/(0?[1-9]|1[0-2])\s*月/);
    if(pmAny) pageMonth=+pmAny[1];
  }
  // 从已识别日期里取众数月份作为兜底
  const monthVotes={};
  (allText.match(/(?:^|[^\d])(0?[1-9]|1[0-2])[\/.\-](0?[1-9]|[12]\d|3[01])(?!\d)/g)||[]).forEach(s=>{
    const m=s.match(/(0?[1-9]|1[0-2])[\/.\-]/); if(m){const n=+m[1];monthVotes[n]=(monthVotes[n]||0)+1;}
  });
  if(pageMonth==null){
    const best=Object.keys(monthVotes).sort((a,b)=>monthVotes[b]-monthVotes[a])[0];
    if(best) pageMonth=+best;
  }

  function dateOf(line){
    const c=compact(line);
    const full=c.match(/(20\d{2})[\/\-年.](\d{1,2})[\/\-月.](\d{1,2})日?/);
    if(full){
      const mo=+full[2], da=+full[3];
      if(mo>=1&&mo<=12&&da>=1&&da<=31) return full[1]+'-'+pad(mo)+'-'+pad(da);
    }
    const short=c.match(/(^|[^\d])(\d{1,2})[\/月\-](\d{1,2})(?!\d)/);
    if(short){
      let mo=+short[2], da=+short[3];
      if(mo>=1&&mo<=12&&da>=1&&da<=31){
        // OCR 常把"11/26"读成"1/26"（丢前导1）
        if(pageMonth && mo!==pageMonth && String(pageMonth).endsWith(String(mo))) mo=pageMonth;
        return year+'-'+pad(mo)+'-'+pad(da);
      }
    }
    return '';
  }

  function itemOf(line){
    const c=compact(line);
    let hit=kw.find(k=>c.indexOf(k)>=0);
    if(hit) return hit;
    const chars=c.replace(/[^一-龥a-zA-Z]/g,'');
    if(!chars) return null;
    let best=null,bestScore=0;
    for(const k of kw){ let s=0; for(const ch of k){ if(chars.indexOf(ch)>=0) s++; } s/=k.length; if(s>bestScore){bestScore=s;best=k;} }
    return bestScore>=0.5?best:null;
  }

  // 从"数值行"抽取卡路里与时长。OCR 常见：千卡→F#/FF/Fk/+，X分Y秒连写成 49512 / 1929%
  function valueOf(line){
    const c=compact(line);
    // 必须含卡路里或时间单位特征，避免把状态栏时间 23:10 / 标题 2026年11月 当数值
    if(!/(千卡|大卡|卡路里|kcal|干卡|分|秒|F|#|\+|%)/i.test(c)) return null;
    // 卡路里数字：优先行首；同行格式(项目在前)则从"数字+单位"处取
    let lead=c.match(/^(\d{1,5})/);
    if(!lead) lead=c.match(/(\d{1,5})(?:千卡|大卡|卡路里|kcal|干卡|和干卡|F|#|\+)/i);
    if(!lead) return null;
    const kcal=+lead[1];
    if(kcal<1||kcal>5000) return null;
    let duration=null;
    const tm=c.match(/(\d{1,3})分/);
    if(tm){
      const sm=c.match(/分(\d{1,2})秒/);
      duration=Math.max(1,Math.round(+tm[1]+(sm?+sm[1]/60:0)));
    }else{
      const rest=c.slice(lead[1].length);
      const digits=(rest.match(/\d+/g)||[]).join('');
      if(digits.length>=2){
        let mm=+digits.slice(0,2);
        // "1分29秒"常被OCR连写成"1929%"：极低卡路里(≤10)对应极短时长，取首位更合理
        if(kcal<=10 && digits.length>=3) mm=+digits.slice(0,1);
        if(mm>=1&&mm<=59) duration=mm;
      }
    }
    if(duration==null) return null;
    return {kcal,duration};
  }

  // 逐行扫描：日期锚点 + 数值配对，项目名乱码不影响成条
  let lastDate='', lastItem=null;
  const pushRow=(date,item,kcal,duration)=>{
    if(!date && allText && /[\/月]/.test(allText)) date=''; // 保留空日期供滚轮补填
    rows.push({date,item:item||lastItem||'运动',duration:duration||'',kcal:kcal||''});
    lastDate=''; lastItem=null;
  };
  sources.forEach((src,si)=>{
    String(src).split(/\n/).map(s=>s.trim()).filter(Boolean).forEach(line=>{
      const d=dateOf(line);
      const val=valueOf(line);
      const item=itemOf(line);
      const c=compact(line);
      // 纯日期行（含项目名）
      if(d && !val){ lastDate=d; if(item) lastItem=item; return; }
      // 纯数值行：配对最近日期
      if(!d && val){
        rows.push({date:lastDate,item:item||lastItem||'运动',duration:val.duration||'',kcal:val.kcal||''});
        lastDate=''; lastItem=null; return;
      }
      // 同行既含日期又含数值
      if(d && val){
        rows.push({date:d,item:item||lastItem||'运动',duration:val.duration||'',kcal:val.kcal||''});
        lastDate=''; lastItem=null; return;
      }
      // 只有项目名：暂存给下一条
      if(!d && !val && item){ lastItem=item; return; }
      // 疑似项目/日期行但日期没读出（OCR乱码），清空锚点避免串到上一条
      if(/[>》]/.test(c) && !d){ lastDate=''; if(item) lastItem=item; }
    });
  });

  // 合并重复：卡路里是每条记录最稳定的唯一标识（时长常有±1误差、日期可能漏读）。
  // 同卡路里时：有日期的优先于空日期；不同日期则确认为两条（可能两天同消耗）。
  const byKcal={};
  rows.forEach(r=>{ const k=String(r.kcal||'_'); (byKcal[k]=byKcal[k]||[]).push(r); });
  const merged=[];
  Object.keys(byKcal).forEach(k=>{
    const g=byKcal[k];
    const withDate=g.filter(r=>r.date);
    const pool=withDate.length?withDate:g;
    const seenDate=new Set();
    pool.forEach(r=>{
      if(seenDate.has(r.date)) return;
      seenDate.add(r.date); merged.push(r);
    });
  });
  // 按日期倒序排列，与原列表视觉顺序一致
  merged.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const result=merged.filter(r=>r.date||r.kcal||r.duration);
  // 项目名众数回填：同一批列表通常都是同一运动，OCR 把项目读成乱码的行据此补全
  const itemCount={};
  result.forEach(r=>{ if(r.item&&r.item!=='运动') itemCount[r.item]=(itemCount[r.item]||0)+1; });
  const dominant=Object.keys(itemCount).sort((a,b)=>itemCount[b]-itemCount[a])[0];
  if(dominant && itemCount[dominant]>=result.length*0.6){
    result.forEach(r=>{ if(!r.item||r.item==='运动') r.item=dominant; });
  }
  return result;
}
function renderBatchRows(rows){
  window.__batchRows = rows.map(r=>Object.assign({},r));
  const box=$('boPreviewList');
  box.hidden=false;
  box.innerHTML='<div class="bo-head">识别结果（可修改，取消勾选可排除）</div>'+rows.map((r,i)=>`
    <div class="bo-row" data-i="${i}">
      <input type="checkbox" class="bo-chk" checked data-i="${i}" aria-label="导入此条">
      <div class="bo-fields">
        <input type="text" class="bo-item" data-i="${i}" value="${esc(r.item)}" placeholder="运动项目">
        <div class="bo-line">
          <input type="text" id="boDate_${i}" class="bo-date date-wheel-trigger" data-i="${i}" data-mode="ymd" readonly value="${esc(r.date)}" placeholder="日期">
          <input type="hidden" id="boDate_${i}_val" value="${esc(r.date)}">
          <input type="number" class="bo-dur" data-i="${i}" value="${esc(r.duration)}" placeholder="分钟">
          <input type="number" class="bo-kcal" data-i="${i}" value="${esc(r.kcal)}" placeholder="千卡">
        </div>
      </div>
      <button type="button" class="bo-del" data-i="${i}" aria-label="删除">×</button>
    </div>`).join('');
  // 事件
  box.querySelectorAll('.bo-item,.bo-dur,.bo-kcal').forEach(el=>el.addEventListener('input',()=>{
    const i=+el.dataset.i;
    if(el.classList.contains('bo-item')) window.__batchRows[i].item=el.value;
    else if(el.classList.contains('bo-dur')) window.__batchRows[i].duration=el.value;
    else window.__batchRows[i].kcal=el.value;
  }));
  box.querySelectorAll('.bo-del').forEach(b=>b.addEventListener('click',()=>{
    const i=+b.dataset.i; window.__batchRows.splice(i,1);
    // 重新编号 id 后重绘，保证滚轮 id 与索引一致
    renderBatchRows(window.__batchRows);
  }));
  const imp=$('boImport');
  imp.onclick=()=>{
    const chks=box.querySelectorAll('.bo-chk');
    const chosen=[];
    window.__batchRows.forEach((r,i)=>{
      if(!chks[i] || !chks[i].checked) return;
      // 日期以隐藏域（滚轮确认写入）为准
      const hidden=$(`boDate_${i}_val`);
      const date=hidden && hidden.value ? hidden.value : r.date;
      chosen.push({date, item:(box.querySelector(`.bo-item[data-i="${i}"]`)?.value||r.item||'运动'),
        duration:(box.querySelector(`.bo-dur[data-i="${i}"]`)?.value||''),
        kcal:(box.querySelector(`.bo-kcal[data-i="${i}"]`)?.value||'')});
    });
    if(!chosen.length){ toast('请至少勾选一条'); return; }
    chosen.forEach(r=>D.exercise.push({id:bid(),date:r.date,item:r.item,duration:String(r.duration),kcal:String(r.kcal),done:true}));
    saveBody(); closeSheet();
    if(chosen.length){ state.month=chosen[chosen.length-1].date.slice(0,7); }
    refresh(); toast('已导入 '+chosen.length+' 条运动记录 ✅');
  };
}

function bindUpload(container){
  // 上传入口也放到运动日历卡片顶部（不打开表单也能从相册识别）
  const banner=container.querySelector('.ex-banner');
  if(banner&&!banner.querySelector('.ex-upload-inline')){
    const btn=document.createElement('button');
    btn.className='ex-upload-inline'; btn.type='button'; btn.textContent='📷 截图识别';
    btn.addEventListener('click',()=>{
      openExForm(null, todayStr());
      setTimeout(()=>$('ocrBtn')?.click(),120);
    });
    banner.appendChild(btn);
  }
}

function openDayEx(date){
  const list = D.exercise.filter(e=>e.date===date);
  const rows = list.length ? list.map(e=>`
    <div class="ex-row">
      <div class="ex-row-main"><b>${esc(e.item||'运动')}</b><span>${e.duration?esc(e.duration)+' 分钟':''}${e.kcal?' · '+esc(e.kcal)+' 千卡':''}</span></div>
      <span class="tag ${e.done?'done':''}">${e.done?'已完成':'未完成'}</span>
      <button class="icon-btn edit-ex" data-id="${e.id}" style="width:30px;height:30px;box-shadow:none;background:var(--surface-2)"><svg viewBox="0 0 24 24" style="width:15px;height:15px"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>
    </div>`).join('') : '<div class="empty-mini">这天还没有运动记录</div>';
  openSheet('运动 · '+date, `
    <div class="ex-day-list">${rows}</div>
    <button class="solid-wide" id="exAddHere">＋ 添加运动</button>
    <div class="form-actions"><button type="button" class="btn ghost" data-close>关闭</button></div>
  `);
  bindFormClose();
  $('exAddHere').addEventListener('click',()=>openExForm(null,date));
  $('bodyFormContent').querySelectorAll('.edit-ex').forEach(el=>el.addEventListener('click',()=>{
    const e2=D.exercise.find(x=>x.id===el.dataset.id); if(e2) openExForm(e2);
  }));
}

function openExForm(rec, defDate){
  const date = rec?rec.date:(defDate||state.month+'-'+String(state.selDay).padStart(2,'0'));
  openSheet(rec?'编辑运动':'添加运动', `
    <div class="field-row">
      <div class="field"><label>运动项目</label><input type="text" id="bfItem" value="${esc(rec?rec.item:'')}" placeholder="如：跑步、椭圆机"></div>
      <div class="field"><label>日期</label><input type="text" id="bfDate" class="date-wheel-trigger" readonly value="${date}" placeholder="点击选择年月日"><input type="hidden" id="bfDate_val" value="${date}"></div>
    </div>
    <div class="field-row">
      <div class="field"><label>时长（分钟）</label><input type="number" id="bfDur" inputmode="numeric" value="${esc(rec?rec.duration:'')}" placeholder="30"></div>
      <div class="field"><label>卡路里（千卡）</label><input type="number" id="bfKcal" inputmode="numeric" value="${esc(rec?rec.kcal:'')}" placeholder="如：441"></div>
    </div>
    <div class="field"><label>完成情况</label><div class="segmented" id="bfDone">
      <button type="button" class="seg ${rec&&rec.done?'active':''}" data-v="1">已完成</button>
      <button type="button" class="seg ${!rec||!rec.done?'active':''}" data-v="0">未完成</button>
    </div><input type="hidden" id="bfDoneVal" value="${rec&&rec.done?'1':'0'}"></div>
    <div class="ocr-box">
      <button type="button" class="ocr-btn" id="ocrBtn">📷 上传运动截图，自动识别填写</button>
      <div class="ocr-status" id="ocrStatus" hidden></div>
      <img id="ocrPreview" class="ocr-preview" hidden>
    </div>
    <input type="file" id="ocrFile" accept="image/*" hidden>
    <div class="form-actions">${rec?'<button type="button" class="btn danger" id="bfDelete">删除</button>':''}<button type="button" class="btn ghost" data-close>取消</button><button type="button" class="btn solid" id="bfSave">保存</button></div>
  `);
  $('ocrBtn').addEventListener('click',()=>$('ocrFile').click());
  $('ocrFile').addEventListener('change',e=>{
    const file=e.target.files[0]; if(!file) return;
    const reader=new FileReader();
    reader.onload=ev=>{
      const url=ev.target.result;
      const img=$('ocrPreview'); img.src=url; img.hidden=false;
      runOCR(url);
    };
    reader.readAsDataURL(file);
  });
  document.querySelectorAll('#bfDone .seg').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('#bfDone .seg').forEach(x=>x.classList.toggle('active',x===b));
    $('bfDoneVal').value=b.dataset.v;
  }));
  bindFormClose();
  $('bfSave').addEventListener('click',()=>{
    const d=$('bfDate').value;
    const data={item:v('bfItem'),duration:$('bfDur').value,kcal:$('bfKcal').value,date:d,done:$('bfDoneVal').value==='1'};
    if(rec){ Object.assign(rec,data); } else { D.exercise.push({id:bid(),...data}); }
    saveBody(); closeSheet(); state.month=d.slice(0,7); state.selDay=+d.slice(8); refresh(); toast(rec?'已更新':'已添加');
  });
  if(rec) $('bfDelete').addEventListener('click',()=>{
    if(confirm('删除这条运动记录？')){ D.exercise=D.exercise.filter(x=>x.id!==rec.id); saveBody(); closeSheet(); refresh(); toast('已删除'); }
  });
}

function openWeightForm(date){
  const w = D.weights.find(x=>x.date===date)||{};
  openSheet('记录体重 · '+date, `
    <div class="field-row">
      <div class="field"><label>早上体重（kg）</label><input type="number" step="0.1" inputmode="decimal" id="bfMorning" value="${esc(w.morning||'')}" placeholder="如：57.5"></div>
      <div class="field"><label>晚上体重（kg）</label><input type="number" step="0.1" inputmode="decimal" id="bfEvening" value="${esc(w.evening||'')}" placeholder="如：58.2"></div>
    </div>
    <div class="field"><label>经期</label><div class="segmented" id="bfPeriod">
      <button type="button" class="seg ${w.period?'active':''}" data-v="1">是</button>
      <button type="button" class="seg ${!w.period?'active':''}" data-v="0">否</button>
    </div><input type="hidden" id="bfPeriodVal" value="${w.period?'1':'0'}"></div>
    <button class="period-first" id="bfPeriodFirst">🌸 设为经期第一天（自动标记后5天）</button>
    <div class="form-actions">${D.weights.some(x=>x.date===date)?'<button type="button" class="btn danger" id="bfDelete">删除</button>':''}<button type="button" class="btn ghost" data-close>取消</button><button type="button" class="btn solid" id="bfSave">保存</button></div>
  `);
  document.querySelectorAll('#bfPeriod .seg').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('#bfPeriod .seg').forEach(x=>x.classList.toggle('active',x===b));
    $('bfPeriodVal').value=b.dataset.v;
  }));
  bindFormClose();
  $('bfPeriodFirst').addEventListener('click',()=>{ markPeriodStart(date); closeSheet(); });
  $('bfSave').addEventListener('click',()=>{
    const data={morning:v('bfMorning'),evening:v('bfEvening'),period:$('bfPeriodVal').value==='1'};
    if(!data.morning&&!data.evening&&!data.period){ toast('请至少填写一项'); return; }
    if(w.id){ Object.assign(w,data); } else { D.weights.push({id:bid(),date,...data}); }
    saveBody(); closeSheet(); refresh(); toast('已保存');
  });
  const del=$('bfDelete'); if(del) del.addEventListener('click',()=>{
    if(confirm('删除这天的体重记录？')){ D.weights=D.weights.filter(x=>x.date!==date); saveBody(); closeSheet(); refresh(); toast('已删除'); }
  });
}

function openMeasureForm(type){
  type = type || state.chartType;
  const cur = curMonth();
  const existing = D.measure.find(x=>x.month===cur)||{};
  openSheet('记录'+measureName(type), `
    <div class="field"><label>月份</label><input type="text" id="bfMonth" class="date-wheel-trigger" data-mode="ym" readonly value="${cur}" placeholder="点击选择年月"><input type="hidden" id="bfMonth_val" value="${cur}"></div>
    ${MEASURES.map(m=>`<div class="field"><label>${m.n}（cm）</label><input type="number" step="0.1" inputmode="decimal" id="bf_${m.k}" class="mf-input ${m.k===type?'focus':''}" value="${esc(existing[m.k]||'')}" placeholder="可选"></div>`).join('')}
    <div class="form-actions"><button type="button" class="btn ghost" data-close>取消</button><button type="button" class="btn solid" id="bfSave">保存</button></div>
  `);
  bindFormClose();
  $('bfSave').addEventListener('click',()=>{
    const month=$('bfMonth').value;
    if(!month){ toast('请选择月份'); return; }
    let r=D.measure.find(x=>x.month===month);
    if(!r){ r={id:bid(),month}; D.measure.push(r); }
    MEASURES.forEach(m=>{ const val=v('bf_'+m.k); if(val!=='') r[m.k]=val; });
    saveBody(); closeSheet(); state.chartType=type; refresh(); toast('已保存');
  });
}

/* ==================== 数据与导出 ==================== */
function getData(){ return JSON.parse(JSON.stringify(D)); }
function setData(data){ D = Object.assign({weights:[],exercise:[],measure:[],periodStarts:[],profile:{height:'',gender:''}}, data||{}); if(!D.profile) D.profile={height:'',gender:''}; saveBody(); }
function getSummary(){
  const w = D.weights.filter(x=>x.morning||x.evening).slice().sort((a,b)=>a.date.localeCompare(b.date));
  const latest = w[w.length-1];
  const thisMonth = curMonth();
  const ex = D.exercise.filter(e=>e.date.startsWith(thisMonth));
  const doneDays = new Set(ex.filter(e=>e.done).map(e=>e.date)).size;
  const kcal = ex.reduce((s,e)=>s+(parseInt(e.kcal)||0),0);
  const measure = D.measure.slice().sort((a,b)=>b.month.localeCompare(a.month))[0];
  return { latestWeight: latest?(latest.morning||latest.evening):'—', latestDate: latest?latest.date:'', exDays: doneDays, exKcal:kcal, measure: measure||null };
}
function getPeriodSummary(){
  const info=periodInfo();
  if(!info) return null;
  const title = info.level==='late' ? '经期已推迟' : info.level==='soon' ? '经期即将到来' : '下次经期预测';
  const sub = '预测 '+md(info.next)+' · 周期约'+info.cycle+'天';
  const badge = info.left<0 ? '推迟'+(-info.left)+'天' : info.left+'天后';
  return { title, sub, badge, urgent: info.level!=='normal' };
}
function exportRows(){
  const eh = ['日期','早上体重(kg)','晚上体重(kg)','经期'];
  const er = D.weights.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(w=>[w.date,w.morning||'',w.evening||'',w.period?'是':'']);
  const xh = ['日期','运动项目','时长(分钟)','卡路里(千卡)','完成情况'];
  const xr = D.exercise.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(e=>[e.date,e.item||'',e.duration||'',e.kcal||'',e.done?'已完成':'未完成']);
  const mh = ['月份'].concat(MEASURES.map(m=>m.n+'(cm)'));
  const mr = D.measure.slice().sort((a,b)=>a.month.localeCompare(b.month)).map(r=>[r.month].concat(MEASURES.map(m=>r[m.k]||'')));
  const ph = ['经期第一天'];
  const pr = (D.periodStarts||[]).slice().sort().map(d=>[d]);
  return [['体重打卡',eh,er,[14,16,16,8]],['运动台账',xh,xr,[13,18,12,14,12]],['身体围度',mh,mr,[10,12,12,10,10,10,10,12,12]],['经期记录',ph,pr,[16]]];
}
function demo(){
  const t=todayStr(), ym=t.slice(0,7);
  const items=['椭圆机','跳绳','骑行','爬楼梯','混合有氧'];
  D.weights=[];
  for(let d=1;d<=new Date().getDate();d++){
    const date=ym+'-'+String(d).padStart(2,'0');
    const m=(58.6-(d-1)*0.12).toFixed(1);
    D.weights.push({id:bid(),date,morning:m,evening:(+m+0.5).toFixed(1),period:(d>=12&&d<=17)});
  }
  D.periodStarts=[addDays(t,-58),addDays(t,-30)];
  D.exercise=[];
  [1,2,4,6,9,11,14,15,16,18,21,22,23].forEach((d,i)=>{
    const date=ym+'-'+String(d).padStart(2,'0');
    D.exercise.push({id:bid(),date,item:items[i%items.length],duration:String(30+i%4*15),kcal:String(180+i*24),done:true});
  });
  D.measure=[
    {id:bid(),month:shiftMonth(ym,-2),waist:'59',thigh:'55',calf:'36',hip:'90',chest:'86',upperArm:'28',foreArm:'24',head:'56'},
    {id:bid(),month:shiftMonth(ym,-1),waist:'57',thigh:'53',calf:'35',hip:'88',chest:'85',upperArm:'27.5',foreArm:'24',head:'56'},
    {id:bid(),month:ym,waist:'54',thigh:'51',calf:'34',hip:'86',chest:'84',upperArm:'27',foreArm:'23.5',head:'56'}
  ];
  saveBody(); refresh(); toast('示例数据已加载');
}
function clearAll(){ if(!confirm('确定清空身材管理的全部数据？建议先导出备份。')) return; const profile=D.profile||{height:'',gender:''}; D={weights:[],exercise:[],measure:[],periodStarts:[],profile}; saveBody(); refresh(); toast('已清空'); }

/* 体重打卡年月滚轮：确认后即时更新体重月历（不影响运动日历） */
document.addEventListener('wbwheelchange', e=>{
  const d = e.detail||{};
  if(d.fieldId==='wMonthPick' && d.mode==='ym' && d.value){
    state.weightMonth = d.value;
    refresh();
  }
});

window.BodyModule = { renderFitness, getSummary, getPeriodSummary, exportRows, setData, getData, demo, clearAll };
})();
