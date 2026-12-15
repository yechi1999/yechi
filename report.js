/* ==================== 每周生活报告（纯本地，按自然周聚合全部数据） ==================== */
(function(){
const KEY='weekly_report_v1';
const $=id=>document.getElementById(id);
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function read(key,fb){ try{ const v=localStorage.getItem(key); return v?JSON.parse(v):fb; }catch(e){ return fb; } }
function ymd(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function parseD(s){ const m=String(s||'').slice(0,10).match(/(\d{4})-(\d{2})-(\d{2})/); return m?new Date(+m[1],+m[2]-1,+m[3]):null; }
function dayOf(s){ return String(s||'').slice(0,10); }
function clamp(n,a,b){ return Math.max(a,Math.min(b,n)); }
function money(n){ return '¥'+Number(n||0).toLocaleString('zh-CN',{maximumFractionDigits:0}); }

/* 周计算：offset 0=本周，-1=上周…… 返回 [周一, 周日] 的 YYYY-MM-DD */
function weekRange(offset){
  const now=new Date(); const day=now.getDay(); // 0=日
  const toMon=(day+6)%7;
  const mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-toMon+offset*7);
  const sun=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+6);
  return {mon:ymd(mon),sun:ymd(sun),monObj:mon,sunObj:sun};
}
function weekKey(mon){ return mon; } // 用周一日期作为周唯一标识
function weekLabel(r){
  const a=parseD(r.mon), b=parseD(r.sun);
  const f=d=>(d.getMonth()+1)+'月'+d.getDate()+'日';
  const yr=a.getFullYear()!==b.getFullYear()?a.getFullYear()+'年':'';
  return yr+f(a)+' - '+f(b);
}
function inWeek(d,mon,sun){ const x=dayOf(d); return !!x && x>=mon && x<=sun; }

/* ---------- 从全部数据源聚合某一周 ---------- */
function collect(r){
  const mon=r.mon, sun=r.sun;
  const savings=read('savings_workbench_v1',[]);
  const expense=read('expense_workbench_v1',[]);
  const body=read('body_workbench_v1',{weights:[],exercise:[],measure:[],periodStarts:[]});
  const habits=read('habit_workbench_v1',{habits:[],categories:[]});
  const todo=read('todo_workbench_v1',{items:[],categories:[]});
  const wish=read('wish_workbench_v1',{items:[]});
  const murmur=read('murmur_workbench_v1',{notes:[],groups:[]});
  const extra=read('savings_extra_v1',{gjj:0,ylj:0});

  const M={mon,sun};
  // 花销
  const exWeek=expense.filter(x=>inWeek(x.date,mon,sun));
  M.expenseTotal=exWeek.reduce((s,x)=>s+(+x.amount||0),0);
  M.expenseCount=exWeek.length;
  const exCat={}; exWeek.forEach(x=>{ const c=x.category||'其他'; exCat[c]=(exCat[c]||0)+(+x.amount||0); });
  M.expenseTop=Object.keys(exCat).sort((a,b)=>exCat[b]-exCat[a]).slice(0,3).map(c=>({c,v:exCat[c]}));
  // 存款（本周新增）
  const svWeek=savings.filter(x=>inWeek(x.start||x.created,mon,sun));
  M.saveAdded=svWeek.reduce((s,x)=>s+(+x.amount||0),0);
  M.saveCount=svWeek.length;
  // 运动
  const ex=(body.exercise||[]).filter(x=>inWeek(x.date,mon,sun));
  M.exDays=new Set(ex.filter(x=>x.done).map(x=>dayOf(x.date))).size;
  M.exTimes=ex.filter(x=>x.done).length;
  M.exKcal=ex.filter(x=>x.done).reduce((s,x)=>s+(+x.kcal||0),0);
  const exItems={}; ex.filter(x=>x.done).forEach(x=>{ const it=x.item||'运动'; exItems[it]=(exItems[it]||0)+1; });
  M.exTop=Object.keys(exItems).sort((a,b)=>exItems[b]-exItems[a]).slice(0,3);
  // 体重
  const ws=(body.weights||[]).filter(x=>inWeek(x.date,mon,sun)&&(x.morning||x.evening))
    .sort((a,b)=>dayOf(a.date).localeCompare(dayOf(b.date)));
  M.weightDays=ws.length;
  if(ws.length>=2){
    const wv=x=>+(x.evening||x.morning);
    M.weightStart=wv(ws[0]); M.weightEnd=wv(ws[ws.length-1]);
    M.weightDelta=+(M.weightEnd-M.weightStart).toFixed(1);
  }
  // 习惯
  const hs=habits.habits||[];
  let expected=0, actual=0, activeSet=new Set();
  hs.forEach(h=>{
    const freq=h.freq||'daily', times=Math.max(1,+h.times||1);
    let need;
    if(freq==='weekly') need=Math.max(1,(h.weekdays||[1,2,3,4,5,6,0]).length);
    else if(freq==='interval') need=Math.max(1,Math.round(7/Math.max(1,+h.interval||1)));
    else need=7;
    expected+=need*times;
    const c=(h.checks||[]).filter(d=>inWeek(d,mon,sun)).length;
    actual+=c; if(c>0) activeSet.add(h.id);
  });
  M.habitCount=hs.length;
  M.habitExpected=expected;
  M.habitActual=actual;
  M.habitActive=activeSet.size;
  M.habitRate=expected?clamp(Math.round(actual/expected*100),0,100):0;
  // 待办
  const its=todo.items||[];
  M.todoDone=its.filter(t=>t.done&&inWeek(t.doneTime||t.created,mon,sun)).length;
  M.todoNew=its.filter(t=>inWeek(t.created,mon,sun)).length;
  M.todoPending=its.filter(t=>!t.done).length;
  // 心愿
  const wi=wish.items||[];
  M.wishDone=wi.filter(x=>x.done&&inWeek(x.date,mon,sun)).length;
  M.wishNew=wi.filter(x=>inWeek(x.date,mon,sun)).length;
  // 自言自语（本周碎碎念）
  const msgs=[];
  (murmur.notes||[]).forEach(n=>(n.msgs||[]).forEach(m=>{
    if(inWeek(m.time,mon,sun) && (m.text||'').trim() && m.type!=='sys') msgs.push(m.text);
  }));
  M.murmurCount=msgs.length;
  const POS=/开心|快乐|高兴|很棒|太棒|顺利|满足|幸福|喜欢|热爱|美好|收获|进步|加油|成功|舒服|宁静|感恩|期待|兴奋|惊喜|完美|轻松|满意|治愈|不错|挺好|很好|爱了|赞/g;
  const NEG=/累|疲惫|疲劳|烦|焦虑|压力|难过|低落|孤独|迷茫|失眠|担心|害怕|生气|沮丧|无聊|空虚|崩溃|emo|委屈|心累|烦心|难受|不安|纠结|摆烂|放弃|好累/g;
  let pos=0,neg=0;
  msgs.forEach(t=>{ pos+=(t.match(POS)||[]).length; neg+=(t.match(NEG)||[]).length; });
  M.posWords=pos; M.negWords=neg;
  M.sampleMsgs=msgs.slice(-3);
  // 学习相关关键词
  const LERN=/学习|读书|阅读|背书|单词|英语|课程|上课|复习|笔记|考试|听课|网课|编程|技能|考证|刷题|考研|雅思|托福|听书|做题|练习/;
  M.learnChecks=hs.filter(h=>LERN.test(h.name||'')).reduce((s,h)=>s+(h.checks||[]).filter(d=>inWeek(d,mon,sun)).length,0);
  M.learnWish=wi.filter(x=>LERN.test(x.text||'')&&x.done&&inWeek(x.date,mon,sun)).length;
  M.learnMsgs=msgs.filter(t=>LERN.test(t)).length;
  // 记录活跃天数（任意模块有记录）
  const days=new Set();
  exWeek.forEach(x=>days.add(dayOf(x.date)));
  ex.forEach(x=>days.add(dayOf(x.date)));
  ws.forEach(x=>days.add(dayOf(x.date)));
  hs.forEach(h=>(h.checks||[]).forEach(d=>{ if(inWeek(d,mon,sun)) days.add(dayOf(d)); }));
  its.forEach(t=>{ if(inWeek(t.doneTime||t.created,mon,sun)) days.add(dayOf(t.doneTime||t.created)); });
  wi.forEach(x=>{ if(inWeek(x.date,mon,sun)) days.add(dayOf(x.date)); });
  msgs.forEach((_,i)=>{}); // 碎碎念日期单独在 murmur 内不易取，忽略
  M.activeDays=days.size;
  M.anyData=days.size>0 || msgs.length>0;
  return M;
}

/* ---------- 规则引擎：由数据生成各维度归纳与建议 ---------- */
function buildSections(M){
  const S=[];
  // 1. 心理
  {
    let tone='平稳', summary, advice;
    if(!M.anyData){
      summary='这一周还没有留下记录。哪怕只是写一句心情，也是和自己对话的开始。';
      advice='试着在「自言自语」里记下一句话——今天的感受、一个小烦恼或小确幸，都可以。';
    }else if(M.murmurCount===0){
      summary='这周记录了不少生活轨迹，但没有留下碎碎念。你的行动力不错，情绪的出口也许可以再多留一点。';
      advice='每天花一分钟写下此刻的心情，情绪被看见，才不会积压。';
    }else if(M.negWords>M.posWords*1.5){
      tone='需关照';
      summary=`这周写了 ${M.murmurCount} 条碎碎念，其中有些疲惫和低落的时刻。你愿意把它们写下来，本身就是在照顾自己。`;
      advice='给自己安排一件纯粹取悦自己的小事吧。情绪低落时先接纳它，不必急着振作——你已经做得很好了。';
    }else if(M.posWords>M.negWords){
      tone='积极';
      summary=`这周留下了 ${M.murmurCount} 条碎碎念，积极的声音明显更多，心态舒展而明亮。${M.todoDone?`还划掉了 ${M.todoDone} 件待办，掌控感满满。`:''}`;
      advice='把这份好状态记下来：是什么让这周心情不错？找到它，下次低落时就知道该做什么了。';
    }else{
      summary=`这周写了 ${M.murmurCount} 条碎碎念，情绪有起有伏，像真实的生活本身。平稳也是一种力量。`;
      advice='继续用碎碎念记录日常，回看时会发现：大多数担心的事，最后都过去了。';
    }
    S.push({icon:'💗',title:'心理状态',tone,summary,advice,metrics:[['碎碎念',M.murmurCount+' 条'],['积极/消极词',M.posWords+' / '+M.negWords]]});
  }
  // 2. 学习
  {
    let tone='平稳', summary, advice;
    const learnTotal=M.learnChecks+M.learnWish+M.learnMsgs;
    if(!M.anyData){
      summary='这周没有学习相关的记录。学习不一定是埋头苦读，读几页书、听一段课都算数。';
      advice='把「读书」或「学习」加进习惯打卡，哪怕每天 10 分钟，积累会看得见。';
    }else if(learnTotal>=5){
      tone='积极';
      summary=`这周在学习上持续投入：相关习惯打卡 ${M.learnChecks} 次${M.learnWish?`，完成 ${M.learnWish} 个学习目标`:''}${M.learnMsgs?`，还记下 ${M.learnMsgs} 条学习感悟`:''}。保持得很稳。`;
      advice='试着把学到的东西用自己的话复述一遍，或写进碎碎念。教给别人是最深的吸收。';
    }else if(learnTotal>0){
      summary=`这周有 ${learnTotal} 次学习相关的投入，虽然不多，但每一步都算数。`;
      advice='给学习固定一个小时间段（比如睡前 15 分钟），固定比强度更容易坚持。';
    }else{
      summary='这周没有记录到学习相关的活动。没关系，学习的形式可以很轻。';
      advice='挑一本想读的书，先读一页试试。开始，往往比坚持更难。';
    }
    S.push({icon:'📚',title:'学习成长',tone,summary,advice,metrics:[['习惯打卡',M.learnChecks+' 次'],['目标完成',M.learnWish+' 个'],['学习碎念',M.learnMsgs+' 条']]});
  }
  // 3. 习惯成长
  {
    let tone, summary, advice;
    if(!M.habitCount){
      tone='平稳';
      summary='还没有创建习惯。习惯是成长最小的单元，从一件小事开始就好。';
      advice='去「习惯」页加一个你最想养成的小习惯，比如喝水、早睡、拉伸。';
    }else if(M.habitRate>=80){
      tone='积极';
      summary=`这周习惯完成率 ${M.habitRate}%，${M.habitActive} 个习惯有打卡记录，共打卡 ${M.habitActual} 次。节奏非常稳，了不起。`;
      advice='可以考虑给表现最好的习惯加一点点难度，或者把它设成「每周」减轻负担——找到能长期做下去的节奏最重要。';
    }else if(M.habitRate>=40){
      tone='平稳';
      summary=`这周习惯完成率 ${M.habitRate}%，打卡 ${M.habitActual}/${M.habitExpected} 次。有在坚持，也有几天落下了。`;
      advice='别追求满分，先把完成率提到 60% 就好。落下一天不代表失败，第二天接上就是胜利。';
    }else{
      tone='需关照';
      summary=`这周习惯完成率 ${M.habitRate}%，打卡 ${M.habitActual} 次。可能这周节奏被打乱了，这很正常。`;
      advice='是不是目标定得太满了？试着减少习惯数量，或调低每天的次数，先保证能完成。';
    }
    S.push({icon:'🌱',title:'习惯养成',tone,summary,advice,metrics:[['完成率',M.habitRate+'%'],['打卡',M.habitActual+'/'+M.habitExpected+' 次'],['进行中',M.habitActive+' 个']]});
  }
  // 4. 身体健康
  {
    let tone, summary, advice;
    const metric=[['运动',M.exDays+' 天'],['消耗',M.exKcal+' 千卡']];
    if(M.weightDelta!==undefined){ metric.push(['体重变化',(M.weightDelta>0?'+':'')+M.weightDelta+' kg']); }
    if(!M.anyData){
      tone='平稳'; summary='这周没有身体相关的记录。关注身体，是长期主义的第一步。';
      advice='去「身材」页记一次体重，或加一条运动打卡，从了解自己开始。';
    }else if(M.exDays>=4){
      tone='积极';
      summary=`这周运动了 ${M.exDays} 天，消耗约 ${M.exKcal} 千卡${M.exTop.length?`，最常见的是「${M.exTop.join('、')}」`:''}。身体的活力看得见。${M.weightDelta!==undefined?`体重变化 ${M.weightDelta>0?'+':''}${M.weightDelta} kg，继续观察趋势就好。`:''}`;
      advice='保持这个频率就很棒。记得给肌肉恢复的时间，休息也是训练的一部分。';
    }else if(M.exDays>0){
      summary=`这周运动了 ${M.exDays} 天，消耗约 ${M.exKcal} 千卡。有动起来，就是好的开始。`;
      advice='把目标定成「每周 3 次、每次 20 分钟」，比追求高强度更容易坚持。';
    }else{
      tone='需关照';
      summary=M.weightDays?`这周记录了 ${M.weightDays} 天体重，但还没有运动打卡。记录体重已经是很好的自我观察。`:'这周没有运动记录。忙碌的时候，身体最容易被忽略。';
      advice='不必去健身房，饭后散步 20 分钟也算运动。先让身体动起来。';
    }
    S.push({icon:'💪',title:'身体健康',tone,summary,advice,metrics:metric});
  }
  // 5. 财务
  {
    let tone, summary, advice;
    const metric=[['存入',money(M.saveAdded)],['花销',money(M.expenseTotal)]];
    if(!M.anyData){
      tone='平稳'; summary='这周没有收支记录。了解钱去哪儿了，是掌控生活的开始。';
      advice='在「存款」「花销」里记几笔，月底回看时会更清楚自己的节奏。';
    }else if(M.saveAdded>0&&M.saveAdded>=M.expenseTotal){
      tone='积极';
      summary=`这周存入 ${money(M.saveAdded)}，花销 ${money(M.expenseTotal)}，存下的比花掉的多，财务节奏很健康。${M.expenseTop.length?`花销最多的是「${M.expenseTop[0].c}」。`:''}`;
      advice='保持这份储蓄意识。可以给存款设一个小目标，看着数字增长会很有动力。';
    }else if(M.expenseTotal>0){
      tone=M.saveAdded>0?'平稳':'需关照';
      summary=`这周花销 ${money(M.expenseTotal)}，共 ${M.expenseCount} 笔${M.expenseTop.length?`，主要在「${M.expenseTop.map(x=>x.c).join('、')}」`:''}${M.saveAdded?`，同时存入 ${money(M.saveAdded)}`:''}。`;
      advice='回看一下最大的那笔花销：是必要的，还是一时冲动？给非必要开支留个缓冲，会更有安全感。';
    }else{
      summary=`这周存入 ${money(M.saveAdded)}，没有记录花销。${M.saveAdded?'存钱的感觉很踏实。':''}`;
      advice='坚持记账，哪怕只记大额支出，也能看清钱的流向。';
    }
    S.push({icon:'💰',title:'财务收支',tone,summary,advice,metrics:metric});
  }
  // 6. 生活节奏
  {
    let tone, summary, advice;
    const doneTotal=M.todoDone+M.wishDone;
    if(!M.anyData){
      tone='平稳'; summary='这周生活记录比较少。给自己一点耐心，慢慢来。';
      advice='从完成一件小待办开始，划掉它时的满足感，会带你进入正循环。';
    }else if(M.activeDays>=5&&doneTotal>0){
      tone='积极';
      summary=`这周有 ${M.activeDays} 天留下了记录，完成 ${M.todoDone} 件待办${M.wishDone?`、达成 ${M.wishDone} 个心愿`:''}。生活被你安排得井井有条。`;
      advice='别忘了给自己留一点「什么都不做」的时间。持续向前的人，更要学会休息。';
    }else if(doneTotal>0){
      summary=`这周完成 ${M.todoDone} 件待办${M.wishDone?`、达成 ${M.wishDone} 个心愿`:''}，还有 ${M.todoPending} 件待办在做。稳步推进中。`;
      advice='待办太多时，先挑最重要的三件完成。清单的意义是帮你聚焦，不是制造焦虑。';
    }else{
      tone='需关照';
      summary=`这周有 ${M.activeDays} 天记录，但还没有完成待办。${M.todoPending?`手上有 ${M.todoPending} 件待办在等待。`:''}`;
      advice='挑一件最小、最容易的事先做掉。行动会带来行动，动力是做出来的，不是等来的。';
    }
    S.push({icon:'🗓️',title:'生活节奏',tone,summary,advice,metrics:[['活跃天数',M.activeDays+' 天'],['完成待办',M.todoDone+' 件'],['达成心愿',M.wishDone+' 个']]});
  }
  return S;
}

function buildReport(offset){
  const r=weekRange(offset), M=collect(r), sections=buildSections(M);
  const good=sections.filter(s=>s.tone==='积极').map(s=>s.title);
  const care=sections.filter(s=>s.tone==='需关照').map(s=>s.title);
  let overview;
  if(!M.anyData){
    overview='这一周还是一张白纸，随时可以写上第一笔。';
  }else if(good.length>=3){
    overview=`这是充实而有光的一周——${good.slice(0,3).join('、')}都稳步向前。继续保持这份节奏 ✨`;
  }else if(good.length>0){
    overview=`这周在${good.join('、')}上有不错的进展，其他方面慢慢调整就好 🌿`;
  }else if(care.length>=2){
    overview=`这周也许有些疲惫，${care.slice(0,2).join('、')}值得多留意。给自己多一点温柔 🤍`;
  }else{
    overview='平稳踏实的一周，日子在自己的节奏里慢慢展开 🍊';
  }
  const highlights=sections.filter(s=>s.tone==='积极').map(s=>`${s.icon} ${s.title}：${s.metrics.map(m=>m[0]+' '+m[1]).join(' · ')}`).slice(0,3);
  const focus=care.length?`下周多关照一下「${care.join('、')}」——不必面面俱到，挑一件最想改善的就好。`:'下周继续保持现在的节奏，记得也留些时间给自己。';
  return {
    key:weekKey(r.mon), range:weekLabel(r), mon:r.mon,
    generatedAt:new Date().toISOString(),
    snapshot:snapshotOf(M),
    overview, sections, highlights, focus,
    activeDays:M.activeDays
  };
}
function snapshotOf(M){
  return [M.expenseCount,M.saveCount,M.exTimes,M.habitActual,M.todoDone,M.wishDone,M.murmurCount].join('|');
}

/* ---------- 缓存 ---------- */
function loadCache(){ return read(KEY,{}); }
function getReport(offset,force){
  const r=weekRange(offset), k=weekKey(r.mon);
  const cache=loadCache();
  const fresh=buildReport(offset);
  if(force||!cache[k]||cache[k].snapshot!==fresh.snapshot){
    // 数据变了就重新生成；否则用缓存（保留原生成时间）
    cache[k]=fresh; try{ localStorage.setItem(KEY,JSON.stringify(cache)); }catch(e){}
    return fresh;
  }
  return cache[k];
}

/* ---------- 渲染 ---------- */
let offset=0;
function toneCls(t){ return t==='积极'?'good':(t==='需关照'?'warn':'calm'); }
function sectionHTML(s){
  const met=s.metrics.map(m=>`<span class="wr-metric"><b>${esc(m[1])}</b>${esc(m[0])}</span>`).join('');
  return `<div class="wr-sec ${toneCls(s.tone)}">
    <div class="wr-sec-h"><span class="wr-ico">${s.icon}</span><span class="wr-sec-t">${esc(s.title)}</span><span class="wr-tone">${esc(s.tone)}</span></div>
    <div class="wr-metrics">${met}</div>
    <p class="wr-summary">${esc(s.summary)}</p>
    <p class="wr-advice"><b>💡 建议</b> ${esc(s.advice)}</p>
  </div>`;
}
function html(){
  const rep=getReport(offset,false);
  const canNext=offset<0;
  return `<div class="wr-card">
    <div class="wr-head">
      <div class="wr-h-left"><div class="wr-title">📈 每周生活报告</div><div class="wr-range">${esc(rep.range)}</div></div>
      <div class="wr-nav">
        <button type="button" data-wr="prev" title="上一周">‹</button>
        <button type="button" data-wr="now" class="${offset===0?'on':''}">本周</button>
        <button type="button" data-wr="next" title="下一周" ${canNext?'':'disabled'}>›</button>
      </div>
    </div>
    <div class="wr-overview">${esc(rep.overview)}</div>
    ${rep.highlights.length?`<div class="wr-highlights"><div class="wr-hl-t">✨ 本周亮点</div>${rep.highlights.map(h=>`<div class="wr-hl">${esc(h)}</div>`).join('')}</div>`:''}
    <div class="wr-grid">${rep.sections.map(sectionHTML).join('')}</div>
    <div class="wr-focus"><span class="wr-focus-t">🎯 下周重点</span><span>${esc(rep.focus)}</span></div>
    <div class="wr-foot"><span>生成于 ${new Date(rep.generatedAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span><button type="button" data-wr="regen">↻ 重新生成</button></div>
  </div>`;
}
function paint(container){
  container.innerHTML=html();
  container.querySelectorAll('[data-wr]').forEach(b=>b.addEventListener('click',e=>{
    e.stopPropagation();
    const a=b.dataset.wr;
    if(a==='prev') offset-=1;
    else if(a==='next'){ if(offset<0) offset+=1; }
    else if(a==='now') offset=0;
    else if(a==='regen'){ getReport(offset,true); }
    paint(container);
  }));
}
function renderInto(container){ if(container) paint(container); }

window.ReportModule={renderInto,buildReport,getReport,weekRange};
})();
