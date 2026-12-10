/* ==================== 每月实存：按年/月记录实际存下的钱 · 年度统计 · 总额统计 ==================== */
(function(){
const KEY='monthly_savings_v1';
let DATA=load();
let ui={ year:null };
let container=null;

/* ---------- 工具 ---------- */
function thisYear(){ return String(new Date().getFullYear()); }
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function fmt(n){ return '¥'+Number(n||0).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function num(n){ return Number(n||0).toLocaleString('zh-CN'); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function $(id){ return document.getElementById(id); }

/* ---------- 数据 ---------- */
function seed(){
  const rows=[];
  const add=(year,month,amount,note)=>rows.push({id:bid(),year:String(year),month:Number(month),amount:Number(amount),note:note||''});
  // 2026（截图 1–11 月）
  add(2026,1,9000,'老莫5000');
  add(2026,2,11200,'老莫家6000 爸爸2000');
  add(2026,3,15180,'爸爸880 奖金');
  add(2026,4,4700,'');
  add(2026,5,2200,'');
  add(2026,6,800,'');
  add(2026,7,500,'稳利财盈利结算 300+200');
  add(2026,8,2000,'');
  add(2026,9,2900,'债券712.37+定期53.3');
  add(2026,10,7600,'定期527.3');
  add(2026,11,3600,'定期19.5');
  // 2025（截图 2–12 月）
  add(2025,2,18240,'');
  add(2025,3,2000,'');
  add(2025,4,3000,'');
  add(2025,5,1000,'');
  add(2025,6,2175,'');
  add(2025,7,2105,'');
  add(2025,8,8800,'');
  add(2025,9,3345,'');
  add(2025,10,400,'');
  add(2025,11,4000,'');
  add(2025,12,5400,'利息结算1400');
  // 2024（截图只有全年合计，无月度明细）
  add(2024,0,33000,'全年合计（原表无月度明细）');
  return {rows};
}
function load(){
  try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d&&Array.isArray(d.rows)) return d; }catch(e){}
  const s=seed(); localStorage.setItem(KEY,JSON.stringify(s)); return s;
}
function save(){ localStorage.setItem(KEY,JSON.stringify(DATA)); }
function years(){ return Array.from(new Set(DATA.rows.map(r=>r.year))).sort((a,b)=>b.localeCompare(a)); }
/* 本年净新增 = 总额 - 上年结转本金（续存时本金不重复计入本年） */
function netOf(r){ return (+r.amount||0)-(+r.carry||0); }
function yearTotal(y){ return DATA.rows.filter(r=>r.year===y).reduce((s,r)=>s+netOf(r),0); }
function grandTotal(){ return DATA.rows.reduce((s,r)=>s+netOf(r),0); }
function carryTotal(){ return DATA.rows.reduce((s,r)=>s+(+r.carry||0),0); }
function monthLabel(m){ return Number(m)===0?'全年':Number(m)+'月'; }

/* ---------- 渲染 ---------- */
function renderInto(c){ container=c; if(!ui.year) ui.year=years()[0]||thisYear(); render(); }
function render(){
  if(!container) return;
  const ys=years();
  if(!ys.includes(ui.year)) ui.year=ys[0]||thisYear();
  const total=grandTotal();
  const max=Math.max.apply(null,ys.map(yearTotal).concat([1]));
  const rows=DATA.rows.filter(r=>r.year===ui.year).sort((a,b)=>a.month-b.month);
  const yTotal=yearTotal(ui.year);
  const activeMonths=DATA.rows.filter(r=>r.year===ui.year&&r.month>0).length;

  container.innerHTML=`
    <div class="msp-card">
      <div class="msp-head">
        <span class="msp-title"><span class="msp-emoji">🌱</span> 每月实存</span>
        <span class="msp-head-note">按年/月记录实际存下的钱</span>
      </div>
      <div class="msp-hero">
        <div class="msp-hero-label">累计实存总额</div>
        <div class="msp-hero-amount">${fmt(total)}</div>
        <div class="msp-hero-sub">${ys.length} 个年份 · ${DATA.rows.length} 条记录${carryTotal()>0?' · 已扣除结转本金 '+fmt(carryTotal()):''}</div>
      </div>
      <div class="msp-sec-title"><span>每年统计</span><em>续存本金归原年，仅计新增</em></div>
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
              ${(+r.carry>0)?`<em class="msp-carry">含结转本金 ${fmt(r.carry)} · 本年新增 ${fmt(netOf(r))}</em>`:''}
              ${r.note?`<em>${esc(r.note)}</em>`:''}
            </span>
            <button class="msp-row-edit" data-msp-edit="${r.id}" aria-label="编辑"><svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>
            <button class="msp-row-del" data-msp-del="${r.id}" aria-label="删除"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          </div>`).join('')
        :'<div class="msp-empty">这一年还没有记录，点「记一个月」添加</div>'}
      </div>
    </div>`;
  bind();
}

function bind(){
  const q=s=>container.querySelector(s);
  container.querySelectorAll('[data-msp-year]').forEach(b=>b.addEventListener('click',()=>{ ui.year=b.dataset.mspYear; render(); }));
  q('#msAddBtn')?.addEventListener('click',()=>openForm(ui.year));
  container.querySelectorAll('[data-msp-edit]').forEach(b=>b.addEventListener('click',()=>{
    const r=DATA.rows.find(x=>x.id===b.dataset.mspEdit); if(r) openForm(r.year,r.id);
  }));
  container.querySelectorAll('[data-msp-del]').forEach(b=>b.addEventListener('click',()=>{
    if(!confirm('删除这条记录？')) return;
    DATA.rows=DATA.rows.filter(x=>x.id!==b.dataset.mspDel); save(); render(); toast('已删除');
  }));
}

/* ---------- 表单弹层 ---------- */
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
        <div class="field"><label>上年结转本金 <span class="unit">元 · 选填</span></label><input type="number" id="msFCarry" inputmode="decimal" step="0.01" min="0" placeholder="0.00"><div class="msp-form-hint">定期到期连本带息续存时填：这里填原来那笔本金，它仍算在原来的年份，本年只计利息等新增部分。</div><div class="msp-net-preview" id="msFNetPreview" hidden></div></div>
        <div class="field"><label>备注</label><input type="text" id="msFNote" placeholder="如：奖金、利息结算1400" maxlength="80"></div>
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
  $('msFAmount').addEventListener('input',updateNetPreview);
  $('msFCarry').addEventListener('input',updateNetPreview);
}
function updateNetPreview(){
  const a=parseFloat($('msFAmount').value)||0, c=parseFloat($('msFCarry').value)||0;
  const box=$('msFNetPreview');
  if(c>0){ box.hidden=false; box.innerHTML=`本年计入新增 <b>${fmt(a-c)}</b> · 结转本金 ${fmt(c)} 留在原年份`; }
  else box.hidden=true;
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
  $('msFCarry').value=r?(r.carry||''):'';
  $('msFNote').value=r?r.note:'';
  $('msFDelete').hidden=!r;
  updateNetPreview();
  $('msOverlay').hidden=false;
  setTimeout(()=>$('msFAmount').focus(),120);
}
function closeForm(){ $('msOverlay').hidden=true; editing=null; }
function saveForm(){
  const year=String($('msFYear').value).trim();
  const month=Number($('msFMonth').value);
  const amount=parseFloat($('msFAmount').value);
  const carry=parseFloat($('msFCarry').value)||0;
  const note=$('msFNote').value.trim();
  if(!/^\d{4}$/.test(year)){ toast('请输入四位年份'); return; }
  if(!(amount>0)){ toast('请输入有效金额'); return; }
  if(carry<0||carry>=amount){ toast('结转本金需小于存入总额'); return; }
  if(editing){ const r=DATA.rows.find(x=>x.id===editing); if(r) Object.assign(r,{year,month,amount,carry,note}); toast('已更新'); }
  else { DATA.rows.push({id:bid(),year,month,amount,carry,note}); toast('已记录'); }
  ui.year=year; save(); closeForm(); render();
}
function deleteForm(){
  if(!editing) return;
  if(!confirm('删除这条记录？')) return;
  DATA.rows=DATA.rows.filter(x=>x.id!==editing); save(); closeForm(); render(); toast('已删除');
}

/* ---------- 对外接口 ---------- */
function getSummary(){
  return { total:grandTotal(), years:years().map(y=>({year:y,total:yearTotal(y)})) };
}
function exportRows(){
  const head=['年份','月份','存入总额','备注','上年结转本金'];
  const rows=DATA.rows.slice().sort((a,b)=>b.year.localeCompare(a.year)||a.month-b.month)
    .map(r=>[r.year,monthLabel(r.month),+r.amount||0,r.note||'',+r.carry||0]);
  return [['每月实存',head,rows,[10,10,14,40,14]]];
}
function importFromRows(wb){
  if(!wb.Sheets['每月实存']) return false;
  const rows=XLSX.utils.sheet_to_json(wb.Sheets['每月实存'],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!==''));
  const S=r=>String(r==null?'':r).trim();
  const out=[];
  rows.forEach(r=>{
    const year=S(r[0]).slice(0,4);
    const mLbl=S(r[1]);
    const m=mLbl==='全年'||mLbl==='全年汇总'?0:parseInt(mLbl,10);
    const amount=parseFloat(S(r[2]));
    const carry=parseFloat(S(r[4]))||0;
    if(!/^\d{4}$/.test(year)||!isFinite(amount)||amount<=0) return;
    out.push({id:bid(),year,month:isFinite(m)?m:0,amount,carry,note:S(r[3])});
  });
  DATA={rows:out}; save(); ui.year=years()[0]||thisYear(); if(container) render();
  return true;
}
function demo(){ DATA=seed(); ui.year=years()[0]||thisYear(); save(); if(container) render(); toast('示例数据已加载'); }
function clearAll(){
  if(!confirm('确定清空全部每月实存记录？建议先导出备份。')) return;
  DATA={rows:[]}; save(); if(container) render(); toast('已清空');
}

window.MonthlyModule={ renderInto, getSummary, exportRows, importFromRows, demo, clearAll };
})();
