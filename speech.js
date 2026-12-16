/* ==================== 花销语音识别自动填充 ==================== */
/* 纯本地：Web Speech API 录音 + 规则引擎把口语解析成 金额/类别/商家/备注 */
(function(){
  'use strict';

  const $ = id => document.getElementById(id);
  const DEFAULT_CATS = ['餐饮','买菜','交通','居住','日用','服饰','医疗','娱乐','学习','人情','旅行','其他'];

  /* ---------- 中文数字 ---------- */
  const CN_DIGIT = {零:0,〇:0,一:1,壹:1,二:2,贰:2,两:2,三:3,叁:3,四:4,肆:4,五:5,伍:5,六:6,陆:6,七:7,柒:7,八:8,捌:8,九:9,玖:9};
  const CN_UNIT  = {十:10,拾:10,百:100,佰:100,千:1000,仟:1000};

  function chineseToNumber(str){
    let result=0, temp=0, digit=0, lastUnit=0;
    for(const ch of str){
      if(CN_DIGIT[ch]!==undefined){ digit=CN_DIGIT[ch]; }
      else if(CN_UNIT[ch]!==undefined){
        const u=CN_UNIT[ch];
        temp += (digit||1)*u;
        digit=0; lastUnit=u;
      } else if(ch==='万'||ch==='萬'||ch==='亿'||ch==='億'){
        const big=(ch==='亿'||ch==='億')?100000000:10000;
        temp += digit; digit=0;
        result += temp*big;
        temp=0; lastUnit=big;
      }
    }
    // 结尾裸数字 + 前面是大单位：一千五→1500，两万五→25000，一百二→120
    if(digit>0){
      if(lastUnit>=100) temp += digit*(lastUnit/10);
      else temp += digit;
    } else {
      temp += digit;
    }
    return result + temp;
  }

  function normalize(t){
    return String(t||'')
      .replace(/[０-９]/g, c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0))
      .replace(/[．]/g,'.')
      .replace(/[，]/g,',');
  }

  /* ---------- 金额提取 ---------- */
  function extractAmount(text){
    const t=normalize(text);

    // 1) 阿拉伯数字 + 货币单位（支持 "35块5"）
    let m=t.match(/(\d+(?:\.\d+)?)\s*(?:块钱|块|元|圆)/);
    if(m){
      let n=parseFloat(m[1]);
      const after=t.slice(m.index+m[0].length);
      const frac=after.match(/^\s*(\d)\s*[毛角]?/);
      if(frac) n += parseInt(frac[1],10)/10;
      return +n.toFixed(2);
    }

    // 2) 中文数字 + 货币单位（支持 "三十五块五" / "二十八块五毛"）
    m=t.match(/([零〇一二两三四五六七八九十百千万亿壹贰叁肆伍陆柒捌玖拾佰仟萬億]+)\s*(?:块钱|块|元|圆)/);
    if(m){
      let n=chineseToNumber(m[1]);
      const after=t.slice(m.index+m[0].length);
      const frac=after.match(/^\s*([零一二三四五六七八九\d])\s*[毛角]?/);
      if(frac){
        const c=frac[1];
        const fd=/\d/.test(c)?parseInt(c,10):(CN_DIGIT[c]||0);
        if(fd>0) n += fd/10;
      }
      if(n>0) return +n.toFixed(2);
    }

    // 3) "X点Y元" 小数
    m=t.match(/([零〇一二两三四五六七八九十百千万]+)点([零一二三四五六七八九]+)\s*(?:块|元)?/);
    if(m){
      const int=chineseToNumber(m[1]);
      const dec=m[2].split('').map(c=>(CN_DIGIT[c]||0)).join('');
      const n=parseFloat(int+'.'+dec);
      if(n>0) return +n.toFixed(2);
    }

    // 4) 裸阿拉伯数字（取最后一组，如 "花了35"）
    const nums=t.match(/\d+(?:\.\d+)?/g);
    if(nums && nums.length) return parseFloat(nums[nums.length-1]);

    // 5) 裸中文数字（"花了三十五"）
    m=t.match(/(?:花|付|用|花掉|花了|付了|用了)\s*([零〇一二两三四五六七八九十百千万]+)/);
    if(m){ const n=chineseToNumber(m[1]); if(n>0) return n; }

    return null;
  }

  /* ---------- 类别关键词 ---------- */
  const CAT_KEYWORDS = {
    '餐饮': ['吃饭','午餐','午饭','晚餐','晚饭','早餐','早饭','外卖','点外卖','聚餐','请客','餐厅','火锅','烧烤','奶茶','咖啡','喝奶茶','喝咖啡','下馆子','食堂','快餐','小龙虾','喝咖啡','吃东西','夜宵','宵夜'],
    '买菜': ['买菜','菜市场','超市','水果','买水果','生鲜','蔬菜','买菜','采购','便利店'],
    '交通': ['打车','滴滴','地铁','公交','公交车','加油','油费','停车','停车费','高铁','火车','飞机','机票','车票','出租车','交通','共享单车','过路费','高速费','坐车','车费'],
    '居住': ['房租','水电','水费','电费','物业','物业费','宽带','燃气','燃气费','取暖','房贷','租金','住房'],
    '日用': ['日用品','纸巾','洗衣液','洗发水','牙膏','家居','清洁','卫生纸','买东西','杂物'],
    '服饰': ['衣服','买衣服','鞋','鞋子','裙子','裤子','外套','服装','内衣','袜子','买衣服'],
    '医疗': ['看病','买药','医院','药店','挂号','体检','药','诊所','牙医','检查费','医疗费'],
    '娱乐': ['电影','看电影','电影票','KTV','唱歌','游戏','会员','演唱会','按摩','足浴','剧本杀','密室','网费','充值'],
    '学习': ['买书','书','培训班','培训','课程','学费','资料','考试','报名','网课','文具','学习','报班'],
    '人情': ['红包','随份子','送礼','礼金','份子钱','结婚','生日礼物','礼','孝敬','给爸妈','给妈妈','给爸爸'],
    '旅行': ['酒店','民宿','旅游','门票','旅行','景区','住宿','度假','景点']
  };

  function classifyExpense(text, cats){
    const t=normalize(text);
    const score={};
    // 按关键词长度降序匹配，长词优先，避免"机票"被"票"抢走
    const entries=[];
    Object.keys(CAT_KEYWORDS).forEach(cat=>{
      CAT_KEYWORDS[cat].forEach(kw=>entries.push({cat,kw}));
    });
    entries.sort((a,b)=>b.kw.length-a.kw.length);
    const covered=[];
    let used=new Array(t.length).fill(false);
    entries.forEach(({cat,kw})=>{
      let from=0, idx;
      while((idx=t.indexOf(kw,from))>=0){
        let overlap=false;
        for(let i=idx;i<idx+kw.length;i++) if(used[i]) { overlap=true; break; }
        if(!overlap){
          for(let i=idx;i<idx+kw.length;i++) used[i]=true;
          score[cat]=(score[cat]||0)+1;
        }
        from=idx+kw.length;
      }
    });
    let best='', bestScore=0;
    cats.forEach(c=>{ const s=score[c]||0; if(s>bestScore){ best=c; bestScore=s; } });
    return best; // 无命中返回空，保留用户原选择
  }

  /* ---------- 商家/对象 ---------- */
  const KNOWN_MERCHANTS=['滴滴','美团','饿了么','淘宝','京东','超市','菜市场','房东','医院','药店','食堂','便利店','星巴克','奶茶店','水果店'];
  function extractMerchant(text){
    const t=normalize(text);
    let m=t.match(/在(.{1,8}?)(?:花|买|吃|消费|充|缴|喝)/);
    if(m) return m[1];
    for(const k of KNOWN_MERCHANTS) if(t.indexOf(k)>=0) return k;
    return '';
  }

  /* ---------- 支付方式 ---------- */
  function extractPayMethod(text){
    const t=normalize(text);
    if(/微信/.test(t)) return '微信';
    if(/支付宝|花呗/.test(t)) return '支付宝';
    if(/银行卡|刷卡|信用卡/.test(t)) return '银行卡';
    if(/现金/.test(t)) return '现金';
    return '';
  }

  /* ---------- 主解析 ---------- */
  function parseExpenseSpeech(text, cats){
    const list=Array.isArray(cats)&&cats.length?cats:DEFAULT_CATS;
    return {
      amount: extractAmount(text),
      category: classifyExpense(text, list),
      merchant: extractMerchant(text),
      payMethod: extractPayMethod(text),
      raw: String(text||'')
    };
  }

  /* ---------- 表单填充 ---------- */
  function todayStr(){
    const d=new Date();
    const p=n=>String(n).padStart(2,'0');
    return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
  }
  function esc(s){ return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
  function toast(msg){ try{ if(window.toast) window.toast(msg); }catch(e){} }

  function setStatus(cls,msg,detail){
    const el=$('speechStatus'); if(!el) return;
    el.hidden=false;
    el.className='speech-status '+cls;
    el.innerHTML='<b>'+esc(msg)+'</b>'+(detail?'<span>'+esc(detail)+'</span>':'');
  }

  function fillForm(r,text){
    if(r.amount>0 && $('fAmount')) $('fAmount').value=r.amount;
    const cat=$('fCategory');
    if(cat && r.category) cat.value=r.category;
    const mer=$('merchant');
    if(mer && r.merchant) mer.value=r.merchant;
    const pay=$('payMethod');
    if(pay && r.payMethod) pay.value=r.payMethod;
    const note=$('fNote');
    if(note) note.value=text||r.raw;
    // 日期留空时补今天
    const d=$('date'), dv=$('date_val');
    if(d && !d.value){ const t=todayStr(); d.value=t; if(dv) dv.value=t; }
    if(cat) cat.dispatchEvent(new Event('change',{bubbles:true}));

    const parts=[];
    if(r.category) parts.push(r.category);
    if(r.amount>0) parts.push('¥'+r.amount);
    if(r.merchant) parts.push(r.merchant);
    if(r.payMethod) parts.push(r.payMethod);
    setStatus('ok','已自动填好',parts.join(' · ')||'请补充金额');
  }

  function applyText(text){
    text=String(text||'').trim();
    if(!text){ setStatus('warn','没听清','请再说一次，或直接打字'); return; }
    const cats=(typeof window.getCats==='function')?window.getCats():DEFAULT_CATS;
    const r=parseExpenseSpeech(text,cats);
    const st=$('speechText'); if(st) st.value=text;
    fillForm(r,text);
  }

  /* ---------- 语音识别 ---------- */
  let rec=null, listening=false;
  function setListening(on){
    listening=on;
    const btn=$('speechBtn'), txt=$('speechBtnText');
    if(btn) btn.classList.toggle('listening',on);
    if(txt) txt.textContent=on?'正在聆听…':'说话自动记账';
  }
  function startListen(){
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){
      setStatus('warn','此浏览器不支持语音','可直接打字，点「解析填入」自动归类');
      toast('当前浏览器不支持语音识别，请打字填写');
      return;
    }
    if(listening) return;
    try{
      rec=new SR();
      rec.lang='zh-CN';
      rec.continuous=false;
      rec.interimResults=false;
      rec.maxAlternatives=1;
      setListening(true);
      setStatus('listen','正在聆听…','请说：中午吃饭花了三十五块');
      rec.onresult=e=>{
        let text='';
        for(let i=0;i<e.results.length;i++) text+=e.results[i][0].transcript;
        applyText(text);
      };
      rec.onerror=e=>{
        const map={ 'not-allowed':'麦克风权限被拒绝','service-not-allowed':'语音服务不可用','no-speech':'没听到声音','network':'网络错误','audio-capture':'无法使用麦克风' };
        setStatus('warn', map[e.error]||'识别失败', '可直接打字，点「解析填入」');
      };
      rec.onend=()=>setListening(false);
      rec.start();
    }catch(err){
      setListening(false);
      setStatus('warn','无法启动语音','请检查麦克风权限或改用打字');
    }
  }

  /* ---------- 绑定 ---------- */
  function bind(){
    const btn=$('speechBtn');
    if(!btn || btn._speechBound) return;
    btn._speechBound=true;
    btn.addEventListener('click',startListen);
    const parse=$('speechParse');
    if(parse) parse.addEventListener('click',()=>applyText(($('speechText')||{}).value));
    const inp=$('speechText');
    if(inp) inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); applyText(inp.value); } });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bind);
  else bind();

  function prepare(show){
    const bar=$('speechBar');
    if(bar) bar.hidden=!show;
    if(!show){ /* 存款表单：隐藏并停止 */ if(listening&&rec){ try{rec.stop();}catch(e){} } }
    else reset();
  }
  function reset(){
    setListening(false);
    const st=$('speechStatus'); if(st){ st.hidden=true; st.innerHTML=''; }
    const inp=$('speechText'); if(inp) inp.value='';
  }

  window.SpeechModule={ parseExpenseSpeech, chineseToNumber, extractAmount, classifyExpense, applyText, prepare, reset, bind };
})();
