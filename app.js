/* ==================== 主程序：导航 + 总览 + 待办 + 存款/花销 ==================== */
const $ = id => document.getElementById(id);
const LEDGER_KEY = 'workbench_current_view_v1';
const GOLD_PRICE_KEY = 'gold_price_v1';
/* 当前金价（元/克）：默认按示例黄金数据反推 110000/140.09≈785.2，用户可在设置里改 */
function getGoldPrice(){
  const v=parseFloat(localStorage.getItem(GOLD_PRICE_KEY));
  return v>0?v:785.2;
}
function setGoldPrice(v){ localStorage.setItem(GOLD_PRICE_KEY,String(v)); }

/* ==================== 总览自定义（文字 + 背景） ==================== */
const HOME_CUSTOM_KEY='home_custom_v1';
const HOME_TEXT_DEFAULT={
  sub:'今天也是温柔坚持的一天 💪',
  emoji:'🎀',
  title:'也吃工作台',
  slogan:'「温柔坚持 · 复利成长」',
  desc:'小陪把每一天都过成想要的样子'
};
function getHomeCustom(){ try{ return JSON.parse(localStorage.getItem(HOME_CUSTOM_KEY))||{}; }catch(e){ return {}; } }
// 一次性：移除旧版本里可编辑的问候语自定义值（现改为自动问候，不可编辑）
try{
  const _c=getHomeCustom();
  if(_c.text && 'greeting' in _c.text){ delete _c.text.greeting; saveHomeCustom(_c); }
}catch(e){}
function saveHomeCustom(o){ localStorage.setItem(HOME_CUSTOM_KEY, JSON.stringify(o)); }
function getHomeText(field){
  const c=getHomeCustom();
  if(c.text && c.text[field]) return c.text[field];
  return HOME_TEXT_DEFAULT[field]||'';
}
function setHomeText(field,val){
  const c=getHomeCustom(); c.text=c.text||{}; c.text[field]=val; saveHomeCustom(c);
}

/* ==================== 总览卡片自由布局：显示/隐藏、大小、排序、标题 ==================== */
const TILE_DEFS=[
  {id:'habit',title:'今日待打卡',size:'small'},
  {id:'wish',title:'心愿清单',size:'small'},
  {id:'todo',title:'待办事项',size:'small'},
  {id:'fortune',title:'今日运势',size:'big'},
  {id:'hero',title:'总存款',size:'big'},
  {id:'period',title:'经期提醒',size:'big'},
  {id:'expense',title:'本月花销',size:'normal'},
  {id:'fitness',title:'本月消耗',size:'normal'},
  {id:'wishdone',title:'已完成心愿',size:'normal'},
  {id:'murmur',title:'自言自语',size:'normal'},
  {id:'countdown',title:'最近的日子',size:'normal'}
];
const TILE_MAP={}; TILE_DEFS.forEach(t=>TILE_MAP[t.id]=t);
const TILE_SIZE_LABEL={small:'小',normal:'中',big:'大'};
const TILE_SIZES=['small','normal','big'];
let homeLayoutEdit=false;

function getTileCfg(){
  const c=getHomeCustom(), t=(c&&c.tiles)||{};
  const order=Array.isArray(t.order)?t.order.filter(id=>TILE_MAP[id]).slice():[];
  TILE_DEFS.forEach(d=>{ if(order.indexOf(d.id)<0) order.push(d.id); }); // 兼容新增卡片
  return {order,hidden:t.hidden||{},sizes:t.sizes||{},titles:t.titles||{}};
}
function saveTileCfg(t){ const c=getHomeCustom(); c.tiles=t; saveHomeCustom(c); }
function tileTitle(id,fallback){ const cfg=getTileCfg(); return cfg.titles[id]||fallback||TILE_MAP[id].title; }
function tileSize(id){ const cfg=getTileCfg(); return cfg.sizes[id]||TILE_MAP[id].size; }
function tileTitleAttr(id){ return homeLayoutEdit?`contenteditable="true" spellcheck="false" data-tile-title="${id}"`:''; }

/* 单张卡片的内部 HTML（保持原有样式，仅把标题文字换成可自定义） */
function tileInner(id,X){
  const tt=t=>esc(tileTitle(id,t)), ta=tileTitleAttr(id);
  switch(id){
    case 'habit':{
      const p=X.habPending||[], n=p.length, t=todayStr();
      const d=new Date(t+'T00:00:00');
      const md=(d.getMonth()+1)+'/'+d.getDate();
      const list=p.map(h=>`<div class="oht-item"><span class="oht-emoji" style="background:${esc(h.color)}22">${esc(h.emoji)}</span><span class="oht-name">${esc(h.name)}</span><span class="oht-prog">${h.cnt}/${h.times}</span></div>`).join('');
      return `<div class="hs-item green ov-habit-tile ${n?'':'all-done'}" data-go="habit">
        <div class="oht-head"><b>${n||'✓'}</b><span ${ta}>${tt()}</span></div>
        <div class="oht-date">${md}</div>
        <div class="oht-list">${n?list:'<div class="oht-done">🎉 今天已全部完成，真棒！</div>'}</div>
        <div class="oht-foot">${n?'还有 '+n+' 项待打卡 · 点击进入习惯':'点击进入习惯打卡 →'}</div>
      </div>`;
    }
    case 'wish': return `<div class="hs-item blue" data-go="wish"><b>${X.wish.total}</b><span ${ta}>${tt()}</span></div>`;
    case 'todo': return `<div class="hs-item yellow" data-go="todo"><b>${X.td.projects}</b><span ${ta}>${tt()}</span></div>`;
    case 'fortune':{
      let h=window.FortuneModule?window.FortuneModule.cardHtml():'<div class="fortune-card"></div>';
      const cur=tileTitle(id);
      if(homeLayoutEdit||cur!==TILE_MAP.fortune.title) h=h.replace('今日运势',`<span ${ta}>${esc(cur)}</span>`);
      return h;
    }
    case 'hero': return `<div class="overview-hero" data-go="savings">
      <div class="oh-label"><span ${ta}>${tt()}</span><button class="money-eye" id="moneyEye" title="显示/隐藏金额">${X.eye}</button></div>
      <div class="oh-amount">${X.M(X.totalSave)}</div>
      <div class="oh-row"><div class="oh-cell"><div class="k"><i class="oh-dot"></i>个人存款</div><div class="v">${X.M(X.personal)}</div></div><div class="oh-cell"><div class="k"><i class="oh-dot gold"></i>家庭存款</div><div class="v">${X.M(X.family)}</div></div></div>
    </div>`;
    case 'period':{
      if(!X.period) return `<div class="period-alert period-ph"><span class="pa-emoji">🌸</span><span class="pa-main"><b ${ta}>${tt()}</b><span>暂无数据</span></span></div>`;
      return `<div class="period-alert ${X.period.urgent?'urgent':''}" data-go="fitness"><span class="pa-emoji">🌸</span><span class="pa-main"><b ${ta}>${tt(X.period.title)}</b><span>${X.period.sub}</span></span><span class="pa-day">${X.period.badge}</span></div>`;
    }
    case 'expense': return `<div class="ov-card" data-go="expense"><div class="oc-top">${CAT_ICON['买菜']||defaultIcon()} <span ${ta}>${tt()}</span></div><div class="oc-val">${X.M(X.monthExp)}</div><div class="oc-hint">共 ${X.expense.filter(r=>(r.date||'').startsWith(todayStr().slice(0,7))).length} 笔</div></div>`;
    case 'fitness': return `<div class="ov-card" data-go="fitness"><div class="oc-top">${CAT_ICON['交通']||defaultIcon()} <span ${ta}>${tt()}</span></div><div class="oc-val">${num(X.bs.exKcal||0)}<small> 千卡</small></div><div class="oc-hint">运动 ${X.bs.exDays} 天</div></div>`;
    case 'wishdone': return `<div class="ov-card" data-go="wish"><div class="oc-top"><svg viewBox="0 0 24 24"><path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/></svg> <span ${ta}>${tt()}</span></div><div class="oc-val">${X.wish.done}<small> / ${X.wish.total} 个</small></div><div class="oc-hint">慢慢实现就好 ✨</div></div>`;
    case 'murmur': return `<div class="ov-card" data-go="murmur"><div class="oc-top"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4V5zM8 10h8M8 13h5"/></svg> <span ${ta}>${tt()}</span></div><div class="oc-val">${X.mm.total}<small> 本笔记</small></div><div class="oc-hint">${X.mm.msgs||0} 条碎碎念 · 说给自己听 💬</div></div>`;
    case 'countdown':{
      const c=X.cdNear;
      const big=c?`<div class="cd-big-day ${c.cls}"><b>${esc(String(c.num))}</b><span>${c.cls==='today'?'就是今天':'天'}</span></div>`:'';
      return `<div class="ov-card cd-ov-card ${c?c.cls:''}" data-go="countdown">
        <div class="oc-top">${NAV.find(n=>n.id==='countdown').icon} <span ${ta}>${tt()}</span></div>
        ${big}
        <div class="oc-val">${c?esc(c.name):'暂无'}<small>${c?esc(c.text):''}</small></div>
        <div class="oc-hint">${c?'点击查看全部倒计时 📅':'去添加一个重要日子 ✨'}</div>
      </div>`;
    }
  }
  return '';
}
/* 带编辑工具栏的一张卡片 */
function dashItem(id,X){
  const cfg=getTileCfg(), hidden=!!cfg.hidden[id], size=tileSize(id);
  const cls=['dash-item','size-'+size];
  if(homeLayoutEdit) cls.push('editing');
  if(hidden) cls.push('is-hidden');
  const tool=homeLayoutEdit?`<div class="di-tool">
    <span class="di-handle" data-drag title="按住拖动排序">⠿</span>
    <span class="di-name">${esc(TILE_MAP[id].title)}</span>
    <button type="button" data-act="size" data-id="${id}" title="切换大小">${TILE_SIZE_LABEL[size]}</button>
    <button type="button" data-act="hide" data-id="${id}" title="${hidden?'显示':'隐藏'}">${hidden?'显示':'隐藏'}</button>
  </div>`:'';
  const body=(hidden&&homeLayoutEdit)?`<div class="di-hidden-note">已隐藏 · 点上方「显示」恢复</div>`:tileInner(id,X);
  return `<div class="${cls.join(' ')}" data-id="${id}">${tool}<div class="di-body">${body}</div></div>`;
}

// 把自定义背景应用到页面与卡片
function applyCustomStyles(){
  const c=getHomeCustom();
  const b=document.body;
  if(c.pageBg){
    b.style.backgroundImage='url("'+c.pageBg+'")';
    b.style.backgroundSize='cover';
    b.style.backgroundPosition='center';
    b.style.backgroundAttachment='fixed';
  }else{
    b.style.backgroundImage=''; b.style.backgroundSize='';
    b.style.backgroundPosition=''; b.style.backgroundAttachment='';
  }
  const brand=$('stageContent') && $('stageContent').querySelector('.home-brand');
  if(brand){
    if(c.cardBg){
      brand.style.backgroundImage='linear-gradient(rgba(255,255,255,.60),rgba(255,255,255,.60)), url("'+c.cardBg+'")';
      brand.style.backgroundSize='cover'; brand.style.backgroundPosition='center';
    }else{
      brand.style.backgroundImage=''; brand.style.backgroundSize=''; brand.style.backgroundPosition='';
    }
  }
}
// 压缩图片为 dataURL，避免超出 localStorage 容量
function compressImage(file, maxEdge, quality){
  return new Promise((resolve,reject)=>{
    const fr=new FileReader();
    fr.onerror=()=>reject(new Error('读取失败'));
    fr.onload=()=>{
      const img=new Image();
      img.onerror=()=>reject(new Error('图片解析失败'));
      img.onload=()=>{
        let w=img.width,h=img.height;
        const sc=Math.min(1, maxEdge/Math.max(w,h));
        w=Math.max(1,Math.round(w*sc)); h=Math.max(1,Math.round(h*sc));
        const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
        cv.getContext('2d').drawImage(img,0,0,w,h);
        try{ resolve(cv.toDataURL('image/jpeg', quality)); }catch(e){ reject(e); }
      };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}

const LEDGERS = {
  savings: {
    key:'savings_workbench_v1', name:'存款台账', addLabel:'记一笔存款', catLabel:'资产类别',
    searchPh:'搜索备注、平台、类别…', notePh:'',
    categories:['定期存款','大额存单','债券-稳健','债券-保险','股票','基金/理财','公积金','养老金','实体黄金','共同账户','活期/现金','其他'],
    cols:['归属','资产类别','金额','机构平台','数量克数','存入日期','到期日期','备注','金价(元/克)'],
    widths:[8,14,14,14,11,12,12,24,12], sheetName:'存款台账', filePrefix:'存款台账',
    sorts:[['maturity','到期'],['amount','金额'],['start','存入']],
    insight1Title:'到期提醒', insight2Title:'到期提醒',
    fields:[
      {id:'platform',label:'机构 / 平台',type:'text',ph:'如：建行、招商'},
      {id:'quantity',label:'数量 / 克数',type:'text',ph:'黄金克数等'},
      {id:'start',label:'存入日期',type:'date'},
      {id:'maturity',label:'到期日期',type:'date'}
    ]
  },
  expense: {
    key:'expense_workbench_v1', name:'花销台账', addLabel:'记一笔花销', catLabel:'花销类别',
    searchPh:'搜索备注、商家、类别…', notePh:'如：本周买菜、和朋友聚餐…',
    categories:['餐饮','买菜','交通','居住','日用','服饰','医疗','娱乐','学习','人情','旅行','其他'],
    cols:['归属','花销类别','金额','商家/对象','支付方式','花销日期','备注'],
    widths:[8,12,12,16,12,13,30], sheetName:'花销台账', filePrefix:'花销台账',
    sorts:[['amount','金额'],['date','花销'],['created','最近']],
    insight1Title:'按月花销', insight2Title:'分类占比',
    fields:[
      {id:'merchant',label:'商家 / 对象',type:'text',ph:'如：超市、滴滴、房东'},
      {id:'payMethod',label:'支付方式',type:'select',options:['微信','支付宝','银行卡','现金','其他']},
      {id:'date',label:'花销日期',type:'date'}
    ]
  }
};

const CAT_ICON = {
  '实体黄金':'<svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></svg>',
  '公积金':'<svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6"/></svg>',
  '养老金':'<svg viewBox="0 0 24 24"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v8m-3-3h6"/></svg>',
  '股票':'<svg viewBox="0 0 24 24"><path d="M4 18l6-6 4 4 6-8"/></svg>',
  '餐饮':'<svg viewBox="0 0 24 24"><path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M17 3c-2 2-2 6 0 8v10"/></svg>',
  '买菜':'<svg viewBox="0 0 24 24"><path d="M3 4h2l2.5 11h11L21 7H6M10 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm7 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/></svg>',
  '交通':'<svg viewBox="0 0 24 24"><path d="M5 17h14M6 17V9l2-5h8l2 5v8M6 12h12M8 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/></svg>',
  '居住':'<svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6"/></svg>'
};
function defaultIcon(){ return '<svg viewBox="0 0 24 24"><path d="M3 7h18v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zM3 7l2-3h14l2 3M9 12h6"/></svg>'; }

/* 导航项 */
const NAV = [
  {id:'home', name:'总览', icon:'<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8M5 10v10h14V10M9 20v-6h6v6"/></svg>'},
  {id:'habit', name:'习惯', icon:'<svg viewBox="0 0 24 24"><path d="M9 11l2 2 4-4M4 5h16v14H4z"/></svg>'},
  {id:'plan', name:'清单', icon:'<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10M17 15l1 2 3-3"/></svg>'},
  {id:'murmur', name:'自言自语', icon:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4V5zM8 10h8M8 13h5"/></svg>'},
  {id:'countdown', name:'倒计时', icon:'<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6M12 2v3"/></svg>'},
  {id:'onlinebook', name:'读书', icon:'<svg viewBox="0 0 24 24"><path d="M4 4h7a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4zM20 4h-3a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h3z"/></svg>'},
  {id:'savings', name:'存款', icon:'<svg viewBox="0 0 24 24"><path d="M3 7h18v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zM3 7l2-3h14l2 3M9 13h6"/></svg>'},
  {id:'expense', name:'花销', icon:'<svg viewBox="0 0 24 24"><path d="M12 3v18M8 7h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7"/></svg>'},
  {id:'fitness', name:'身材', icon:'<svg viewBox="0 0 24 24"><path d="M6 9v6M18 9v6M3 11v2M21 11v2M6 12h12"/></svg>'},
  {id:'wardrobe', name:'衣橱', icon:'<svg viewBox="0 0 24 24"><path d="M9 6a3 3 0 0 1 6 0M4 9h16l-1 11H5L4 9zM9 9v11M15 9v11"/></svg>'}
];
const MONEY_VISIBLE_KEY='money_visible_v1';
function moneyVisible(){ return localStorage.getItem(MONEY_VISIBLE_KEY)!=='0'; }

/* ==================== 状态 ==================== */
let view = localStorage.getItem(LEDGER_KEY) || 'home';
if(view==='todo'||view==='wish') view='plan'; // 兼容旧导航
if(!NAV.some(n=>n.id===view)) view='home';
let planTab = localStorage.getItem('wb_plan_tab_v1') || 'todo'; // 清单页默认显示「待办」
if(planTab!=='todo' && planTab!=='wish') planTab='todo';
let ledgerId = (view==='savings'||view==='expense') ? view : 'savings';
let ledgerRecords = loadLedger();
let lstate = { owner:'all', category:'all', sort:LEDGERS[ledgerId].sorts[0][0], query:'' };
let sortIdx = 0, editingId = null;

/* ==================== 通用工具 ==================== */
function loadLedger(){ try{ return JSON.parse(localStorage.getItem(LEDGERS[ledgerId].key))||[]; }catch(e){ return []; } }
function saveLedger(){ localStorage.setItem(LEDGERS[ledgerId].key, JSON.stringify(ledgerRecords)); }
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function fmt(n){ return '¥'+Number(n||0).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function num(n){ return Number(n||0).toLocaleString('zh-CN'); }
function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
/* 清单页共享的年月状态与工具 */
let planMonth = localStorage.getItem('wb_plan_month_v1') || 'all';
function planCurMonth(){ return todayStr().slice(0,7); }
function planShiftMonth(ym,n){ const [y,m]=ym.split('-').map(Number); const d=new Date(y,m-1+n,1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
function planMonthLabel(ym){ if(!ym||ym==='all') return '全部月份'; const [y,m]=ym.split('-').map(Number); return y+'年'+m+'月'; }
function daysLeft(s){ if(!s) return null; const t=new Date(todayStr()+'T00:00:00'), m=new Date(s+'T00:00:00'); return Math.round((m-t)/86400000); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function toast(msg){ const t=$('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove('show'),2200); }
window.__wbToast = toast;
function cfg(){ return LEDGERS[ledgerId]; }
/* ==================== 自定义类别（存款/花销） ==================== */
const CATS_KEY_SAVINGS='custom_cats_savings_v1', CATS_KEY_EXPENSE='custom_cats_expense_v1';
function catsKey(){ return ledgerId==='savings'?CATS_KEY_SAVINGS:CATS_KEY_EXPENSE; }
function getCats(){
  try{ const a=JSON.parse(localStorage.getItem(catsKey())); if(Array.isArray(a)&&a.length) return a; }catch(e){}
  return LEDGERS[ledgerId].categories.slice();
}
function setCats(arr){ localStorage.setItem(catsKey(),JSON.stringify(arr)); }
function addCat(name){
  name=String(name||'').trim(); if(!name) return false;
  const cats=getCats();
  if(cats.indexOf(name)>=0){ toast('类别已存在'); return false; }
  cats.push(name); setCats(cats); return true;
}
function renameCat(oldName,newName){
  newName=String(newName||'').trim(); if(!newName) return false;
  const cats=getCats(); const i=cats.indexOf(oldName);
  if(i<0) return false;
  if(cats.indexOf(newName)>=0&&newName!==oldName){ toast('类别已存在'); return false; }
  cats[i]=newName; setCats(cats);
  // 同步已记录数据的类别
  const key=cfg().key; const rows=loadDataByKey(key);
  rows.forEach(r=>{ if(r.category===oldName) r.category=newName; });
  localStorage.setItem(key,JSON.stringify(rows));
  ledgerRecords=rows;
  return true;
}
function deleteCat(name){
  const cats=getCats(); const i=cats.indexOf(name); if(i<0) return false;
  const used=loadDataByKey(cfg().key).filter(r=>r.category===name).length;
  if(used>0){ toast('该类别下有 '+used+' 条记录，请先改到别的类别'); return false; }
  cats.splice(i,1); setCats(cats); return true;
}
function openCatManager(){
  $('catMgrTitle').textContent='管理'+(ledgerId==='savings'?'资产':'花销')+'类别';
  renderCatMgrList();
  $('catManagerOverlay').hidden=false;
  $('catOverlay').hidden=true;
}
function renderCatMgrList(){
  $('catMgrList').innerHTML=getCats().map((c,i)=>`
    <div class="cat-mgr-item" data-ci="${i}">
      <input type="text" class="cm-name" value="${esc(c)}" data-old="${esc(c)}">
      <button class="cm-del" data-cdel="${esc(c)}" title="删除">×</button>
    </div>`).join('');
  $('catMgrList').querySelectorAll('.cm-del').forEach(b=>b.addEventListener('click',()=>{
    if(deleteCat(b.dataset.cdel)){ renderCatMgrList(); toast('已删除类别'); }
  }));
  $('catMgrList').querySelectorAll('.cm-name').forEach(inp=>inp.addEventListener('change',()=>{
    const nv=inp.value.trim(); if(!nv||nv===inp.dataset.old){ inp.value=inp.dataset.old; return; }
    if(renameCat(inp.dataset.old,nv)) renderCatMgrList();
  }));
}
$('dwClose')?.addEventListener('click',()=>{ $('dateWheelOverlay').hidden=true; });
$('dateWheelOverlay')?.addEventListener('click',e=>{ if(e.target===$('dateWheelOverlay')) $('dateWheelOverlay').hidden=true; });
$('dwConfirm')?.addEventListener('click',confirmWheel);
$('dwClear')?.addEventListener('click',clearWheel);
/* 全局事件委托：任何带 date-wheel-trigger 的输入框点击即打开滚轮（含动态弹层） */
document.addEventListener('click',e=>{
  const t=e.target.closest && e.target.closest('.date-wheel-trigger');
  if(t && t.id){ openDateWheel(t.id, t.dataset.mode||'ymd'); }
});
$('catMgrClose')?.addEventListener('click',()=>{ $('catManagerOverlay').hidden=true; refreshCatUI(); });
$('catManagerOverlay')?.addEventListener('click',e=>{ if(e.target===$('catManagerOverlay')){ $('catManagerOverlay').hidden=true; refreshCatUI(); } });
$('catMgrAdd')?.addEventListener('click',()=>{
  if(addCat($('catMgrInput').value)){ $('catMgrInput').value=''; renderCatMgrList(); toast('类别已添加'); }
});
function refreshCatUI(){
  $('catFilterBtn').innerHTML=(lstate.category==='all'?'类别':esc(lstate.category))+' <svg viewBox="0 0 24 24" class="chev"><path d="M6 9l6 6 6-6"/></svg>';
  if(lstate.category!=='all'&&getCats().indexOf(lstate.category)<0){ lstate.category='all'; $('catFilterBtn').innerHTML='类别 <svg viewBox="0 0 24 24" class="chev"><path d="M6 9l6 6 6-6"/></svg>'; }
  renderLedgerList();
}

/* ==================== 导航 ==================== */
function buildNav(){
  $('railNav').innerHTML = NAV.map(n=>`
    <button class="rail-item ${view===n.id?'active':''}" data-view="${n.id}" title="${n.name}">
      ${n.icon}<span>${n.name}</span>
    </button>`).join('');
  $('railNav').querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.view)));
}
function go(v){
  // 旧入口兼容：愿望/待办 都进入合并后的「清单」，并定位到对应标签
  if(v==='wish'){ view='plan'; planTab='wish'; }
  else if(v==='todo'){ view='plan'; planTab='todo'; }
  else view=v;
  if(view==='plan') localStorage.setItem('wb_plan_tab_v1', planTab);
  localStorage.setItem(LEDGER_KEY, view);
  if(v==='savings'||v==='expense'){
    ledgerId=v; ledgerRecords=loadLedger();
    lstate={owner:'all',category:'all',sort:cfg().sorts[0][0],query:''}; sortIdx=0;
  }
  buildNav();
  render();
}

/* ==================== 主渲染 ==================== */
function render(){
  const stage = $('stageContent');
  stage.classList.remove('mm-chat-mode');
  if(view==='home'){ stage.innerHTML = viewHome(); bindHome(); }
  else if(view==='habit'){
    stage.innerHTML='<div id="habitPanel"></div>';
    if(window.HabitModule) window.HabitModule.renderInto($('habitPanel'));
  }
  else if(view==='plan'){
    stage.innerHTML=`
      <div class="view-head"><div class="greeting">想要的和要做的，都在这里</div><div class="view-title">📋 清单</div><div class="view-sub">愿望与待办，一起安排</div></div>
      <div class="plan-month-nav">
        <button class="hmn-arrow" data-plan-mprev aria-label="上个月"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
        <button class="hmn-label date-wheel-trigger" id="planMonthPick" data-mode="ym" title="点击滚动选择年月">${planMonthLabel(planMonth)}</button>
        <input type="hidden" id="planMonthPick_val" value="${planMonth==='all'?planCurMonth():planMonth}">
        <button class="hmn-arrow" data-plan-mnext aria-label="下个月"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
        <button class="chip ${planMonth==='all'?'active':''}" data-plan-mall title="显示全部月份">全部</button>
      </div>
      <div class="plan-tabs">
        <button class="ptab ${planTab==='todo'?'active':''}" data-plantab="todo">📝 待办</button>
        <button class="ptab ${planTab==='wish'?'active':''}" data-plantab="wish">⭐ 愿望</button>
      </div>
      <div id="planPanel"></div>`;
    bindPlan();
    renderPlanPanel();
  }
  else if(view==='murmur'){
    stage.innerHTML='<div id="murmurPanel"></div>';
    if(window.MurmurModule) window.MurmurModule.renderInto($('murmurPanel'));
  }
  else if(view==='countdown'){
    stage.innerHTML='<div id="countdownPanel"></div>';
    if(window.CountdownModule) window.CountdownModule.renderInto($('countdownPanel'));
  }
  else if(view==='onlinebook'){
    stage.innerHTML='<div id="onlinebookPanel"></div>';
    if(window.OnlineBookModule) window.OnlineBookModule.renderInto($('onlinebookPanel'));
  }
  else if(view==='savings'||view==='expense'){ stage.innerHTML = viewLedger(); bindLedger(); }
  else if(view==='fitness'){
    stage.innerHTML = `<div id="fitnessPanel"></div>`;
    if(window.BodyModule) window.BodyModule.renderFitness($('fitnessPanel'));
  }
  else if(view==='wardrobe'){
    stage.innerHTML = `<div id="wardrobePanel"></div>`;
    if(window.WardrobeModule) window.WardrobeModule.renderInto($('wardrobePanel'));
  }
}

/* ==================== 清单页（待办 + 愿望，共享年月） ==================== */
function renderPlanPanel(){
  const panel=$('planPanel'); if(!panel) return;
  if(planTab==='wish'){
    if(window.WishModule) window.WishModule.renderInto(panel,{month:planMonth,embedded:true});
  } else {
    if(window.TodoModule) window.TodoModule.renderInto(panel,{month:planMonth,embedded:true});
  }
}
function bindPlan(){
  document.querySelectorAll('[data-plantab]').forEach(b=>b.addEventListener('click',()=>{
    planTab=b.dataset.plantab;
    localStorage.setItem('wb_plan_tab_v1',planTab);
    document.querySelectorAll('[data-plantab]').forEach(x=>x.classList.toggle('active',x.dataset.plantab===planTab));
    renderPlanPanel();
  }));
  document.querySelector('[data-plan-mprev]')?.addEventListener('click',()=>{ planMonth=planShiftMonth(planMonth==='all'?planCurMonth():planMonth,-1); localStorage.setItem('wb_plan_month_v1',planMonth); render(); });
  document.querySelector('[data-plan-mnext]')?.addEventListener('click',()=>{ planMonth=planShiftMonth(planMonth==='all'?planCurMonth():planMonth,1); localStorage.setItem('wb_plan_month_v1',planMonth); render(); });
  document.querySelector('[data-plan-mall]')?.addEventListener('click',()=>{ planMonth='all'; localStorage.setItem('wb_plan_month_v1',planMonth); render(); });
}
/* 清单页年月滚轮：更新共享月份并重绘整个清单页 */
document.addEventListener('wbwheelchange',e=>{
  const d=e.detail||{};
  if(d.fieldId==='planMonthPick' && d.mode==='ym' && d.value){
    planMonth=d.value.slice(0,7);
    localStorage.setItem('wb_plan_month_v1',planMonth);
    if(view==='plan') render();
  }
});

/* ==================== 总览 ==================== */
/* ---- 每周励志语句：本地大库 + 按自然周确定性轮换（纯本地，无后端） ---- */
const QUOTE_BANK=[
  // 🌱 成长
  {e:'🌱',t:'自律给我自由。'},
  {e:'🌱',t:'温柔坚持，复利成长。'},
  {e:'🌱',t:'每天进步一点点，就很好。'},
  {e:'🌱',t:'把每一天都过成想要的样子。'},
  {e:'🌱',t:'慢慢来，比较快。'},
  {e:'🌱',t:'你比昨天更靠近一点啦。'},
  {e:'🌱',t:'小小的坚持，会长成大大的树。'},
  {e:'🌱',t:'今天的努力，是明天的底气。'},
  {e:'🌱',t:'成长不是突然变强，是慢慢不再害怕。'},
  {e:'🌱',t:'不必急着开花，先安心扎根。'},
  {e:'🌱',t:'你和理想之间，只差一个「开始」。'},
  {e:'🌱',t:'每一次认真对待自己，都在悄悄生长。'},
  {e:'🌱',t:'别人的节奏是参考，不是标准。'},
  {e:'🌱',t:'把时间花在让自己变好的事上，永远不亏。'},
  {e:'🌱',t:'今天的你，不必完美，只要比昨天多走一步。'},
  // 🔥 坚持
  {e:'🔥',t:'再难也别放弃，你比想象中更有韧性。'},
  {e:'🔥',t:'坚持不是永不疲惫，而是累了还愿意再试一次。'},
  {e:'🔥',t:'看似不起眼的日复一日，终会让你看见意义。'},
  {e:'🔥',t:'熬过无人问津的日子，才有掌声响起的那天。'},
  {e:'🔥',t:'别小看微小的努力，时间会替你累加。'},
  {e:'🔥',t:'你已经坚持了那么久，再撑一下就好。'},
  {e:'🔥',t:'真正的厉害，是把简单的事重复做到极致。'},
  {e:'🔥',t:'三分钟热度也有意义，至少你迈出了第一步。'},
  {e:'🔥',t:'路虽远，行则将至；事虽难，做则必成。'},
  {e:'🔥',t:'最慢的步伐不是跬步，而是徘徊。'},
  {e:'🔥',t:'别怕慢，就怕停。'},
  {e:'🔥',t:'每一个不曾起舞的日子，都是对生命的辜负。'},
  {e:'🔥',t:'你流的每一滴汗，都在为未来铺路。'},
  {e:'🔥',t:'再平凡的坚持，也会长出想要的样子。'},
  // 🧘 心态
  {e:'🧘',t:'心静下来，事情就顺了。'},
  {e:'🧘',t:'允许一切发生，然后顺其自然。'},
  {e:'🧘',t:'不比较，不焦虑，专注自己的节奏。'},
  {e:'🧘',t:'得之淡然，失之坦然。'},
  {e:'🧘',t:'把心放平，把事做实。'},
  {e:'🧘',t:'烦恼大多来自想得太多、做得太少。'},
  {e:'🧘',t:'慢下来，才能听见内心的声音。'},
  {e:'🧘',t:'你无法控制风浪，但可以调整风帆。'},
  {e:'🧘',t:'今天的事今天放下，别带到梦里。'},
  {e:'🧘',t:'少一点内耗，多一点笃定。'},
  {e:'🧘',t:'接纳自己的不完美，也是一种圆满。'},
  {e:'🧘',t:'低沉的日子也会过去，你只管好好走。'},
  {e:'🧘',t:'情绪来了先深呼吸，天塌不下来。'},
  {e:'🧘',t:'把注意力放在能改变的事情上。'},
  // ⚡ 行动
  {e:'⚡',t:'想，都是问题；做，才是答案。'},
  {e:'⚡',t:'别等准备好，先出发，路上再调整。'},
  {e:'⚡',t:'先完成，再完美。'},
  {e:'⚡',t:'五分钟也好，先动起来再说。'},
  {e:'⚡',t:'拖延的答案，永远是「现在就做」。'},
  {e:'⚡',t:'行动是治愈焦虑的良药。'},
  {e:'⚡',t:'路是走出来的，不是想出来的。'},
  {e:'⚡',t:'今天做一点，胜过明天想一堆。'},
  {e:'⚡',t:'别把今天该做的事，交给明天的自己。'},
  {e:'⚡',t:'哪怕只前进一寸，也比原地强。'},
  {e:'⚡',t:'机会总是留给先动手的人。'},
  {e:'⚡',t:'别纠结完美时机，此刻就是最好的时机。'},
  {e:'⚡',t:'做一件小事，打败一整天的空想。'},
  {e:'⚡',t:'计划再好，不如现在做一点。'},
  // 🩹 自愈
  {e:'🩹',t:'累了就歇会儿，天不会塌。'},
  {e:'🩹',t:'你已经很棒了，别再苛责自己。'},
  {e:'🩹',t:'难过的时候，先照顾好身体。'},
  {e:'🩹',t:'允许自己有低落的日子，那也是生活。'},
  {e:'🩹',t:'哭一场也没关系，然后继续往前走。'},
  {e:'🩹',t:'你不是不够好，只是太累了。'},
  {e:'🩹',t:'和自己和解，是一辈子的功课。'},
  {e:'🩹',t:'别用别人的标准，惩罚自己的节奏。'},
  {e:'🩹',t:'今天做不到，就明天再来。'},
  {e:'🩹',t:'照顾好自己，是一切的开始。'},
  {e:'🩹',t:'你值得被温柔对待，尤其是被你自己。'},
  {e:'🩹',t:'给自己一点时间，愈合需要过程。'},
  {e:'🩹',t:'慢一点没关系，你在好好生活就已经很好。'},
  {e:'🩹',t:'过去的就让它过去，前方还有新的风景。'},
  // 📚 学习
  {e:'📚',t:'读书，是最低成本的成长。'},
  {e:'📚',t:'今天多学一点，未来多一分底气。'},
  {e:'📚',t:'不懂就问，是最快的进步。'},
  {e:'📚',t:'知识会在某个时刻，悄悄帮到你。'},
  {e:'📚',t:'每天一页，一年就是一片海。'},
  {e:'📚',t:'学习不是为了赢过谁，是为了更自由。'},
  {e:'📚',t:'把不会的变成会的，就是超能力。'},
  {e:'📚',t:'别怕起步晚，怕的是一直不开始。'},
  {e:'📚',t:'好奇心，是最好的老师。'},
  {e:'📚',t:'沉淀下来的知识，谁也拿不走。'},
  {e:'📚',t:'你读过的书，终会变成你的气质。'},
  {e:'📚',t:'一次只学一样，学扎实比学得多重要。'},
  // ☀️ 生活
  {e:'☀️',t:'好好吃饭，好好睡觉，好好生活。'},
  {e:'☀️',t:'生活不在别处，就在当下这一刻。'},
  {e:'☀️',t:'平凡的日子，也值得认真过。'},
  {e:'☀️',t:'发现身边的小确幸，是一种能力。'},
  {e:'☀️',t:'阳光好的时候，出去走走。'},
  {e:'☀️',t:'认真生活的人，运气都不会太差。'},
  {e:'☀️',t:'一杯热茶，一本好书，就是好时光。'},
  {e:'☀️',t:'别总赶路，也看看路边的风景。'},
  {e:'☀️',t:'把今天过好，就是最好的计划。'},
  {e:'☀️',t:'简单一点，快乐反而多一点。'},
  {e:'☀️',t:'生活的答案，藏在一日三餐里。'},
  {e:'☀️',t:'记录生活，就是收藏幸福。'},
  // 🤍 温柔
  {e:'🤍',t:'温柔，是一种力量。'},
  {e:'🤍',t:'对世界温柔，也别忘了对自己温柔。'},
  {e:'🤍',t:'你的善良，要带点锋芒。'},
  {e:'🤍',t:'好好说话，是最深的修养。'},
  {e:'🤍',t:'记得感谢那个一直在努力的自己。'},
  {e:'🤍',t:'愿你被这个世界温柔以待。'},
  {e:'🤍',t:'你暖，身边的人也会跟着暖。'},
  {e:'🤍',t:'用温柔的方式，过有力量的生活。'},
  {e:'🤍',t:'别急着评判，先试着理解。'},
  {e:'🤍',t:'心怀善意，但不讨好。'},
  {e:'🤍',t:'把掌声也送给默默坚持的自己。'},
  {e:'🤍',t:'温柔地坚持，坚定地前行。'}
];

// 稳定哈希：把周种子转成确定性伪随机数生成器
function _seedRand(seed){
  let s=seed>>>0;
  return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; };
}
// 自然周编号（ISO 周）：周一为一周之始，跨年稳定
function _isoWeek(d){
  const date=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  const day=date.getUTCDay()||7;
  date.setUTCDate(date.getUTCDate()+4-day);
  const yearStart=new Date(Date.UTC(date.getUTCFullYear(),0,1));
  return {year:date.getUTCFullYear(),week:Math.ceil((((date-yearStart)/86400000)+1)/7)};
}
// 本周精选：以「年*100+周」为种子，对大库洗牌后取前 N 句
function _weeklyQuotes(d,size){
  const {year,week}=_isoWeek(d);
  const seed=year*100+week;
  const rng=_seedRand(seed);
  const pool=QUOTE_BANK.slice();
  for(let i=pool.length-1;i>0;i--){ const j=Math.floor(rng()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; }
  return pool.slice(0,size||7);
}
const QUOTE_STATE_KEY='quote_week_state_v1';
function getQuoteState(){
  const {year,week}=_isoWeek(new Date());
  let st=null;
  try{ st=JSON.parse(localStorage.getItem(QUOTE_STATE_KEY)); }catch(e){}
  if(!st||st.year!==year||st.week!==week){ st={year,week,idx:0}; try{localStorage.setItem(QUOTE_STATE_KEY,JSON.stringify(st));}catch(e){} }
  return st;
}
function currentQuote(){
  const st=getQuoteState();
  const list=_weeklyQuotes(new Date());
  return {item:list[st.idx%list.length], idx:st.idx, total:list.length};
}
function nextQuote(){
  const st=getQuoteState();
  const list=_weeklyQuotes(new Date());
  st.idx=(st.idx+1)%list.length;
  try{ localStorage.setItem(QUOTE_STATE_KEY,JSON.stringify(st)); }catch(e){}
  return currentQuote();
}
window.QuoteEngine={ currentQuote, nextQuote, weeklyQuotes:_weeklyQuotes, bankSize:QUOTE_BANK.length, isoWeek:_isoWeek };
function viewHome(){
  const now=new Date();
  const greeting = now.getHours()<11?'早上好':now.getHours()<14?'中午好':now.getHours()<18?'下午好':'晚上好';
  const dateStr = now.getFullYear()+'年'+(now.getMonth()+1)+'月'+now.getDate()+'日 · '+['周日','周一','周二','周三','周四','周五','周六'][now.getDay()];
  const timeStr = String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  const savings = loadDataByKey('savings_workbench_v1');
  const expense = loadDataByKey('expense_workbench_v1');
  const homeExtra=getSavingsExtra();
  const totalSave = savings.reduce((s,r)=>s+(+r.amount||0),0)+homeExtra.gjj+homeExtra.ylj;
  const personal = savings.filter(r=>r.owner==='personal').reduce((s,r)=>s+(+r.amount||0),0);
  const family = savings.filter(r=>r.owner==='family').reduce((s,r)=>s+(+r.amount||0),0);
  const monthExp = expense.filter(r=>(r.date||'').startsWith(todayStr().slice(0,7))).reduce((s,r)=>s+(+r.amount||0),0);
  const bs = window.BodyModule ? window.BodyModule.getSummary() : {latestWeight:'—',exDays:0,measure:null};
  const period = window.BodyModule ? window.BodyModule.getPeriodSummary() : null;
  const hb = window.HabitModule ? window.HabitModule.getSummary() : {total:0,projects:0};
  const habPending = window.HabitModule ? window.HabitModule.getTodayPending() : [];
  const td = window.TodoModule ? window.TodoModule.getSummary() : {total:0,projects:0};
  const wish = window.WishModule ? window.WishModule.getSummary() : {total:0,done:0};
  const mm = window.MurmurModule ? window.MurmurModule.getSummary() : {total:0};
  const cdNear = window.CountdownModule ? window.CountdownModule.getNearest() : null;
  const vis = moneyVisible();
  const M=v=>vis?fmt(v):'¥••••••';
  const eye=vis?'<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>':'<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.7M6.6 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7a10.7 10.7 0 0 0 4-.7"/></svg>';

  const ht={
    sub:getHomeText('sub'),
    emoji:getHomeText('emoji'),
    title:getHomeText('title'),
    slogan:getHomeText('slogan'),
    desc:getHomeText('desc')
  };
  return `
    <div class="home-head">
      <div class="hh-top"><span class="hh-greeting">${greeting}，也吃 👋</span><span class="hh-time">${timeStr}</span></div>
      <div class="hh-sub edit-line" contenteditable="true" spellcheck="false" data-edit="sub" title="点击编辑">${esc(ht.sub)}</div>
      <div class="hh-date">${dateStr}</div>
      <button class="page-bg-btn" id="pageBgBtn"><svg viewBox="0 0 24 24"><path d="M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6"/></svg> 更换页面背景</button>
    </div>

    <div class="home-brand" id="homeBrand">
      <div class="hb-emoji edit-line" contenteditable="true" spellcheck="false" data-edit="emoji" title="点击编辑">${esc(ht.emoji)}</div>
      <div class="hb-title edit-line" contenteditable="true" spellcheck="false" data-edit="title" title="点击编辑">${esc(ht.title)}</div>
      <div class="hb-slogan edit-line" contenteditable="true" spellcheck="false" data-edit="slogan" title="点击编辑">${esc(ht.slogan)}</div>
      <div class="hb-desc edit-line" contenteditable="true" spellcheck="false" data-edit="desc" title="点击编辑">${esc(ht.desc)}</div>
      <button class="hb-bgbtn" id="cardBgBtn" title="更换卡片背景图"><svg viewBox="0 0 24 24"><path d="M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6"/></svg></button>
    </div>

    ${(()=>{ const q=currentQuote(); const wk=_isoWeek(new Date());
      return `<div class="quote-bar" id="quoteBar"><span class="qb-emoji" id="quoteEmoji">${q.item.e}</span><span class="qb-text" id="quoteText">${esc(q.item.t)}</span><span class="qb-issue">本周 · 第${wk.week}期</span><button class="qb-btn" id="quoteNext">换一句</button></div>`;
    })()}

    <div class="layout-toolbar">
      <span class="lt-label">🧩 小格子</span>
      ${homeLayoutEdit
        ? `<button class="lt-done" id="layoutDone">✓ 完成</button><button class="lt-reset" id="layoutReset">恢复默认</button>`
        : `<button class="lt-edit" id="layoutEdit">⚙ 编辑布局</button>`}
    </div>
    ${homeLayoutEdit?`<div class="lt-tip">拖动 ⠿ 排序 · 点「大/中/小」改尺寸 · 点「显示/隐藏」控制展示 · 直接点标题改文字</div>`:''}

    <div class="home-tiles" id="homeTiles">
      ${(() => {
        const cfg=getTileCfg();
        const X={hb,habPending,wish,td,mm,bs,period,eye,M,totalSave,personal,family,monthExp,expense,cdNear};
        return cfg.order.filter(id=>TILE_MAP[id] && (!cfg.hidden[id]||homeLayoutEdit)).map(id=>dashItem(id,X)).join('');
      })()}
    </div>
  `;
}
function bindHome(){
  document.querySelectorAll('[data-go]').forEach(el=>el.addEventListener('click',()=>{ if(homeLayoutEdit) return; go(el.dataset.go); }));
  $('moneyEye')?.addEventListener('click',e=>{
    e.stopPropagation();
    const v=moneyVisible()?'0':'1'; localStorage.setItem(MONEY_VISIBLE_KEY,v); render();
  });
  $('quoteNext')?.addEventListener('click',()=>{ const q=nextQuote(); if($('quoteEmoji')) $('quoteEmoji').textContent=q.item.e; if($('quoteText')) $('quoteText').textContent=q.item.t; });

  // ===== 小格子布局编辑 =====
  $('layoutEdit')?.addEventListener('click',()=>{ homeLayoutEdit=true; render(); });
  $('layoutDone')?.addEventListener('click',()=>{ homeLayoutEdit=false; render(); toast('布局已保存'); });
  $('layoutReset')?.addEventListener('click',()=>{
    if(!confirm('恢复小格子的默认顺序、大小和显示状态？（标题文字也会还原）')) return;
    const c=getHomeCustom(); if(c.tiles) delete c.tiles; saveHomeCustom(c); render(); toast('已恢复默认');
  });
  // 工具栏按钮：切换大小 / 显示隐藏；卡片标题：行内编辑
  document.querySelectorAll('#homeTiles [data-act]').forEach(b=>b.addEventListener('click',e=>{
    e.stopPropagation();
    const id=b.dataset.id, cfg=getTileCfg();
    if(b.dataset.act==='size'){
      const cur=tileSize(id), i=TILE_SIZES.indexOf(cur);
      cfg.sizes[id]=TILE_SIZES[(i+1)%TILE_SIZES.length];
    }else if(b.dataset.act==='hide'){
      if(cfg.hidden[id]) delete cfg.hidden[id]; else cfg.hidden[id]=true;
    }
    saveTileCfg(cfg); render();
  }));
  document.querySelectorAll('#homeTiles [data-tile-title]').forEach(el=>{
    const id=el.dataset.tileTitle;
    el.addEventListener('click',e=>e.stopPropagation());
    el.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); el.blur(); } });
    el.addEventListener('blur',()=>{
      const v=el.textContent.replace(/\s+/g,' ').trim();
      const cfg=getTileCfg();
      if(v && v!==TILE_MAP[id].title) cfg.titles[id]=v;
      else delete cfg.titles[id];
      saveTileCfg(cfg);
    });
  });
  bindTileDrag();

  // 行内文字编辑：失焦 / 回车保存，点空白处不换行
  document.querySelectorAll('#stageContent .edit-line').forEach(el=>{
    // 聚焦时自动全选，手机/电脑直接打字即可替换整行
    el.addEventListener('focus',()=>{
      try{
        const range=document.createRange(); range.selectNodeContents(el);
        const sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      }catch(e){}
    });
    // 禁止粘贴富文本，只保留纯文字
    el.addEventListener('paste',e=>{
      e.preventDefault();
      const txt=(e.clipboardData||window.clipboardData).getData('text');
      document.execCommand('insertText',false,txt);
    });
    el.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); el.blur(); } });
    el.addEventListener('blur',()=>{
      const v=el.textContent.replace(/\s+/g,' ').trim();
      const field=el.dataset.edit;
      const fallback = HOME_TEXT_DEFAULT[field]||'';
      if(v){ setHomeText(field,v); el.textContent=v; }
      else { // 留空则恢复默认
        const c=getHomeCustom(); if(c.text){ delete c.text[field]; saveHomeCustom(c); }
        el.textContent=fallback;
      }
    });
  });

  // 背景上传入口
  $('cardBgBtn')?.addEventListener('click',e=>{ e.stopPropagation(); openLook('card'); });
  $('pageBgBtn')?.addEventListener('click',()=>openLook('page'));

  // 应用已保存的背景
  applyCustomStyles();
}
/* 小格子拖拽排序：按住 ⠿ 手柄，跨卡片移动时交换位置，松手保存 */
function bindTileDrag(){
  if(!homeLayoutEdit) return;
  const wrap=$('homeTiles'); if(!wrap) return;
  let dragging=null;
  wrap.querySelectorAll('[data-drag]').forEach(handle=>{
    handle.addEventListener('touchstart',e=>{ e.preventDefault(); startDrag(handle,e.touches[0]); },{passive:false});
    handle.addEventListener('mousedown',e=>{ e.preventDefault(); startDrag(handle,e); });
  });
  function startDrag(handle,pt){
    dragging=handle.closest('.dash-item'); if(!dragging) return;
    dragging.classList.add('dragging');
    const move=ev=>{
      const p=ev.touches?ev.touches[0]:ev;
      const target=document.elementFromPoint(p.clientX,p.clientY);
      const over=target&&target.closest('.dash-item');
      if(over&&over!==dragging&&over.parentNode===wrap){
        const r=over.getBoundingClientRect();
        const before=(p.clientY<r.top+r.height/2);
        wrap.insertBefore(dragging, before?over:over.nextSibling);
      }
    };
    const up=()=>{
      dragging.classList.remove('dragging'); dragging=null;
      window.removeEventListener('touchmove',move); window.removeEventListener('touchend',up);
      window.removeEventListener('mousemove',move); window.removeEventListener('mouseup',up);
      const order=Array.from(wrap.querySelectorAll('.dash-item')).map(el=>el.dataset.id);
      const cfg=getTileCfg(); cfg.order=order; saveTileCfg(cfg);
      toast('顺序已保存');
    };
    window.addEventListener('touchmove',move,{passive:false}); window.addEventListener('touchend',up);
    window.addEventListener('mousemove',move); window.addEventListener('mouseup',up);
  }
}

/* ==================== 总览外观设置 ==================== */
let lookTarget='card';
function openLook(target){
  lookTarget=target;
  const c=getHomeCustom();
  const data = target==='card' ? c.cardBg : c.pageBg;
  $('lookTitle').textContent = target==='card' ? '更换卡片背景' : '更换页面背景';
  $('lookPreview').style.backgroundImage = data ? 'url("'+data+'")' : '';
  $('lookTip').textContent = data ? '当前已使用自定义图片，点「恢复默认」可还原。' : '图片会自动压缩后只保存在本机，不会上传。';
  $('lookOverlay').hidden=false;
}
$('lookClose')?.addEventListener('click',()=>{ $('lookOverlay').hidden=true; });
$('lookOverlay')?.addEventListener('click',e=>{ if(e.target===$('lookOverlay')) $('lookOverlay').hidden=true; });
$('lookPick')?.addEventListener('click',()=>{ $('bgFileInput').value=''; $('bgFileInput').click(); });
$('bgFileInput')?.addEventListener('change',async e=>{
  const f=e.target.files && e.target.files[0];
  if(!f) return;
  try{
    toast('正在处理图片…');
    const dataUrl=await compressImage(f, 1600, 0.78);
    const c=getHomeCustom();
    if(lookTarget==='card') c.cardBg=dataUrl; else c.pageBg=dataUrl;
    saveHomeCustom(c);
    $('lookPreview').style.backgroundImage='url("'+dataUrl+'")';
    $('lookTip').textContent='已更新，正在应用…';
    applyCustomStyles();
    $('lookOverlay').hidden=true;
    toast('背景已更新');
  }catch(err){ toast('图片处理失败，请换一张试试'); }
});
$('lookReset')?.addEventListener('click',()=>{
  const c=getHomeCustom();
  if(lookTarget==='card') delete c.cardBg; else delete c.pageBg;
  saveHomeCustom(c);
  $('lookPreview').style.backgroundImage='';
  $('lookTip').textContent='已恢复默认背景。';
  applyCustomStyles();
  $('lookOverlay').hidden=true;
  toast('已恢复默认');
});
function loadDataByKey(key){ try{ return JSON.parse(localStorage.getItem(key))||[]; }catch(e){ return []; } }

/* ==================== 日期工具（供其他模块使用） ==================== */
function shiftDate(s,n){ const d=new Date(s+'T00:00:00'); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
window.__wbShiftDate = shiftDate;

/* ==================== 存款 / 花销台账 ==================== */
function scopedRecords(){
  return ledgerRecords.filter(r=> stateOwnerOk(r) && stateCatOk(r) && queryOk(r));
}
function stateOwnerOk(r){ return lstate.owner==='all'||r.owner===lstate.owner; }
function stateCatOk(r){ return lstate.category==='all'||r.category===lstate.category; }
function queryOk(r){
  if(!lstate.query) return true;
  const q=lstate.query.toLowerCase();
  const hay=[r.note,r.category].concat(cfg().fields.map(f=>r[f.id]||'')).join(' ').toLowerCase();
  return hay.includes(q);
}
const SAVINGS_EXTRA_KEY='savings_extra_v1';
function getSavingsExtra(){ try{ const d=JSON.parse(localStorage.getItem(SAVINGS_EXTRA_KEY))||{}; return {gjj:+d.gjj||0, ylj:+d.ylj||0}; }catch(e){ return {gjj:0,ylj:0}; } }
function setSavingsExtra(v){ localStorage.setItem(SAVINGS_EXTRA_KEY,JSON.stringify(v)); }
function viewLedger(){
  const c=cfg();
  const extra=ledgerId==='savings'?getSavingsExtra():{gjj:0,ylj:0};
  const baseTotal=ledgerRecords.reduce((s,r)=>s+(+r.amount||0),0);
  const total=baseTotal+extra.gjj+extra.ylj;
  const personal=ledgerRecords.filter(r=>r.owner==='personal').reduce((s,r)=>s+(+r.amount||0),0);
  const family=ledgerRecords.filter(r=>r.owner==='family').reduce((s,r)=>s+(+r.amount||0),0);
  const now=new Date();
  return `
    <div class="view-head">
      <div class="greeting">${c.name}</div>
      <div class="view-title">${c.name}</div>
      <div class="view-sub">总额自动统计 · 不用再手动相加</div>
    </div>
    <div class="summary-card">
      <div class="summary-top"><span>${ledgerId==='savings'?'总存款':'累计花销'}</span><span class="summary-date">${now.getFullYear()}年${now.getMonth()+1}月 · ${ledgerRecords.length}笔</span></div>
      <div class="summary-amount">${fmt(total)}</div>
      <div class="summary-split">
        <button class="split-item" data-owner="personal"><span class="split-label"><i class="dot dot-personal"></i>个人</span><span class="split-value">${fmt(personal)}</span></button>
        <span class="split-divider"></span>
        <button class="split-item" data-owner="family"><span class="split-label"><i class="dot dot-family"></i>家庭</span><span class="split-value">${fmt(family)}</span></button>
      </div>
      ${ledgerId==='savings'?`<div class="summary-extra">
        <label class="extra-item"><span class="split-label">${CAT_ICON['公积金']||''} 公积金</span><input type="number" id="extraGjj" inputmode="decimal" step="0.01" min="0" value="${extra.gjj||''}" placeholder="0.00" title="点击填写，计入总存款"></label>
        <label class="extra-item"><span class="split-label">${CAT_ICON['养老金']||''} 养老金</span><input type="number" id="extraYlj" inputmode="decimal" step="0.01" min="0" value="${extra.ylj||''}" placeholder="0.00" title="点击填写，计入总存款"></label>
      </div>`:''}
    </div>
    ${ledgerId==='savings'?'<div id="monthlyPanel"></div>':''}
    <div id="ledgerInsights"></div>
    <div class="search-wrap">
      <svg viewBox="0 0 24 24" class="search-icon"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35"/></svg>
      <input type="search" id="searchInput" placeholder="${c.searchPh}" value="${esc(lstate.query)}" autocomplete="off">
      <button class="clear-search ${lstate.query?'show':''}" id="clearSearch">&times;</button>
    </div>
    <div class="filter-row">
      <button class="chip ${lstate.owner==='all'?'active':''}" data-owner="all">全部</button>
      <button class="chip ${lstate.owner==='personal'?'active':''}" data-owner="personal">个人</button>
      <button class="chip ${lstate.owner==='family'?'active':''}" data-owner="family">家庭</button>
      <span class="filter-sep"></span>
      <button class="chip chip-sort" id="sortBtn"><svg viewBox="0 0 24 24"><path d="M3 6h18M6 12h12m-9 6h6"/></svg><span id="sortLabel">${c.sorts[0][1]}</span></button>
      <button class="chip" id="catFilterBtn">${lstate.category==='all'?'类别':esc(lstate.category)} <svg viewBox="0 0 24 24" class="chev"><path d="M6 9l6 6 6-6"/></svg></button>
    </div>
    <div id="ledgerListWrap"></div>
    <button class="fab" id="ledgerFab"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
  `;
}
function renderLedgerParts(){
  renderInsights();
  renderLedgerList();
}
function renderInsights(){
  const box=$('ledgerInsights'); if(!box) return;
  if(ledgerId==='savings'){
    const soon=ledgerRecords.filter(r=>r.maturity&&daysLeft(r.maturity)!==null&&daysLeft(r.maturity)<=90).sort((a,b)=>daysLeft(a.maturity)-daysLeft(b.maturity));
    const due=soon.filter(r=>daysLeft(r.maturity)<0).length;
    const todayDue=soon.filter(r=>daysLeft(r.maturity)===0).length;
    box.innerHTML=`
      <div class="insight-card open ${todayDue?'has-today-due':''}">
        <button class="insight-head" data-toggle-card><span class="insight-title"><svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/></svg>到期提醒${todayDue?' · 今天到期 '+todayDue+' 笔':''}</span><span class="badge ${(due||todayDue)?'warn':''}">${soon.length}</span><svg viewBox="0 0 24 24" class="chev chev-toggle"><path d="M6 9l6 6 6-6"/></svg></button>
        <div class="insight-body">${soon.length?soon.map(r=>{
          const d=daysLeft(r.maturity);
          const tag=d===0?['今天到期','today']:d<0?['已到期','due']:d<=30?[d+'天','soon']:[d+'天','later'];
          return `<div class="year-row ${d===0?'today-due-row':''}"><span class="remind-tag ${d===0?'today':''}" style="width:56px;font-size:10px;padding:2px 5px;border-radius:6px;background:var(--brand-soft);color:var(--brand);flex-shrink:0">${tag[0]}</span><span class="year-label" style="width:auto;flex:1;text-align:left">${esc(r.category||'存款')}${r.platform?' · '+esc(r.platform):''}</span><span class="year-val">${fmt(r.amount)}</span></div>`;
        }).join(''):'<div class="insight-empty">90 天内没有到期的存款</div>'}</div>
      </div>`;
  } else {
    const map={};
    ledgerRecords.filter(r=>lstate.owner==='all'||r.owner===lstate.owner).forEach(r=>{
      const y=(r.date&&/^\d{4}-\d{2}/.test(r.date))?r.date.slice(0,7):'未标注';
      map[y]=(map[y]||0)+(+r.amount||0);
    });
    const entries=Object.entries(map).sort((a,b)=>a[0]==='未标注'?1:b[0]==='未标注'?-1:b[0]-a[0]);
    const cmap={};
    ledgerRecords.filter(r=>lstate.owner==='all'||r.owner===lstate.owner).forEach(r=>{ const k=r.category||'未分类'; cmap[k]=(cmap[k]||0)+(+r.amount||0); });
    const centries=Object.entries(cmap).sort((a,b)=>b[1]-a[1]);
    box.innerHTML=`
      <div class="insight-card open">
        <button class="insight-head" data-toggle-card><span class="insight-title"><svg viewBox="0 0 24 24"><path d="M4 19V9m5 10V5m5 14v-7m5 7V8"/></svg>按月花销</span><svg viewBox="0 0 24 24" class="chev chev-toggle"><path d="M6 9l6 6 6-6"/></svg></button>
        <div class="insight-body">${entries.length?barsHtml(entries):'<div class="insight-empty">暂无数据，记一笔后自动统计</div>'}</div>
      </div>
      <div class="insight-card open">
        <button class="insight-head" data-toggle-card><span class="insight-title"><svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9"/></svg>分类占比</span><span class="badge">${centries.length}</span><svg viewBox="0 0 24 24" class="chev chev-toggle"><path d="M6 9l6 6 6-6"/></svg></button>
        <div class="insight-body">${centries.length?centries.slice(0,8).map(([k,v])=>`<div class="year-row"><span class="year-label" style="width:52px">${esc(k)}</span><span class="year-track"><span class="year-fill" style="width:${(v/(centries.reduce((s,e)=>s+e[1],0)||1)*100).toFixed(1)}%"></span></span><span class="year-val">${fmt(v)}</span></div>`).join(''):'<div class="insight-empty">还没有花销数据</div>'}</div>
      </div>`;
  }
  box.querySelectorAll('[data-toggle-card]').forEach(b=>b.addEventListener('click',()=>b.closest('.insight-card').classList.toggle('open')));
}
function barsHtml(entries){
  const max=Math.max(...entries.map(e=>e[1]),1);
  return entries.map(([y,v])=>`<div class="year-row"><span class="year-label">${esc(y)}</span><span class="year-track"><span class="year-fill" style="width:${(v/max*100).toFixed(1)}%"></span></span><span class="year-val">${fmt(v)}</span></div>`).join('');
}
function getFiltered(){
  let list=ledgerRecords.filter(r=>stateOwnerOk(r)&&stateCatOk(r)&&queryOk(r));
  list.sort((a,b)=>{
    if(lstate.sort==='amount') return (+b.amount||0)-(+a.amount||0);
    if(lstate.sort==='maturity') return (a.maturity||'9999').localeCompare(b.maturity||'9999');
    if(lstate.sort==='start') return (b.start||'').localeCompare(a.start||'');
    if(lstate.sort==='date') return (b.date||'').localeCompare(a.date||'');
    if(lstate.sort==='created') return (b.created||0)-(a.created||0);
    return 0;
  });
  return list;
}
function renderLedgerList(){
  const box=$('ledgerListWrap'); if(!box) return;
  const list=getFiltered();
  const sum=list.reduce((s,r)=>s+(+r.amount||0),0);
  let html=`<div class="list-meta">共 ${list.length} 笔 · 合计 ${fmt(sum)}</div>`;
  if(ledgerRecords.length===0){
    html+=`<div class="empty-state"><svg viewBox="0 0 24 24"><path d="M4 7h16v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7zM4 7l2-3h12l2 3M9 11v6m6-6v6"/></svg><p>还没有记录</p><button class="text-btn" data-emptyadd>添加第一笔</button></div>`;
  } else if(list.length===0){
    html+=`<div class="empty-state"><p>没有符合条件的记录</p></div>`;
  } else {
    html+=`<div class="record-list">${list.map(r=>{
      let dateHtml='';
      if(ledgerId==='savings'){
        if(r.maturity){ const d=daysLeft(r.maturity); const cls=d===0?'today':d<0?'due':d<=30?'soon':''; dateHtml=`<span class="rec-date ${cls}">${d===0?'今天到期':('到期 '+r.maturity.slice(2))}</span>`; }
        else if(r.start){ dateHtml=`<span class="rec-date">${r.start.slice(2)} 存入</span>`; }
      } else if(r.date){ dateHtml=`<span class="rec-date">${r.date.slice(2)}</span>`; }
      const sub=ledgerId==='savings' ? [r.category,r.platform,r.quantity].filter(Boolean).join(' · ')||'未填类别' : [r.merchant,r.payMethod].filter(Boolean).join(' · ')||'未填详情';
      const note=r.note?`<div class="rec-sub">${esc(r.note)}</div>`:'';
      const title=r.category||(ledgerId==='savings'?'存款':'花销');
      return `<div class="record" data-owner="${r.owner}" data-id="${r.id}"><span class="rec-icon">${CAT_ICON[r.category]||defaultIcon()}</span><span class="rec-main"><span class="rec-title">${esc(title)}<span class="owner-tag ${r.owner}">${r.owner==='personal'?'个人':'家庭'}</span></span><span class="rec-sub">${esc(sub)}</span>${note}</span><span class="rec-right"><span class="rec-amt">${fmt(r.amount)}</span>${dateHtml}</span></div>`;
    }).join('')}</div>`;
  }
  box.innerHTML=html;
  const ea=box.querySelector('[data-emptyadd]'); if(ea) ea.addEventListener('click',()=>openForm());
  box.querySelectorAll('.record').forEach(el=>el.addEventListener('click',()=>openForm(el.dataset.id)));
}
function bindLedger(){
  renderLedgerParts();
  if(ledgerId==='savings'){
    ['extraGjj','extraYlj'].forEach(id=>{
      const el=$(id); if(!el) return;
      el.addEventListener('change',()=>{
        const v=parseFloat(el.value)||0;
        const cur=getSavingsExtra();
        setSavingsExtra({gjj:id==='extraGjj'?v:cur.gjj, ylj:id==='extraYlj'?v:cur.ylj});
        render();
      });
    });
  }
  if(ledgerId==='savings' && window.MonthlyModule && $('monthlyPanel')) window.MonthlyModule.renderInto($('monthlyPanel'));
  $('searchInput').addEventListener('input',e=>{ lstate.query=e.target.value.trim(); $('clearSearch').classList.toggle('show',!!lstate.query); renderLedgerList(); });
  $('clearSearch').addEventListener('click',()=>{ $('searchInput').value=''; lstate.query=''; $('clearSearch').classList.remove('show'); renderLedgerList(); });
  document.querySelectorAll('#stageContent .chip[data-owner]').forEach(c=>c.addEventListener('click',()=>{
    lstate.owner=c.dataset.owner;
    document.querySelectorAll('#stageContent .chip[data-owner]').forEach(x=>x.classList.toggle('active',x===c));
    renderInsights(); renderLedgerList();
  }));
  document.querySelectorAll('#stageContent .split-item').forEach(b=>b.addEventListener('click',()=>{
    const chip=document.querySelector(`#stageContent .chip[data-owner="${b.dataset.owner}"]`); if(chip) chip.click();
  }));
  const sorts=cfg().sorts;
  $('sortBtn').addEventListener('click',()=>{ sortIdx=(sortIdx+1)%sorts.length; lstate.sort=sorts[sortIdx][0]; $('sortLabel').textContent=sorts[sortIdx][1]; renderLedgerList(); });
  $('catFilterBtn').addEventListener('click',()=>{
    $('catGrid').innerHTML=['all',...getCats()].map(c=>`<button data-cat="${c}" class="${lstate.category===c?'active':''}">${c==='all'?'全部类别':esc(c)}</button>`).join('')+'<button data-cat="__manage__" class="cat-manage">⚙️ 管理类别</button>';
    $('catGrid').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
      if(b.dataset.cat==='__manage__'){ openCatManager(); return; }
      lstate.category=b.dataset.cat; $('catOverlay').hidden=true;
      $('catFilterBtn').innerHTML=(lstate.category==='all'?'类别':esc(lstate.category))+' <svg viewBox="0 0 24 24" class="chev"><path d="M6 9l6 6 6-6"/></svg>';
      renderLedgerList();
    }));
    $('catOverlay').hidden=false;
  });
  $('ledgerFab').addEventListener('click',()=>openForm());
}

/* ==================== 记录表单 ==================== */
function buildDynamicFields(){
  $('dynamicFields').innerHTML=cfg().fields.map(f=>{
    if(f.type==='select') return `<div class="field"><label for="${f.id}">${esc(f.label)}</label><select id="${f.id}"><option value="">请选择</option>${f.options.map(o=>`<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select></div>`;
    if(f.type==='date') return `<div class="field"><label for="${f.id}">${esc(f.label)}</label><input type="text" id="${f.id}" class="date-wheel-trigger" readonly placeholder="点击选择年月日"><input type="hidden" id="${f.id}_val"></div>`;
    return `<div class="field"><label for="${f.id}">${esc(f.label)}</label><input type="${f.type}" id="${f.id}" ${f.ph?`placeholder="${esc(f.ph)}"`:''}></div>`;
  }).join('');
}
/* ---------- 年月日滚轮选择器（通用：支持 ymd 年月日 / ym 年月） ---------- */
let wheelCtx=null;
/* mode:'ymd' 年月日；'ym' 仅年月。fieldId 触发框，配套隐藏域 fieldId_val */
function openDateWheel(fieldId, mode){
  const trig=$(fieldId), val=$(fieldId+'_val');
  if(!trig||!val) return;
  wheelCtx={fieldId, mode:mode==='ym'?'ym':'ymd', val:val.value||''};
  const parts=wheelCtx.val.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  const now=new Date();
  wheelCtx.y=parts?+parts[1]:now.getFullYear();
  wheelCtx.m=parts?+parts[2]:now.getMonth()+1;
  wheelCtx.d=parts&&parts[3]?+parts[3]:now.getDate();
  renderWheel();
  $('dateWheelOverlay').hidden=false;
}
window.openDateWheel=openDateWheel; /* 供 body/habit/wish 等模块调用 */
function renderWheel(){
  const yNow=new Date().getFullYear();
  const years=Array.from({length:41},(_,i)=>yNow-30+i);
  const months=Array.from({length:12},(_,i)=>i+1);
  const dim=new Date(wheelCtx.y,wheelCtx.m,0).getDate();
  if(wheelCtx.d>dim) wheelCtx.d=dim;
  const days=Array.from({length:dim},(_,i)=>i+1);
  const col=(name,list,cur,suffix)=>`<div class="dw-col" data-col="${name}">
    ${list.map(v=>`<div class="dw-item ${v===cur?'active':''}" data-val="${v}">${String(v).padStart(2,'0')}${suffix||''}</div>`).join('')}
  </div>`;
  const ymCols=col('y',years,wheelCtx.y,'年')+col('m',months,wheelCtx.m,'月');
  $('dateWheelBody').innerHTML = wheelCtx.mode==='ym' ? ymCols : ymCols+col('d',days,wheelCtx.d,'日');
  $('dateWheelBody').querySelectorAll('.dw-item').forEach(it=>it.addEventListener('click',()=>{
    const c=it.closest('.dw-col').dataset.col, v=+it.dataset.val;
    wheelCtx[c]=v;
    if(c==='y'||c==='m'){ const dim2=new Date(wheelCtx.y,wheelCtx.m,0).getDate(); if(wheelCtx.d>dim2) wheelCtx.d=dim2; }
    renderWheel(); scrollWheelActive();
  }));
  setTimeout(scrollWheelActive,0);
}
function scrollWheelActive(){
  $('dateWheelBody')?.querySelectorAll('.dw-col').forEach(col=>{
    const act=col.querySelector('.dw-item.active');
    if(act) col.scrollTop=act.offsetTop-col.offsetTop-act.clientHeight;
  });
}
function confirmWheel(){
  if(!wheelCtx) return;
  let s=wheelCtx.y+'-'+String(wheelCtx.m).padStart(2,'0');
  if(wheelCtx.mode!=='ym') s+='-'+String(wheelCtx.d).padStart(2,'0');
  const fid=wheelCtx.fieldId, mode=wheelCtx.mode;
  $(fid).value=s; $(fid+'_val').value=s;
  $('dateWheelOverlay').hidden=true;
  /* 通知订阅方（如体重月历的年月选择），表单类字段不受影响 */
  try{ document.dispatchEvent(new CustomEvent('wbwheelchange',{detail:{fieldId:fid,mode,value:s}})); }catch(e){}
}
function clearWheel(){
  if(!wheelCtx) return;
  $(wheelCtx.fieldId).value=''; $(wheelCtx.fieldId+'_val').value='';
  $('dateWheelOverlay').hidden=true;
}
/* 黄金模式：选中「实体黄金」时，金额=克数×金价自动计算 */
function isGoldMode(){ return view==='savings' && $('fCategory').value==='实体黄金'; }
function parseGrams(v){ return parseFloat(String(v==null?'':v).replace(/[^\d.]/g,''))||0; }
function recalcGoldAmount(){
  if(!isGoldMode()) return;
  const g=parseGrams($('quantity')?$('quantity').value:'');
  const p=parseFloat($('fGoldPrice').value)||0;
  $('fAmount').value=(g>0&&p>0)?(g*p).toFixed(2):'';
}
function syncGoldMode(r){
  const gold=isGoldMode();
  $('goldPriceField').hidden=!gold;
  if(gold){
    $('fGoldPrice').value=(r&&r.goldPrice>0)?r.goldPrice:getGoldPrice();
    $('fAmountLabel').textContent='金额（自动）';
    $('fAmountUnit').textContent='元 · 克数×金价';
    $('goldAutoHint').hidden=false;
    $('fAmount').readOnly=true;
    $('fAmount').placeholder='自动计算';
    if($('quantity')) $('quantity').placeholder='如 140.09（填数字即可）';
    recalcGoldAmount();
  }else{
    $('fAmountLabel').textContent='金额';
    $('fAmountUnit').textContent='元';
    $('goldAutoHint').hidden=true;
    $('fAmount').readOnly=false;
    $('fAmount').placeholder='0.00';
  }
}
function openForm(id){
  editingId=id||null;
  const r=id?ledgerRecords.find(x=>x.id===id):null;
  const c=cfg();
  $('formTitle').textContent=r?'编辑'+c.name.slice(0,2):c.addLabel;
  $('fId').value=r?r.id:'';
  setOwner(r?r.owner:'personal');
  $('fCategory').innerHTML='<option value="">请选择</option>'+getCats().map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
  $('fCategoryLabel').textContent=c.catLabel;
  $('fCategory').value=r?r.category:'';
  $('fAmount').value=r?r.amount:'';
  $('fNote').value=r?r.note:'';
  $('fNote').placeholder=c.notePh;
  buildDynamicFields();
  c.fields.forEach(f=>{
    const v=r?(r[f.id]||''):'';
    if(f.type==='date'){ $(f.id).value=v; $(f.id+'_val').value=v; }
    else $(f.id).value=v;
  });
  // 黄金模式：联动类别、克数、金价输入
  $('fGoldPrice').value=getGoldPrice();
  $('fCategory').onchange=()=>syncGoldMode(r);
  $('fGoldPrice').oninput=recalcGoldAmount;
  if($('quantity')) $('quantity').oninput=recalcGoldAmount;
  syncGoldMode(r);
  $('deleteBtn').hidden=!r;
  // 语音识别自动填充：仅花销台账显示，并重置上次识别状态
  if(window.SpeechModule) window.SpeechModule.prepare(ledgerId==='expense');
  $('formOverlay').hidden=false;
  setTimeout(()=>{ (isGoldMode()&&$('quantity')?$('quantity'):$('fAmount')).focus(); },120);
}
function closeForm(){ $('formOverlay').hidden=true; }
function setOwner(v){ $('fOwner').value=v; document.querySelectorAll('#fOwnerSeg .seg').forEach(b=>b.classList.toggle('active',b.dataset.value===v)); }

$('recordForm').addEventListener('submit',e=>{
  e.preventDefault();
  const data={owner:$('fOwner').value,category:$('fCategory').value,amount:parseFloat($('fAmount').value),note:$('fNote').value.trim()};
  cfg().fields.forEach(f=>{ data[f.id]=(f.type==='date'?$(f.id+'_val').value:$(f.id).value).trim(); });
  if(isGoldMode()){
    const g=parseGrams(data.quantity), p=parseFloat($('fGoldPrice').value)||0;
    if(!(g>0)){ toast('请输入黄金克数'); return; }
    if(!(p>0)){ toast('请输入金价'); return; }
    data.amount=+(g*p).toFixed(2);
    data.quantity=g+'克';
    data.goldPrice=p;
    setGoldPrice(p);
  }else{ delete data.goldPrice; }
  if(!(data.amount>0)){ toast('请输入有效金额'); return; }
  if(editingId){ const i=ledgerRecords.findIndex(x=>x.id===editingId); ledgerRecords[i]={...ledgerRecords[i],...data}; toast('已更新'); }
  else { ledgerRecords.push({id:uid(),created:Date.now(),...data}); toast('已记录'); }
  saveLedger(); closeForm(); render();
});
$('deleteBtn').addEventListener('click',()=>{
  if(!editingId) return;
  if(!confirm('确定删除这笔记录？此操作不可撤销。')) return;
  ledgerRecords=ledgerRecords.filter(x=>x.id!==editingId);
  saveLedger(); closeForm(); render(); toast('已删除');
});
$('formClose').addEventListener('click',closeForm);
$('cancelBtn').addEventListener('click',closeForm);
$('formOverlay').addEventListener('click',e=>{ if(e.target===$('formOverlay')) closeForm(); });
document.querySelectorAll('#fOwnerSeg .seg').forEach(b=>b.addEventListener('click',()=>setOwner(b.dataset.value)));

/* ==================== 设置 / 导入导出 ==================== */
$('railSetting').addEventListener('click',()=>{ $('setGoldPrice').value=getGoldPrice(); $('settingsOverlay').hidden=false; });
$('setGoldPriceSave').addEventListener('click',()=>{
  const v=parseFloat($('setGoldPrice').value);
  if(!(v>0)){ toast('请输入有效金价'); return; }
  setGoldPrice(v); toast('金价已保存：¥'+v+'/克');
});
$('settingsClose').addEventListener('click',()=>$('settingsOverlay').hidden=true);
$('settingsOverlay').addEventListener('click',e=>{ if(e.target===$('settingsOverlay')) $('settingsOverlay').hidden=true; });
$('catClose').addEventListener('click',()=>$('catOverlay').hidden=true);
$('catOverlay').addEventListener('click',e=>{ if(e.target===$('catOverlay')) $('catOverlay').hidden=true; });
$('bodyFormClose').addEventListener('click',()=>{ $('bodyFormOverlay').hidden=true; });
$('bodyFormOverlay').addEventListener('click',e=>{ if(e.target===$('bodyFormOverlay')) $('bodyFormOverlay').hidden=true; });
$('railBrand').addEventListener('click',()=>go('home'));

$('setExportAll').addEventListener('click',()=>{ $('settingsOverlay').hidden=true; exportAll(); });
$('setImportAll').addEventListener('click',()=>{ $('settingsOverlay').hidden=true; $('fileInput').click(); });
$('setCheckUpdate').addEventListener('click',async()=>{
  const btn=$('setCheckUpdate');
  const span=btn.querySelector('span');
  if(!('serviceWorker' in navigator)){ toast('当前浏览器不支持自动更新'); return; }
  span.textContent='🔍 正在检查更新…'; btn.disabled=true;
  try{
    const reg=window.__swReg || await navigator.serviceWorker.getRegistration();
    if(reg) await reg.update();
    // 清除所有旧缓存，确保下次加载拿到最新文件
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.indexOf('savings-workbench')!==0).map(k=>caches.delete(k)));
    toast('已检查更新，正在重新加载…');
    $('settingsOverlay').hidden=true;
    setTimeout(()=>location.reload(true),600);
  }catch(e){
    span.textContent='检查更新 / 立即刷新到最新版'; btn.disabled=false;
    toast('检查失败，请检查网络后重试');
  }
});
$('setClearCur').addEventListener('click',()=>{
  $('settingsOverlay').hidden=true;
  if(view==='savings'||view==='expense'){
    if(!confirm('确定清空「'+cfg().name+'」全部数据？建议先导出备份。')) return;
    ledgerRecords=[]; saveLedger();
    if(view==='savings'&&window.MonthlyModule) window.MonthlyModule.clearAll();
    render(); toast('已清空');
  } else if(view==='fitness' && window.BodyModule){ window.BodyModule.clearAll(); }
  else if(view==='habit' && window.HabitModule){ window.HabitModule.clearAll(); }
  else if(view==='plan'){
    if(planTab==='wish' && window.WishModule) window.WishModule.clearAll();
    else if(window.TodoModule) window.TodoModule.clearAll();
  }
  else if(view==='countdown' && window.CountdownModule){ window.CountdownModule.clearAll(); }
  else if(view==='murmur' && window.MurmurModule){ window.MurmurModule.clearAll(); }
  else if(view==='onlinebook' && window.OnlineBookModule){ window.OnlineBookModule.clearAll(); }
  else if(view==='wardrobe' && window.WardrobeModule){ window.WardrobeModule.clearAll(); }
  else toast('总览页无需清空');
});

function exportAll(){
  const wb=XLSX.utils.book_new();
  const add=(name,rows,widths)=>{ const ws=XLSX.utils.aoa_to_sheet(rows); ws['!cols']=(widths||[]).map(w=>({wch:w})); XLSX.utils.book_append_sheet(wb,ws,name); };
  // 存款
  const sav=loadDataByKey('savings_workbench_v1'); const sc=LEDGERS.savings;
  add('存款台账',[sc.cols].concat(sav.map(r=>[r.owner==='personal'?'个人':'家庭',r.category||'',+r.amount||0,r.platform||'',r.quantity||'',r.start||'',r.maturity||'',r.note||'',r.goldPrice||''])),sc.widths);
  // 花销
  const exp=loadDataByKey('expense_workbench_v1'); const ec=LEDGERS.expense;
  add('花销台账',[ec.cols].concat(exp.map(r=>[r.owner==='personal'?'个人':'家庭',r.category||'',+r.amount||0,r.merchant||'',r.payMethod||'',r.date||'',r.note||''])),ec.widths);
  // 身材
  if(window.BodyModule) window.BodyModule.exportRows().forEach(arr=>add(arr[0],[arr[1]].concat(arr[2]),arr[3]));
  // 每月实存
  if(window.MonthlyModule) window.MonthlyModule.exportRows().forEach(arr=>add(arr[0],[arr[1]].concat(arr[2]),arr[3]));
  // 习惯 / 待办
  if(window.HabitModule) window.HabitModule.exportRows().forEach(arr=>add(arr[0],[arr[1]].concat(arr[2]),arr[3]));
  if(window.TodoModule) window.TodoModule.exportRows().forEach(arr=>add(arr[0],[arr[1]].concat(arr[2]),arr[3]));
  // 愿望清单
  if(window.WishModule) window.WishModule.exportRows().forEach(arr=>add(arr[0],[arr[1]].concat(arr[2]),arr[3]));
  // 倒计时
  if(window.CountdownModule) window.CountdownModule.exportRows().forEach(arr=>add(arr[0],[arr[1]].concat(arr[2]),arr[3]));
  // 自言自语
  if(window.MurmurModule) window.MurmurModule.exportRows().forEach(arr=>add(arr[0],[arr[1]].concat(arr[2]),arr[3]));
  // 在线读书台（书架/进度/书签）
  if(window.OnlineBookModule) window.OnlineBookModule.exportRows().forEach(arr=>add(arr[0],[arr[1]].concat(arr[2]),arr[3]));
  // 衣橱（单品/搭配/日记/图片分片）
  if(window.WardrobeModule) window.WardrobeModule.exportRows().forEach(arr=>add(arr[0],[arr[1]].concat(arr[2]),arr[3]));
  XLSX.writeFile(wb,'我的工作台_'+todayStr()+'.xlsx');
  toast('已导出 '+wb.SheetNames.length+' 张表');
}

$('fileInput').addEventListener('change',e=>{
  const file=e.target.files[0]; if(!file) return;
  const reader=new FileReader();
  reader.onload=ev=>{
    try{
      const wb=XLSX.read(ev.target.result,{type:'array'});
      const getRows=name=>wb.Sheets[name]?XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!=='')):[];
      const S=(r,i)=>String(r[i]==null?'':r[i]).trim();
      const mode=confirm('导入将按工作表覆盖对应台账的数据。\n\n点【确定】继续，点【取消】放弃。');
      if(!mode){ e.target.value=''; return; }
      // 存款
      const sav=getRows('存款台账').map((r,i)=>({id:uid(),created:Date.now()+i,owner:/家/.test(S(r,0))?'family':'personal',category:S(r,1),amount:parseFloat(S(r,2))||0,platform:S(r,3),quantity:S(r,4),start:normDate(S(r,5)),maturity:normDate(S(r,6)),note:S(r,7),goldPrice:parseFloat(S(r,8))||0})).filter(r=>r.amount>0);
      if(wb.Sheets['存款台账']) localStorage.setItem('savings_workbench_v1',JSON.stringify(sav));
      // 花销
      const exp=getRows('花销台账').map((r,i)=>({id:uid(),created:Date.now()+i,owner:/家/.test(S(r,0))?'family':'personal',category:S(r,1),amount:parseFloat(S(r,2))||0,merchant:S(r,3),payMethod:S(r,4),date:normDate(S(r,5)),note:S(r,6)})).filter(r=>r.amount>0);
      if(wb.Sheets['花销台账']) localStorage.setItem('expense_workbench_v1',JSON.stringify(exp));
      // 身材（仅覆盖文件中实际存在的 sheet，避免误清空其他模块）
      if(window.BodyModule){
        const cur=window.BodyModule.getData();
        const patch={};
        if(wb.Sheets['体重打卡']) patch.weights=getRows('体重打卡').map(r=>({id:uid(),date:normDate(S(r,0)),morning:S(r,1),evening:S(r,2),period:/是/.test(S(r,3))})).filter(r=>r.date);
        if(wb.Sheets['运动台账']) patch.exercise=getRows('运动台账').map(r=>({id:uid(),date:normDate(S(r,0)),item:S(r,1),duration:S(r,2),kcal:S(r,3),done:/已完成/.test(S(r,4))})).filter(r=>r.date);
        if(wb.Sheets['身体围度']) patch.measure=getRows('身体围度').map(r=>{ const o={id:uid(),month:S(r,0)}; ['waist','thigh','calf','hip','chest','upperArm','foreArm','head'].forEach((k,i)=>o[k]=S(r,i+1)); return o; }).filter(r=>r.month);
        if(wb.Sheets['经期记录']) patch.periodStarts=getRows('经期记录').map(r=>normDate(S(r,0))).filter(Boolean);
        if(Object.keys(patch).length) window.BodyModule.setData(Object.assign({},cur,patch));
      }
      // 每月实存
      if(window.MonthlyModule) window.MonthlyModule.importFromRows(wb);
      // 习惯 / 待办
      if(window.HabitModule && wb.Sheets['习惯打卡']) window.HabitModule.importFromRows(wb);
      if(window.TodoModule && wb.Sheets['待办']) window.TodoModule.importFromRows(wb);
      // 愿望清单
      if(window.WishModule) window.WishModule.importFromRows(wb);
      // 倒计时
      if(window.CountdownModule) window.CountdownModule.importFromRows(wb);
      // 自言自语
      if(window.MurmurModule) window.MurmurModule.importFromRows(wb);
      // 在线读书台
      if(window.OnlineBookModule) window.OnlineBookModule.importFromRows(wb);
      // 衣橱
      if(window.WardrobeModule) window.WardrobeModule.importFromRows(wb);
      ledgerRecords=loadLedger();
      $('settingsOverlay').hidden=true;
      render(); toast('导入完成');
    }catch(err){ toast('导入失败：'+err.message); }
    e.target.value='';
  };
  reader.readAsArrayBuffer(file);
});
function normDate(v){
  if(!v) return '';
  if(/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0,10);
  const d=new Date(v);
  if(!isNaN(d)) return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  return '';
}
/* ==================== PWA & 启动 ==================== */
// 一次性清理旧打卡数据（已由「习惯打卡/待办」取代）
try{ localStorage.removeItem('checkin_workbench_v1'); localStorage.removeItem('ck_migrated_v1'); }catch(e){}
// 记录是否由新 SW 接管导致刷新，避免死循环
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
      window.__swReg=reg;
      // 打开时主动检查一次更新（主屏幕 PWA 不会自动频繁检查）
      reg.update().catch(()=>{});
      // 新版本下载完成后，让等待中的 SW 立即激活
      reg.addEventListener('updatefound',()=>{
        const nw=reg.installing;
        if(!nw) return;
        nw.addEventListener('statechange',()=>{
          if(nw.state==='installed' && navigator.serviceWorker.controller){
            nw.postMessage({type:'SKIP_WAITING'});
          }
        });
      });
    }).catch(()=>{});
    // 新 SW 接管页面后自动刷新一次，加载最新代码
    let reloaded=false;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(reloaded) return;
      reloaded=true;
      if(!sessionStorage.getItem('swJustReloaded')){
        sessionStorage.setItem('swJustReloaded','1');
        setTimeout(()=>location.reload(),300);
      }
    });
    // 本次若是刷新而来，清除标记（下次更新仍可刷新）
    setTimeout(()=>sessionStorage.removeItem('swJustReloaded'),5000);
  });
}
buildNav();
render();
