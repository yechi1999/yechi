/* ==================== 衣橱：按品类录入 / 全身照框选拆分 / 搭配推荐 / 穿搭日记 ==================== */
(function(){
const KEY='wardrobe_v1';
const TAB_KEY='wardrobe_tab_v1';
let DATA=load();
let container=null;
let ui={ tab:loadTab(), cat:'all', query:'', splitBoxes:[], splitImg:null, splitSrc:'', pickItems:[] };

const CATS=[
  {id:'top',name:'上装',icon:'👕'},
  {id:'bottom',name:'下装',icon:'👖'},
  {id:'outer',name:'外套',icon:'🧥'},
  {id:'dress',name:'连衣裙',icon:'👗'},
  {id:'set',name:'套装',icon:'🩱'},
  {id:'shoes',name:'鞋子',icon:'👟'},
  {id:'bag',name:'包包',icon:'👜'},
  {id:'acc',name:'配饰',icon:'🧣'},
  {id:'other',name:'其他',icon:'✨'}
];
const COLORS=['黑','白','灰','米','棕','红','粉','蓝','绿','黄','紫','橙','花色'];
const SEASONS=['四季','春','夏','秋','冬'];

/* ---------- 工具 ---------- */
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function $(id){ return document.getElementById(id); }
function todayISO(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function loadTab(){ try{ const t=localStorage.getItem(TAB_KEY); return ['items','outfits','diary'].includes(t)?t:'items'; }catch(e){ return 'items'; } }
function setTab(t){ ui.tab=t; try{ localStorage.setItem(TAB_KEY,t); }catch(e){} }
function catOf(id){ return CATS.find(c=>c.id===id)||CATS[CATS.length-1]; }
function itemById(id){ return DATA.items.find(x=>x.id===id); }
function load(){
  try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d&&Array.isArray(d.items)){ d.outfits=Array.isArray(d.outfits)?d.outfits:[]; d.diary=Array.isArray(d.diary)?d.diary:[]; return d; } }catch(e){}
  const s={items:[],outfits:[],diary:[]}; localStorage.setItem(KEY,JSON.stringify(s)); return s;
}
function save(){ localStorage.setItem(KEY,JSON.stringify(DATA)); }
function compressImg(file,maxEdge,quality){
  return new Promise((resolve,reject)=>{
    const fr=new FileReader();
    fr.onerror=()=>reject(new Error('读取失败'));
    fr.onload=()=>{
      const img=new Image();
      img.onerror=()=>reject(new Error('解析失败'));
      img.onload=()=>{
        let w=img.width,h=img.height; const sc=Math.min(1,maxEdge/Math.max(w,h));
        w=Math.max(1,Math.round(w*sc)); h=Math.max(1,Math.round(h*sc));
        const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
        cv.getContext('2d').drawImage(img,0,0,w,h);
        try{ resolve(cv.toDataURL('image/jpeg',quality)); }catch(e){ reject(e); }
      };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}
/* 使用页面内持久存在的 file input（真机必须挂载在 DOM 中，动态游离节点在 iOS/微信/WebView 会被拦截）。
   camera=true 时走 capture="environment" 直接调起相机。 */
function filePicker(cb,camera){
  const inp=$(camera?'wdCameraInput':'wdFileInput');
  if(!inp){ toast('图片选择器未就绪'); return; }
  inp.value='';
  inp.onchange=()=>{ const f=inp.files&&inp.files[0]; inp.onchange=null; if(f) cb(f); };
  inp.click();
}

/* ---------- 渲染 ---------- */
function renderInto(c){ container=c; render(); }
function render(){
  if(!container) return;
  const tabs=[
    ['items','👚 衣橱',DATA.items.length],
    ['outfits','✨ 搭配',DATA.outfits.length],
    ['diary','📅 日记',DATA.diary.length]
  ];
  container.innerHTML=`
    <div class="wd-wrap">
      <div class="wd-hero">
        <div class="wd-hero-top"><span class="wd-hero-title">👗 我的衣橱</span><span class="wd-hero-sub">${DATA.items.length} 件单品 · ${DATA.outfits.length} 套搭配</span></div>
        <div class="wd-tabs">${tabs.map(t=>`<button class="wd-tab ${ui.tab===t[0]?'active':''}" data-wd-tab="${t[0]}">${t[1]} <em>${t[2]}</em></button>`).join('')}</div>
      </div>
      <div id="wdBody">${ui.tab==='items'?itemsHtml():ui.tab==='outfits'?outfitsHtml():diaryHtml()}</div>
    </div>`;
  bind();
}

/* ===== Tab 1：衣橱单品 ===== */
function itemsHtml(){
  const q=ui.query.trim().toLowerCase();
  const list=DATA.items.filter(it=>{
    if(ui.cat!=='all' && it.cat!==ui.cat) return false;
    if(q && !((it.name||'')+' '+(it.color||'')+' '+(it.brand||'')+' '+catOf(it.cat).name).toLowerCase().includes(q)) return false;
    return true;
  }).sort((a,b)=>(b.created||0)-(a.created||0));
  const counts={}; DATA.items.forEach(it=>counts[it.cat]=(counts[it.cat]||0)+1);
  return `
    <div class="wd-card">
      <div class="wd-actions">
        <button class="wd-btn primary" id="wdAddItem">＋ 录单品</button>
        <button class="wd-btn" id="wdSplitBtn">📷 全身照拆分</button>
      </div>
      <div class="wd-search"><input type="text" id="wdQuery" placeholder="搜名称 / 颜色 / 品牌" value="${esc(ui.query)}"></div>
      <div class="wd-chips">
        <button class="wd-chip ${ui.cat==='all'?'active':''}" data-wd-cat="all">全部 <em>${DATA.items.length}</em></button>
        ${CATS.map(c=>`<button class="wd-chip ${ui.cat===c.id?'active':''}" data-wd-cat="${c.id}">${c.icon} ${c.name} <em>${counts[c.id]||0}</em></button>`).join('')}
      </div>
      ${list.length?`<div class="wd-grid">${list.map(it=>`
        <div class="wd-item" data-wd-item="${it.id}">
          <div class="wd-item-img">${it.img?`<img src="${it.img}" alt="">`:`<span class="wd-item-ico">${catOf(it.cat).icon}</span>`}</div>
          <div class="wd-item-info">
            <div class="wd-item-name">${esc(it.name||catOf(it.cat).name)}</div>
            <div class="wd-item-meta">${catOf(it.cat).icon} ${catOf(it.cat).name}${it.color?' · '+esc(it.color):''}${it.brand?' · '+esc(it.brand):''}</div>
          </div>
        </div>`).join('')}</div>`
      :`<div class="wd-empty">${DATA.items.length?'没有符合条件的单品':'衣橱还是空的，点「＋ 录单品」或「📷 全身照拆分」开始吧'}</div>`}
    </div>`;
}

/* ===== Tab 2：搭配 ===== */
function outfitsHtml(){
  const list=DATA.outfits.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.created||0)-(a.created||0));
  return `
    <div class="wd-card">
      <div class="wd-actions">
        <button class="wd-btn primary" id="wdAddOutfit">＋ 配一套</button>
        <button class="wd-btn" id="wdRandomOutfit">🎲 一键随机</button>
        <button class="wd-btn" id="wdSmartOutfit">✨ 智能推荐</button>
      </div>
      ${list.length?`<div class="wd-outfit-list">${list.map(o=>{
        const its=(o.itemIds||[]).map(itemById).filter(Boolean);
        return `<div class="wd-outfit" data-wd-outfit="${o.id}">
          <div class="wd-outfit-top">
            <div class="wd-outfit-pics">${its.length?its.slice(0,4).map(it=>`<div class="wd-outfit-pic">${it.img?`<img src="${it.img}" alt="">`:`<span>${catOf(it.cat).icon}</span>`}</div>`).join(''):'<div class="wd-outfit-pic empty">👚</div>'}</div>
            <div class="wd-outfit-main">
              <div class="wd-outfit-name">${esc(o.name||'一套穿搭')}</div>
              <div class="wd-outfit-meta">${o.date||''} · ${its.length} 件${o.note?' · '+esc(o.note):''}</div>
            </div>
            <button class="wd-mini" data-wd-outfit-edit="${o.id}" aria-label="编辑">✎</button>
          </div>
          <div class="wd-outfit-tags">${its.map(it=>`<span>${catOf(it.cat).icon}${esc(it.name||catOf(it.cat).name)}</span>`).join('')}</div>
        </div>`;}).join('')}</div>`
      :`<div class="wd-empty">还没有搭配，点「＋ 配一套」或「🎲 一键随机」试试</div>`}
    </div>`;
}

/* ===== Tab 3：穿搭日记 ===== */
function diaryHtml(){
  const list=DATA.diary.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.created||0)-(a.created||0));
  return `
    <div class="wd-card">
      <div class="wd-actions"><button class="wd-btn primary" id="wdAddDiary">＋ 记一天穿搭</button></div>
      ${list.length?`<div class="wd-diary-list">${list.map(d=>{
        const o=DATA.outfits.find(x=>x.id===d.outfitId);
        return `<div class="wd-diary" data-wd-diary="${d.id}">
          <div class="wd-diary-date">${esc(d.date||'')}</div>
          <div class="wd-diary-main">
            ${d.img?`<img class="wd-diary-img" src="${d.img}" alt="">`:''}
            <div class="wd-diary-txt">${o?'<b>✨ '+esc(o.name||'一套穿搭')+'</b>':''}${d.note?'<span>'+esc(d.note)+'</span>':''}${!o&&!d.note?'<span>今日穿搭记录</span>':''}</div>
          </div>
          <button class="wd-mini" data-wd-diary-edit="${d.id}" aria-label="编辑">✎</button>
        </div>`;}).join('')}</div>`
      :`<div class="wd-empty">还没有穿搭日记，点「＋ 记一天穿搭」记录今天穿了什么</div>`}
    </div>`;
}

function bind(){
  const q=s=>container.querySelector(s);
  container.querySelectorAll('[data-wd-tab]').forEach(b=>b.addEventListener('click',()=>{ setTab(b.dataset.wdTab); render(); }));
  if(ui.tab==='items'){
    q('#wdAddItem')?.addEventListener('click',()=>openItemForm());
    q('#wdSplitBtn')?.addEventListener('click',()=>openSplit());
    q('#wdQuery')?.addEventListener('input',e=>{
      ui.query=e.target.value;
      const pos=e.target.selectionStart;
      const body=q('#wdBody'); body.innerHTML=itemsHtml(); bind();
      const nq=body.querySelector('#wdQuery'); if(nq){ nq.focus(); try{ nq.setSelectionRange(pos,pos); }catch(err){} }
    });
    container.querySelectorAll('[data-wd-cat]').forEach(b=>b.addEventListener('click',()=>{ ui.cat=b.dataset.wdCat; render(); }));
    container.querySelectorAll('[data-wd-item]').forEach(el=>el.addEventListener('click',()=>{
      const it=itemById(el.dataset.wdItem); if(it) openItemForm(it.id);
    }));
  }else if(ui.tab==='outfits'){
    q('#wdAddOutfit')?.addEventListener('click',()=>openOutfitForm());
    q('#wdRandomOutfit')?.addEventListener('click',()=>genOutfit('random'));
    q('#wdSmartOutfit')?.addEventListener('click',()=>genOutfit('smart'));
    container.querySelectorAll('[data-wd-outfit-edit]').forEach(b=>b.addEventListener('click',e=>{
      e.stopPropagation(); openOutfitForm(b.dataset.wdOutfitEdit);
    }));
    container.querySelectorAll('[data-wd-outfit]').forEach(el=>el.addEventListener('click',()=>openOutfitForm(el.dataset.wdOutfit)));
  }else{
    q('#wdAddDiary')?.addEventListener('click',()=>openDiaryForm());
    container.querySelectorAll('[data-wd-diary-edit]').forEach(b=>b.addEventListener('click',e=>{
      e.stopPropagation(); openDiaryForm(b.dataset.wdDiaryEdit);
    }));
    container.querySelectorAll('[data-wd-diary]').forEach(el=>el.addEventListener('click',()=>openDiaryForm(el.dataset.wdDiary)));
  }
}

/* ---------- 单品表单 ---------- */
function ensureItemOverlay(){
  if($('wdItemOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='wdItemOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="wdItemTitle">录入单品</h2><button class="icon-btn close" id="wdItemClose" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="record-form">
        <div class="wd-form-img" id="wdFormImgWrap"><img id="wdFormImg" alt="" hidden><div class="wd-img-acts"><button type="button" class="wd-img-btn" id="wdFormCamBtn">📷 拍照</button><button type="button" class="wd-img-btn" id="wdFormImgBtn">🖼️ 选照片</button></div></div>
        <div class="field"><label>品类 <span class="req">*</span></label><select id="wdICat">${CATS.map(c=>`<option value="${c.id}">${c.icon} ${c.name}</option>`).join('')}</select></div>
        <div class="field"><label>名称</label><input type="text" id="wdIName" placeholder="如：白色针织开衫" maxlength="40"></div>
        <div class="field"><label>颜色</label><select id="wdIColor"><option value="">未选</option>${COLORS.map(c=>`<option value="${c}">${c}</option>`).join('')}</select></div>
        <div class="field"><label>品牌 / 店铺</label><input type="text" id="wdIBrand" placeholder="" maxlength="40"></div>
        <div class="field"><label>适合季节</label><select id="wdISeason">${SEASONS.map(s=>`<option value="${s}">${s}</option>`).join('')}</select></div>
        <div class="field"><label>备注</label><input type="text" id="wdINote" placeholder="" maxlength="80"></div>
        <div class="form-actions">
          <button type="button" class="btn danger" id="wdIDelete" hidden>删除</button>
          <button type="button" class="btn ghost" id="wdICancel">取消</button>
          <button type="button" class="btn solid" id="wdISave">保存</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('wdItemClose').onclick=closeItemForm; $('wdICancel').onclick=closeItemForm;
  div.addEventListener('click',e=>{ if(e.target===div) closeItemForm(); });
  const pickItem=f=>compressImg(f,700,.72).then(d=>{ pendingItemImg=d; previewItemImg(d); }).catch(()=>toast('图片处理失败'));
  $('wdFormCamBtn').onclick=()=>filePicker(pickItem,true);
  $('wdFormImgBtn').onclick=()=>filePicker(pickItem,false);
  $('wdISave').onclick=saveItemForm; $('wdIDelete').onclick=deleteItemForm;
}
let editingItem=null, pendingItemImg='';
function previewItemImg(d){
  const img=$('wdFormImg');
  if(d){ img.src=d; img.hidden=false; }
  else { img.src=''; img.hidden=true; }
}
function openItemForm(id){
  ensureItemOverlay();
  editingItem=id||null; const it=id?itemById(id):null;
  $('wdItemTitle').textContent=it?'编辑单品':'录入单品';
  $('wdICat').value=it?it.cat:(ui.cat!=='all'?ui.cat:'top');
  $('wdIName').value=it?it.name||'':'';
  $('wdIColor').value=it?it.color||'':'';
  $('wdIBrand').value=it?it.brand||'':'';
  $('wdISeason').value=it?it.season||'四季':'四季';
  $('wdINote').value=it?it.note||'' : '';
  pendingItemImg=it?it.img||'':''; previewItemImg(pendingItemImg);
  $('wdIDelete').hidden=!it;
  $('wdItemOverlay').hidden=false;
}
function closeItemForm(){ $('wdItemOverlay').hidden=true; editingItem=null; pendingItemImg=''; }
function saveItemForm(){
  const cat=$('wdICat').value, name=$('wdIName').value.trim();
  const rec={cat,name,color:$('wdIColor').value,brand:$('wdIBrand').value.trim(),season:$('wdISeason').value,note:$('wdINote').value.trim(),img:pendingItemImg};
  if(editingItem){ const it=itemById(editingItem); if(it) Object.assign(it,rec); toast('已更新'); }
  else { DATA.items.push(Object.assign({id:bid(),created:Date.now()},rec)); toast('已录入'); }
  save(); closeItemForm(); render();
}
function deleteItemForm(){
  if(!editingItem) return;
  if(!confirm('删除这件单品？')) return;
  DATA.items=DATA.items.filter(x=>x.id!==editingItem);
  DATA.outfits.forEach(o=>{ o.itemIds=(o.itemIds||[]).filter(id=>id!==editingItem); });
  save(); closeItemForm(); render(); toast('已删除');
}

/* ---------- 全身照框选拆分 ---------- */
function ensureSplitOverlay(){
  if($('wdSplitOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='wdSplitOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet wd-split-sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2>📷 全身照拆分单品</h2><button class="icon-btn close" id="wdSpClose" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="wd-split-body">
        <div class="wd-split-tip">① 选照片 → ② 在照片上按住拖动框出每件单品 → ③ 点框改品类/名称 → ④ 拆出入库</div>
        <div class="wd-split-row">
          <button type="button" class="wd-btn" id="wdSpCam">📷 拍照</button>
          <button type="button" class="wd-btn" id="wdSpPick">🖼️ 选全身照</button>
          <select id="wdSpCat" class="wd-split-cat">
            <option value="auto">🤖 按位置智能判断品类</option>
            ${CATS.map(c=>`<option value="${c.id}">${c.icon} 指定为${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="wd-split-stage" id="wdSpStage" hidden>
          <img id="wdSpImg" alt="全身照">
        </div>
        <div class="wd-split-list" id="wdSpList"></div>
        <label class="wd-split-check"><input type="checkbox" id="wdSpDiary" checked> 同时把这张全身照存入「穿搭日记」</label>
        <div class="form-actions">
          <button type="button" class="btn ghost" id="wdSpCancel">取消</button>
          <button type="button" class="btn solid" id="wdSpSave">拆出并入库</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('wdSpClose').onclick=closeSplit; $('wdSpCancel').onclick=closeSplit;
  div.addEventListener('click',e=>{ if(e.target===div) closeSplit(); });
  const pickSplit=f=>compressImg(f,1000,.72).then(d=>{
    ui.splitSrc=d; const img=$('wdSpImg'); img.src=d;
    $('wdSpStage').hidden=false; ui.splitBoxes=[]; renderSplitBoxes();
  }).catch(()=>toast('图片处理失败'));
  $('wdSpCam').onclick=()=>filePicker(pickSplit,true);
  $('wdSpPick').onclick=()=>filePicker(pickSplit,false);
  $('wdSpSave').onclick=saveSplit;
  bindSplitStage();
}
let splitDrag=null;
function guessCat(box){
  const cy=box.y+box.h/2;
  return cy<38?'top':cy<72?'bottom':'shoes';
}
function bindSplitStage(){
  const stage=$('wdSpStage');
  const xy=e=>{ const r=stage.getBoundingClientRect(); return { x:Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)), y:Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100)) }; };
  stage.addEventListener('pointerdown',e=>{
    if(!ui.splitSrc) return;
    e.preventDefault();
    const p=xy(e), handle=e.target.closest('.wd-box-handle'), boxEl=e.target.closest('.wd-box');
    if(handle && boxEl){
      const b=ui.splitBoxes.find(x=>x.id===boxEl.dataset.box); if(!b) return;
      const orig=Object.assign({},b);
      splitDrag={mode:'resize',id:b.id,start:p,orig};
    }else if(boxEl){
      const b=ui.splitBoxes.find(x=>x.id===boxEl.dataset.box); if(!b) return;
      const orig=Object.assign({},b);
      splitDrag={mode:'move',id:b.id,start:p,orig};
    }else{
      const b={id:bid(),x:p.x,y:p.y,w:0,h:0,cat:'',name:''};
      ui.splitBoxes.push(b);
      splitDrag={mode:'new',id:b.id,start:p,orig:b};
      renderSplitBoxes();
    }
    try{ stage.setPointerCapture(e.pointerId); }catch(err){}
  });
  stage.addEventListener('pointermove',e=>{
    if(!splitDrag) return;
    e.preventDefault();
    const p=xy(e), b=ui.splitBoxes.find(x=>x.id===splitDrag.id); if(!b) return;
    const o=splitDrag.orig, s=splitDrag.start;
    if(splitDrag.mode==='move'){
      b.x=Math.max(0,Math.min(100-o.w,o.x+p.x-s.x));
      b.y=Math.max(0,Math.min(100-o.h,o.y+p.y-s.y));
    }else if(splitDrag.mode==='resize'){
      b.w=Math.max(6,Math.min(100-o.x,o.w+p.x-s.x));
      b.h=Math.max(6,Math.min(100-o.y,o.h+p.y-s.y));
    }else{
      b.x=Math.min(s.x,p.x); b.y=Math.min(s.y,p.y);
      b.w=Math.abs(p.x-s.x); b.h=Math.abs(p.y-s.y);
    }
    const el=stage.querySelector('.wd-box[data-box="'+b.id+'"]');
    if(el){ el.style.left=b.x+'%'; el.style.top=b.y+'%'; el.style.width=b.w+'%'; el.style.height=b.h+'%'; }
  });
  const end=()=>{
    if(!splitDrag) return;
    const b=ui.splitBoxes.find(x=>x.id===splitDrag.id);
    if(b && (b.w<6||b.h<6)) ui.splitBoxes=ui.splitBoxes.filter(x=>x.id!==b.id);
    if(b && !b.cat){ const pref=$('wdSpCat').value; b.cat=pref==='auto'?guessCat(b):pref; }
    splitDrag=null; renderSplitBoxes();
  };
  stage.addEventListener('pointerup',end);
  stage.addEventListener('pointercancel',end);
}
function renderSplitBoxes(){
  const stage=$('wdSpStage'), list=$('wdSpList'); if(!stage||!list) return;
  stage.querySelectorAll('.wd-box').forEach(el=>el.remove());
  ui.splitBoxes.forEach((b,i)=>{
    const el=document.createElement('div');
    el.className='wd-box'; el.dataset.box=b.id;
    el.style.left=b.x+'%'; el.style.top=b.y+'%'; el.style.width=b.w+'%'; el.style.height=b.h+'%';
    el.innerHTML=`<span class="wd-box-label">${i+1} ${catOf(b.cat).icon}${catOf(b.cat).name}</span><span class="wd-box-handle"></span>`;
    stage.appendChild(el);
  });
  list.innerHTML=ui.splitBoxes.length?ui.splitBoxes.map((b,i)=>`
    <div class="wd-split-item">
      <span class="wd-split-num">${i+1}</span>
      <select data-sp-cat="${b.id}">${CATS.map(c=>`<option value="${c.id}" ${b.cat===c.id?'selected':''}>${c.icon} ${c.name}</option>`).join('')}</select>
      <input type="text" data-sp-name="${b.id}" placeholder="${catOf(b.cat).name}名称" value="${esc(b.name||'')}" maxlength="30">
      <button type="button" class="wd-mini" data-sp-del="${b.id}" aria-label="删除框">✕</button>
    </div>`).join(''):'';
  list.querySelectorAll('[data-sp-cat]').forEach(s=>s.onchange=()=>{ const b=ui.splitBoxes.find(x=>x.id===s.dataset.spCat); if(b){ b.cat=s.value; renderSplitBoxes(); } });
  list.querySelectorAll('[data-sp-name]').forEach(s=>s.oninput=()=>{ const b=ui.splitBoxes.find(x=>x.id===s.dataset.spName); if(b) b.name=s.value; });
  list.querySelectorAll('[data-sp-del]').forEach(b=>b.onclick=()=>{ ui.splitBoxes=ui.splitBoxes.filter(x=>x.id!==b.dataset.spDel); renderSplitBoxes(); });
}
function cropBox(img,box){
  const sx=img.naturalWidth*box.x/100, sy=img.naturalHeight*box.y/100;
  const sw=img.naturalWidth*box.w/100, sh=img.naturalHeight*box.h/100;
  const scale=Math.min(1,600/Math.max(sw,sh));
  const cv=document.createElement('canvas'); cv.width=Math.max(1,Math.round(sw*scale)); cv.height=Math.max(1,Math.round(sh*scale));
  cv.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,cv.width,cv.height);
  return cv.toDataURL('image/jpeg',.78);
}
function saveSplit(){
  if(!ui.splitSrc){ toast('请先选择一张全身照'); return; }
  if(!ui.splitBoxes.length){ toast('请在照片上框出至少一件单品'); return; }
  const img=$('wdSpImg');
  ui.splitBoxes.forEach(b=>{
    let data=''; try{ data=cropBox(img,b); }catch(e){}
    DATA.items.push({id:bid(),created:Date.now(),cat:b.cat||guessCat(b),name:b.name||'',color:'',brand:'',season:'四季',note:'由全身照拆分',img:data});
  });
  if($('wdSpDiary').checked) DATA.diary.push({id:bid(),date:todayISO(),outfitId:'',note:'全身穿搭照',img:ui.splitSrc,created:Date.now()});
  const n=ui.splitBoxes.length;
  const alsoDiary=$('wdSpDiary').checked;
  save(); closeSplit(); setTab('items'); render();
  toast('已拆出 '+n+' 件单品'+(alsoDiary?'，并存入穿搭日记':''));
}
function openSplit(){ ensureSplitOverlay(); ui.splitBoxes=[]; ui.splitSrc=''; $('wdSpImg').src=''; $('wdSpStage').hidden=true; $('wdSpCat').value='auto'; renderSplitBoxes(); $('wdSplitOverlay').hidden=false; }
function closeSplit(){ $('wdSplitOverlay').hidden=true; ui.splitBoxes=[]; ui.splitSrc=''; splitDrag=null; }

/* ---------- 搭配表单 + 随机/推荐 ---------- */
function ensureOutfitOverlay(){
  if($('wdOutfitOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='wdOutfitOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="wdOfTitle">配一套穿搭</h2><button class="icon-btn close" id="wdOfClose" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="record-form">
        <div class="field"><label>搭配名称</label><input type="text" id="wdOFName" placeholder="如：早秋通勤" maxlength="40"></div>
        <div class="field"><label>日期</label><input type="text" id="wdOFDate" class="date-wheel-trigger" readonly placeholder="点击选择年月日"><input type="hidden" id="wdOFDate_val"></div>
        <div class="wd-picker-head">从衣橱挑单品 <span id="wdOFPicked">已选 0 件</span></div>
        <div class="wd-picker" id="wdOFPicker"></div>
        <div class="field"><label>备注</label><input type="text" id="wdOFNote" placeholder="" maxlength="80"></div>
        <div class="form-actions">
          <button type="button" class="btn danger" id="wdOFDelete" hidden>删除</button>
          <button type="button" class="btn ghost" id="wdOFCancel">取消</button>
          <button type="button" class="btn solid" id="wdOFSave">保存搭配</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('wdOfClose').onclick=closeOutfitForm; $('wdOFCancel').onclick=closeOutfitForm;
  div.addEventListener('click',e=>{ if(e.target===div) closeOutfitForm(); });
  $('wdOFSave').onclick=saveOutfitForm; $('wdOFDelete').onclick=deleteOutfitForm;
}
let editingOutfit=null;
function renderOutfitPicker(){
  const box=$('wdOFPicker'); if(!box) return;
  const picked=ui.pickItems;
  $('wdOFPicked').textContent='已选 '+picked.length+' 件';
  if(!DATA.items.length){ box.innerHTML='<div class="wd-empty">衣橱里还没有单品，先去录入吧</div>'; return; }
  box.innerHTML=CATS.map(c=>{
    const its=DATA.items.filter(it=>it.cat===c.id);
    if(!its.length) return '';
    return `<div class="wd-picker-cat"><div class="wd-picker-cat-name">${c.icon} ${c.name}</div><div class="wd-picker-grid">${its.map(it=>`
      <button type="button" class="wd-pick ${picked.includes(it.id)?'active':''}" data-wd-pick="${it.id}">
        <div class="wd-pick-img">${it.img?`<img src="${it.img}" alt="">`:`<span>${c.icon}</span>`}</div>
        <span>${esc(it.name||c.name)}</span>
      </button>`).join('')}</div></div>`;
  }).join('')||'<div class="wd-empty">没有单品</div>';
  box.querySelectorAll('[data-wd-pick]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.wdPick;
    if(picked.includes(id)) ui.pickItems=picked.filter(x=>x!==id);
    else ui.pickItems=picked.concat([id]);
    renderOutfitPicker();
  });
}
function openOutfitForm(id,preset){
  ensureOutfitOverlay();
  editingOutfit=id||null; const o=id?DATA.outfits.find(x=>x.id===id):null;
  $('wdOfTitle').textContent=o?'编辑搭配':'配一套穿搭';
  $('wdOFName').value=o?o.name||'':'';
  $('wdOFDate').value=o?o.date||todayISO():todayISO();
  $('wdOFDate_val').value=$('wdOFDate').value;
  $('wdOFNote').value=o?o.note||'':'';
  ui.pickItems=o?(o.itemIds||[]).slice():(preset||[]).slice();
  $('wdOFDelete').hidden=!o;
  renderOutfitPicker();
  $('wdOutfitOverlay').hidden=false;
}
function closeOutfitForm(){ $('wdOutfitOverlay').hidden=true; editingOutfit=null; }
function saveOutfitForm(){
  const date=$('wdOFDate_val').value||$('wdOFDate').value||todayISO();
  const rec={name:$('wdOFName').value.trim(),date,note:$('wdOFNote').value.trim(),itemIds:ui.pickItems.slice()};
  if(!rec.itemIds.length){ toast('请至少挑一件单品'); return; }
  if(editingOutfit){ const o=DATA.outfits.find(x=>x.id===editingOutfit); if(o) Object.assign(o,rec); toast('已更新'); }
  else { DATA.outfits.push(Object.assign({id:bid(),created:Date.now()},rec)); toast('已保存搭配'); }
  save(); closeOutfitForm(); render();
}
function deleteOutfitForm(){
  if(!editingOutfit) return;
  if(!confirm('删除这套搭配？')) return;
  DATA.outfits=DATA.outfits.filter(x=>x.id!==editingOutfit);
  save(); closeOutfitForm(); render(); toast('已删除');
}
function genOutfit(mode){
  if(!DATA.items.length){ toast('衣橱里还没有单品，先录入几件吧'); return; }
  const pick=arr=>arr.length?arr[Math.floor(Math.random()*arr.length)]:null;
  const byCat=c=>DATA.items.filter(it=>it.cat===c);
  const neutral=['黑','白','灰','米','棕'];
  const score=it=>(it.season==='四季'||it.season==='夏'?1:0)+(neutral.includes(it.color)?2:0)+Math.random()*(mode==='smart'?1:9);
  const best=arr=>arr.length?arr.slice().sort((a,b)=>score(b)-score(a))[0]:null;
  const choose=mode==='smart'?best:pick;
  const ids=[];
  const dresses=byCat('dress');
  if(dresses.length && Math.random()<(mode==='smart'?.45:.5)){ const d=choose(dresses); if(d) ids.push(d.id); }
  else {
    const t=choose(byCat('top')), b=choose(byCat('bottom'));
    if(t) ids.push(t.id); if(b) ids.push(b.id);
  }
  const o=choose(byCat('outer')); if(o && Math.random()<.55) ids.push(o.id);
  const s=choose(byCat('shoes')); if(s) ids.push(s.id);
  const bag=choose(byCat('bag')); if(bag && Math.random()<.6) ids.push(bag.id);
  const acc=choose(byCat('acc')); if(acc && Math.random()<.4) ids.push(acc.id);
  if(!ids.length){ toast('没有可用于搭配的单品'); return; }
  openOutfitForm(null,ids);
  toast(mode==='smart'?'✨ 按当季与百搭色系推荐了一套，可再调整':'🎲 随机搭了一套，可再调整');
}

/* ---------- 日记表单 ---------- */
function ensureDiaryOverlay(){
  if($('wdDiaryOverlay')) return;
  const div=document.createElement('div'); div.className='overlay'; div.id='wdDiaryOverlay'; div.hidden=true;
  div.innerHTML=`
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="wdDyTitle">记一天穿搭</h2><button class="icon-btn close" id="wdDyClose" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="record-form">
        <div class="field"><label>日期</label><input type="text" id="wdDyDate" class="date-wheel-trigger" readonly placeholder="点击选择年月日"><input type="hidden" id="wdDyDate_val"></div>
        <div class="field"><label>关联搭配</label><select id="wdDyOutfit"><option value="">不关联</option></select></div>
        <div class="wd-form-img" id="wdDyImgWrap"><img id="wdDyImg" alt="" hidden><div class="wd-img-acts"><button type="button" class="wd-img-btn" id="wdDyCamBtn">📷 拍照</button><button type="button" class="wd-img-btn" id="wdDyImgBtn">🖼️ 选照片</button></div></div>
        <div class="field"><label>备注</label><input type="text" id="wdDyNote" placeholder="如： comfort day" maxlength="80"></div>
        <div class="form-actions">
          <button type="button" class="btn danger" id="wdDyDelete" hidden>删除</button>
          <button type="button" class="btn ghost" id="wdDyCancel">取消</button>
          <button type="button" class="btn solid" id="wdDySave">保存</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  $('wdDyClose').onclick=closeDiaryForm; $('wdDyCancel').onclick=closeDiaryForm;
  div.addEventListener('click',e=>{ if(e.target===div) closeDiaryForm(); });
  const pickDiary=f=>compressImg(f,1000,.68).then(d=>{ pendingDiaryImg=d; previewDiaryImg(d); }).catch(()=>toast('图片处理失败'));
  $('wdDyCamBtn').onclick=()=>filePicker(pickDiary,true);
  $('wdDyImgBtn').onclick=()=>filePicker(pickDiary,false);
  $('wdDySave').onclick=saveDiaryForm; $('wdDyDelete').onclick=deleteDiaryForm;
}
let editingDiary=null, pendingDiaryImg='';
function previewDiaryImg(d){ const img=$('wdDyImg'); if(d){ img.src=d; img.hidden=false; } else { img.src=''; img.hidden=true; } }
function openDiaryForm(id){
  ensureDiaryOverlay();
  editingDiary=id||null; const d=id?DATA.diary.find(x=>x.id===id):null;
  $('wdDyTitle').textContent=d?'编辑日记':'记一天穿搭';
  $('wdDyDate').value=d?d.date||todayISO():todayISO();
  $('wdDyDate_val').value=$('wdDyDate').value;
  $('wdDyOutfit').innerHTML='<option value="">不关联</option>'+DATA.outfits.map(o=>`<option value="${o.id}" ${d&&d.outfitId===o.id?'selected':''}>${esc(o.name||'一套穿搭')} (${o.date||''})</option>`).join('');
  pendingDiaryImg=d?d.img||'':''; previewDiaryImg(pendingDiaryImg);
  $('wdDyNote').value=d?d.note||'':'';
  $('wdDyDelete').hidden=!d;
  $('wdDiaryOverlay').hidden=false;
}
function closeDiaryForm(){ $('wdDiaryOverlay').hidden=true; editingDiary=null; pendingDiaryImg=''; }
function saveDiaryForm(){
  const date=$('wdDyDate_val').value||$('wdDyDate').value||todayISO();
  const rec={date,outfitId:$('wdDyOutfit').value,note:$('wdDyNote').value.trim(),img:pendingDiaryImg};
  if(editingDiary){ const d=DATA.diary.find(x=>x.id===editingDiary); if(d) Object.assign(d,rec); toast('已更新'); }
  else { DATA.diary.push(Object.assign({id:bid(),created:Date.now()},rec)); toast('已记录'); }
  save(); closeDiaryForm(); render();
}
function deleteDiaryForm(){
  if(!editingDiary) return;
  if(!confirm('删除这条日记？')) return;
  DATA.diary=DATA.diary.filter(x=>x.id!==editingDiary);
  save(); closeDiaryForm(); render(); toast('已删除');
}

/* ---------- 对外接口（Excel 图片分片，规避单格 32767 字符上限） ---------- */
const IMG_CHUNK=30000, IMG_SPLIT='\u0000';
function exportRows(){
  const itemHead=['单品ID','名称','品类','颜色','品牌','季节','备注','图片','录入时间'];
  const ofHead=['搭配ID','名称','日期','单品ID列表','备注'];
  const dyHead=['日记ID','日期','关联搭配ID','图片','备注'];
  const imgHead=['目标类型','目标ID','片段序号','图片数据'];
  const itemRows=DATA.items.map(it=>[it.id,it.name||'',it.cat||'',it.color||'',it.brand||'',it.season||'四季',it.note||'',it.img?'1':'',it.created||'']);
  const ofRows=DATA.outfits.map(o=>[o.id,o.name||'',o.date||'',(o.itemIds||[]).join(' '),o.note||'']);
  const dyRows=DATA.diary.map(d=>[d.id,d.date||'',d.outfitId||'',d.img?'1':'',d.note||'']);
  const imgRows=[];
  const pushImg=(type,id,data)=>{
    if(!data) return;
    const s=String(data);
    for(let i=0,p=1;i<s.length;i+=IMG_CHUNK,p++) imgRows.push([type,id,p,'~'+s.slice(i,i+IMG_CHUNK)]);
  };
  DATA.items.forEach(it=>pushImg('item',it.id,it.img));
  DATA.diary.forEach(d=>pushImg('diary',d.id,d.img));
  return [
    ['衣橱单品',itemHead,itemRows,[14,24,10,8,14,8,24,6,16]],
    ['衣橱搭配',ofHead,ofRows,[14,24,14,40,24]],
    ['衣橱日记',dyHead,dyRows,[14,14,14,6,30]],
    ['衣橱图片',imgHead,imgRows,[10,16,10,60]]
  ];
}
function importFromRows(wb){
  if(!wb.Sheets['衣橱单品']) return false;
  const getRows=name=>wb.Sheets[name]?XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!=='')):[];
  const S=(r,i)=>String(r==null||r[i]==null?'':r[i]).trim();
  const items=getRows('衣橱单品').map(r=>({id:S(r,0)||bid(),name:S(r,1),cat:S(r,2)||'top',color:S(r,3),brand:S(r,4),season:S(r,5)||'四季',note:S(r,6),img:'',created:Number(S(r,8))||Date.now()}));
  const outfits=getRows('衣橱搭配').map(r=>({id:S(r,0)||bid(),name:S(r,1),date:S(r,2),itemIds:S(r,3).split(/\s+/).filter(Boolean),note:S(r,4),created:Date.now()})).filter(o=>o.itemIds.length||o.name);
  const diary=getRows('衣橱日记').map(r=>({id:S(r,0)||bid(),date:S(r,1),outfitId:S(r,2),img:'',note:S(r,4),created:Date.now()}));
  // 还原分片图片
  const imgMap={};
  getRows('衣橱图片').forEach(r=>{
    const type=S(r,0), id=S(r,1), idx=parseInt(S(r,2),10)||0;
    let chunk=String(r[3]==null?'':r[3]);
    if(!type||!id||!chunk) return;
    if(chunk.charAt(0)==='~') chunk=chunk.slice(1);
    const k=type+IMG_SPLIT+id;
    (imgMap[k]=imgMap[k]||[]).push({idx,chunk});
  });
  Object.keys(imgMap).forEach(k=>{
    const data=imgMap[k].sort((a,b)=>a.idx-b.idx).map(x=>x.chunk).join('');
    if(!data) return;
    const sep=k.indexOf(IMG_SPLIT), type=k.slice(0,sep), id=k.slice(sep+1);
    if(type==='item'){ const it=items.find(x=>x.id===id); if(it) it.img=data; }
    else if(type==='diary'){ const d=diary.find(x=>x.id===id); if(d) d.img=data; }
  });
  DATA={items:items.filter(it=>it.name||it.img),outfits,diary:diary.filter(d=>d.date||d.note||d.img)}; save(); if(container) render(); return true;
}
function clearAll(){
  if(!confirm('确定清空全部衣橱单品、搭配与日记？建议先导出备份。')) return;
  DATA={items:[],outfits:[],diary:[]}; save(); if(container) render(); toast('已清空');
}
function getSummary(){ return {items:DATA.items.length,outfits:DATA.outfits.length,diary:DATA.diary.length}; }

window.WardrobeModule={ renderInto, exportRows, importFromRows, clearAll, getSummary };
})();
