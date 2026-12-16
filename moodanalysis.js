/* ==================== 自言自语 · 心理分析与建议 ==================== */
/* 纯本地规则引擎：从全部碎碎念里提炼心理状态画像 + 可执行建议。不上传、不联网。 */
(function(){
  'use strict';

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  /* ---------- 词典 ---------- */
  const POSITIVE=['开心','快乐','高兴','幸福','满足','顺利','很棒','太棒','加油','期待','喜欢','热爱','美好','感动','成就','充实','宁静','放松','感谢','感恩','希望','惊喜','骄傲','舒服','满意','兴奋','愉快','幸运','治愈','踏实','搞定','成功','进步','坚持住了','不错','挺好','真好',' yay','哈哈','嘿嘿'];
  const NEGATIVE=['焦虑','压力','好累','很累','疲惫','难过','伤心','委屈','孤独','孤单','迷茫','烦躁','生气','愤怒','担心','害怕','恐惧','失眠','睡不着','崩溃','无奈','失落','沮丧','纠结','内耗','emo','抑郁','空虚','自卑','后悔','遗憾','讨厌','无聊','麻木','窒息','压抑','好烦','崩溃了','不想动','没意思','好难','撑不住','扛不住','累死了','烦死了','难受'];

  const THEMES=[
    {name:'工作事业', icon:'💼', words:['工作','上班','加班','领导','同事','老板','项目','汇报','职场','离职','跳槽','面试','客户','方案','会议','绩效','打卡上班']},
    {name:'感情关系', icon:'❤️', words:['对象','男朋友','女朋友','老公','老婆','恋爱','分手','吵架','相亲','暧昧','伴侣','喜欢的人','异地','表白','复合']},
    {name:'家庭亲情', icon:'🏠', words:['爸妈','父母','妈妈','爸爸','家人','孩子','婆婆','公婆','兄弟','姐妹','家里','回家','family']},
    {name:'健康身体', icon:'🌿', words:['身体','生病','吃药','医院','体检','睡眠','失眠','运动','减肥','体重','头疼','胃疼','感冒','健身','早睡']},
    {name:'学习成长', icon:'📚', words:['学习','看书','读书','考试','课程','考研','单词','英语','技能','提升','进步','刷题','网课','毕业']},
    {name:'财务金钱', icon:'💰', words:['钱','工资','存款','花销','理财','投资','买房','买车','房贷','负债','收入','还贷','攒钱','花钱']},
    {name:'自我觉察', icon:'🪞', words:['心情','情绪','感觉','反思','复盘','成长','改变','坚持','放弃','意义','价值','自己','未来','目标','规划','为什么','是不是','也许','其实']}
  ];

  const THEME_ADVICE={
    '工作事业':'工作占了不少心思，记得给自己划一条「工作 / 生活」的边界，别让職场情绪漫到家裡。',
    '感情关系':'关系里的点滴你都记在心上；沟通时多说「我需要什么」、少猜「他/她是不是」，往往更顺。',
    '家庭亲情':'家人是你重要的牵挂，照顾他们的同时，也别把自己的需求排到最后。',
    '健康身体':'你很在意身体状况，规律作息和小步运动，比偶尔的补救更管用。',
    '学习成长':'持续学习让你有成长感，把它拆成「每天一小步」，比立大目标更容易坚持。',
    '财务金钱':'你在意钱的去向，坚持记一笔、做好预算，心里会越来越踏实。',
    '自我觉察':'你愿意审视自己，这份觉察很珍贵；但给它设个「10 分钟截止」，别让它变成反复内耗。'
  };

  function countHits(text, dict){
    let n=0;
    for(const w of dict){ let i=0; while((i=text.indexOf(w,i))>=0){ n++; i+=w.length; } }
    return n;
  }
  function hourOf(t){ const m=String(t||'').match(/T(\d{2}):/); return m?+m[1]:-1; }

  /* ---------- 核心分析 ---------- */
  function analyze(notes){
    const msgs=[];
    (notes||[]).forEach(n=>(n.msgs||[]).forEach(m=>{
      if(m && m.text && m.text.trim()) msgs.push({text:String(m.text), time:m.time||'', todo:!!m.todo, done:!!m.done, note:n.name||''});
    }));
    if(!msgs.length) return {empty:true, count:0};

    msgs.sort((a,b)=>String(a.time).localeCompare(String(b.time)));
    const allText=msgs.map(m=>m.text).join('\n');

    // 情绪
    let pos=countHits(allText,POSITIVE), neg=countHits(allText,NEGATIVE);
    const emoTotal=pos+neg;
    const posRate=emoTotal?pos/emoTotal:0.5;
    let emoLevel,emoLabel,emoColor;
    if(emoTotal===0){ emoLevel='neutral'; emoLabel='情绪表达偏内敛'; emoColor='calm'; }
    else if(posRate>=0.6){ emoLevel='bright'; emoLabel='阳光积极'; emoColor='good'; }
    else if(posRate>=0.4){ emoLevel='steady'; emoLabel='平和稳定'; emoColor='good'; }
    else if(posRate>=0.25){ emoLevel='wavy'; emoLabel='有些起伏'; emoColor='warn'; }
    else { emoLevel='low'; emoLabel='需要被关照'; emoColor='warn'; }

    // 主题
    const themeHits=THEMES.map(t=>({name:t.name, icon:t.icon, count:countHits(allText,t.words)}))
                          .filter(t=>t.count>0).sort((a,b)=>b.count-a.count);
    const topThemes=themeHits.slice(0,3);

    // 表达倾向
    const introspect=countHits(allText,['为什么','是不是','反思','复盘','也许','其实','应该','到底','想想']);
    const todoTotal=msgs.filter(m=>m.todo).length;
    const todoDone=msgs.filter(m=>m.todo&&m.done).length;
    let expType,expLabel,expIcon;
    const avgLen=allText.length/msgs.length;
    if(todoTotal>=msgs.length*0.3){ expType='planner'; expLabel='行动规划型'; expIcon='📋'; }
    else if(introspect>=msgs.length*0.35){ expType='reflector'; expLabel='内省反思型'; expIcon='🪞'; }
    else if(emoTotal>=msgs.length*0.6){ expType='feelers'; expLabel='情感倾诉型'; expIcon='💗'; }
    else if(avgLen<18){ expType='recorder'; expLabel='随手记录型'; expIcon='✍️'; }
    else { expType='observer'; expLabel='细腻观察型'; expIcon='🔍'; }

    // 记录节律
    const nightHours=msgs.map(m=>hourOf(m.time)).filter(h=>h>=22||h<5).length;
    const nightRate=nightHours/msgs.length;
    const days=new Set(msgs.map(m=>String(m.time).slice(0,10)).filter(Boolean));
    const activeDays=days.size;
    let rhythmLabel,rhythmIcon;
    if(nightRate>=0.35){ rhythmLabel='深夜思考者'; rhythmIcon='🌙'; }
    else if(nightRate>=0.15){ rhythmLabel='偶尔熬夜碎碎念'; rhythmIcon='🌛'; }
    else { rhythmLabel='白天记录派'; rhythmIcon='☀️'; }

    // 情绪走势（前后半段对比）
    let trendLabel,trendIcon,trendDir='flat',earlyRate=posRate,lateRate=posRate;
    if(msgs.length>=6 && emoTotal>=6){
      const half=Math.floor(msgs.length/2);
      const seg=[msgs.slice(0,half), msgs.slice(half)];
      const rates=seg.map(part=>{
        const txt=part.map(m=>m.text).join('');
        const p=countHits(txt,POSITIVE), n=countHits(txt,NEGATIVE);
        return (p+n)?p/(p+n):null;
      });
      if(rates[0]!=null && rates[1]!=null){
        earlyRate=rates[0]; lateRate=rates[1];
        const diff=lateRate-earlyRate;
        if(diff>0.15){ trendDir='up'; trendLabel='情绪在回暖'; trendIcon='📈'; }
        else if(diff<-0.15){ trendDir='down'; trendLabel='近期有点走低'; trendIcon='📉'; }
        else { trendDir='flat'; trendLabel='情绪相对平稳'; trendIcon='➡️'; }
      } else { trendLabel='趋势尚不明显'; trendIcon='➡️'; }
    } else { trendLabel='再多记些就能看出趋势'; trendIcon='➡️'; }

    // 综合画像文案
    const themePhrase=topThemes.length?`最常聊起${topThemes.slice(0,2).map(t=>t.name).join('和')}`:'话题涉猎很广';
    let portrait;
    if(emoLevel==='low'||emoLevel==='wavy'){
      portrait=`你是一个${expLabel}的人，${themePhrase}。最近的字里行间有些沉甸甸的，你愿意把它们写下来，本身就已经在照顾自己了。`;
    } else if(emoLevel==='neutral'){
      portrait=`你是一个${expLabel}的人，${themePhrase}。你把很多想法留在了这里，像一本只给自己看的日记，安静而真实。`;
    } else {
      portrait=`你是一个${expLabel}的人，${themePhrase}。${trendDir==='up'?'尤其是最近，字里行间越来越轻快，状态正在变好。':'整体透着一股踏实和向上的劲儿。'}`;
    }

    // 建议（按相关度挑选）
    const advice=[];
    if(emoLevel==='low') advice.push({ico:'🌱',t:'情绪关照',d:'连续几天情绪偏低时，试试「每天记 1 件还不错的小事」，哪怕很小；若低落持续两周以上，建议找信任的人聊聊或寻求专业支持。'});
    else if(emoLevel==='wavy') advice.push({ico:'⚖️',t:'稳住节奏',d:'情绪有起有伏很正常，试着记录「触发点」——是什么让心情转差，看清规律就好提前照顾自己。'});
    else if(emoTotal===0) advice.push({ico:'💬',t:'多说一点',d:'可以试着多写几句当下的感受，哪怕只是「今天有点累」，长期下来你会更懂自己的情绪规律。'});
    else advice.push({ico:'✨',t:'保持光芒',d:'你的积极状态很感染人，把这股劲儿分一点给那些「低落的自己」，也记得肯定一路走来的努力。'});

    if(nightRate>=0.3) advice.push({ico:'🌙',t:'留点白天给自己',d:'你常在深夜记录，说明白天属于自己安静的时间可能太少。试着每天留 15 分钟独处，别把所有思考都攒到睡前。'});

    if(expType==='reflector') advice.push({ico:'⏱️',t:'给思考设限',d:'你习惯反复琢磨一件事，这是细腻也是天赋。给反思设个「10 分钟截止」，想完就做一个小动作，能减少内耗。'});
    else if(expType==='planner') advice.push({ico:'🎯',t:'让计划落地',d:todoTotal&&todoDone<todoTotal*0.5?`你列了 ${todoTotal} 件待办，只完成了 ${todoDone} 件。试着一次只挑 1 件最重要的先做，完成感会带动后面的节奏。`:'你擅长规划，把大目标拆成今天能做的一小步，执行力会更强。'});
    else if(expType==='feelers') advice.push({ico:'💗',t:'给感受一个出口',d:'你愿意把感受写出来，这本身就是很好的情绪调节。写完后深呼吸三次，把注意力轻轻带回当下，别让情绪一直随身带着走。'});
    else if(expType==='recorder') advice.push({ico:'✍️',t:'记录里多一点温度',d:'你习惯把生活一条条记下，很清醒。偶尔在记录后加一句「今天我感觉如何」，会让这些条理多一点属于自己的温度。'});
    else advice.push({ico:'🔍',t:'从观察到行动',d:'你很会观察细节，这是优势。下次观察之余，试着挑一个小小的想法去执行，会让生活更有掌控感。'});

    if(topThemes.length) advice.push({ico:topThemes[0].icon, t:'关于'+topThemes[0].name, d:THEME_ADVICE[topThemes[0].name]||'试着平衡看待它，别让它占据你全部的注意力。'});

    if(trendDir==='down') advice.push({ico:'🧭',t:'留意近期状态',d:'最近积极表达变少了，别苛责自己。降低对自己的要求，保证睡眠和一顿好好吃的饭，往往是最实在的重启。'});

    if(activeDays<=3 && msgs.length>=3) advice.push({ico:'🗓️',t:'轻量记录',d:'记录不用天天写，但保持一点点频率会让你更容易看见自己的变化。想起就写一句就好。'});

    // 保底：确保每种状态都有足够具体的建议
    if(advice.length<3) advice.push({ico:'💛',t:'温柔待己',d:'你已经很努力了。允许自己有不完美的日子，就像允许天气有晴有雨，这并不影响你一直在往前走。'});
    if(advice.length<3) advice.push({ico:'🌤️',t:'保持好奇',d:'试着留意身边那些让你微微开心的小事——好喝的茶、顺手的绿灯，把它们记下来，日子会显得更亮一点。'});

    return {
      empty:false, count:msgs.length, activeDays,
      emo:{ level:emoLevel, label:emoLabel, color:emoColor, posRate:emoTotal?Math.round(posRate*100):null, pos, neg, hasData:emoTotal>0 },
      themes:topThemes, expression:{type:expType,label:expLabel,icon:expIcon},
      rhythm:{label:rhythmLabel,icon:rhythmIcon,nightRate:Math.round(nightRate*100)},
      trend:{label:trendLabel,icon:trendIcon,dir:trendDir},
      todos:{total:todoTotal,done:todoDone},
      portrait, advice:advice.slice(0,5)
    };
  }

  /* ---------- 渲染 ---------- */
  function renderHTML(notes){
    const r=analyze(notes);
    if(r.empty){
      return `<div class="mm-section-title">🧠 心理小洞察</div>
        <div class="psy-card psy-empty">
          <div class="psy-empty-ico">🌱</div>
          <div class="psy-empty-t">还没有足够的碎碎念</div>
          <div class="psy-empty-d">多写几句心里话，我就能慢慢读懂你的情绪，给你更贴合的建议啦。</div>
        </div>`;
    }

    const emoBar=r.emo.hasData?`<div class="psy-bar"><span class="psy-bar-fill ${r.emo.color}" style="width:${r.emo.posRate}%"></span></div>
      <div class="psy-bar-lb"><span>😔 低落</span><b>${r.emo.posRate}% 积极</b><span>🙂 明朗</span></div>`:
      `<div class="psy-bar-lb psy-bar-na">情绪词还不多，多写几句就能看出基调</div>`;

    const themeTags=r.themes.length?r.themes.map(t=>`<span class="psy-tag">${t.icon} ${esc(t.name)} <i>${t.count}</i></span>`).join(''):'<span class="psy-tag muted">话题很分散</span>';

    const metrics=[
      {ico:r.expression.icon, k:'表达倾向', v:r.expression.label},
      {ico:r.rhythm.icon, k:'记录节律', v:r.rhythm.label},
      {ico:r.trend.icon, k:'情绪走势', v:r.trend.label}
    ].map(m=>`<div class="psy-metric"><span class="psy-mico">${m.ico}</span><span class="psy-mk">${m.k}</span><b>${esc(m.v)}</b></div>`).join('');

    const advice=r.advice.map((a,i)=>`<div class="psy-adv"><span class="psy-adv-n">${i+1}</span><span class="psy-adv-ico">${a.ico}</span><div class="psy-adv-body"><b>${esc(a.t)}</b><span>${esc(a.d)}</span></div></div>`).join('');

    return `
      <div class="mm-section-title">🧠 心理小洞察</div>
      <div class="psy-card">
        <div class="psy-head">
          <div class="psy-head-t">读懂此刻的你</div>
          <div class="psy-head-sub">基于你写下的 ${r.count} 句心里话 · ${r.activeDays} 个记录日</div>
        </div>
        <div class="psy-portrait">${esc(r.portrait)}</div>
        <div class="psy-block">
          <div class="psy-bt">🌈 情绪基调 <span class="psy-lv ${r.emo.color}">${esc(r.emo.label)}</span></div>
          ${emoBar}
        </div>
        <div class="psy-block">
          <div class="psy-bt">🔍 你的样子</div>
          <div class="psy-metrics">${metrics}</div>
        </div>
        <div class="psy-block">
          <div class="psy-bt">💡 最常聊的话题</div>
          <div class="psy-tags">${themeTags}</div>
        </div>
        <div class="psy-advice">
          <div class="psy-bt">🌱 接下来，可以这样做得更好</div>
          ${advice}
        </div>
        <div class="psy-foot">这是一份基于文字的轻松分析，帮你看见自己，不构成专业心理诊断。愿你被自己温柔以待 ✨</div>
      </div>`;
  }

  window.MoodAnalysis={ analyze, renderHTML };
})();
