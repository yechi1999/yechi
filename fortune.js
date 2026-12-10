/* ==================== 今日运势（本地确定性算法 · 生日 1999.5.10） ==================== */
(function(){
const BIRTH = {y:1999,m:5,d:10};
const COLORS = [
  {name:'奶油黄',hex:'#f6d365',ink:'#7a5b00'},
  {name:'薄荷绿',hex:'#a8e6cf',ink:'#1f6b52'},
  {name:'樱花粉',hex:'#ffc3d1',ink:'#a0304f'},
  {name:'天空蓝',hex:'#a8d8ff',ink:'#22577a'},
  {name:'香芋紫',hex:'#d5b8f0',ink:'#5b3a86'},
  {name:'蜜桃橙',hex:'#ffcf9e',ink:'#935200'},
  {name:'湖水青',hex:'#9be7e0',ink:'#176b63'},
  {name:'云朵白',hex:'#eef1f5',ink:'#5b6672'}
];
const LUCK_LINES = [
  '小小的坚持，都会在未来的某天发光。',
  '今天适合把想做的事，轻轻迈出第一步。',
  '别急，好运正在慢悠悠地朝你走来。',
  '温柔地对待自己，世界也会温柔待你。',
  '你的努力正在悄悄开花，请继续。',
  '把注意力放回自己，今天会很舒服。',
  '会有小小的惊喜，藏在日常的缝隙里。',
  '深呼吸，你已经做得很好啦。'
];
const GOOD = ['早起','整理房间','记录开销','和朋友聊天','晒太阳','喝一杯温水','完成一项小任务','早点睡','给自己做顿饭','出门走走'];
const BAD  = ['冲动消费','熬夜','钻牛角尖','空腹喝咖啡','久坐不动','和人较真'];

function hash(str){ let h=2166136261>>>0; for(let i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } return h>>>0; }
function pick(arr,seed){ return arr[seed%arr.length]; }
function todayKey(d){ d=d||new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function getFortune(dateStr){
  const key=dateStr||todayKey();
  const seed=hash(key+'|'+BIRTH.y+'-'+BIRTH.m+'-'+BIRTH.d);
  const stars=3+(seed%3);                       // 3~5 星
  const color=COLORS[(seed>>>3)%COLORS.length];
  const luckyNum=1+((seed>>>7)%9);
  const mood=60+((seed>>>11)%40);               // 60~99
  const good1=pick(GOOD,seed>>>5), good2=pick(GOOD,seed>>>13);
  const bad=pick(BAD,seed>>>9);
  const line=LUCK_LINES[(seed>>>17)%LUCK_LINES.length];
  return {date:key,stars,color,luckyNum,mood,good:[good1,good2],bad,line};
}
function cardHtml(dateStr){
  const f=getFortune(dateStr);
  const star='★'.repeat(f.stars)+'☆'.repeat(5-f.stars);
  return `
    <div class="fortune-card">
      <div class="fortune-title"><span>🔮</span> 今日运势 <em>${f.date} · 专属也吃</em></div>
      <div class="fortune-main">
        <div class="fortune-left">
          <div class="fortune-stars">${star}</div>
          <div class="fortune-mood">心情指数 <b>${f.mood}</b> / 100</div>
          <div class="fortune-line">“${f.line}”</div>
        </div>
        <div class="fortune-right" style="background:${f.color.hex};color:${f.color.ink}">
          <div class="fc-label">今日幸运色</div>
          <div class="fc-swatch" style="background:${f.color.hex}"></div>
          <div class="fc-name">${f.color.name}</div>
          <div class="fc-num">幸运数字 ${f.luckyNum}</div>
        </div>
      </div>
      <div class="fortune-tags">
        <span class="ft good">宜 · ${f.good[0]}</span>
        <span class="ft good">宜 · ${f.good[1]}</span>
        <span class="ft bad">忌 · ${f.bad}</span>
      </div>
    </div>`;
}
window.FortuneModule={ getFortune, cardHtml };
})();
