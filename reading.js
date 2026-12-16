/* ==================== 读书台（模仿微信读书，纯本地） ==================== */
(function(){
const KEY='reading_workbench_v1';

/* 书封配色：每项 [主色, 深一档] */
const COVERS=[
  ['#2f6b53','#1f4c3a'], ['#3f6f8f','#2a4d68'], ['#8f6a3f','#67492a'],
  ['#7a4f6b','#57364a'], ['#5b5a8f','#3c3b66'], ['#4f7a63','#335443'],
  ['#8f5a4f','#683c33'], ['#4a6b8a','#314963'], ['#6b7a4f','#495534'],
  ['#8f7a3f','#67592a'], ['#6b4f8f','#4a3566'], ['#3f7a7a','#2a5656']
];
const STATUS_TXT={want:'想读',reading:'在读',done:'已读完'};
const THEMES={
  paper:{name:'米黄',bg:'#f6f0e2',ink:'#3a3226',sub:'#8a7c66'},
  white:{name:'纯白',bg:'#ffffff',ink:'#2f2f2f',sub:'#9a9a9a'},
  eye:{name:'护眼',bg:'#e4f0e2',ink:'#25392a',sub:'#7f9a83'},
  night:{name:'夜间',bg:'#1c2226',ink:'#cbd3d6',sub:'#7c878c'}
};
const WEEK=['日','一','二','三','四','五','六'];

/* ---------- 内置经典书城（公版经典，可一键加入书架） ---------- */
const CLASSICS=[
  {
    title:'论语（选读）', author:'孔子及其弟子', category:'国学', cover:0, emoji:'📜',
    intro:'半部论语治天下。择其要者，日读一章，久自有得。',
    chapters:[
      {title:'学而篇第一',text:`子曰：「学而时习之，不亦说乎？有朋自远方来，不亦乐乎？人不知而不愠，不亦君子乎？」

曾子曰：「吾日三省吾身：为人谋而不忠乎？与朋友交而不信乎？传不习乎？」

子曰：「道千乘之国，敬事而信，节用而爱人，使民以时。」

子曰：「弟子入则孝，出则弟，谨而信，泛爱众，而亲仁。行有余力，则以学文。」`},
      {title:'为政篇第二',text:`子曰：「为政以德，譬如北辰，居其所而众星共之。」

子曰：「诗三百，一言以蔽之，曰：思无邪。」

子曰：「道之以政，齐之以刑，民免而无耻；道之以德，齐之以礼，有耻且格。」

子曰：「吾十有五而志于学，三十而立，四十而不惑，五十而知天命，六十而耳顺，七十而从心所欲，不逾矩。」

子曰：「温故而知新，可以为师矣。」

子曰：「君子不器。」`},
      {title:'里仁篇第四',text:`子曰：「里仁为美。择不处仁，焉得知？」

子曰：「不仁者不可以久处约，不可以长处乐。仁者安仁，知者利仁。」

子曰：「富与贵，是人之所欲也；不以其道得之，不处也。贫与贱，是人之所恶也；不以其道得之，不去也。」

子曰：「君子喻于义，小人喻于利。」

子曰：「见贤思齐焉，见不贤而内自省也。」

子曰：「士志于道，而耻恶衣恶食者，未足与议也。」`},
      {title:'述而篇第七',text:`子曰：「述而不作，信而好古，窃比于我老彭。」

子曰：「默而识之，学而不厌，诲人不倦，何有于我哉？」

子曰：「德之不修，学之不讲，闻义不能徙，不善不能改，是吾忧也。」

子曰：「饭疏食饮水，曲肱而枕之，乐亦在其中矣。不义而富且贵，于我如浮云。」

子曰：「三人行，必有我师焉。择其善者而从之，其不善者而改之。」`},
      {title:'子罕篇第九',text:`子曰：「譬如为山，未成一篑，止，吾止也。譬如平地，虽覆一篑，进，吾往也。」

子曰：「后生可畏，焉知来者之不如今也？」

子曰：「三军可夺帅也，匹夫不可夺志也。」

子曰：「岁寒，然后知松柏之后凋也。」

子曰：「知者不惑，仁者不忧，勇者不惧。」`}
    ]
  },
  {
    title:'道德经（选读）', author:'老子', category:'国学', cover:4, emoji:'☯️',
    intro:'上善若水，厚德载物。五千言里，藏着处世的从容。',
    chapters:[
      {title:'第一章',text:`道可道，非常道；名可名，非常名。

无名，天地之始；有名，万物之母。

故常无欲，以观其妙；常有欲，以观其徼。

此两者同出而异名，同谓之玄。玄之又玄，众妙之门。`},
      {title:'第八章 · 上善若水',text:`上善若水。水善利万物而不争，处众人之所恶，故几于道。

居善地，心善渊，与善仁，言善信，正善治，事善能，动善时。

夫唯不争，故无尤。`},
      {title:'第二十五章',text:`有物混成，先天地生。寂兮寥兮，独立不改，周行而不殆，可以为天下母。

吾不知其名，强字之曰道，强为之名曰大。大曰逝，逝曰远，远曰反。

故道大，天大，地大，人亦大。域中有四大，而人居其一焉。

人法地，地法天，天法道，道法自然。`},
      {title:'第三十三章',text:`知人者智，自知者明。胜人者有力，自胜者强。

知足者富，强行者有志。

不失其所者久，死而不亡者寿。`},
      {title:'第六十四章（节选）',text:`合抱之木，生于毫末；九层之台，起于累土；千里之行，始于足下。

为者败之，执者失之。是以圣人无为故无败，无执故无失。

民之从事，常于几成而败之。慎终如始，则无败事。`}
    ]
  },
  {
    title:'诗经 · 国风（选）', author:'佚名', category:'诗词', cover:5, emoji:'🌿',
    intro:'诗三百，思无邪。先民的歌谣，最是动人。',
    chapters:[
      {title:'关雎',format:'poem',text:`关关雎鸠，在河之洲。窈窕淑女，君子好逑。

参差荇菜，左右流之。窈窕淑女，寤寐求之。

求之不得，寤寐思服。悠哉悠哉，辗转反侧。

参差荇菜，左右采之。窈窕淑女，琴瑟友之。

参差荇菜，左右芼之。窈窕淑女，钟鼓乐之。`},
      {title:'蒹葭',format:'poem',text:`蒹葭苍苍，白露为霜。所谓伊人，在水一方。

溯洄从之，道阻且长。溯游从之，宛在水中央。

蒹葭萋萋，白露未晞。所谓伊人，在水之湄。

溯洄从之，道阻且跻。溯游从之，宛在水中坻。

蒹葭采采，白露未已。所谓伊人，在水之涘。

溯洄从之，道阻且右。溯游从之，宛在水中沚。`},
      {title:'桃夭',format:'poem',text:`桃之夭夭，灼灼其华。之子于归，宜其室家。

桃之夭夭，有蕡其实。之子于归，宜其家室。

桃之夭夭，其叶蓁蓁。之子于归，宜其家人。`},
      {title:'采薇（节选）',format:'poem',text:`昔我往矣，杨柳依依。今我来思，雨雪霏霏。

行道迟迟，载渴载饥。我心伤悲，莫知我哀。`}
    ]
  },
  {
    title:'唐诗三百首（选）', author:'李白、杜甫等', category:'诗词', cover:1, emoji:'🌙',
    intro:'熟读唐诗三百首，不会作诗也会吟。',
    chapters:[
      {title:'静夜思 · 李白',format:'poem',text:`床前明月光，疑是地上霜。

举头望明月，低头思故乡。`},
      {title:'春望 · 杜甫',format:'poem',text:`国破山河在，城春草木深。

感时花溅泪，恨别鸟惊心。

烽火连三月，家书抵万金。

白头搔更短，浑欲不胜簪。`},
      {title:'将进酒（节选）· 李白',format:'poem',text:`君不见黄河之水天上来，奔流到海不复回。

君不见高堂明镜悲白发，朝如青丝暮成雪。

人生得意须尽欢，莫使金樽空对月。

天生我材必有用，千金散尽还复来。`},
      {title:'山居秋暝 · 王维',format:'poem',text:`空山新雨后，天气晚来秋。

明月松间照，清泉石上流。

竹喧归浣女，莲动下渔舟。

随意春芳歇，王孙自可留。`},
      {title:'赋得古原草送别 · 白居易',format:'poem',text:`离离原上草，一岁一枯荣。

野火烧不尽，春风吹又生。

远芳侵古道，晴翠接荒城。

又送王孙去，萋萋满别情。`},
      {title:'登鹳雀楼 · 王之涣',format:'poem',text:`白日依山尽，黄河入海流。

欲穷千里目，更上一层楼。`}
    ]
  },
  {
    title:'宋词选', author:'苏轼、李清照等', category:'诗词', cover:3, emoji:'🍃',
    intro:'豪放与婉约之间，是宋人最细腻的心事。',
    chapters:[
      {title:'水调歌头 · 苏轼',format:'poem',text:`明月几时有？把酒问青天。不知天上宫阙，今夕是何年。

我欲乘风归去，又恐琼楼玉宇，高处不胜寒。起舞弄清影，何似在人间。

转朱阁，低绮户，照无眠。不应有恨，何事长向别时圆？

人有悲欢离合，月有阴晴圆缺，此事古难全。但愿人长久，千里共婵娟。`},
      {title:'念奴娇 · 赤壁怀古（节选）· 苏轼',format:'poem',text:`大江东去，浪淘尽，千古风流人物。

故垒西边，人道是，三国周郎赤壁。

乱石穿空，惊涛拍岸，卷起千堆雪。

江山如画，一时多少豪杰。`},
      {title:'如梦令 · 李清照',format:'poem',text:`常记溪亭日暮，沉醉不知归路。

兴尽晚回舟，误入藕花深处。

争渡，争渡，惊起一滩鸥鹭。`},
      {title:'声声慢（节选）· 李清照',format:'poem',text:`寻寻觅觅，冷冷清清，凄凄惨惨戚戚。

乍暖还寒时候，最难将息。

三杯两盏淡酒，怎敌他、晚来风急！

雁过也，正伤心，却是旧时相识。`},
      {title:'浣溪沙 · 晏殊',format:'poem',text:`一曲新词酒一杯，去年天气旧亭台。夕阳西下几时回？

无可奈何花落去，似曾相识燕归来。小园香径独徘徊。`}
    ]
  },
  {
    title:'古文观止（选）', author:'诸葛亮、刘禹锡等', category:'古文', cover:6, emoji:'🏮',
    intro:'短文寥寥，却字字珠玑，读之齿颊留香。',
    chapters:[
      {title:'诫子书 · 诸葛亮',text:`夫君子之行，静以修身，俭以养德。非淡泊无以明志，非宁静无以致远。

夫学须静也，才须学也，非学无以广才，非志无以成学。

淫慢则不能励精，险躁则不能治性。年与时驰，意与日去，遂成枯落，多不接世，悲守穷庐，将复何及！`},
      {title:'陋室铭 · 刘禹锡',text:`山不在高，有仙则名。水不在深，有龙则灵。斯是陋室，惟吾德馨。

苔痕上阶绿，草色入帘青。谈笑有鸿儒，往来无白丁。可以调素琴，阅金经。

无丝竹之乱耳，无案牍之劳形。南阳诸葛庐，西蜀子云亭。孔子云：何陋之有？`},
      {title:'爱莲说 · 周敦颐',text:`水陆草木之花，可爱者甚蕃。晋陶渊明独爱菊。自李唐来，世人甚爱牡丹。

予独爱莲之出淤泥而不染，濯清涟而不妖，中通外直，不蔓不枝，香远益清，亭亭净植，可远观而不可亵玩焉。

予谓菊，花之隐逸者也；牡丹，花之富贵者也；莲，花之君子者也。

噫！菊之爱，陶后鲜有闻。莲之爱，同予者何人？牡丹之爱，宜乎众矣！`},
      {title:'记承天寺夜游 · 苏轼',text:`元丰六年十月十二日夜，解衣欲睡，月色入户，欣然起行。

念无与为乐者，遂至承天寺寻张怀民。怀民亦未寝，相与步于中庭。

庭下如积水空明，水中藻、荇交横，盖竹柏影也。

何夜无月？何处无竹柏？但少闲人如吾两人者耳。`}
    ]
  }
];

/* ---------- 数据 ---------- */
function seed(){ return {books:[],days:{},settings:{theme:'paper',font:19,line:1.9}}; }
function load(){
  try{
    const d=JSON.parse(localStorage.getItem(KEY));
    if(d&&Array.isArray(d.books)){
      d.days=d.days||{};
      d.settings=Object.assign({theme:'paper',font:19,line:1.9},d.settings||{});
      d.books.forEach(b=>{ b.chapters=b.chapters||[]; b.progress=b.progress||{chapter:0,scroll:0,percent:0}; b.notes=b.notes||[]; b.bookmarks=b.bookmarks||[]; });
      return d;
    }
  }catch(e){}
  return seed();
}
let DATA=load();
let container=null;
const ui={screen:'shelf',tab:'all',sort:'recent',query:''};
let reader=null; // {bookId, chapter, startTs, timer}

function save(){ try{ localStorage.setItem(KEY,JSON.stringify(DATA)); }catch(e){} }
function bid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function $(id){ return document.getElementById(id); }
function toast(msg){ if(window.__wbToast) window.__wbToast(msg); }
function pad(n){ return String(n).padStart(2,'0'); }
function ymd(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function todayKey(){ return ymd(new Date()); }
function bookById(id){ return DATA.books.find(b=>b.id===id); }
function curBook(){ return bookById(ui.bookId); }
function fmtDur(sec){
  sec=Math.max(0,Math.round(sec||0));
  if(sec===0) return '0分钟';
  if(sec<60) return sec+'秒';
  if(sec<3600) return Math.round(sec/60)+'分钟';
  return Math.floor(sec/3600)+'小时'+Math.round((sec%3600)/60)+'分';
}

/* ---------- 统计 ---------- */
function weekSeconds(){
  const now=new Date(), day=(now.getDay()+6)%7;
  const start=new Date(now.getFullYear(),now.getMonth(),now.getDate()-day);
  let s=0;
  for(let i=0;i<7;i++){ const k=ymd(start); s+=(DATA.days[k]||0); start.setDate(start.getDate()+1); }
  return s;
}
function streakDays(){
  let d=new Date(); d.setHours(0,0,0,0);
  if(!(DATA.days[ymd(d)]>0)) d.setDate(d.getDate()-1);
  let n=0;
  while((DATA.days[ymd(d)]||0)>0 && n<3650){ n++; d.setDate(d.getDate()-1); }
  return n;
}
function getSummary(){
  return {
    total:DATA.books.length,
    reading:DATA.books.filter(b=>b.status==='reading').length,
    done:DATA.books.filter(b=>b.status==='done').length,
    weekMin:Math.round(weekSeconds()/60)
  };
}

/* ---------- 渲染入口 ---------- */
function renderInto(c){ container=c; render(); }
function render(){
  if(!container) return;
  if(ui.screen==='discover') renderDiscover();
  else if(ui.screen==='detail') renderDetail();
  else renderShelf();
}

/* ---------- 书架 ---------- */
function coverHTML(b,cls){
  const c=COVERS[(b.cover|0)%COVERS.length];
  return `<div class="rd-cover ${cls||''}" style="background:linear-gradient(150deg,${c[0]},${c[1]})">
    <span class="rd-cv-emoji">${esc(b.emoji||'📖')}</span>
    <span class="rd-cv-line"></span>
    <span class="rd-cv-title">${esc(b.title||'未命名')}</span>
    <span class="rd-cv-author">${esc(b.author||'佚名')}</span>
  </div>`;
}
function bookCard(b){
  const p=Math.max(0,Math.min(100,b.progress.percent|0));
  const st=STATUS_TXT[b.status]||'在读书';
  const stCls=b.status==='done'?'done':(b.status==='want'?'want':'reading');
  return `<div class="rd-book" data-rd-open="${b.id}">
    ${coverHTML(b,'rd-cv-card')}
    <div class="rd-bk-title">${esc(b.title||'未命名')}</div>
    <div class="rd-bk-meta"><span class="rd-st ${stCls}">${st}</span><span>${b.chapters.length}章</span></div>
    <div class="rd-bk-prog"><span style="width:${p}%"></span></div>
    <button class="rd-bk-more" data-rd-more="${b.id}" aria-label="更多">···</button>
  </div>`;
}
function renderShelf(){
  const sum=getSummary();
  let list=DATA.books.slice();
  if(ui.tab!=='all') list=list.filter(b=>b.status===ui.tab);
  if(ui.query) list=list.filter(b=>(b.title+' '+(b.author||'')+' '+(b.category||'')).toLowerCase().indexOf(ui.query.toLowerCase())>=0);
  if(ui.sort==='recent') list.sort((a,b)=>(b.lastRead||b.addedAt||0)-(a.lastRead||a.addedAt||0));
  else if(ui.sort==='added') list.sort((a,b)=>(b.addedAt||0)-(a.addedAt||0));
  else if(ui.sort==='title') list.sort((a,b)=>String(a.title).localeCompare(String(b.title),'zh-CN'));
  else if(ui.sort==='progress') list.sort((a,b)=>(b.progress.percent|0)-(a.progress.percent|0));

  container.innerHTML=`
    <div class="view-head rd-vh">
      <div class="greeting">读书，是成本最低的独处</div>
      <div class="view-title">📚 读书台</div>
      <div class="view-sub">把想读的书放上来，一页一页慢慢读</div>
    </div>
    <div class="rd-stats">
      <div class="rd-stat"><b>${fmtDur(weekSeconds())}</b><span>本周阅读</span></div>
      <div class="rd-stat"><b>${streakDays()}<i>天</i></b><span>连续阅读</span></div>
      <div class="rd-stat"><b>${sum.done}<i>本</i></b><span>已读完</span></div>
    </div>
    <div class="rd-toolbar">
      <div class="rd-tabs">
        ${[['all','全部'],['reading','在读'],['want','想读'],['done','已读完']].map(t=>`<button class="rd-tab ${ui.tab===t[0]?'active':''}" data-rd-tab="${t[0]}">${t[1]}</button>`).join('')}
      </div>
      <div class="rd-actions">
        <button class="rd-icon-btn" data-rd-search title="搜索"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button>
        <button class="rd-icon-btn" data-rd-sort title="排序"><svg viewBox="0 0 24 24"><path d="M4 7h10M4 12h7M4 17h4M17 6v12M14 15l3 3 3-3"/></svg></button>
        <button class="rd-icon-btn primary" data-rd-add title="添加书"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
      </div>
    </div>
    ${ui.searchOpen?`<div class="rd-searchbar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="rdSearch" placeholder="搜书名 / 作者 / 分类" value="${esc(ui.query)}"><button data-rd-search-close>×</button></div>`:''}
    ${list.length?`<div class="rd-grid">${list.map(bookCard).join('')}</div>`:`<div class="rd-empty">
      <div class="rd-empty-emoji">📚</div>
      <div class="rd-empty-title">书架空空的</div>
      <div class="rd-empty-sub">去书城挑几本经典，或自己添一本</div>
      <div class="rd-empty-btns"><button class="btn solid" data-rd-discover>去书城发现</button><button class="btn ghost" data-rd-add>自己添一本</button></div>
    </div>`}
    <button class="rd-discover-entry" data-rd-discover>
      <span class="rd-de-emoji">🏛️</span>
      <span class="rd-de-text"><b>书城 · 经典推荐</b><small>论语、道德经、唐诗宋词……一键加入书架</small></span>
      <svg viewBox="0 0 24 24" class="chev"><path d="M9 18l6-6-6-6"/></svg>
    </button>
  `;
  bindShelf();
}
function bindShelf(){
  container.querySelectorAll('[data-rd-tab]').forEach(b=>b.addEventListener('click',()=>{ui.tab=b.dataset.rdTab;render();}));
  container.querySelector('[data-rd-search]')?.addEventListener('click',()=>{ui.searchOpen=!ui.searchOpen;ui.query='';render();if(ui.searchOpen)$('rdSearch')?.focus();});
  container.querySelector('[data-rd-search-close]')?.addEventListener('click',()=>{ui.searchOpen=false;ui.query='';render();});
  $('rdSearch')?.addEventListener('input',e=>{ui.query=e.target.value.trim();const g=container.querySelector('.rd-grid');if(g){render();$('rdSearch')?.focus();}});
  container.querySelector('[data-rd-sort]')?.addEventListener('click',()=>{
    const order=['recent','added','title','progress'],labels={recent:'最近阅读',added:'添加时间',title:'书名',progress:'阅读进度'};
    const i=order.indexOf(ui.sort);ui.sort=order[(i+1)%order.length];toast('排序：'+labels[ui.sort]);render();
  });
  container.querySelectorAll('[data-rd-add]').forEach(b=>b.addEventListener('click',()=>openBookForm(null)));
  container.querySelectorAll('[data-rd-discover]').forEach(b=>b.addEventListener('click',()=>{ui.screen='discover';render();}));
  container.querySelectorAll('[data-rd-open]').forEach(el=>el.addEventListener('click',e=>{
    if(e.target.closest('[data-rd-more]')) return;
    openReader(el.dataset.rdOpen);
  }));
  container.querySelectorAll('[data-rd-more]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();ui.bookId=b.dataset.rdMore;ui.screen='detail';render();}));
}

/* ---------- 书城 ---------- */
function renderDiscover(){
  container.innerHTML=`
    <div class="rd-sub-head">
      <button class="rd-back" data-rd-back><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
      <div><div class="rd-sub-title">书城 · 经典推荐</div><div class="rd-sub-sub">均为公版经典，加入后可离线阅读</div></div>
    </div>
    <div class="rd-disc-list">${CLASSICS.map((c,i)=>{
      const added=DATA.books.some(b=>b.source==='builtin'&&b.builtinId===i);
      return `<div class="rd-disc-item">
        ${coverHTML({title:c.title,author:c.author,cover:c.cover,emoji:c.emoji},'rd-cv-sm')}
        <div class="rd-di-body">
          <div class="rd-di-title">${esc(c.title)}</div>
          <div class="rd-di-author">${esc(c.author)} · ${c.chapters.length}章</div>
          <div class="rd-di-intro">${esc(c.intro)}</div>
          <button class="rd-di-add ${added?'added':''}" data-rd-addbuiltin="${i}" ${added?'disabled':''}>${added?'已在书架 ✓':'＋ 加入书架'}</button>
        </div>
      </div>`;
    }).join('')}</div>
  `;
  container.querySelector('[data-rd-back]')?.addEventListener('click',()=>{ui.screen='shelf';render();});
  container.querySelectorAll('[data-rd-addbuiltin]').forEach(b=>b.addEventListener('click',()=>{
    addBuiltin(parseInt(b.dataset.rdAddbuiltin,10));render();toast('已加入书架，去书架打开阅读');
  }));
}
function addBuiltin(i){
  const c=CLASSICS[i]; if(!c) return;
  if(DATA.books.some(b=>b.source==='builtin'&&b.builtinId===i)) return;
  DATA.books.unshift({
    id:bid(),source:'builtin',builtinId:i,title:c.title,author:c.author,category:c.category,
    cover:c.cover,emoji:c.emoji,status:'want',
    chapters:c.chapters.map(ch=>({title:ch.title,text:ch.text,format:ch.format||''})),
    progress:{chapter:0,scroll:0,percent:0},notes:[],bookmarks:[],addedAt:Date.now(),lastRead:0,finishedAt:0
  });
  save();
}

/* ---------- 书籍详情 ---------- */
function renderDetail(){
  const b=curBook(); if(!b){ui.screen='shelf';return render();}
  const p=Math.max(0,Math.min(100,b.progress.percent|0));
  const notes=(b.notes||[]).slice().sort((a,c)=>c.at-a.at);
  const marks=(b.bookmarks||[]).slice().sort((a,c)=>c.at-a.at);
  container.innerHTML=`
    <div class="rd-sub-head">
      <button class="rd-back" data-rd-back><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
      <div><div class="rd-sub-title">书籍详情</div><div class="rd-sub-sub">${esc(b.category||'未分类')}</div></div>
      <button class="rd-icon-btn" data-rd-editbook title="编辑"><svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16v4zM14 6l4 4"/></svg></button>
    </div>
    <div class="rd-detail-hero">
      ${coverHTML(b,'rd-cv-lg')}
      <div class="rd-dh-info">
        <div class="rd-dh-title">${esc(b.title)}</div>
        <div class="rd-dh-author">${esc(b.author||'佚名')}</div>
        <div class="rd-dh-prog"><div class="rd-bk-prog"><span style="width:${p}%"></span></div><small>已读 ${p}%</small></div>
        <button class="btn solid rd-dh-read" data-rd-read>${b.lastRead?'继续阅读':'开始阅读'}</button>
      </div>
    </div>
    <div class="rd-seg" id="rdStatusSeg">
      ${['want','reading','done'].map(s=>`<button class="${b.status===s?'active':''}" data-rd-status="${s}">${STATUS_TXT[s]}</button>`).join('')}
    </div>
    <div class="rd-detail-actions">
      <button data-rd-chapters><span>📖</span>目录 · ${b.chapters.length}章</button>
      <button data-rd-edittext><span>✍️</span>编辑正文</button>
      <button data-rd-addnote><span>💭</span>写想法</button>
    </div>
    <div class="rd-section">
      <div class="rd-sec-title">我的想法 <span>${notes.length}</span></div>
      ${notes.length?notes.map(n=>`<div class="rd-note-card">
        ${n.quote?`<div class="rd-note-quote">${esc(n.quote)}</div>`:''}
        <div class="rd-note-text">${esc(n.text)}</div>
        <div class="rd-note-foot"><span>${esc((b.chapters[n.chapter]||{}).title||'')} · ${n.time||''}</span>
          <span><button data-rd-editnote="${n.id}">编辑</button><button class="del" data-rd-delnote="${n.id}">删除</button></span></div>
      </div>`).join(''):'<div class="rd-mini-empty">还没有想法，读书时选中文字或点「写想法」记下所思。</div>'}
    </div>
    <div class="rd-section">
      <div class="rd-sec-title">书签 <span>${marks.length}</span></div>
      ${marks.length?marks.map(m=>`<button class="rd-mark-item" data-rd-goto="${m.chapter}">🔖 ${esc((b.chapters[m.chapter]||{}).title||('第'+(m.chapter+1)+'章'))}<svg viewBox="0 0 24 24" class="chev"><path d="M9 18l6-6-6-6"/></svg></button>`).join(''):'<div class="rd-mini-empty">还没有书签，阅读时点右上角 🔖 收藏当前章节。</div>'}
    </div>
    <button class="rd-danger-btn" data-rd-delbook>删除这本书</button>
  `;
  container.querySelector('[data-rd-back]')?.addEventListener('click',()=>{ui.screen='shelf';render();});
  container.querySelector('[data-rd-editbook]')?.addEventListener('click',()=>openBookForm(b));
  container.querySelector('[data-rd-read]')?.addEventListener('click',()=>openReader(b.id));
  container.querySelectorAll('[data-rd-status]').forEach(x=>x.addEventListener('click',()=>{
    b.status=x.dataset.rdStatus; if(b.status==='done'){b.progress.percent=100;b.finishedAt=Date.now();}
    save();render();toast('已标记为'+STATUS_TXT[b.status]);
  }));
  container.querySelector('[data-rd-chapters]')?.addEventListener('click',()=>openReader(b.id,true));
  container.querySelector('[data-rd-edittext]')?.addEventListener('click',()=>openTextForm(b));
  container.querySelector('[data-rd-addnote]')?.addEventListener('click',()=>openNoteForm(b));
  container.querySelectorAll('[data-rd-editnote]').forEach(x=>x.addEventListener('click',()=>openNoteForm(b,x.dataset.rdEditnote)));
  container.querySelectorAll('[data-rd-delnote]').forEach(x=>x.addEventListener('click',()=>{
    b.notes=b.notes.filter(n=>n.id!==x.dataset.rdDelnote);save();render();toast('已删除想法');
  }));
  container.querySelectorAll('[data-rd-goto]').forEach(x=>x.addEventListener('click',()=>openReader(b.id,false,parseInt(x.dataset.rdGoto,10))));
  container.querySelector('[data-rd-delbook]')?.addEventListener('click',()=>{
    if(!confirm('确定删除《'+b.title+'》及其全部想法、书签？')) return;
    DATA.books=DATA.books.filter(x=>x.id!==b.id);save();ui.screen='shelf';render();toast('已删除');
  });
}

/* ---------- 添加/编辑书籍表单 ---------- */
function openBookForm(book){
  const isEdit=!!book;
  const v=book||{title:'',author:'',category:'',cover:0,emoji:'📖',status:'reading'};
  const cats=[]; DATA.books.forEach(b=>{if(b.category&&cats.indexOf(b.category)<0)cats.push(b.category);});
  CLASSICS.forEach(c=>{if(cats.indexOf(c.category)<0)cats.push(c.category);});
  const swatches=COVERS.map((c,i)=>`<button type="button" class="rd-sw ${((v.cover|0)%COVERS.length)===i?'active':''}" data-rd-cover="${i}" style="background:linear-gradient(150deg,${c[0]},${c[1]})"></button>`).join('');
  const o=ensureOverlay('rdBookOverlay',`
    <div class="overlay" id="rdBookOverlay" hidden><div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2 id="rdBookTitle">添加书</h2><button class="icon-btn close" data-rd-close aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="record-form" id="rdBookFormBody"></div>
    </div></div>`);
  $('rdBookTitle').textContent=isEdit?'编辑书籍':'添加一本新书';
  $('rdBookFormBody').innerHTML=`
    <div class="field"><label>书名 <span class="req">*</span></label><input type="text" id="rdFTitle" value="${esc(v.title)}" placeholder="书名" maxlength="60"></div>
    <div class="field"><label>作者</label><input type="text" id="rdFAuthor" value="${esc(v.author||'')}" placeholder="作者 / 译者" maxlength="40"></div>
    <div class="field"><label>分类</label><input type="text" id="rdFCat" value="${esc(v.category||'')}" placeholder="如 文学 / 历史 / 成长" list="rdCatList" maxlength="20"><datalist id="rdCatList">${cats.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div>
    <div class="field"><label>状态</label><div class="segmented" id="rdFStatus">${['want','reading','done'].map(s=>`<button type="button" class="seg ${v.status===s?'active':''}" data-v="${s}">${STATUS_TXT[s]}</button>`).join('')}</div></div>
    <div class="field"><label>封面颜色</label><div class="rd-swatches">${swatches}</div></div>
    <div class="field"><label>封面小图标</label><input type="text" id="rdFEmoji" value="${esc(v.emoji||'📖')}" placeholder="一个 emoji，如 📖" maxlength="8"></div>
    <p class="rd-form-tip">添加后可点「编辑正文」粘贴章节内容，就能像读书一样阅读了。</p>
    <div class="form-actions"><button type="button" class="btn ghost" data-rd-close>取消</button><button type="button" class="btn solid" id="rdBookSave">保存</button></div>
  `;
  let cover=v.cover|0;
  $('rdBookFormBody').querySelectorAll('[data-rd-cover]').forEach(b=>b.addEventListener('click',()=>{
    cover=parseInt(b.dataset.rdCover,10);
    $('rdBookFormBody').querySelectorAll('[data-rd-cover]').forEach(x=>x.classList.toggle('active',x===b));
  }));
  $('rdFStatus').querySelectorAll('.seg').forEach(b=>b.addEventListener('click',()=>{
    $('rdFStatus').querySelectorAll('.seg').forEach(x=>x.classList.toggle('active',x===b));
  }));
  $('rdBookSave').addEventListener('click',()=>{
    const title=$('rdFTitle').value.trim(); if(!title){toast('请填书名');return;}
    const status=$('rdFStatus .seg.active')?.dataset.v||'reading';
    const patch={title,author:$('rdFAuthor').value.trim(),category:$('rdFCat').value.trim(),cover,emoji:$('rdFEmoji').value.trim()||'📖',status};
    if(isEdit){ Object.assign(book,patch); if(status==='done'){book.progress.percent=100;book.finishedAt=Date.now();} }
    else DATA.books.unshift(Object.assign({
      id:bid(),source:'custom',chapters:[],progress:{chapter:0,scroll:0,percent:0},notes:[],bookmarks:[],addedAt:Date.now(),lastRead:0,finishedAt:0
    },patch));
    save();o.hidden=true;render();toast(isEdit?'已保存':'已添加，去「编辑正文」粘贴内容吧');
  });
  o.hidden=false;
}

/* ---------- 编辑正文（# 分章） ---------- */
function openTextForm(book){
  const raw=(book.chapters||[]).map(ch=>'# '+ch.title+'\n'+(ch.text||'')).join('\n\n');
  const o=ensureOverlay('rdTextOverlay',`
    <div class="overlay" id="rdTextOverlay" hidden><div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2>编辑正文 · ${esc(book.title)}</h2><button class="icon-btn close" data-rd-close aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="record-form">
        <p class="rd-form-tip">用 <b># 章节标题</b> 分章，空行分段。没有 # 就作为一章。</p>
        <textarea id="rdTextArea" class="rd-textarea" spellcheck="false" placeholder="# 第一章 序幕&#10;正文段落……&#10;&#10;# 第二章 相遇&#10;正文段落……">${esc(raw)}</textarea>
        <div class="form-actions"><button type="button" class="btn ghost" data-rd-close>取消</button><button type="button" class="btn solid" id="rdTextSave">保存正文</button></div>
      </div>
    </div></div>`);
  $('rdTextSave').addEventListener('click',()=>{
    book.chapters=parseBookText($('rdTextArea').value);
    book.progress={chapter:0,scroll:0,percent:0};
    save();o.hidden=true;render();toast('正文已保存，共 '+book.chapters.length+' 章');
  });
  o.hidden=false;
}
function parseBookText(raw){
  const lines=String(raw||'').replace(/\r/g,'').split('\n');
  const chapters=[]; let cur=null;
  lines.forEach(line=>{
    const m=line.match(/^\s*#\s+(.+?)\s*$/);
    if(m){ cur={title:m[1].slice(0,60),text:'',format:''}; chapters.push(cur); }
    else{
      if(!cur){ cur={title:'第一章',text:'',format:''}; chapters.push(cur); }
      cur.text+=(cur.text?'\n':'')+line;
    }
  });
  chapters.forEach(c=>{ c.text=c.text.replace(/\n{3,}/g,'\n\n').trim(); });
  return chapters.filter(c=>c.text||c.title);
}

/* ---------- 想法表单 ---------- */
function openNoteForm(book,noteId){
  const note=noteId?book.notes.find(n=>n.id===noteId):null;
  const o=ensureOverlay('rdNoteOverlay',`
    <div class="overlay" id="rdNoteOverlay" hidden><div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      <div class="sheet-head"><h2>${note?'编辑想法':'写想法'}</h2><button class="icon-btn close" data-rd-close aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="record-form" id="rdNoteBody"></div>
    </div></div>`);
  $('rdNoteBody').innerHTML=`
    ${note&&note.quote?`<div class="rd-note-quote big">${esc(note.quote)}</div>`:''}
    ${!note&&reader&&reader.quote?`<div class="rd-note-quote big">${esc(reader.quote)}</div>`:''}
    <div class="field"><label>章节</label><select id="rdNoteChapter">${book.chapters.map((c,i)=>`<option value="${i}" ${((note?note.chapter:(reader?reader.chapter:0))===i)?'selected':''}>${esc(c.title||('第'+(i+1)+'章'))}</option>`).join('')}</select></div>
    <div class="field"><label>你的想法</label><textarea id="rdNoteText" rows="5" placeholder="读到这儿，你想到了什么？">${esc(note?note.text:'')}</textarea></div>
    <div class="form-actions">${note?`<button type="button" class="btn danger" id="rdNoteDel">删除</button>`:''}<button type="button" class="btn ghost" data-rd-close>取消</button><button type="button" class="btn solid" id="rdNoteSave">保存</button></div>
  `;
  $('rdNoteSave').addEventListener('click',()=>{
    const text=$('rdNoteText').value.trim(); if(!text){toast('写点什么吧');return;}
    const chapter=parseInt($('rdNoteChapter').value,10)||0;
    const quote=note?note.quote:(reader?reader.quote:'');
    if(note){ note.text=text;note.chapter=chapter; }
    else book.notes.push({id:bid(),chapter,quote,text,at:nowStr()});
    save();o.hidden=true;render();
    if(reader&&reader.quote) reader.quote='';
    toast(note?'已更新':'想法已记下');
  });
  $('rdNoteDel')?.addEventListener('click',()=>{
    book.notes=book.notes.filter(n=>n.id!==note.id);save();o.hidden=true;render();toast('已删除');
  });
  o.hidden=false;
}
function nowStr(){ const d=new Date(); return (d.getMonth()+1)+'/'+d.getDate()+' '+pad(d.getHours())+':'+pad(d.getMinutes()); }

/* ---------- 阅读器 ---------- */
function ensureOverlay(id,html){
  let o=$(id);
  if(!o){ const d=document.createElement('div'); d.innerHTML=html.trim(); o=d.firstElementChild; document.body.appendChild(o); }
  bindGlobalClose(o);
  return o;
}
function bindGlobalClose(o){
  o.querySelectorAll('[data-rd-close]').forEach(b=>b.addEventListener('click',()=>{o.hidden=true;}));
  o.addEventListener('click',e=>{ if(e.target===o) o.hidden=true; });
}
function openReader(bookId,showToc,jumpChapter){
  const b=bookById(bookId); if(!b) return;
  if(!b.chapters.length){ toast('这本书还没有正文，先在详情里「编辑正文」'); ui.bookId=b.id;ui.screen='detail';render();return; }
  const ch=Math.max(0,Math.min(b.chapters.length-1,(jumpChapter!=null?jumpChapter:(b.progress.chapter|0))));
  // 「想读」的书一旦开始阅读，自动转为「在读」
  if(b.status==='want'){ b.status='reading'; save(); }
  reader={bookId,chapter:ch,startTs:Date.now(),quote:'',timer:null,tocOpen:false,setOpen:false};
  ui.bookId=b.id;
  let o=$('rdReader');
  if(!o){
    const d=document.createElement('div');
    d.innerHTML=`<div class="rdReader" id="rdReader" hidden><div class="rdr-surface" id="rdrSurface"></div></div>`;
    o=d.firstElementChild;document.body.appendChild(o);
  }
  applyTheme();
  drawReader();
  o.hidden=false;
  document.body.style.overflow='hidden';
  reader.timer=setInterval(()=>{ // 每 30 秒记一次阅读时长
    if(reader){ const b2=bookById(reader.bookId); if(b2){ const k=todayKey(); DATA.days[k]=(DATA.days[k]||0)+30; save(); } }
  },30000);
}
function closeReader(){
  if(!reader) return;
  clearInterval(reader.timer);
  const b=bookById(reader.bookId), sec=Math.round((Date.now()-reader.startTs)/1000);
  if(b){
    b.lastRead=Date.now();
    if(sec>=5){ const k=todayKey(); DATA.days[k]=(DATA.days[k]||0)+Math.max(0,sec-0); }
    if(b.progress.percent>=100&&b.status!=='done'){ b.status='done';b.finishedAt=Date.now(); }
    save();
  }
  reader=null;
  $('rdReader').hidden=true;document.body.style.overflow='';
  if(container&&ui.screen==='detail') render();
}
function applyTheme(){
  const t=THEMES[DATA.settings.theme]||THEMES.paper;
  const s=$('rdrSurface'); if(!s) return;
  s.style.background=t.bg;s.style.color=t.ink;
  s.style.setProperty('--rdr-ink',t.ink);s.style.setProperty('--rdr-sub',t.sub);
  s.style.setProperty('--rdr-font',(DATA.settings.font||19)+'px');
  s.style.setProperty('--rdr-lh',DATA.settings.line||1.9);
  s.setAttribute('data-theme',DATA.settings.theme);
}
function chapterHTML(b,idx){
  const ch=b.chapters[idx]||{title:'',text:''};
  const paras=String(ch.text||'').split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean);
  const quotes=(b.notes||[]).filter(n=>n.chapter===idx&&n.quote).map(n=>esc(n.quote));
  const wrap=s=>{
    let out=esc(s);
    quotes.forEach(q=>{ if(q) out=out.split(q).join('<mark class="rdr-mark">'+q+'</mark>'); });
    return out.replace(/\n/g,'<br>');
  };
  return `<h2 class="rdr-ch-title">${esc(ch.title||('第'+(idx+1)+'章'))}</h2>`+
    paras.map(p=>`<p class="${ch.format==='poem'?'poem':''}">${wrap(p)}</p>`).join('');
}
function drawReader(){
  if(!reader) return;
  const b=bookById(reader.bookId); if(!b) return;
  const idx=reader.chapter, total=b.chapters.length;
  const pct=Math.round(((idx+1)/total)*100);
  b.progress.chapter=idx;b.progress.percent=Math.max(b.progress.percent|0,pct);save();
  const s=$('rdrSurface');
  s.innerHTML=`
    <div class="rdr-topbar">
      <button data-rdr-exit><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
      <div class="rdr-bookname">${esc(b.title)}</div>
      <div class="rdr-top-right">
        <button data-rdr-bookmark class="${(b.bookmarks||[]).some(m=>m.chapter===idx)?'on':''}" title="书签"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg></button>
        <button data-rdr-toc title="目录"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
        <button data-rdr-set title="设置"><svg viewBox="0 0 24 24"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19 12h2M3 12h2"/></svg></button>
      </div>
    </div>
    <div class="rdr-body" id="rdrBody"><div class="rdr-content" id="rdrContent">${chapterHTML(b,idx)}</div></div>
    <div class="rdr-selbar" id="rdrSelBar" hidden><button data-rd-sel-note>写想法</button><button data-rd-sel-copy>复制</button></div>
    <div class="rdr-bottombar">
      <button data-rdr-prev ${idx<=0?'disabled':''}>上一章</button>
      <input type="range" id="rdrRange" min="0" max="${total-1}" value="${idx}">
      <button data-rdr-next ${idx>=total-1?'disabled':''}>下一章</button>
      <button data-rdr-note title="想法">💭</button>
    </div>
    <div class="rdr-chapter-label">${idx+1} / ${total} · ${pct}%</div>
    ${renderTocPanel(b,idx)}
    ${renderSetPanel()}
  `;
  bindReader(b);
  const body=$('rdrBody'); if(body){ body.scrollTop=(b.progress.scroll||0); }
}
function renderTocPanel(b,idx){
  return `<div class="rdr-drawer rdr-toc ${reader&&reader.tocOpen?'open':''}" id="rdrToc">
    <div class="rdr-dr-head">目录 <small>${b.chapters.length}章</small><button data-rdr-close-toc>×</button></div>
    <div class="rdr-toc-list">${b.chapters.map((c,i)=>`<button class="${i===idx?'active':''}" data-rdr-ch="${i}"><span>${esc(c.title||('第'+(i+1)+'章'))}</span>${(b.bookmarks||[]).some(m=>m.chapter===i)?'<em>🔖</em>':''}</button>`).join('')}</div>
  </div>`;
}
function renderSetPanel(){
  return `<div class="rdr-drawer rdr-setpanel ${reader&&reader.setOpen?'open':''}" id="rdrSet">
    <div class="rdr-dr-head">阅读设置 <button data-rdr-close-set>×</button></div>
    <div class="rdr-set-row"><span>字号</span><div class="rdr-stepper"><button data-rd-font="-">A−</button><b id="rdrFontVal">${DATA.settings.font}</b><button data-rd-font="+">A＋</button></div></div>
    <div class="rdr-set-row"><span>行距</span><div class="rdr-stepper"><button data-rd-line="-">－</button><b id="rdrLineVal">${DATA.settings.line}</b><button data-rd-line="+">＋</button></div></div>
    <div class="rdr-set-row"><span>主题</span><div class="rdr-themes">${Object.keys(THEMES).map(k=>`<button data-rd-theme="${k}" class="${DATA.settings.theme===k?'active':''}" style="background:${THEMES[k].bg};color:${THEMES[k].ink}">${THEMES[k].name}</button>`).join('')}</div></div>
  </div>`;
}
function bindReader(b){
  const s=$('rdrSurface');
  s.querySelector('[data-rdr-exit]')?.addEventListener('click',closeReader);
  s.querySelector('[data-rdr-prev]')?.addEventListener('click',()=>{if(reader.chapter>0){reader.chapter--;saveScroll(0);drawReader();}});
  s.querySelector('[data-rdr-next]')?.addEventListener('click',()=>{if(reader.chapter<b.chapters.length-1){reader.chapter++;saveScroll(0);drawReader();}});
  $('rdrRange')?.addEventListener('input',e=>{reader.chapter=parseInt(e.target.value,10);saveScroll(0);drawReader();});
  s.querySelector('[data-rdr-bookmark]')?.addEventListener('click',()=>{
    const i=reader.chapter, bi=(b.bookmarks||[]).findIndex(m=>m.chapter===i);
    if(bi>=0){b.bookmarks.splice(bi,1);toast('已取消书签');}else{b.bookmarks.push({chapter:i,at:Date.now()});toast('已加书签');}
    save();drawReader();
  });
  s.querySelector('[data-rdr-toc]')?.addEventListener('click',()=>{reader.tocOpen=!reader.tocOpen;reader.setOpen=false;$('rdrToc')?.classList.toggle('open',reader.tocOpen);$('rdrSet')?.classList.remove('open');});
  s.querySelector('[data-rdr-set]')?.addEventListener('click',()=>{reader.setOpen=!reader.setOpen;reader.tocOpen=false;$('rdrSet')?.classList.toggle('open',reader.setOpen);$('rdrToc')?.classList.remove('open');});
  s.querySelector('[data-rdr-close-toc]')?.addEventListener('click',()=>{reader.tocOpen=false;$('rdrToc')?.classList.remove('open');});
  s.querySelector('[data-rdr-close-set]')?.addEventListener('click',()=>{reader.setOpen=false;$('rdrSet')?.classList.remove('open');});
  s.querySelectorAll('[data-rdr-ch]').forEach(x=>x.addEventListener('click',()=>{reader.chapter=parseInt(x.dataset.rdrCh,10);saveScroll(0);reader.tocOpen=false;drawReader();}));
  s.querySelector('[data-rdr-note]')?.addEventListener('click',()=>{reader.quote='';openNoteForm(b);});
  s.querySelectorAll('[data-rd-font]').forEach(x=>x.addEventListener('click',()=>{
    DATA.settings.font=Math.max(14,Math.min(30,(DATA.settings.font||19)+(x.dataset.rdFont==='+'?1:-1)));save();applyTheme();
    if($('rdrFontVal')) $('rdrFontVal').textContent=DATA.settings.font;
  }));
  s.querySelectorAll('[data-rd-line]').forEach(x=>x.addEventListener('click',()=>{
    let v=(DATA.settings.line||1.9)+(x.dataset.rdLine==='+'?0.1:-0.1);v=Math.max(1.3,Math.min(2.6,Math.round(v*10)/10));DATA.settings.line=v;save();applyTheme();
    if($('rdrLineVal')) $('rdrLineVal').textContent=v;
  }));
  s.querySelectorAll('[data-rd-theme]').forEach(x=>x.addEventListener('click',()=>{
    DATA.settings.theme=x.dataset.rdTheme;save();applyTheme();
    s.querySelectorAll('[data-rd-theme]').forEach(y=>y.classList.toggle('active',y===x));
  }));
  // 文字选择 → 浮动工具条
  const content=$('rdrContent'), bar=$('rdrSelBar');
  const showBar=()=>{
    setTimeout(()=>{
      if(!reader) return;
      const sel=window.getSelection(), txt=sel?String(sel).trim():'';
      if(txt.length<2){ if(bar)bar.hidden=true; return; }
      reader.quote=txt.slice(0,300);
      if(bar){
        bar.hidden=false;
        try{ const r=sel.getRangeAt(0).getBoundingClientRect(); bar.style.top=Math.max(60,r.top-52)+'px'; bar.style.left=Math.min(window.innerWidth-170,Math.max(8,r.left))+'px'; }catch(e){}
      }
    },80);
  };
  content?.addEventListener('mouseup',showBar);
  content?.addEventListener('touchend',showBar);
  bar?.querySelector('[data-rd-sel-note]')?.addEventListener('click',()=>{bar.hidden=true;openNoteForm(b);});
  bar?.querySelector('[data-rd-sel-copy]')?.addEventListener('click',()=>{
    if(reader&&reader.quote){ try{navigator.clipboard.writeText(reader.quote);toast('已复制');}catch(e){toast('复制失败');} }
    bar.hidden=true;window.getSelection()?.removeAllRanges();
  });
  // 滚动记录进度
  const body=$('rdrBody');
  body?.addEventListener('scroll',()=>{
    if(!reader) return;
    clearTimeout(body._st);
    body._st=setTimeout(()=>{ saveScroll(body.scrollTop); updatePercent(body); },300);
  },{passive:true});
}
function saveScroll(v){ const b=bookById(reader.bookId); if(b){ b.progress.scroll=v||0;save(); } }
function updatePercent(body){
  const b=bookById(reader.bookId); if(!b||!body) return;
  const max=Math.max(1,body.scrollHeight-body.clientHeight);
  const frac=Math.max(0,Math.min(1,body.scrollTop/max));
  const pct=Math.floor((((reader.chapter)+frac)/b.chapters.length)*100);
  if(pct>(b.progress.percent|0)){ b.progress.percent=pct;save(); }
  const lab=$('rdrSurface')?.querySelector('.rdr-chapter-label');
  if(lab) lab.textContent=(reader.chapter+1)+' / '+b.chapters.length+' · '+pct+'%';
}

/* ---------- Excel 导入导出 ---------- */
function exportRows(){
  const shelf=['读书书架',['书名','作者','分类','状态','封面色','进度%','加入日期','最近阅读','来源'],[],26];
  const chapters=['读书章节',['书名','章节序号','章节标题','正文'],[],60];
  const notes=['读书想法',['书名','章节','原文摘录','想法','时间'],[],60];
  const marks=['读书书签',['书名','章节序号','章节标题'],[],20];
  DATA.books.forEach(b=>{
    shelf[2].push([b.title,b.author||'',b.category||'',STATUS_TXT[b.status]||'在读',b.cover|0,b.progress.percent|0,b.addedAt?new Date(b.addedAt).toISOString().slice(0,10):'',b.lastRead?new Date(b.lastRead).toISOString().slice(0,10):'',b.source==='builtin'?'书城':'自建']);
    b.chapters.forEach((c,i)=>chapters[2].push([b.title,i+1,c.title,c.text||'']));
    (b.notes||[]).forEach(n=>notes[2].push([b.title,n.chapter+1,(b.chapters[n.chapter]||{}).title||'',n.quote||'',n.text||'',n.time||'']));
    (b.bookmarks||[]).forEach(m=>marks[2].push([b.title,m.chapter+1,(b.chapters[m.chapter]||{}).title||'']));
  });
  notes[1]=['书名','章节序号','章节标题','原文摘录','想法','时间'];
  return [shelf,chapters,notes,marks];
}
function importFromRows(wb){
  if(!wb.Sheets['读书书架']) return false;
  const getRows=name=>wb.Sheets[name]?XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:''}).slice(1).filter(r=>r.some(x=>x!=='')):[];
  const S=(r,i)=>String(r[i]==null?'':r[i]).trim();
  const chapRows=getRows('读书章节'), noteRows=getRows('读书想法'), markRows=getRows('读书书签');
  const statusOf=s=>/读完/.test(s)?'done':/想读/.test(s)?'want':'reading';
  DATA.books=getRows('读书书架').map(r=>{
    const title=S(r,0);
    const chaps=chapRows.filter(cr=>S(cr,0)===title).map(cr=>({title:S(cr,2),text:S(cr,3),format:''}));
    const b={id:bid(),source:/书城/.test(S(r,8))?'builtin':'custom',title,author:S(r,1),category:S(r,2),status:statusOf(S(r,3)),cover:parseInt(S(r,4),10)||0,
      chapters:chaps,progress:{chapter:0,scroll:0,percent:parseInt(S(r,5),10)||0},notes:[],bookmarks:[],addedAt:Date.now(),lastRead:0,finishedAt:0};
    return b;
  }).filter(b=>b.title);
  DATA.books.forEach(b=>{
    noteRows.filter(nr=>S(nr,0)===b.title).forEach(nr=>{
      const ch=Math.max(0,(parseInt(S(nr,1),10)||1)-1);
      b.notes.push({id:bid(),chapter:Math.min(ch,Math.max(0,b.chapters.length-1)),quote:S(nr,3),text:S(nr,4),time:S(nr,5)});
    });
    markRows.filter(mr=>S(mr,0)===b.title).forEach(mr=>{
      const ch=Math.max(0,(parseInt(S(mr,1),10)||1)-1);
      b.bookmarks.push({chapter:Math.min(ch,Math.max(0,b.chapters.length-1)),at:Date.now()});
    });
  });
  save();if(container)render();return true;
}
function clearAll(){ if(!confirm('确定清空读书台全部书籍、想法与书签？建议先导出备份。')) return; DATA=seed();save();ui.screen='shelf';if(container)render();toast('已清空'); }

window.ReadingModule={renderInto,exportRows,importFromRows,getSummary,clearAll,openReader};
})();
