/* ==================== 每月实存：多 Tab（每月实存 / 税前税后工资） · 年度统计 · 总额统计 ==================== */
(function(){
const KEY='monthly_savings_v1';
const TAB_KEY='monthly_tab_v1';
let DATA=load();
let ui={ year:null, salaryYear:null, tab:loadTab() };
let container=null;

/* ---------- 工具 ---------- */
function thisYear(){ return String(new Date().getFullYear()); }
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function fmt(n){ return '¥'+Number(n||0).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function $(id){ return document.getElementById(id); }
function loadTab(){ try{ const t=localStorage.getItem(TAB_KEY); return t==='salary'?'salary':'savings'; }catch(e){ return 'savings'; } }
function setTab(t){ ui.tab=t; try{ localStorage.setItem(TAB_KEY,t); }catch(e){} }

/* ---------- 数据 ---------- */
function seed(){ return {rows:[],salary:[]}; }
function load(){
  try{
    const d=JSON.parse(localStorage.getItem(KEY));
    if(d&&Array.isArray(d.rows)){ d.salary=Array.isArray(d.salary)?d.salary:[]; return d; }
  }catch(e){}
  const s=seed(); localStorage.setItem(KEY,JSON.stringify(s)); return s;
}
function save(){ localStorage.setItem(KEY,JSON.stringify(DATA)); }
function years(){ return Array.from(new Set(DATA.rows.map(r=>r.year))).sort((a,b)=>b.localeCompare(a)); }
function yearTotal(y){ return DATA.rows.filter(r=>r.year===y).reduce((s,r)=>s+(+r.amount||0),0); }
function grandTotal(){ return DATA.rows.reduce((s,r)=>s+(+r.amount||0),0); }
function monthLabel(m){ return Number(m)===0?'全年':Number(m)+'月'; }
/* 工资 */
function salYears(){ return Array.from(new Set(DATA.salary.map(r=>r.year))).sort((a,b)=>b.localeCompare(a)); }
function salYearTot(y){ return DATA.salary.filter(r=>r.year===y).reduce((a,r)=>({gross:a.gross+(+r.gross||0),net:a.net+(+r.net||0)}),{gross:0,net:0}); }
function salGrandTot(){ return DATA.salary.reduce((a,r)=>({gross:a.gross+(+r.gross||0),net:a.net+(+r.net||0)}),{gross:0,net:0}); }
function deduct(r){ return (+r.gross||0)-(+r.net||0); }

/* ---------- 渲染 ---------- */
function renderInto(c){ container=c; if(!ui.year) ui.year=years()[0]||thisYear(); if(!ui.salaryYear) ui.salaryYear=salYears()[0]||thisYear(); render(); }
function render(){
  if(!container) return;
  const tabsHtml=`
    <div class="msp-tabs">
      <button class="msp-tab ${ui.tab==='savings'?'active':''}" data-msp-tab="savings">💰 每月实存</button>
      <button class="msp-tab ${ui.tab==='salary'?'active':''}" data-msp-tab="salary">🧾 税前税后工资</button>
    </div>`;
  container.innerHTML=`<div class="msp-card">${tabsHtml}${ui.tab==='salary'?salaryHtml():savingsHtml()}</div>`;
  bind();
}

/* ===== Tab 1：每月实存 ===== */
function savingsHtml(){
  const ys=years();
  if(!ys.includes(ui.year)) ui.year=ys[0]||thisYear();
  const total=grandTotal();
  const max=Math.max.apply(null,ys.map(yearTotal).concat([1]));
  const rows=DATA.rows.filter(r=>r.year===ui.year).sort((a,b)=>a.month-b.month);
  const yTotal=yearTotal(ui.year);
  const activeMonths=DATA.rows.filter(r=>r.year===ui.year&&r.month>0).length;
  return `
      <div class="msp-head">
        <span class="msp-title"><span class="msp-emoji">🌱</span> 每月实存</span>
        <span class="msp-head-note">按年/月记录实际存下的钱</span>
      </div>
      <div class="msp-hero">
        <div class="msp-hero-label">累计实存总额</div>
        <div class="msp-hero-amount">${fmt(total)}</div>
        <div class="msp-hero-sub">${ys.length} 个年份 · ${DATA.rows.length} 条记录</div>
      </div>
      <div class="msp-sec-title"><span>每年统计</span></div>
      <div class="msp-years-sum">
        ${ys.map(y=>`
          <button class="msp-year-row ${y===ui.year?'active':''}" data-msp-year="${y}">
            <span class="msp-year-name">${y}</span>
            <span class="msp-year-track"><span class="msp-year-fill" style="width:${(yearTotal(y)/max*100).toFixed(1)}%"></span></span>
            <span class="msp-year-val">${fmt(yearTotal(y))}</span>
          </button>`).join('')}
      </div>
      <div class="msp-month-head">
        <div class="msp-month-title">${ui.year} 年明细 <em>${activeMonths} 个月 · 合计 ${fmt(yTotal)}</em></div>
        <button class="msp-add" id="msAddBtn" data-msp-year="${ui.year}">＋ 记一个月</button>
      </div>
      <div class="msp-month-list">
        ${rows.length?rows.map(r=>`
          <div class="msp-month-row">
            <span class="msp-month-tag ${r.month===0?'full':''}">${monthLabel(r.month)}</span>
            <span class="msp-month-main">
              <b>${fmt(r.amount)}</b>
              ${r.note?`<em>${esc(r.note)}</em>`:''}
            </span>
            <button class="msp-row-edit" data-msp-edit="${r.id}" aria-label="编辑"><svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>
            <button class="msp-row-del" data-msp-del="${r.id}" aria-label="删除"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          </div>`).join('')
        :'<div class="msp-empty">这一年还没有记录，点「记一个月」添加</div>'}
      </div>`;
}

/* ===== Tab 2：税前税后工资 ===== */
function salaryHtml(){
  const ys=salYears();
  if(!ys.includes(ui.salaryYear)) ui.salaryYear=ys[0]||thisYear();
  const tot=salGrandTot();
  const max=Math.max.apply(null,ys.map(y=>salYearTot(y).net).concat([1]));
  const rows=DATA.salary.filter(r=>r.year===ui.salaryYear).sort((a,b)=>a.month-b.month);
  const yTot=salYearTot(ui.salaryYear);
  const activeMonths=DATA.salary.filter(r=>r.year===ui.salaryYear&&r.month>0).length;
  return `
      <div class="msp-head">
        <span class="msp-title"><span class="msp-emoji">🧾</span> 税前税后工资</span>
        <span class="msp-head-note">按年/月记录工资与到手</span>
      </div>
      <div class="msp-hero">
        <div class="msp-hero-label">累计到手工资（税后）</div>
        <div class="msp-hero-amount">${fmt(tot.net)}</div>
        <div class="msp-hero-sub">税前 ${fmt(tot.gross)} · 扣除 ${fmt(tot.gross-tot.net)}</div>
      </div>
      <div class="msp-sec-title"><span>每年统计</span><em>按税后到手</em></div>
      <div class="msp-years-sum">
        ${ys.map(y=>{ const t=salYearTot(y); return `
          <button class="msp-year-row ${y===ui.salaryYear?'active':''}" data-msy-year="${y}">
            <span class="msp-year-name">${y}</span>
            <span class="msp-year-track"><span class="msp-year-fill" style="width:${(t.net/max*100).toFixed(1)}%"></span></span>
            <span class="msp-sal-year-val"><b>${fmt(t.net)}</b><em>税前 ${fmt(t.gross)}</em></span>
          </button>`;}).join('')}
      </div>
      <div class="msp-month-head">
        <div class="msp-month-title msp-sal-title">${ui.salaryYear} 年明细 <em>${activeMonths} 个月 · 到手 ${fmt(yTot.net)}</em></div>
        <button class="msp-add" id="msSalAddBtn">＋ 记一个月</button>
      </div>
      <div class="msp-month-list">
        ${rows.length?rows.map(r=>`
          <div class="msp-month-row msp-sal-row">
            <span class="msp-month-tag ${r.month===0?'full':''}">${monthLabel(r.month)}</span>
            <span class="msp-month-main">
              <b>到手 ${fmt(r.net)}</b>
              <em>税前 ${fmt(r.gross)} · 扣除 ${fmt(deduct(r))}</em>
              ${r.note?`<span class="msp-sal-note">${esc(r.note)}</span>`:''}
            </span>
            <button class="msp-row-edit" data-msy-edit="${r.id}" aria-label="编辑"><svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>
            <button class="msp-row-del" data-msy-del="${r.id}" aria-label="删除"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          </div>`).join('')
        :'<div class="msp-empty">这一年还没有工资记录，点「记一个月」添加</div>'}
      </div>`;
}

function bind(){
  const q=s=>container.querySelector(s);
  container.querySelectorAll('[data-msp-tab]').forEach(b=>b.addEventListener('click',()=>{ setTab(b.dataset.mspTab); render(); }));
  if(ui.tab==='savings'){
    container.querySelectorAll('[data-msp-year]').forEach(b=>b.addEventListener('click',()=>{ ui.year=b.dataset.mspYear; render(); }));
    q('#msAddBtn')?.addEventListener('click',()=>openForm(ui.year));
    container.querySelectorAll('[data-msp-edit]').forEach(b=>b.addEventListener('click',()=>{
      const r=DATA.rows.find(x=>x.id===b.dataset.mspEdit); if(r) openForm(r.year,r.id);
    }));
    container.querySelectorAll('[data-msp-del]').forEach(b=>b.addEventListener('click',()=>{
      if(!confirm('删除这条记录？')) return;
      DATA.rows=DATA.rows.filter(x=>x.id!==b.dataset.mspDel); save(); render(); toast('已删除');
    }));
  }else{
    container.querySelectorAll('[data-msy-year]').forEach(b=>b.addEventListener('click',()=>{ ui.salaryYear=b.dataset.msyYear; render(); }));
    q('#msSalAddBtn')?.addEventListener('click',()=>openSalForm(ui.salaryYear));
    container.querySelectorAll('[data-msy-edit]').forEach(b=>b.addEventListener('click',()=>{
      const r=DATA.salary.find(x=>x.id===b.dataset.msyEdit); if(r) openSalForm(r.year,r.id);
    }));
    container.querySelectorAll('[data-msy-del]').forEach(b=>b.addEventListener('click',()=>{
      if(!confirm('删除这条工资记录？')) return;
      DATA.salary=DATA.salary.filter(x=>x.id!==b.dataset.msyDel); save(); render(); toast('已删除');
    }));
  }
}

/* ---------- 实存表单弹层 ---------- */
function ensureOverlay(){
  if($('msOverlay')) return;
  const div=document.createElement('div');
  div.className='overlay'; div.id='msOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 id="msFormTitle">记一个月</h2>
        <button class="icon-btn close" id="msFormClose" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="record-form">
        <div class="field"><label>年份</label><input type="number" id="msFYear" inputmode="numeric" min="2000" max="2100"></div>
        <div class="field"><label>月份</label><select id="msFMonth">
          <option value="0">全年汇总（无月度明细）</option>
          ${Array.from({length:12},(_,i)=>`<option value="${i+1}">${i+1}月</option>`).join('')}
        </select></div>
        <div class="field"><label>存入总额 <span class="req">*</span> <span class="unit">元</span></label><input type="number" id="msFAmount" inputmode="decimal" step="0.01" min="0" placeholder="0.00"></div>
        <div class="field"><label>备注</label><input type="text" id="msFNote" placeholder="" maxlength="80"></div>
        <div class="form-actions">
          <button type="button" class="btn danger" id="msFDelete" hidden>删除</button>
          <button type="button" class="btn ghost" id="msFCancel">取消</button>
          <button type="button" class="btn solid" id="msFSave">保存</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('msFormClose').addEventListener('click',closeForm);
  $('msFCancel').addEventListener('click',closeForm);
  div.addEventListener('click',e=>{ if(e.target===div) closeForm(); });
  $('msFSave').addEventListener('click',saveForm);
  $('msFDelete').addEventListener('click',deleteForm);
}
let editing=null;
function openForm(year,id){
  ensureOverlay();
  editing=id||null;
  const r=id?DATA.rows.find(x=>x.id===id):null;
  $('msFormTitle').textContent=r?'编辑记录':'记一个月';
  $('msFYear').value=r?r.year:(year||thisYear());
  $('msFMonth').value=r?String(r.month):'1';
  $('msFAmount').value=r?r.amount:'';
  $('msFNote').value=r?r.note:'';
  $('msFDelete').hidden=!r;
  $('msOverlay').hidden=false;
  setTimeout(()=>$('msFAmount').focus(),120);
}
function closeForm(){ $('msOverlay').hidden=true; editing=null; }
function saveForm(){
  const year=String($('msFYear').value).trim();
  const month=Number($('msFMonth').value);
  const amount=parseFloat($('msFAmount').value);
  const note=$('msFNote').value.trim();
  if(!/^\d{4}$/.test(year)){ toast('请输入四位年份'); return; }
  if(!(amount>0)){ toast('请输入有效金额'); return; }
  if(editing){ const r=DATA.rows.find(x=>x.id===editing); if(r) Object.assign(r,{year,month,amount,note}); toast('已更新'); }
  else { DATA.rows.push({id:bid(),year,month,amount,note}); toast('已记录'); }
  ui.year=year; save(); closeForm(); render();
}
function deleteForm(){
  if(!editing) return;
  if(!confirm('删除这条记录？')) return;
  DATA.rows=DATA.rows.filter(x=>x.id!==editing); save(); closeForm(); render(); toast('已删除');
}

/* ---------- 工资表单弹层 ---------- */
function ensureSalOverlay(){
  if($('msSalOverlay')) return;
  const div=document.createElement('div');
  div.className='overlay'; div.id='msSalOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h2 id="msSalFormTitle">记一个月工资</h2>
        <button class="icon-btn close" id="msSalFormClose" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="record-form">
        <div class="field"><label>年份</label><input type="number" id="msYFYear" inputmode="numeric" min="2000" max="2100"></div>
        <div class="field"><label>月份</label><select id="msYFMonth">
          <option value="0">全年汇总（无月度明细）</option>
          ${Array.from({length:12},(_,i)=>`<option value="${i+1}">${i+1}月</option>`).join('')}
        </select></div>
        <div class="field"><label>税前工资 <span class="unit">元</span></label><input type="number" id="msYFGross" inputmode="decimal" step="0.01" min="0" placeholder="0.00"></div>
        <div class="field"><label>税后到手 <span class="unit">元</span></label><input type="number" id="msYFNet" inputmode="decimal" step="0.01" min="0" placeholder="0.00"></div>
        <div class="msp-net-preview" id="msYFPreview">扣除（五险一金＋个税）：<b>¥0.00</b></div>
        <div class="field"><label>备注</label><input type="text" id="msYFNote" placeholder="" maxlength="80"></div>
        <div class="form-actions">
          <button type="button" class="btn danger" id="msYFDelete" hidden>删除</button>
          <button type="button" class="btn ghost" id="msYFCancel">取消</button>
          <button type="button" class="btn solid" id="msYFSave">保存</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('msSalFormClose').addEventListener('click',closeSalForm);
  $('msYFCancel').addEventListener('click',closeSalForm);
  div.addEventListener('click',e=>{ if(e.target===div) closeSalForm(); });
  $('msYFSave').addEventListener('click',saveSalForm);
  $('msYFDelete').addEventListener('click',deleteSalForm);
  const updatePreview=()=>{
    const g=parseFloat($('msYFGross').value)||0, n=parseFloat($('msYFNet').value)||0;
    $('msYFPreview').innerHTML=`扣除（五险一金＋个税）：<b>${fmt(Math.max(0,g-n))}</b>`;
  };
  $('msYFGross').addEventListener('input',updatePreview);
  $('msYFNet').addEventListener('input',updatePreview);
}
let editingSal=null;
function openSalForm(year,id){
  ensureSalOverlay();
  editingSal=id||null;
  const r=id?DATA.salary.find(x=>x.id===id):null;
  $('msSalFormTitle').textContent=r?'编辑工资记录':'记一个月工资';
  $('msYFYear').value=r?r.year:(year||thisYear());
  $('msYFMonth').value=r?String(r.month):'1';
  $('msYFGross').value=r&&r.gross!=null?r.gross:'';
  $('msYFNet').value=r&&r.net!=null?r.net:'';
  $('msYFNote').value=r?r.note:'';
  $('msYFDelete').hidden=!r;
  $('msYFPreview').innerHTML=`扣除（五险一金＋个税）：<b>${fmt(r?Math.max(0,deduct(r)):0)}</b>`;
  $('msSalOverlay').hidden=false;
  setTimeout(()=>$('msYFGross').focus(),120);
}
function closeSalForm(){ $('msSalOverlay').hidden=true; editingSal=null; }
function saveSalForm(){
  const year=String($('msYFYear').value).trim();
  const month=Number($('msYFMonth').value);
  const gross=parseFloat($('msYFGross').value)||0;
  const net=parseFloat($('msYFNet').value)||0;
  const note=$('msYFNote').value.trim();
  if(!/^\d{4}$/.test(year)){ toast('请输入四位年份'); return; }
  if(!(gross>0) && !(net>0)){ toast('请填写税前或税后工资'); return; }
  if(gross>0 && net>gross){ toast('税后工资不能高于税前工资'); return; }
  // 仅填一项时视为税前应发=税后到手，不产生扣除
  const g=gross>0?gross:net, n=net>0?net:gross;
  const rec={year,month,gross:g,net:n,note};
  if(editingSal){ const r=DATA.salary.find(x=>x.id===editingSal); if(r) Object.assign(r,rec); toast('已更新'); }
  else { DATA.salary.push(Object.assign({id:bid()},rec)); toast('已记录'); }
  ui.salaryYear=year; save(); closeSalForm(); render();
}
function deleteSalForm(){
  if(!editingSal) return;
  if(!confirm('删除这条工资记录？')) return;
  DATA.salary=DATA.salary.filter(x=>x.id!==editingSal); save(); closeSalForm(); render(); toast('已删除');
}

/* ---------- 对外接口 ---------- */
function getSummary(){
  return { total:grandTotal(), years:years().map(y=>({year:y,total:yearTotal(y)})),
    salary:salGrandTot() };
}
function exportRows(){
  const head=['年份','月份','存入总额','备注'];
  const rows=DATA.rows.slice().sort((a,b)=>b.year.localeCompare(a.year)||a.month-b.month)
    .map(r=>[r.year,monthLabel(r.month),+r.amount||0,r.note||'']);
  const salHead=['年份','月份','税前工资','税后工资','备注'];
  const salRows=DATA.salary.slice().sort((a,b)=>b.year.localeCompare(a.year)||a.month-b.month)
    .map(r=>[r.year,monthLabel(r.month),+r.gross||0,+r.net||0,r.note||'']);
  return [
    ['每月实存',head,rows,[10,10,14,40]],
    ['税前税后工资',salHead,salRows,[10,10,14,14,40]]
  ];
}
function importFromRows(wb){
  const S=r=>String(r==null?'':r).trim();
  const parseMonth=mLbl=>mLbl==='全年'||mLbl==='全年汇总'?0:parseInt(mLbl,10);
  let changed=false;
  // 每月实存（旧表兼容：只有当存在该表时才覆盖实存数据）
  if(wb.Sheets['每月实存']){
    const rows=XLSX.utils.sheet_to_json(wb.Sheets['每月实存'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
    const out=[];
    rows.forEach(r=>{
      const year=S(r[0]).slice(0,4);
      const m=parseMonth(S(r[1]));
      const amount=parseFloat(S(r[2]));
      if(!/^\d{4}$/.test(year)||!isFinite(amount)||amount<=0) return;
      out.push({id:bid(),year,month:isFinite(m)?m:0,amount,note:S(r[3])});
    });
    DATA.rows=out; ui.year=years()[0]||thisYear(); changed=true;
  }
  // 税前税后工资
  if(wb.Sheets['税前税后工资']){
    const rows=XLSX.utils.sheet_to_json(wb.Sheets['税前税后工资'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
    const out=[];
    rows.forEach(r=>{
      const year=S(r[0]).slice(0,4);
      const m=parseMonth(S(r[1]));
      const gross=parseFloat(S(r[2]))||0, net=parseFloat(S(r[3]))||0;
      if(!/^\d{4}$/.test(year)||(!(gross>0)&&!(net>0))) return;
      out.push({id:bid(),year,month:isFinite(m)?m:0,gross:gross||net,net:net||gross,note:S(r[4])});
    });
    DATA.salary=out; ui.salaryYear=salYears()[0]||thisYear(); changed=true;
  }
  if(changed){ save(); if(container) render(); }
  return changed;
}
function clearAll(){
  if(!confirm('确定清空全部每月实存与工资记录？建议先导出备份。')) return;
  DATA={rows:[],salary:[]}; save(); if(container) render(); toast('已清空');
}

window.MonthlyModule={ renderInto, getSummary, exportRows, importFromRows, clearAll };
})();
