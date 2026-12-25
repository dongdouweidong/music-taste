const DIMS = {
  A: {
    name: '形式美感', label: 'FORM', emoji: '🎼', short: '形式', tone: 'a', vibe: '耳朵的细节控',
    desc: '旋律和伴奏有没有对上？段落有没有呼吸？耳朵的细节雷达在这里。',
    serious: '旋律、伴奏与段落安排；理论线索是音乐期待与加工流畅。',
  },
  B: {
    name: '探索与理解', label: 'EXPLORATION', emoji: '🔭', short: '探索', tone: 'b', vibe: '新声音雷达',
    desc: '新声音、声音层次、拆歌结构——你的探索雷达有多爱冒险。',
    serious: '新异声音、声音层次和歌曲构造；邻近好奇与信息寻求研究。',
  },
  C: {
    name: '节奏与动作', label: 'RHYTHM', emoji: '🥁', short: '节奏', tone: 'c', vibe: '身体先营业',
    desc: '身体先动、速度能量、踩拍自信——你的节奏小马达。',
    serious: '身体反应、速度/能量偏好与自评节拍把握；三项可以不一致，频道均值只作索引。',
  },
  D: {
    name: '情感与记忆', label: 'EMOTION & MEMORY', emoji: '🌙', short: '情感', tone: 'd', vibe: '音乐创可贴',
    desc: '情绪创可贴、歌词共鸣、旧时光回放——声音怎么碰到你。',
    serious: '情绪调节、歌词/旋律共鸣与自传体记忆；不把情绪调节当作量表来源。',
  },
  E: {
    name: '情境与身份', label: 'CONTEXT & IDENTITY', emoji: '🎫', short: '情境', tone: 'e', vibe: '歌单即我',
    desc: '场景、共同经历、歌单身份——音乐怎么把你和世界连起来。',
    serious: '故事与场景、共同经历与自我身份；作为自我/社会身份的启发，不测量流派偏好。',
  },
};
const ORDER = ['A', 'B', 'C', 'D', 'E'];

const ITEMS = [
  {
    dim: 'A', facet: '旋律与伴奏的协调', alias: '配器嗑到了',
    a: '旋律和伴奏严丝合缝地咬在一起，我会被那种“刚好对上”的感觉击中，忍不住再听一遍。',
    b: '一段好听到犯规的旋律就能把我带走；伴奏是漂亮的加菜，主旋律就是我的开关。',
    aHigh: true,
  },
  {
    dim: 'B', facet: '对陌生声音的好奇', alias: '新声音雷达',
    a: '听到没听过的声音或奇怪的声音处理，我会忍不住再听两秒，看看它还能玩出什么花样。',
    b: '我更偏爱熟悉的声音，那种一开口就知道“对了”的安心感，会让我越听越上头。',
    aHigh: true,
  },
  {
    dim: 'C', facet: '身体跟着节奏动', alias: '节拍体质',
    a: '节奏一响，我的脚趾、脑袋或肩膀总有一个先开始营业。',
    b: '节奏一响，我更愿意安静下来，把注意力交给旋律和歌词，让画面在脑子里自己动。',
    aHigh: true,
  },
  {
    dim: 'D', facet: '用音乐安抚情绪', alias: '音乐创可贴',
    a: '情绪上来时，我常常先找一首歌，让音乐陪我把情绪慢慢顺平。',
    b: '情绪上来时，我更愿意先自己消化一会儿，等心稳了，再挑一首歌当作安慰或庆祝。',
    aHigh: true,
  },
  {
    dim: 'E', facet: '故事、场景或时刻的联结', alias: '场景收藏家',
    a: '一首歌如果长在我喜欢的故事、场景或时刻里，我会自动给它加上好几层柔光滤镜。',
    b: '一首歌只要能靠声音本身击中我，就算不知道它背后的故事，也能直接住进我心里。',
    aHigh: true,
  },
  {
    dim: 'A', facet: '段落清楚、主题有变化', alias: '结构控',
    a: '我喜欢一首歌像一段随手拐弯的散步：不按套路出牌，突然打开一片新风景最惊喜。',
    b: '我喜欢段落清楚、主题会回来又变化的歌；熟悉的东西再次出现时，还带着一点新意，最上头。',
    aHigh: false,
  },
  {
    dim: 'B', facet: '留意声音的不同层次', alias: '层次挖掘机',
    a: '我听歌更容易被最上面那条主旋律勾走，其他声音像给旋律加的一层漂亮滤镜。',
    b: '我会忍不住听主旋律下面发生了什么：鼓、贝斯、和声一层层叠起来，就是我最大的快乐。',
    aHigh: false,
  },
  {
    dim: 'C', facet: '对速度与能量的偏好', alias: '高能上头',
    a: '我更容易被慢慢铺开的歌击中；安静、留白多一点，反而让我更想靠近。',
    b: '我更容易被速度和能量拉走；鼓点一推、节奏一响，整个人像被按了开机键。',
    aHigh: false,
  },
  {
    dim: 'D', facet: '歌词与旋律的共鸣', alias: '歌词共鸣体',
    a: '我听歌更先被声音本身吸引，歌词像后来慢慢长出来的注释；合口味就多一层彩蛋。',
    b: '歌词和旋律一合拍，我会觉得它在替我说出那些自己说不清的话。',
    aHigh: false,
  },
  {
    dim: 'E', facet: '与人、群体或共同经历的联结', alias: '共同记忆派',
    a: '一首歌只要本身够好听，谁分享给我、在哪个圈子流行，都不会影响我喜欢它。',
    b: '一首歌如果连着某个人、某个群体或一段共同经历，它会自动变成我私人收藏里的纪念品。',
    aHigh: false,
  },
  {
    dim: 'A', facet: '整体结构的完整与衔接', alias: '整首完整派',
    a: '我喜欢整体结构完整、衔接自然的歌；从头到尾都站得住，会让我更服气。',
    b: '我也爱那些像随手剪下来的高光片段：哪怕结构不完整，一个小段落就够我记很久。',
    aHigh: true,
  },
  {
    dim: 'B', facet: '弄清歌曲如何搭建', alias: '拆歌狂',
    a: '我更喜欢直接沉进去听，太早拆解一首歌会打断那种魔法。',
    b: '我喜欢拆开看一首歌怎么搭起来：先放什么、后来加了什么，想明白就很快乐。',
    aHigh: false,
  },
  {
    dim: 'C', facet: '自评的节拍把握', alias: '踩点自信',
    a: '我很容易跟上歌曲的节拍，身体会自然踩到点上。',
    b: '我更享受不数拍、跟着感觉晃的状态；踩不踩得准不重要，氛围到了就行。',
    aHigh: true,
  },
  {
    dim: 'D', facet: '音乐唤起过去记忆', alias: '回忆点唱机',
    a: '我听歌更享受当下这一刻，像把过去留在身后，让音乐把我带去新的地方。',
    b: '有些歌一响，我会被瞬间带回某个过去的时刻，连空气都跟着变了。',
    aHigh: false,
  },
  {
    dim: 'E', facet: '歌单与自我身份', alias: '歌单即我',
    a: '我的歌单像随手存下的宝藏，轻松自在，不需要替我做什么自我介绍。',
    b: '我的歌单像一份会发声的自我介绍，它替我装着我是谁、我属于哪里。',
    aHigh: false,
  },
];

const OPTIONS = ['完全 A', '偏 A', '难以区分', '偏 B', '完全 B'];
function highScore(it, value) {
  const pick = value + 1;
  return it.aHigh ? 6 - pick : pick;
}
function scores() {
  const s = { A: [], B: [], C: [], D: [], E: [] };
  ITEMS.forEach((it, i) => {
    if (answers[i] != null) s[it.dim].push(highScore(it, answers[i]));
  });
  const out = {};
  for (const k in s) out[k] = s[k].reduce((a, b) => a + b, 0) / s[k].length;
  return out;
}


let timer=null, token=0, lastAuto=0;
const q=s=>document.querySelector(s),answers=[];
const sketchMobile=matchMedia("(max-width:600px), (max-width:980px) and (max-height:500px)");
function updateSketchHeader(){const header=q(".topbar"),s=getComputedStyle(header);q(".quiz").style.setProperty("--sketch-header-h",((s.position==="sticky"||s.position==="fixed")?Math.ceil(header.getBoundingClientRect().height):0)+"px")}
window.addEventListener("resize",updateSketchHeader,{passive:true});updateSketchHeader();
function revealQuestion(){if(!sketchMobile.matches)return;requestAnimationFrame(()=>{if(q("#questions").hidden)return;const card=q("#question-card"),progress=q(".sketch-progress"),header=q(".topbar");const top=(["sticky","fixed"].includes(getComputedStyle(header).position)?header.getBoundingClientRect().bottom:0)+progress.getBoundingClientRect().height+7;const r=card.getBoundingClientRect();if(r.top<top-3||r.top>innerHeight-100)window.scrollBy({top:r.top-top,behavior:"instant"});});}
let cursor=0;
const unanswered=()=>ITEMS.map((_,i)=>i).filter(i=>answers[i]==null);
function stopAuto(){clearTimeout(timer);timer=null;token++}
function updateNavigation(){
 const missing=unanswered(),done=ITEMS.length-missing.length;
 q('#answered-count').textContent='已答 '+done+' / '+ITEMS.length;
 q('#quiz-progress').value=done;
 q('#back').disabled=cursor===0;
 q('#next').disabled=false;
 q('#next').textContent=cursor===ITEMS.length-1?(missing.length?'补齐漏题':'查看我的速写 →'):(answers[cursor]==null?'跳过，下一题 →':'下一题 →');
 const skipped=missing.filter(i=>i<cursor);
 q('#missing-panel').hidden=!skipped.length;
 q('#missing-status').textContent='前面还有 '+skipped.length+' 道题未答';
}
function render(animate=false){
 const item=ITEMS[cursor];
 q('#counter').textContent='第 '+(cursor+1)+' / '+ITEMS.length+' 题 · '+DIMS[item.dim].name;
 q('#one').textContent='A　'+item.a;
 q('#two').textContent='B　'+item.b;
 q('#answers').replaceChildren();
 OPTIONS.forEach((label,i)=>{
  const el=document.createElement('button');el.type='button';
  el.textContent=label;
  el.setAttribute('aria-pressed',String(answers[cursor]===i));
  el.onclick=()=>{
   if(q('#questions').hidden||!el.isConnected)return;
   answers[cursor]=i;
   for(const b of q('#answers').children)b.setAttribute('aria-pressed',String(el===b));
   q('#quiz-notice').textContent='';
   updateNavigation();
   stopAuto();
   const id=token,question=cursor;
   const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?180:270;
   timer=setTimeout(()=>{if(id!==token||cursor!==question||q('#questions').hidden)return;nextQuestion('auto')},delay);
  };
  q('#answers').append(el);
 });
 updateNavigation();
 const card=q('#question-card');
 card.classList.remove('sketch-enter');
 if(animate){void card.offsetWidth;card.classList.add('sketch-enter')}
}
function moveTo(index,message=''){
 stopAuto();
 cursor=Math.max(0,Math.min(ITEMS.length-1,index));
 q('#quiz-notice').textContent=message;
 render(true);
 q('#counter').focus({preventScroll:true});
 revealQuestion();
}
function nextQuestion(cause='manual'){
 if(q('#questions').hidden)return;
 if(cause==='manual'&&performance.now()-lastAuto<170&&lastAuto>0&&answers[cursor]==null)return
 stopAuto();
 if(cause==='auto')lastAuto=performance.now();
 if(cursor<ITEMS.length-1){moveTo(cursor+1);return}
 const missing=unanswered();
 if(missing.length){moveTo(missing[0],'还有 '+missing.length+' 道题未答，补齐后就能查看速写。');return}
 printReading();
}
// Each low/high label follows the original item's aHigh scoring direction.
const DIRECTION={
 A:["旋律直觉","结构美感"], B:["熟悉沉浸","声音探索"], C:["安静入神","节奏参与"],
 D:["当下聆听","情感记忆"], E:["声音本身","情境联结"]
};
const FACET_DIRECTIONS=[
 ["主旋律吸引","旋律伴奏协调"],["熟悉的声音","陌生声音探索"],["安静聆听","身体律动"],
 ["先独自消化","音乐调节情绪"],["声音本身","场景故事联结"],["意外变化","清楚结构变化"],
 ["主旋律吸引","关注声音层次"],["舒缓留白","速度能量"],["声音先行","歌词共鸣"],
 ["声音本身","共同经历"],["高光片段","整体结构"],["直接沉浸","拆解编曲"],
 ["随感觉晃动","节拍把握"],["享受当下","音乐唤起记忆"],["自由收藏","歌单表达身份"]
];
function bipolar(left,right,value){
 const percent=Math.round((value-1)*25),fromLeft=100-percent;
 const wrap=document.createElement('div');wrap.className='bipolar';
 const labels=document.createElement('div');labels.className='bipolar-labels';
 for(const [word,number] of [[left,fromLeft],[right,percent]]){
  const node=document.createElement('span');const name=document.createElement('b');name.textContent=word;const v=document.createElement('small');v.textContent=number+'%';node.append(name,v);labels.append(node)
 }
 const track=document.createElement('div');track.className='bipolar-track';track.style.setProperty('--position',percent+'%');track.setAttribute('role','img');track.setAttribute('aria-label',left+' '+fromLeft+'%，'+right+' '+percent+'%');
 const middle=document.createElement('i');middle.className='middle';const marker=document.createElement('span');marker.className='bipolar-marker';track.append(middle,marker);
 const verdict=document.createElement('p');verdict.className='bipolar-verdict';verdict.textContent=percent===50?'两端均衡 · 50% / 50%':'偏向「'+(percent>50?right:left)+'」 · '+Math.max(percent,fromLeft)+'%';
 wrap.append(labels,track,verdict);return wrap
}
const DIM_COPY={
 A:['主旋律、突然转弯和让人想循环的小段落，更容易成为这次的入耳入口。跟着自己的直觉听就很好喵！','这次没有明显倒向一边；一段惊喜与一首完整的歌，可能各有位置。','你享受旋律和伴奏的呼应、段落的铺陈，以及主题回归时那点变化；这样的聆听很有滋味。'],
 B:['熟悉的声线和直接沉浸，是你享受歌的好入口。不必拆解每一层，也能听得很尽兴。','你没有固定一种探索方式；既可能先沉进去，也可能回头留意声音的小机关。','新声响、鼓与贝斯的层次、编曲的小机关都值得你多听两遍。探索雷达容易被这些细节叫醒。'],
 C:['你更愿意留在舒缓、安静聆听的一端，把节奏当作景色而非必须参与的邀请。','安静入神与跟拍之间没有明显偏向；有时让身体休息，有时让它跟着音乐动。','速度、能量或身体参与感是你这次选择的快乐来源；愿不愿跟着节拍动，都由你决定。'],
 D:['你更偏从当下声音进入体验，让歌词、回忆或安慰在需要时慢慢加入。','你这次没有明显偏向回忆，也没有固定留在当下；音乐的角色会随时刻改变。','歌词共鸣、旧时光回放或情绪安抚容易让歌多一层意义；你愿意把经历和声音连起来。'],
 E:['歌好听本身就足够成为收藏理由，不一定需要预先知道它的故事、圈子或身份。','声音与情境的权重接近；有的歌凭旋律留下，有的歌因为一起经历过而特别。','故事、共同经历或能替你表达身份的歌，更容易让收藏有专属意义。歌单也能装下小小的人生片段。']
};
const FACET_COPY=[
 ['一段好旋律就能把耳朵拐走，伴奏是锦上添花。','主旋律和伴奏的配合都可能让你留下来。','旋律与伴奏恰好咬合的瞬间，是值得按重播的小彩蛋。'],
 ['熟悉的声音会带来一份安心，越听越亲切。','熟悉与陌生都能吸引你，得先让歌开口。','奇怪的新声响不必立刻听懂，也可能让你想再探个究竟。'],
 ['身体不用跟拍也能享受音乐，你更愿意把注意力交给声音。','你可以安静听，也可以顺着歌轻轻动起来。','鼓点一到，身体先营业！这是你参与音乐的快乐方式。'],
 ['你更倾向先给自己一点空间，等心情稳下来再让音乐陪你。','有时先安静消化，有时先找一首歌，两种顺序都行。','一首歌常能成为情绪小陪伴，陪你整理当下的感受。'],
 ['即使不认识作品的故事，声音本身也可以打动你。','旋律和它背后的场景都可能让歌多一点意义。','故事与场景能替歌曲添上一层特别的光，帮你收藏那一刻。'],
 ['突然拐弯的段落容易带来惊喜，下一个音符去哪很值得期待。','熟悉的主题与意外变化都可能合你口味。','听到主题带着新意回来的时候，那种熟悉又不同的感觉很美。'],
 ['你会先沿着最鲜明的旋律进入一首歌。','有时跟着主旋律，有时回头找下面的声音。','鼓、贝斯、和声之间的小配合，是听歌时会留意的细节。'],
 ['慢慢铺开的声音和留白，更容易邀请耳朵停一会儿。','能量高低都可能适合你，要看此刻的心情。','速度与鼓点带来的开机感，是你喜欢的听歌乐趣。'],
 ['声音先打动你，理解歌词更像事后解锁的小彩蛋。','歌词与旋律都能提供共鸣，顺序不固定。','当歌词正好说出想表达的话，音乐会多一层被理解的感觉。'],
 ['歌曲不用先有共同记忆，凭自己的声音就能住进收藏。','你既能喜欢独自发现的歌，也能珍藏与别人分享过的歌。','与某个人或一群人一起听过的歌，像一张有声音的纪念票。'],
 ['一小段特别好听的高光，也值得在歌单里住下。','精致片段与完整旅程，都可以给你满足感。','从开头到结尾自然衔接的体验，让一首歌更耐听。'],
 ['不急着拆歌，先让整首声音把自己包起来，是你珍惜的体验。','你有时享受魔法，有时也愿意看看魔法怎么做。','弄明白一首歌的声音怎样一层层搭建，会带来特别的满足。'],
 ['你更享受随心晃动，不把踏准节拍当成听歌的任务。','这次在随感觉晃动和主动对拍间没有明显偏向。','你觉得自己容易跟上拍子，常愿意让身体与鼓点合拍。'],
 ['你更愿意让音乐陪着眼前这一刻，而不是总回头找旧时光。','同一首歌可以装下此刻，也可以把你带回以前。','有些歌会帮你保留过去的气味和颜色，像小小的回忆点唱机。'],
 ['歌单是随手宝藏，不必替你介绍自己。','收藏可以只是快乐，也可以偶尔替你表达自己的某一面。','你愿意用收藏里的声音表达喜欢什么、记得什么，歌单像会唱的自我介绍。']
];
const choiceIndex=v=>v<3?0:v>3?2:1;
function preferenceLine(text,cls='result-interpretation'){const p=document.createElement('p');p.className=cls;p.textContent=text;return p}
function sideName(row){return FACET_DIRECTIONS[row.i][row.value>3?1:0]}
function dimensionRows(k){return ITEMS.map((it,i)=>({it,i,value:highScore(it,answers[i])})).filter(row=>row.it.dim===k)}
const DIM_CONTEXT={
 A:{
 center:'一段副歌刚响就想循环，与从前奏听到结尾、发现主题悄悄回来的满足感，是两种不同的快乐。比如碎片时间可以听最喜欢的十几秒，专心坐下来时再享受整首歌的起伏。',
 low:'一段让你立即想按重播的旋律，或者突然跑到意料之外的桥段，可能先把你抓住。',
 high:'副歌回来时多出一层和声，或者前奏与尾声彼此照应，是这组听法特别容易发现的精彩。',
 lowAlt:'遇到铺陈细致的长歌，也可以慢慢享受它怎样走到高潮。',
 highAlt:'遇到一段一听就心动的副歌，也可以先把它收藏起来。',
 blend:'到副歌突然心动，和听完之后回味整曲，完全可以发生在不同歌曲甚至同一首歌里。',
 summary:['更容易被旋律的惊喜或某个高光片段打动','一首歌的局部惊喜和整体铺陈都是可尝试的入口','偏爱旋律伴奏的呼应、段落变化与完整铺陈']
 },
 B:{
 center:'初听新歌时，可以先跟着旋律沉浸，让熟悉的声线带来亲切感；等到重听时，再从鼓、贝斯、和声里发现一个小机关。选择熟悉感或新鲜感，可能取决于这首歌和当时的注意力。',
 low:'熟悉的声线很好进入状态，直接让主旋律把你带进歌里，也能听得很尽兴。',
 high:'新的音色、藏在主旋律下面的鼓点与贝斯，或编曲何时悄悄加入一层声音，都可能给你第二遍聆听的理由。',
 lowAlt:'偶然听见陌生乐器，如果它刚好合胃口，也可以顺着那个声音探索。',
 highAlt:'在累了一天之后，直接听熟悉的歌也很合适。',
 blend:'熟悉的歌可以安心享受，也能成为发现细节的起点；陌生的歌有时只需先听进去。',
 summary:['更愿意直接听进熟悉的声线与旋律','初听的沉浸和重听时发现细节，可以各有位置','偏爱寻找新音色、层次和编曲的小机关']
 },
 C:{
 center:'想慢下来的时候，舒缓的音乐可以让注意力留在声音或画面里；需要一点动力时，鼓点和速度又能把脚步带起来。你这组选择没有把这两种听法固定成一种常态。',
 low:'通勤发呆或夜晚独处时，舒缓的速度、留白与安静听歌的空间，可能特别合你意。',
 high:'走路、运动或想提神时，速度和鼓点可以把身体带进节奏；跟拍的参与感本身就是一种听歌乐趣。',
 lowAlt:'如果某首歌的节拍很有感染力，偶尔跟着晃一晃也无妨。',
 highAlt:'忙了一天，换成慢歌安静坐着，也能让音乐换一种作用。',
 blend:'节奏可以用来听，也可以用身体感受；安静聆听与律动参与并不冲突。',
 summary:['更愿意让舒缓的声音给自己留一点安静空间','安静听歌和跟着鼓点动，都是可随场合切换的方式','偏爱速度、鼓点及身体参与带来的开机感']
 },
 D:{
 center:'心情乱时可以先自己缓一缓，也可以选一首歌陪在身边；有的歌凭声音吸引你，另一些可能因为歌词或熟悉的前奏，让此刻和旧时光相遇。中间的答案把选择权留给具体心情。',
 low:'这组的入口更常是耳朵此刻听到的东西，先自己消化心情，再选一首合适的歌，或先享受旋律再了解歌词，都可以很舒服。',
 high:'歌词说中了原本没说出口的话，或者前奏一下唤起旧时光；音乐也可能在情绪涌来时成了想先找的小陪伴。',
 lowAlt:'如果某首歌恰好替你说了心里话，也值得让它多留一会儿。',
 highAlt:'不带任何故事与回忆地听一首新歌，也可以只享受此刻。',
 blend:'即使一首歌曾经是回忆的入口，下次听它也能拥有属于今天的新意义。',
 summary:['更愿意从当下的声音进入，再让故事或情绪慢慢加入','可以在独自消化、用音乐陪伴和回味歌词之间按心情选择','偏爱歌词共鸣、音乐陪伴与回到记忆的体验']
 },
 E:{
 center:'即使没人推荐、没看过原作，一段好听的声音也值得收藏；偶尔，一部作品的片尾曲、和朋友分享的那首歌又会因为共同经历而变得特别。歌单可以在纯粹听感与私人纪念之间留出位置。',
 low:'不论歌曲来自哪里，旋律或音色本身足够打动你时，就已经有了收藏它的理由。',
 high:'一首动画片尾曲、同朋友一起听过的歌，或者替你表达此刻心情的歌单，会因为所属的故事或经历而格外有意义。',
 lowAlt:'某天有了共同经历，同一首歌也可能多出新的纪念意义。',
 highAlt:'即使一首歌没有特别背景，声音好听本身仍然可以成为收藏的理由。',
 blend:'你可以为声音本身收藏，也可以在歌里保留故事；这两种收藏理由可以同时存在。',
 summary:['发现好听的声音就愿意收藏，不必有背景故事','收藏可以为声音本身，也可以为人与场景留下纪念','偏爱把声音和场景、共同经历及自我表达连起来']
 }
};
const CENTER_FACETS=[
 '跟着突出的主旋律哼唱是一种快乐，等到伴奏恰好托起副歌又是另一种。你选了中间，可以随歌选择留意哪一层。',
 '熟悉的音色适合安心重播，陌生的声音值得新鲜尝试；这题没有把新鲜感或熟悉感固定排在前面。',
 '专心听歌词时可以安静坐好，鼓点合拍时也可以轻轻晃动。两种听法的选择权都在你手上。',
 '心情需要空间时可以先自己消化，想找陪伴时也可以先放一首歌。这次没有偏定哪一种顺序。',
 '主旋律本身可以让你收藏一首歌，认识原作或重遇某个场景也可能给它添一层色彩；你选了中间。',
 '突然拐弯的桥段可以带来惊喜，熟悉的主题变奏也可以很耐听。两种编排的乐趣都值得试试。',
 '第一次听先跟上主旋律，第二遍留意贝斯或鼓点，两种入口不必在一开始就选定。',
 '想休息时的慢歌，和走路时有动力的节奏歌，可以分别拥有自己的时刻。',
 '旋律可以先打动人，歌词也可以突然说中心事。你没有固定哪个一定先发生。',
 '独自发掘的宝藏歌，和跟某个人一起听过的纪念歌，可以因不同理由被收藏。',
 '只有一小段特别抓耳的歌可以循环，从前奏到尾声完整耐听的歌也值得慢慢听。',
 '先享受一首歌，再回头琢磨编曲是一个选择；也可以从头到尾只享受声音。你给两种方式都留了空间。',
 '可以刻意跟拍，也可以随感觉晃动。这题比较的是你选择的参与方式，并不是测试节奏准不准。',
 '歌声可以陪伴这一刻，也可以让旧时光浮现；当时的场景可能决定哪种感受先来。',
 '有些歌只因为好听而收藏，有些歌可以替你介绍喜欢的世界。这一题没有要求你把歌单变成名片。'
];
const degree=v=>Math.abs(v-3)<0.00001?'center':Math.abs(v-3)<=0.34?'slight':Math.abs(v-3)<=1?'moderate':'strong';
function facetMeaning(row){
 if(row.value===3)return CENTER_FACETS[row.i];
 return (row.value===2||row.value===4?'这题稍接近这一端。':'')+FACET_COPY[row.i][choiceIndex(row.value)];
}
function evidenceFor(rows,sign){
 return rows.filter(r=>Math.sign(r.value-3)===sign).sort((a,b)=>Math.abs(b.value-3)-Math.abs(a.value-3))[0];
}
function stance(k,mean,rows){
 const dist=degree(mean),lo=evidenceFor(rows,-1),hi=evidenceFor(rows,1);
 if(dist==='center')return lo&&hi?'mixed':'neutral';
 return dist;
}
function dimensionMeaning(k,mean,rows){
 const scene=DIM_CONTEXT[k],dist=degree(mean),lo=evidenceFor(rows,-1),hi=evidenceFor(rows,1);
 const side=mean>3?1:0, direction=DIRECTION[k][side],thisScene=side?scene.high:scene.low,alt=side?scene.highAlt:scene.lowAlt;
 if(lo&&hi){
   const intro=dist==='center'?'这一频道落在平衡处，具体选择却各有方向。':(dist==='slight'?'这一频道在中点附近，略靠近「'+direction+'」。':'这一频道整体偏向「'+direction+'」，同时保留着另一种明确的听法。');
   return intro+' 你对「'+sideName(lo)+'」和「'+sideName(hi)+'」分别作了选择。'+FACET_COPY[lo.i][0]+' '+FACET_COPY[hi.i][2]+' '+scene.blend;
 }
 if(dist==='center')return '这一频道的三个回答都在中间。'+scene.center;
 if(dist==='slight'){const ex=side?hi:lo;return '这次稍偏「'+direction+'」，主要来自你对「'+sideName(ex)+'」的轻微选择。'+FACET_COPY[ex.i][choiceIndex(ex.value)]+' '+alt;}
 const selected=side?hi:lo;
 if(dist==='moderate')return '这次更偏「'+direction+'」。'+thisScene+' '+alt+(selected?' 其中「'+sideName(selected)+'」是你这一组比较鲜明的选择。':'');
 return '这一频道较明显地偏向「'+direction+'」。'+thisScene+(selected?' 其中「'+sideName(selected)+'」是本轮特别鲜明的选择。':'')+' '+DIM_COPY[k][side?2:0];
}
function mainSketchSummary(s){
 const box=document.createElement('section');box.className='sketch-summary';box.id='sketch-summary';box.tabIndex=-1;
 const h=document.createElement('h3');h.textContent='你的聆听轮廓';box.append(h);
 const groups=ORDER.map((key,i)=>({key,i,value:s[key],distance:Math.abs(s[key]-3),rows:dimensionRows(key)}));
 const ranked=[...groups].sort((a,b)=>b.distance-a.distance||a.i-b.i);
 const allNeutral=groups.every(g=>g.rows.every(r=>r.value===3));
 const mixed=groups.filter(g=>evidenceFor(g.rows,-1)&&evidenceFor(g.rows,1));
 const clause=g=>{
   const d=DIM_CONTEXT[g.key],st=stance(g.key,g.value,g.rows),lo=evidenceFor(g.rows,-1),hi=evidenceFor(g.rows,1);
   if(lo&&hi)return (st==='mixed'?'':'整体'+(st==='slight'?'略':'')+'偏「'+DIRECTION[g.key][g.value>3?1:0]+'」，却')+'同时选择了「'+sideName(lo)+'」和「'+sideName(hi)+'」';
   if(st==='neutral')return d.summary[1];
   if(st==='slight'){const ex=g.value>3?hi:lo,label=sideName(ex);return ['在「'+label+'」这一项上多了一点偏好','对「'+label+'」稍微更感兴趣','这次在「'+label+'」一端多靠近了一点','在「'+label+'」与另一端之间稍偏前者','对「'+label+'」有一点倾向'][g.i]}
   return d.summary[g.value>3?2:0];
 };
 if(allNeutral){
   box.append(preferenceLine('这张速写里，十五个选择全部落在中间。比起一种固定的听歌路线，你这次留下的是一张可以随场景调整的地图：碎片时间先听抓耳的副歌，空下来再听完整的编排；熟悉的歌可以安心相伴，新歌还可以慢慢发现细节。'));
   box.append(preferenceLine('想休息时让慢歌铺开，想提神时让鼓点带起脚步；有时把歌词当作陪伴，有时只享受旋律本身。一首歌既可以因为声音好听被收藏，也可以后来成为某段经历的纪念。它们不必互相否定：看看哪一种给今天的你快乐。以上这些是与你本轮中间选择相容的聆听入口，不预设你每一种都会喜欢。'));
 }else{
   const top=ranked.filter(g=>g.distance>0).slice(0,2);
   const featured=top.length?top:mixed.slice(0,2);
   const rest=groups.filter(g=>!featured.includes(g));
   if(top.length){
     const first=top[0],second=top[1],prefix=first.distance>1?'你的回答里最清楚的一条线索是，你':first.distance>0.34?'这次比较鲜明的听歌入口是，你':'整体比较接近中点，细看回答，你';
     box.append(preferenceLine(prefix+clause(first)+(second?'。另一方面，你'+clause(second)+'。':'。')+' 从一首歌最先吸引你的地方，到愿意重听它的理由，这些选择让速写有了自己的轮廓。'));
   }else{
     const a=featured[0],b=featured[1];
     box.append(preferenceLine('五个频道的平均位置都在中心，但具体选择仍有各自特点。'+(a?'在'+DIMS[a.key].name+'中，你'+clause(a)+'。':'')+(b?'而在'+DIMS[b.key].name+'中，你'+clause(b)+'。':'')+' 这样的组合给了音乐不止一种入口。'));
   }
   if(rest.length){
     const contextual=[['A','B','从初听到重听'],['C','D','在日常听歌的时刻'],['E','把一首歌留在收藏时']];
     const parts=contextual.map(([a,b,label])=>{
       if(label===undefined){label=b;b=null}
       const rs=rest.filter(g=>g.key===a||g.key===b);
       if(!rs.length)return '';
       const phrase=rs.map((g,i)=>(i?'而在'+DIMS[g.key].short+'方面，':'')+(stance(g.key,g.value,g.rows)==='neutral'?clause(g):'你'+clause(g))).join('；');
       return label+'，'+phrase+'。';
     }).join('');
     box.append(preferenceLine(parts+'这些不同的听歌方式不必互相否定，一首曲子可以在不同时间带给你不同快乐。'));
   }
 }
 box.append(preferenceLine('依据：本轮十五道选择 · 情境自我观察','sketch-summary-note'));const go=document.createElement('a');go.href='#sketch-first-channel';go.className='sketch-mobile-return-channel';go.textContent='回到五频道 ↑';box.append(go);return box;
}
function printReading(){
 if(unanswered().length){moveTo(unanswered()[0],'请先补齐所有题目。');return}
 stopAuto();q('#questions').hidden=true;q('#reading').hidden=false;q('#quiz-mascot').hidden=true;
 q('#lead').textContent='这张速写记录的是你这次更接近的聆听方式。五个频道各有自己的两端，没有好坏，也不必把它们拼成一种性格标签。';
 q('#dims').replaceChildren();const s=scores();
 for(const k of ORDER){
  const d=document.createElement('details'),title=document.createElement('summary');
  d.className='sketch-facet-details';d.open=!sketchMobile.matches;title.textContent='三道题的具体选择';d.append(title);
  const rows=dimensionRows(k),group=document.createElement('article');group.className='channel-sides';if(k===ORDER[0]){group.id='sketch-first-channel';group.tabIndex=-1}const heading=document.createElement('h3');heading.textContent=DIMS[k].name;group.append(heading,bipolar(...DIRECTION[k],s[k]),preferenceLine(dimensionMeaning(k,s[k],rows)));
  const ratio=document.createElement('p');ratio.className='v12-mobile-ratio';const percentage=Math.round((s[k]-1)*25);ratio.textContent=DIRECTION[k][0]+' '+(100-percentage)+'%  ·  '+DIRECTION[k][1]+' '+percentage+'%';d.append(ratio);
   const list=document.createElement('div');list.className='sketch-facet-list';
  rows.forEach(row=>{const facet=document.createElement('div');facet.className='facet-sides';const h=document.createElement('h4');h.textContent=row.it.facet;facet.append(h,bipolar(...FACET_DIRECTIONS[row.i],row.value),preferenceLine(facetMeaning(row)));list.append(facet)});d.append(list);
  const link=document.createElement('a');link.className='sketch-research-link';link.href='../about/#channel-'+k;link.target='_blank';link.rel='noopener noreferrer';link.textContent='查阅「'+DIMS[k].name+'」的研究来源';d.append(link);
  group.append(d);q('#dims').append(group);
 }
 const summary=mainSketchSummary(s);q('#dims').append(summary);
 // Mobile-only preview: re-use a complete sentence from the actual generated summary.
 document.querySelector('.sketch-mobile-excerpt')?.remove();
 const firstParagraph=summary.querySelector('.result-interpretation')?.textContent.trim()||'';
 if(firstParagraph){
   const sentences=firstParagraph.match(/[^。！？]+[。！？]?/g)||[firstParagraph];
   const first=sentences[0];
   const second=sentences[1]||'';
   const neutralScene='碎片时间先听抓耳的副歌，空下来再听完整的编排；熟悉的歌可以安心相伴，新歌还可以慢慢发现细节。';
   const neutral=firstParagraph.startsWith('这张速写里，十五个选择全部落在中间。')&&firstParagraph.includes(neutralScene);
   const excerpt=(neutral?neutralScene:first.trim().length<35&&second.trim()&&(first+second).trim().length<=76?first+second:first).trim();
   const card=document.createElement('aside');card.className='sketch-mobile-excerpt';card.setAttribute('aria-label','综合画像摘录');
   const title=document.createElement('strong');title.textContent=neutral?'你的聆听轮廓 · 场景摘录':'你的聆听轮廓 · 先读一句';
   const copy=document.createElement('p');copy.textContent=excerpt;card.append(title,copy);
   q('.sketch-mobile-jumps').before(card);
 }
 if(sketchMobile.matches){q('#reading h2').focus({preventScroll:true});requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}))}else q('#reading h2').focus();
}
q('#next').onclick=e=>{if(e.detail>1)return;nextQuestion('manual')};
q('#back').onclick=e=>{if(e.detail>1||cursor===0||q('#questions').hidden)return;lastAuto=0;moveTo(cursor-1)};
q('#jump-missing').onclick=()=>{const missing=unanswered();if(missing.length){lastAuto=0;moveTo(missing[0],'回到第一道未答题。')}};
function resetSketch(){
 stopAuto();answers.length=0;cursor=0;lastAuto=0;document.querySelector('.sketch-mobile-excerpt')?.remove();q('#reading').hidden=true;q('#dims').replaceChildren();q('#lead').textContent='';q('#questions').hidden=false;q('#quiz-mascot').hidden=false;q('#quiz-notice').textContent='';render()
}
q('#restart').onclick=()=>{resetSketch();q('#counter').focus();if(sketchMobile.matches)window.scrollTo({top:0,behavior:'instant'})};
q('#reading').addEventListener('click',e=>{const a=e.target.closest('.sketch-mobile-jumps a,.sketch-mobile-return-channel');if(!a||!sketchMobile.matches)return;const target=document.querySelector(a.hash);if(!target)return;e.preventDefault();history.pushState(null,'',a.hash);target.focus({preventScroll:true});const header=q('.topbar');const offset=['sticky','fixed'].includes(getComputedStyle(header).position)?header.getBoundingClientRect().height:0;window.scrollTo({top:Math.max(0,target.getBoundingClientRect().top+scrollY-offset-10),behavior:'instant'});});
window.addEventListener('pagehide',event=>{if(event.persisted){stopAuto();lastAuto=0;return}resetSketch()});
render();
document.addEventListener('keydown',e=>{if(!q('#questions').hidden && /^[1-5]$/.test(e.key)&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey)q('#answers').children[Number(e.key)-1].click()});
