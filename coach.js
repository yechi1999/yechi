/* ==================== 本地 AI 健身教练：基于体重/围度/运动数据的规则引擎 ==================== */
(function(){
function num(v){ const n=parseFloat(v); return isFinite(n)?n:null; }
function dayDiff(a,b){ return Math.round((new Date(a+'T00:00:00')-new Date(b+'T00:00:00'))/86400000); }
function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
const MNAMES={waist:'腰围',thigh:'大腿围',calf:'小腿围',hip:'臀围',chest:'胸围',upperArm:'手臂围',foreArm:'小臂围',head:'头围'};

function analyze(D){
  const tips=[], plans=[];
  const w=(D.weights||[]).filter(x=>num(x.morning)||num(x.evening)).slice().sort((a,b)=>a.date.localeCompare(b.date));
  const ex=(D.exercise||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));
  const ms=(D.measure||[]).slice().sort((a,b)=>a.month.localeCompare(b.month));
  const profile=D.profile||{};
  const height=num(profile.height), gender=profile.gender;

  // ---- 体重分析 ----
  let wText='还没有体重记录，先从今天称一次开始吧 📏';
  if(w.length>=2){
    const last=w[w.length-1], prev=w[w.length-2];
    const lastW=num(last.morning)||num(last.evening), prevW=num(prev.morning)||num(prev.evening);
    const diff=+(lastW-prevW).toFixed(2);
    const span=dayDiff(last.date,prev.date)||1;
    // 近7天趋势
    const weekAgo=w.filter(x=>dayDiff(last.date,x.date)<=7);
    let trend=0;
    if(weekAgo.length>=2){
      const firstW=num(weekAgo[0].morning)||num(weekAgo[0].evening);
      trend=+(lastW-firstW).toFixed(2);
    }
    if(Math.abs(diff)<0.3) wText=`最近体重稳定在 ${lastW}kg，波动很小，保持得不错！`;
    else if(diff<0) wText=`最近一次比上次轻了 ${Math.abs(diff)}kg，方向很好，继续加油 💪`;
    else wText=`最近一次比上次重了 ${diff}kg，别慌，短期波动很正常，看长期趋势更准。`;
    if(trend<-0.5) tips.push(`近一周下降 ${Math.abs(trend)}kg，进度偏快，注意别过度节食，保证蛋白质摄入。`);
    else if(trend>0.8) tips.push(`近一周上升 ${trend}kg，留意饮食和作息，适当增加活动量。`);
    else tips.push('体重趋势平稳，建议继续保持当前节奏，每周固定时间称量更容易看出变化。');
    if(last.morning&&last.evening){
      const gap=+(num(last.evening)-num(last.morning)).toFixed(2);
      if(gap>1) tips.push(`当天早晚体重差 ${gap}kg，偏大，可能与饮食/饮水有关，建议晚餐清淡一些。`);
    }
  } else if(w.length===1){
    const lastW=num(w[0].morning)||num(w[0].evening);
    wText=`已记录 ${lastW}kg，再坚持记录几天，教练就能帮你分析趋势啦。`;
    tips.push('建议每天固定早晨空腹称重，数据更稳定、更有参考价值。');
  }

  // ---- 身高/性别：BMI 与基础代谢（Mifflin-St Jeor） ----
  let bodyText='';
  let latestKg=null;
  if(w.length) latestKg=num(w[w.length-1].morning)||num(w[w.length-1].evening);
  if(height && latestKg){
    const hM=height/100;
    const bmi=+(latestKg/(hM*hM)).toFixed(1);
    let cat, catTip;
    if(bmi<18.5){ cat='偏瘦'; catTip='BMI 偏低，建议保证营养摄入，适当增加力量训练增肌。'; }
    else if(bmi<24){ cat='正常'; catTip='BMI 在正常范围，保持当前状态就很好。'; }
    else if(bmi<28){ cat='偏胖'; catTip='BMI 略高，建议控制精制碳水、增加有氧运动。'; }
    else { cat='偏高'; catTip='BMI 偏高，建议循序渐进减重，必要时咨询医生或营养师。'; }
    bodyText=`身高 ${height}cm、体重 ${latestKg}kg，BMI ${bmi}（${cat}）。`;
    tips.push(catTip);
    if(gender){
      // 基础代谢：男 = 10W+6.25H-5A+5；女 = 10W+6.25H-5A-161；年龄未知按 25 岁估算
      const age=25;
      const bmr=Math.round(10*latestKg + 6.25*height - 5*age + (gender==='male'?5:-161));
      const tdee=Math.round(bmr*1.375); // 轻中度活动系数
      bodyText+=` 估算基础代谢约 ${bmr} 千卡/天，日常总消耗约 ${tdee} 千卡。`;
      tips.push(`按${gender==='male'?'男性':'女性'}基础代谢估算，日常摄入建议接近 ${tdee} 千卡；减脂可在此基础上适度减少 300~500 千卡。`);
    }
  } else if(height && !latestKg){
    bodyText='已记录身高 '+height+'cm，称一次体重后教练就能帮你算 BMI 和基础代谢。';
  } else if(latestKg && !height){
    bodyText='在运动页点「身高性别」补充身高，教练可进一步分析 BMI 与基础代谢。';
  }

  // ---- 运动分析 ----
  let exText='还没有运动记录，动起来吧！';
  const month=todayStr().slice(0,7);
  const thisMonth=ex.filter(e=>e.date.startsWith(month));
  const days=new Set(thisMonth.map(e=>e.date)).size;
  const kcal=thisMonth.reduce((s,e)=>s+(parseInt(e.kcal)||0),0);
  const minutes=thisMonth.reduce((s,e)=>s+(parseInt(e.duration)||0),0);
  if(thisMonth.length){
    exText=`本月已运动 ${days} 天、${minutes} 分钟，消耗约 ${kcal} 千卡。`;
    if(days>=12) tips.push('本月运动频率很高，注意安排休息日，避免关节过度疲劳。');
    else if(days>=5) tips.push('运动频率不错，建议再加入 1-2 次力量训练，塑形效果更好。');
    else tips.push('本月运动偏少，建议每周至少 3 次、每次 30 分钟，循序渐进。');
  } else tips.push('本月还没运动，从每天 15 分钟快走开始，也算是很好的开始。');

  // ---- 围度分析 ----
  let mText='还没有围度记录，建议每月量一次腰围、臀围等，围度比体重更能反映塑形效果。';
  const validMs = ms.filter(r=>Object.keys(MNAMES).some(k=>num(r[k])!=null));
  if(validMs.length){
    const last=validMs[validMs.length-1];
    // 列出最近一次记录的各项围度数值（单条也能看到分析）
    const cur=[];
    Object.keys(MNAMES).forEach(k=>{ const a=num(last[k]); if(a!=null) cur.push(`${MNAMES[k]} ${a}cm`); });
    mText=`最近一次围度（${last.month}）：${cur.join('、')}。`;
    // 腰围健康判断（结合性别）
    const waistVal=num(last.waist), hipVal=num(last.hip);
    if(waistVal!=null){
      let wj;
      if(gender==='male') wj = waistVal>=90?'偏高（男性≥90cm 属中心性肥胖）':waistVal>=85?'接近临界（男性≥85cm 需注意）':'在正常范围';
      else if(gender==='female') wj = waistVal>=85?'偏高（女性≥85cm 属中心性肥胖）':waistVal>=80?'接近临界（女性≥80cm 需注意）':'在正常范围';
      else wj='（在运动页补充性别后，可给出更精准的腰围标准）';
      mText+=` 腰围 ${waistVal}cm${wj}。`;
      tips.unshift(`腰围 ${waistVal}cm${wj}，腰围是反映腹部脂肪最直观的指标。`);
    }
    if(waistVal!=null && hipVal!=null && hipVal>0){
      const whr=+(waistVal/hipVal).toFixed(2);
      const risk = gender==='male' ? whr>=0.9 : gender==='female' ? whr>=0.85 : null;
      tips.unshift(`腰臀比 ${whr}${risk===true?'，偏高，建议加强有氧与核心训练':risk===false?'，处于健康范围':'，补充性别后可判断健康区间'}。`);
    }
    // 与上次对比的变化
    if(validMs.length>=2){
      const prev=validMs[validMs.length-2];
      let changes=[];
      Object.keys(MNAMES).forEach(k=>{
        const a=num(last[k]), b=num(prev[k]);
        if(a!=null&&b!=null){ const d=+(a-b).toFixed(1); if(d!==0) changes.push(`${MNAMES[k]}${d<0?'↓':'↑'}${Math.abs(d)}cm`); }
      });
      mText+= changes.length?` 较上次：${changes.slice(0,4).join('、')}。`:' 较上次基本持平，继续保持。';
      if(changes.some(c=>c.includes('↓'))) tips.unshift('围度在下降，说明身体在悄悄变化，体重没动也不用着急。');
    } else {
      tips.unshift('围度建议每月固定同一时间测量，连续记录两个月以上，教练就能帮你分析变化趋势。');
    }
  }

  // ---- 生成计划建议 ----
  const lowEx=days<8;
  plans.push(lowEx?'本周计划：快走/慢跑 3 次 × 30 分钟 + 力量训练 2 次（深蹲、平板支撑各 3 组）。'
                :'本周计划：保持 4 次运动，其中 2 次有氧（40 分钟）+ 2 次力量训练，注意拉伸放松。');
  plans.push('饮食建议：每餐保证优质蛋白（鸡蛋/鱼/瘦肉/豆制品），主食粗细搭配，晚餐七分饱。');
  plans.push('作息建议：尽量 23 点前入睡，每天饮水 1500-2000ml，久坐每小时起身活动 3 分钟。');
  if(wText.indexOf('偏快')>=0) plans.push('特别提醒：减重偏快时把有氧降到每周 2 次，优先保证营养和睡眠。');

  return {wText,exText,mText,bodyText,tips:tips.slice(0,8),plans};
}

function coachCard(D){
  const a=analyze(D);
  return `
  <section class="fit-block coach-block" id="blockCoach">
    <div class="fit-head"><div class="fit-title"><span class="fit-emoji">🤖</span> AI 教练点评 <span class="coach-badge">本地生成</span></div></div>
    <div class="coach-inner">
      <div class="coach-summary">
        <div class="cs-line"><span>⚖️</span><p>${a.wText}</p></div>
        ${a.bodyText?`<div class="cs-line"><span>📐</span><p>${a.bodyText}</p></div>`:''}
        <div class="cs-line"><span>🏃</span><p>${a.exText}</p></div>
        <div class="cs-line"><span>📏</span><p>${a.mText}</p></div>
      </div>
      <div class="coach-subtitle">💡 教练小贴士</div>
      <ul class="coach-tips">${a.tips.map(t=>`<li>${t}</li>`).join('')}</ul>
      <div class="coach-subtitle">📋 下一步计划建议</div>
      <ul class="coach-plans">${a.plans.map(t=>`<li>${t}</li>`).join('')}</ul>
      <div class="coach-foot">以上建议基于你已记录的体重、围度与运动数据本地生成，仅供参考，不适请遵医嘱。</div>
    </div>
  </section>`;
}

window.CoachModule={ analyze, coachCard };
})();
